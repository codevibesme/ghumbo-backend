import z from 'zod';
import { type Message } from '@aws-sdk/client-sqs';
import { SqsConsumerEventHandler, SqsMessageHandler } from '@ssut/nestjs-sqs';
import {
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { QUEUES, SQS_MAX_RECEIVE_COUNT } from '../../lib/queue/queue.config.js';
import { isInstance } from 'class-validator';
import {
  TBookingCancelled,
  TBookingConfirmed,
  TBookingExpired,
  TBookingPaymentFailed,
  TBookingRefundFailed,
  TBookingRefundInitiated,
  TBookingRefundProcessed,
  TransactionMessageBody,
} from '../../schemas/queue.schema.js';
import { BookingService } from '../../modules/bookings/bookings.service.js';
import {
  EBookingRefundStatus,
  EBookingStatus,
} from '../../schemas/bookings.schema.js';
import { NotificationService } from '../../modules/notifications/notifications.service.js';
import {
  ENotificationCategory,
  TNotificationChannelConfig,
} from '../../schemas/notifications.schema.js';
import { UserDto } from '../../modules/users/users.dto.js';
import { UserBookingDto } from '../../modules/bookings/bookings.dto.js';
import { UserService } from '../../modules/users/users.service.js';

@Injectable()
export class TransactionWorker {
  private readonly logger = new Logger(TransactionWorker.name);
  constructor(
    private readonly bookingService: BookingService,
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
  ) {}

  // Every handler re-reads the booking and only sends when its state still
  // matches the event, so stale or replayed events send nothing.

  private async loadContext(userId: string, bookingId: string) {
    const user = await this.userService.findByIdOrThrow(userId);
    const details = await this.bookingService.findUserBookingOrThrow(
      userId,
      bookingId,
    );
    return { user, details };
  }

  // Booking facts every transaction notification stores (see notification_data.schema.ts).
  private bookingData(user: UserDto, details: UserBookingDto) {
    return {
      bookingId: details.id,
      bookingCode: details.code,
      firstName: user.firstName,
      tripName: details.tripName,
      tripSlug: details.tripSlug,
      destinationName: details.destinationName,
      startDate: details.startDate,
      endDate: details.endDate,
      travelerNames: details.travelers.map((t) => t.firstName),
      travelerCount: details.travelerCount,
      sourceHubs: details.sourceHubs,
      destinationHub: details.destinationHub,
      currency: details.currency,
      amount: details.amount,
      paymentMethod: details.paymentMethod,
    };
  }

  // Email + in-app for this release; WhatsApp waits until sendWhatsappMessage is real.
  private channels(user: UserDto, inApp = true): TNotificationChannelConfig[] {
    const config: TNotificationChannelConfig[] = [];
    if (user.email) config.push({ channel: 'email', email: user.email });
    if (inApp) config.push({ channel: 'in_app', userId: user.id });
    return config;
  }

  private async handleBookingConfirmed(event: TBookingConfirmed) {
    const { bookingId } = event.payload;
    const booking = await this.bookingService.getByIdOrThrow(bookingId);

    if (booking.status !== EBookingStatus.CONFIRMED || !booking.userId) return;
    const { user, details } = await this.loadContext(
      booking.userId,
      booking.id,
    );
    const base = this.bookingData(user, details);
    const paidAt = booking.updatedAt.toISOString();

    // Two emails, two purposes: the trip confirmation (trips@) and the receipt (billing@).
    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.TRANSACTION,
      channelConfig: this.channels(user),
      idempotencyKey: `booking:${booking.id}:confirmed`,
      data: { ...base, category: 'transaction:trip-seat-confirmed', paidAt },
    });

    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.TRANSACTION,
      channelConfig: this.channels(user, false),
      idempotencyKey: `booking:${booking.id}:receipt`,
      data: { ...base, category: 'transaction:payment-receipt', paidAt },
    });
  }

  private async handleBookingCancelled(event: TBookingCancelled) {
    const { bookingId } = event.payload;
    const booking = await this.bookingService.getByIdOrThrow(bookingId);

    if (
      booking.status !== EBookingStatus.CANCELLED ||
      !booking.userId ||
      !booking.cancelledAt
    )
      return;
    const { user, details } = await this.loadContext(
      booking.userId,
      booking.id,
    );

    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.TRANSACTION,
      channelConfig: this.channels(user),
      idempotencyKey: `booking:${booking.id}:cancelled`,
      data: {
        ...this.bookingData(user, details),
        category: 'transaction:booking-cancelled',
        cancelledAt: booking.cancelledAt.toISOString(),
        refundAmount: booking.refundAmount ?? '0',
        cancellationFee: booking.cancellationFee ?? booking.amount,
      },
    });
  }

  // No email on expiry; the abandoned-checkout nudge (Lifecycle) comes later.
  private async handleBookingExpired(_event: TBookingExpired) {
    return;
  }

  private async handleBookingPaymentFailed(event: TBookingPaymentFailed) {
    const { bookingId, paymentId } = event.payload;
    const booking = await this.bookingService.getByIdOrThrow(bookingId);

    // Only while the hold lasts: after it ends there's nothing left to retry.
    if (
      booking.status !== EBookingStatus.PENDING ||
      !booking.userId ||
      booking.expiresAt.getTime() <= Date.now()
    )
      return;
    const { user, details } = await this.loadContext(
      booking.userId,
      booking.id,
    );

    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.TRANSACTION,
      channelConfig: this.channels(user),
      // One email per failed attempt: each retry is a new Razorpay payment.
      idempotencyKey: `booking:${booking.id}:payment-failed:${paymentId}`,
      data: {
        ...this.bookingData(user, details),
        category: 'transaction:payment-failed',
        holdUntil: booking.expiresAt.toISOString(),
      },
    });
  }

  private async handleRefundInitiated(event: TBookingRefundInitiated) {
    const { paymentId } = event.payload;
    const booking =
      await this.bookingService.getByPaymentReferenceIdOrThrow(paymentId);

    // Only late payments get this email; a cancellation already sent its own.
    const isLatePayment =
      booking.status === EBookingStatus.EXPIRED &&
      !!booking.refundReason?.startsWith('LATE PAYMENT');

    if (
      !isLatePayment ||
      booking.refundStatus !== EBookingRefundStatus.PENDING ||
      !booking.userId
    )
      return;
    const { user, details } = await this.loadContext(
      booking.userId,
      booking.id,
    );

    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.TRANSACTION,
      channelConfig: this.channels(user),
      idempotencyKey: `booking:${booking.id}:refund-late-payment`,
      data: {
        ...this.bookingData(user, details),
        category: 'transaction:refund-late-payment',
        paidAt: booking.updatedAt.toISOString(),
        refundAmount: booking.refundAmount ?? booking.amount,
      },
    });
  }

  private async handleRefundProcessed(event: TBookingRefundProcessed) {
    const { paymentId } = event.payload;
    const booking =
      await this.bookingService.getByPaymentReferenceIdOrThrow(paymentId);

    if (
      (booking.status !== EBookingStatus.CANCELLED &&
        booking.status !== EBookingStatus.EXPIRED) ||
      booking.refundStatus !== EBookingRefundStatus.PROCESSED ||
      !booking.userId ||
      !booking.refundAmount
    )
      return;
    const { user, details } = await this.loadContext(
      booking.userId,
      booking.id,
    );

    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.TRANSACTION,
      channelConfig: this.channels(user),
      idempotencyKey: `booking:${booking.id}:refund-sent:${booking.paymentRefundId ?? paymentId}`,
      data: {
        ...this.bookingData(user, details),
        category: 'transaction:refund-sent',
        refundAmount: booking.refundAmount,
        refundedAt: (booking.refundedAt ?? new Date()).toISOString(),
      },
    });
  }

  private async handleRefundFailed(event: TBookingRefundFailed) {
    const { paymentId } = event.payload;
    const booking =
      await this.bookingService.getByPaymentReferenceIdOrThrow(paymentId);

    if (
      (booking.status !== EBookingStatus.CANCELLED &&
        booking.status !== EBookingStatus.EXPIRED) ||
      booking.refundStatus !== EBookingRefundStatus.FAILED ||
      !booking.userId ||
      !booking.refundAmount
    )
      return;

    // Team alert until there's an ops channel: someone has to pay this out by hand.
    this.logger.warn(
      `Refund failed for booking ${booking.code} (${booking.id}), payment ${paymentId}, refund ${booking.paymentRefundId}: ₹${booking.refundAmount} needs a manual payout`,
    );

    const { user, details } = await this.loadContext(
      booking.userId,
      booking.id,
    );

    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.TRANSACTION,
      channelConfig: this.channels(user),
      idempotencyKey: `booking:${booking.id}:refund-failed:${booking.paymentRefundId ?? paymentId}`,
      data: {
        ...this.bookingData(user, details),
        category: 'transaction:refund-failed',
        refundAmount: booking.refundAmount,
        triedAt: new Date().toISOString(),
      },
    });
  }

  @SqsMessageHandler(QUEUES.TRANSACTIONS.name, false)
  async handle(message: Message) {
    const attempts = Number(message.Attributes?.ApproximateReceiveCount ?? 1);
    try {
      const body = await this.parse(message);
      switch (body.event.name) {
        // case 'booking:created':
        //   return await this.handleBookingCreated(body.event);
        case 'booking:confirmed':
          return await this.handleBookingConfirmed(body.event);
        case 'booking:cancelled':
          return await this.handleBookingCancelled(body.event);
        case 'booking:expired':
          return await this.handleBookingExpired(body.event);
        case 'booking:payment:failed':
          return await this.handleBookingPaymentFailed(body.event);
        case 'booking:refund:initiated':
          return await this.handleRefundInitiated(body.event);
        case 'booking:refund:processed':
          return await this.handleRefundProcessed(body.event);
        case 'booking:refund:failed':
          return await this.handleRefundFailed(body.event);
        default:
          throw new UnprocessableEntityException(
            'Invalid event for Transaction',
          );
      }
    } catch (err) {
      if (isInstance(err, UnprocessableEntityException)) {
        this.logger.error(
          `Unprocessable payload: ${message.MessageId} ->`,
          err,
        );
      }

      if (attempts >= SQS_MAX_RECEIVE_COUNT) {
        this.logger.error(
          `Final attempt failed for ${message.MessageId}. Moving to DLQ`,
        );
      }

      throw err;
    }
  }

  private async parse(message: Message) {
    this.logger.warn({ message: 'TRANSACTION BODY', body: message.Body });
    const res = await TransactionMessageBody.safeParseAsync(
      JSON.parse(message.Body || ''),
    );

    if (res.error) {
      throw new UnprocessableEntityException(z.prettifyError(res.error));
    }

    return res.data;
  }

  @SqsConsumerEventHandler(QUEUES.TRANSACTIONS.name, 'processing_error')
  onError(error: Error, message: Message) {
    this.logger.error(`Failed ${message.MessageId}: ${error.message}`);
  }
}

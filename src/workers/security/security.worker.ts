import z from 'zod';
import {
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { NotificationService } from '../../modules/notifications/notifications.service.js';
import { QUEUES, SQS_MAX_RECEIVE_COUNT } from '../../lib/queue/queue.config.js';
import { SqsConsumerEventHandler, SqsMessageHandler } from '@ssut/nestjs-sqs';
import { type Message } from '@aws-sdk/client-sqs';
import {
  SecurityMessageBody,
  TNewSignInEvent,
  TVerifyAuthEvent,
} from '../../schemas/queue.schema.js';
import { UserService } from '../../modules/users/users.service.js';
import { TNotificationChannelConfig } from '../../schemas/notifications.schema.js';
import { isInstance } from 'class-validator';
import { ENotificationCategory } from '../../schemas/notifications.schema.js';

@Injectable()
export class SecurityWorker {
  private readonly logger = new Logger(SecurityWorker.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
  ) {}

  // One channel: whichever the user typed. No in-app, there's no session yet.
  // Preferences are ignored for security (NotificationService).
  private async handleVerifyAuth(body: TVerifyAuthEvent) {
    const {
      challengeId,
      channelConfig,
      firstName,
      lastName,
      type,
      device,
      location,
      otp,
      requestedAt,
      expiresAt,
    } = body.payload;

    await this.notificationService.sendNotification(
      null,
      {
        category: ENotificationCategory.SECURITY,
        idempotencyKey: `verify-auth:${challengeId}`,
        channelConfig: [channelConfig],
        data: {
          category: 'security:verify-auth',
          firstName,
          lastName,
          type,
          device,
          location,
          requestedAt,
          expiresAt,
        },
      },
      // The code goes to this send only; it's never stored.
      { otp },
    );
  }

  private async handleNewSignIn(body: TNewSignInEvent) {
    const { userId, sessionId, signedInAt, device, location } = body.payload;
    const user = await this.userService.findByIdOrThrow(userId);

    // Security alerts are never in-app: email now, WhatsApp once it's wired.
    if (!user.email) return;
    const channelConfig: TNotificationChannelConfig[] = [
      { channel: 'email', email: user.email },
    ];

    await this.notificationService.sendNotification(user.id, {
      category: ENotificationCategory.SECURITY,
      idempotencyKey: `new-sign-in:${sessionId}`,
      channelConfig,
      data: {
        category: 'security:new-sign-in',
        firstName: user.firstName,
        device,
        location,
        signedInAt,
      },
    });
  }

  @SqsMessageHandler(QUEUES.SECURITY.name, false)
  async handle(message: Message) {
    const attempts = Number(message.Attributes?.ApproximateReceiveCount ?? 1);
    try {
      const body = await this.parse(message);
      switch (body.event.name) {
        case 'verify:auth':
          return await this.handleVerifyAuth(body.event);
        case 'security:new-sign-in':
          return await this.handleNewSignIn(body.event);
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
    const res = await SecurityMessageBody.safeParseAsync(
      JSON.parse(message.Body || ''),
    );

    if (res.error) {
      throw new UnprocessableEntityException(z.prettifyError(res.error));
    }

    return res.data;
  }

  @SqsConsumerEventHandler(QUEUES.SECURITY.name, 'processing_error')
  onError(error: Error, message: Message) {
    this.logger.error(`Failed ${message.MessageId}: ${error.message}`);
  }
}

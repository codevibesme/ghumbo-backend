import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { TSendEmailTemplate } from '../../schemas/emails.schema.js';
import { EmailService } from '../../lib/email/email.service.js';
import { NotificationRepository } from './notifications.repository.js';
import { CreateNotificationDto, NotificationDto } from './notifications.dto.js';
import { EntityManager } from 'typeorm';
import { NotificationPreferenceService } from '../notification_preferences/notification_preferences.service.js';
import { NotificationPreferenceDto } from '../notification_preferences/notification_preferences.dto.js';
import {
  ENotificationCategory,
  TNotificationChannelConfig,
} from '../../schemas/notifications.schema.js';
import { InAppNotificationService } from '../in_app_notifications/in_app_notifications.service.js';
import { NotificationOutboxService } from '../notification_outboxes/notification_outboxes.service.js';
import {
  ENotificationOutboxChannel,
  ENotificationOutboxStatus,
} from '../../schemas/notification_outbox.schema.js';
import { NotificationOutboxDto } from '../notification_outboxes/notification_outboxes.dto.js';
import { buildTransactionEmailTemplate } from '../../utilities/transaction-email.js';
import { buildSecurityEmailTemplate } from '../../utilities/security-email.js';
import {
  TNotificationTransient,
  TSecurityNotificationData,
  TTransactionNotificationData,
} from '../../schemas/notification_data.schema.js';

// Same cap as NotificationOutboxRepository.fetchUnsent (attempt <= 3).
const MAX_ATTEMPTS = 3;

// Security and transaction messages always go out; the email/WhatsApp toggles
// only apply to lifecycle (promotions have their own flag).
const ALWAYS_SENT = new Set<ENotificationCategory>([
  ENotificationCategory.SECURITY,
  ENotificationCategory.TRANSACTION,
]);

const channelAllowed = (
  category: ENotificationCategory,
  channel: TNotificationChannelConfig['channel'],
  preference: NotificationPreferenceDto | null,
): boolean => {
  if (!preference || ALWAYS_SENT.has(category)) return true;
  if (channel === 'email') return preference.email;
  if (channel === 'whatsapp') return preference.whatsapp;
  return true;
};

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly repo: NotificationRepository,
    private readonly preferenceService: NotificationPreferenceService,
    private readonly inAppService: InAppNotificationService,
    private readonly emailService: EmailService,
    private readonly outboxService: NotificationOutboxService,
  ) {}

  private async sendEmail(record: TSendEmailTemplate) {
    return await this.emailService.sendWithTemplate(record);
  }

  private async sendSms() {}
  // Not wired yet: fail loudly so the outbox says FAILED instead of a false SUCCESS.
  private async sendWhatsappMessage() {
    throw new Error('WhatsApp is not configured yet');
  }
  private async sendInApp() {}

  private async create(
    record: CreateNotificationDto,
    txn: EntityManager | null,
  ) {
    return await this.repo.create(record, txn);
  }

  private buildEmailNotificationTemplate(
    email: string,
    record: CreateNotificationDto,
    transient: TNotificationTransient = {},
  ): TSendEmailTemplate['template'] {
    switch (record.category) {
      case ENotificationCategory.SECURITY:
        if (!record.data.category.startsWith('security:'))
          throw new Error('Unsupported security type');
        return buildSecurityEmailTemplate(
          email,
          record.data as TSecurityNotificationData,
          transient,
        );

      case ENotificationCategory.TRANSACTION:
        if (!record.data.category.startsWith('transaction:'))
          throw new Error('Unsupported transaction type');
        return buildTransactionEmailTemplate(
          record.data as TTransactionNotificationData,
        );

      default:
        throw new Error('Unsupported notification category');
    }
  }

  private async exemptNotification(
    category: ENotificationCategory,
    outbox: NotificationOutboxDto,
    preference: NotificationPreferenceDto | null,
    cf: TNotificationChannelConfig,
  ) {
    if (channelAllowed(category, cf.channel, preference)) return false;

    if (cf.channel === 'email') {
      await this.outboxService.update(
        outbox.id,
        {
          status: ENotificationOutboxStatus.EXEMPTED,
          attempt: outbox.attempt,
          sentAt: null,
        },
        null,
      );
      return true;
    }
    if (cf.channel === 'whatsapp') {
      await this.outboxService.update(
        outbox.id,
        {
          status: ENotificationOutboxStatus.EXEMPTED,
          attempt: outbox.attempt,
          sentAt: null,
        },
        null,
      );
      return true;
    }

    return false;
  }

  // `transient` carries secrets (the sign-in code) for this send only; they are
  // never written to notifications.data, so such notifications can't be retried.
  async sendNotification(
    userId: string | null,
    record: CreateNotificationDto,
    transient: TNotificationTransient = {},
  ) {
    // SQS redelivers after a crash; the outbox sweeper retries whatever this
    // notification didn't finish, so a second create would only hit the unique key.
    if (record.idempotencyKey) {
      const existing = await this.repo.findExistingNotification(
        record.idempotencyKey,
      );
      if (existing) {
        this.logger.log(
          `Notification ${record.idempotencyKey} already exists (${existing.id}), skipping`,
        );
        return;
      }
    }

    let preference: NotificationPreferenceDto | null = null;
    if (userId) {
      preference = await this.preferenceService.getOrCreateDefault(userId);
    }

    const notification = await this.repo.create(record, null);
    if (
      record.category === ENotificationCategory.PROMOTION &&
      !preference?.promotions
    ) {
      return;
    }

    for (const cf of record.channelConfig) {
      let outbox: NotificationOutboxDto | null = null;
      const now = new Date();
      try {
        if (
          cf.channel === 'email' &&
          channelAllowed(record.category, cf.channel, preference)
        ) {
          outbox = await this.outboxService.create(
            {
              channel: ENotificationOutboxChannel.EMAIL,
              notificationId: notification.id,
            },
            null,
          );

          await this.sendEmail({
            idempotencyKey: record.idempotencyKey || undefined,
            to: cf.email,
            template: this.buildEmailNotificationTemplate(
              cf.email,
              record,
              transient,
            ),
          });
        }

        if (
          cf.channel === 'whatsapp' &&
          channelAllowed(record.category, cf.channel, preference)
        ) {
          outbox = await this.outboxService.create(
            {
              channel: ENotificationOutboxChannel.WHATSAPP,
              notificationId: notification.id,
            },
            null,
          );

          await this.sendWhatsappMessage();
        }

        if (cf.channel === 'in_app') {
          outbox = await this.outboxService.create(
            {
              channel: ENotificationOutboxChannel.IN_APP,
              notificationId: notification.id,
            },
            null,
          );

          await this.inAppService.create(
            {
              notificationId: notification.id,
              userId: cf.userId,
            },
            null,
          );
        }

        if (!outbox) continue;

        await this.outboxService.update(
          outbox.id,
          {
            status: ENotificationOutboxStatus.SUCCESS,
            sentAt: now,
            attempt: outbox.attempt,
          },
          null,
        );
      } catch (err) {
        this.logger.error(
          `Failed to send notification: ${notification.id}\n\n${err}`,
        );

        if (outbox) {
          await this.outboxService.update(
            outbox.id,
            {
              status: ENotificationOutboxStatus.FAILED,
              sentAt: null,
              attempt: outbox.attempt,
            },
            null,
          );
        }
      }
    }
  }

  async getById(id: string): Promise<NotificationDto | null> {
    return await this.repo.getById(id);
  }

  async getByIdOrThrow(id: string): Promise<NotificationDto> {
    const data = await this.getById(id);
    if (!data) throw new NotFoundException('Notification not found');

    return data;
  }

  async retryNotification(
    outboxId: string,
    notificationId: string,
    channel: ENotificationOutboxChannel,
  ): Promise<void> {
    const notification = await this.getByIdOrThrow(notificationId);

    const cf = notification.channelConfig.find(
      (config) => config.channel === channel,
    );
    if (!cf)
      throw new BadRequestException(
        'Channel not available for this notification',
      );

    const outbox = await this.outboxService.getByIdOrThrow(outboxId);
    if (outbox.attempt > MAX_ATTEMPTS)
      throw new BadRequestException(
        'Max retry attempt reached for this notification',
      );

    // Sign-in codes aren't stored and expire in 5 minutes: close the row (past the
    // retry cap) instead of retrying. The user taps Resend for a new code.
    if (notification.data.category === 'security:verify-auth') {
      await this.outboxService.update(
        outbox.id,
        {
          status: ENotificationOutboxStatus.FAILED,
          sentAt: null,
          attempt: MAX_ATTEMPTS + 1,
        },
        null,
      );
      this.logger.warn(
        `Not retrying sign-in code notification ${notification.id}: the code isn't stored`,
      );
      return;
    }

    const preference =
      cf.channel === 'email'
        ? await this.preferenceService.getByUserEmail(cf.email)
        : cf.channel === 'whatsapp'
          ? await this.preferenceService.getByUserPhone(cf.phone)
          : null;

    if (
      await this.exemptNotification(
        notification.category,
        outbox,
        preference,
        cf,
      )
    ) {
      return;
    }

    const now = new Date();
    try {
      if (
        cf.channel === 'email' &&
        channelAllowed(notification.category, cf.channel, preference)
      ) {
        await this.outboxService.update(
          outbox.id,
          {
            status: ENotificationOutboxStatus.PENDING,
            sentAt: null,
            attempt: outbox.attempt + 1,
          },
          null,
        );

        await this.sendEmail({
          idempotencyKey: notification.idempotencyKey || undefined,
          to: cf.email,
          template: this.buildEmailNotificationTemplate(cf.email, notification),
        });
      }

      if (
        cf.channel === 'whatsapp' &&
        channelAllowed(notification.category, cf.channel, preference)
      ) {
        await this.outboxService.update(
          outbox.id,
          {
            status: ENotificationOutboxStatus.PENDING,
            sentAt: null,
            attempt: outbox.attempt + 1,
          },
          null,
        );

        await this.sendWhatsappMessage();
      }

      if (cf.channel === 'in_app') {
        await this.outboxService.update(
          outbox.id,
          {
            status: ENotificationOutboxStatus.PENDING,
            sentAt: null,
            attempt: outbox.attempt + 1,
          },
          null,
        );

        await this.inAppService.create(
          {
            notificationId: notification.id,
            userId: cf.userId,
          },
          null,
        );
      }

      await this.outboxService.update(
        outbox.id,
        {
          status: ENotificationOutboxStatus.SUCCESS,
          sentAt: now,
          attempt: outbox.attempt + 1,
        },
        null,
      );
    } catch (err) {
      this.logger.error(
        `Failed to send notification: ${notification.id}\n\n${err}`,
      );

      if (outbox) {
        await this.outboxService.update(
          outbox.id,
          {
            status: ENotificationOutboxStatus.FAILED,
            sentAt: null,
            attempt: outbox.attempt + 1,
          },
          null,
        );
      }
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { NotificationService } from '../../modules/notifications/notifications.service.js';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationOutboxService } from '../../modules/notification_outboxes/notification_outboxes.service.js';

@Injectable()
export class NotificationWorker {
  private readonly logger = new Logger(NotificationWorker.name);

  constructor(
    private readonly outboxService: NotificationOutboxService,
    private readonly notificationService: NotificationService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async sweepOutbox() {
    let page = 1,
      size = 100;

    const outboxes = await this.outboxService.fetchUnsent({ page, size });
    if (!outboxes.length) {
      this.logger.log('No unsent notifications');
      return;
    }

    await Promise.allSettled(
      outboxes.map(async (ob) =>
        this.notificationService.retryNotification(
          ob.id,
          ob.notificationId,
          ob.channel,
        ),
      ),
    );
  }
}

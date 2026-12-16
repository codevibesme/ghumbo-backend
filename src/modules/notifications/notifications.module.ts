import { Module } from '@nestjs/common';
import { EmailModule } from '../../lib/email/email.module.js';
import { EmailService } from '../../lib/email/email.service.js';
import { NotificationService } from './notifications.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationEntity } from '../../entities/notifications.entity.js';
import { NotificationRepository } from './notifications.repository.js';
import { NotificationPreferenceModule } from '../notification_preferences/notification_preferences.module.js';
import { InAppNotificationModule } from '../in_app_notifications/in_app_notifications.module.js';
import { NotificationOutboxModule } from '../notification_outboxes/notification_outboxes.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationEntity]),
    NotificationPreferenceModule,
    InAppNotificationModule,
    EmailModule,
    NotificationOutboxModule,
  ],
  providers: [NotificationService, NotificationRepository, EmailService],
  exports: [NotificationService],
})
export class NotificationModule {}

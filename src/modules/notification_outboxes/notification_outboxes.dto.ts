import { PickType } from '@nestjs/swagger';
import { NotificationOutboxEntity } from '../../entities/notification_outboxes.entity.js';

export class NotificationOutboxDto extends NotificationOutboxEntity {}

export class CreateNotificationOutboxDto extends PickType(
  NotificationOutboxDto,
  ['channel', 'notificationId'],
) {}

export class UpdateNotificationOutboxDto extends PickType(
  NotificationOutboxDto,
  ['status', 'sentAt', 'attempt'],
) {}

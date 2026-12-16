import { PickType } from '@nestjs/swagger';
import { NotificationEntity } from '../../entities/notifications.entity.js';

export class NotificationDto extends NotificationEntity {}

export class CreateNotificationDto extends PickType(NotificationDto, [
  'category',
  'channelConfig',
  'idempotencyKey',
  'data',
]) {}

// export class NotificationDto { }

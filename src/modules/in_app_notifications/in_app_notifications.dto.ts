import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { InAppNotificationEntity } from '../../entities/in_app_notifications.entity.js';

export class InAppNotificationDto extends InAppNotificationEntity {}

export class CreateInAppNotificationDto extends PickType(InAppNotificationDto, [
  'notificationId',
  'userId',
]) {}

export class InAppNotificationActionDto {
  @ApiProperty()
  label: string;

  @ApiProperty({ description: 'Client route' })
  href: string;
}

/** One row in the bell, with its copy already built (utilities/in-app-notification.ts). */
export class InAppNotificationItemDto {
  @ApiProperty({
    description: 'Notification id; pass it to PATCH /read/:notificationId',
  })
  id: string;

  @ApiProperty({ enum: ['ok', 'warn', 'alert', 'cancel', 'money'] })
  kind: 'ok' | 'warn' | 'alert' | 'cancel' | 'money';

  @ApiProperty()
  title: string;

  @ApiProperty()
  body: string;

  @ApiProperty({ description: 'Client route' })
  href: string;

  @ApiPropertyOptional({ type: InAppNotificationActionDto, nullable: true })
  action: InAppNotificationActionDto | null;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ type: Date, nullable: true })
  readAt: Date | null;
}

export class InAppUnreadCountDto {
  @ApiProperty()
  count: number;
}

import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { NotificationPreferenceEntity } from '../../entities/notification_preferences.entity.js';

export class NotificationPreferenceDto extends NotificationPreferenceEntity {}

export class CreateNotificationPreferenceDto extends PickType(
  NotificationPreferenceDto,
  ['email', 'whatsapp', 'userId', 'promotions'],
) {}

// Partial update: send only the toggles that changed.
export class UpdateNotificationPreferenceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  email?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  whatsapp?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  promotions?: boolean;
}

/** GET /notification-preferences. Lifecycle by email/WhatsApp, plus offers; trip and security messages always go. */
export class NotificationPreferenceSettingsDto {
  @ApiProperty()
  email: boolean;

  @ApiProperty()
  whatsapp: boolean;

  @ApiProperty()
  promotions: boolean;
}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationPreferenceEntity } from '../../entities/notification_preferences.entity.js';
import { NotificationPreferenceController } from './notification_preferences.controller.js';
import { NotificationPreferenceService } from './notification_preferences.service.js';
import { NotificationPreferenceRepository } from './notification_preferences.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([NotificationPreferenceEntity])],
  controllers: [NotificationPreferenceController],
  providers: [NotificationPreferenceService, NotificationPreferenceRepository],
  exports: [NotificationPreferenceService],
})
export class NotificationPreferenceModule {}

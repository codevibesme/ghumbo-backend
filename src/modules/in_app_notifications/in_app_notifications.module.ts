import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InAppNotificationEntity } from '../../entities/in_app_notifications.entity.js';
import { InAppNotificationController } from './in_app_notifications.controller.js';
import { InAppNotificationService } from './in_app_notifications.service.js';
import { InAppNotificationRepository } from './in_app_notifications.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([InAppNotificationEntity])],
  controllers: [InAppNotificationController],
  providers: [InAppNotificationService, InAppNotificationRepository],
  exports: [InAppNotificationService],
})
export class InAppNotificationModule {}

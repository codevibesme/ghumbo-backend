import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationOutboxEntity } from '../../entities/notification_outboxes.entity.js';
import { NotificationOutboxService } from './notification_outboxes.service.js';
import { NotificationOutboxRepository } from './notification_outboxes.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([NotificationOutboxEntity])],
  providers: [NotificationOutboxService, NotificationOutboxRepository],
  exports: [NotificationOutboxService],
})
export class NotificationOutboxModule {}

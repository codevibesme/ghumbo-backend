import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ulid } from 'ulid';
import {
  ENotificationCategory,
  TNotificationChannelConfig,
} from '../schemas/notifications.schema.js';
import { InAppNotificationEntity } from './in_app_notifications.entity.js';
import type { TNotificationData } from '../schemas/notification_data.schema.js';
import { NotificationOutboxEntity } from './notification_outboxes.entity.js';

@Entity('notifications')
export class NotificationEntity {
  @PrimaryColumn({ name: 'id', type: 'varchar', length: 26 })
  id: string = ulid();

  @Column({
    name: 'idempotency_key',
    type: 'varchar',
    length: 100,
    default: null,
    unique: true,
  })
  idempotencyKey: string | null;

  @Column({ name: 'category', type: 'enum', enum: ENotificationCategory })
  category: ENotificationCategory;

  @Column({ name: 'channel_config', type: 'jsonb', default: () => "'[]'" })
  channelConfig: TNotificationChannelConfig[];

  @Column({ name: 'data', type: 'jsonb', default: () => "'{}'" })
  data: TNotificationData;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(
    () => InAppNotificationEntity,
    (inAppNotification) => inAppNotification.notification,
  )
  inAppNotifications: InAppNotificationEntity[];

  @OneToMany(() => NotificationOutboxEntity, (outbox) => outbox.notification)
  outboxes: NotificationOutboxEntity[];
}

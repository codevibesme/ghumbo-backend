import { ulid } from 'ulid';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import {
  ENotificationOutboxChannel,
  ENotificationOutboxStatus,
} from '../schemas/notification_outbox.schema.js';
import { NotificationEntity } from './notifications.entity.js';

@Entity('notification_outboxes')
@Unique('uq_notification_outboxes_notification_id_channel', [
  'notificationId',
  'channel',
])
export class NotificationOutboxEntity {
  @PrimaryColumn({ name: 'id', type: 'varchar', length: 26 })
  id: string = ulid();

  @Column({
    name: 'status',
    type: 'enum',
    enum: ENotificationOutboxStatus,
    default: ENotificationOutboxStatus.PENDING,
  })
  status: ENotificationOutboxStatus;

  @Column({ name: 'attempt', type: 'smallint', default: 1 })
  attempt: number;

  @Column({ name: 'channel', enum: ENotificationOutboxChannel })
  channel: ENotificationOutboxChannel;

  @Index('idx_notification_outboxes_notification_id')
  @Column({ name: 'notification_id', type: 'varchar', length: 26 })
  notificationId: string;

  @ManyToOne(
    () => NotificationEntity,
    (notification) => notification.outboxes,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({
    name: 'notification_id',
    foreignKeyConstraintName: 'fk_notification_outboxes_notification_id',
  })
  notification: Relation<NotificationEntity>;

  @Column({ name: 'sent_at', type: 'timestamptz', default: null })
  sentAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

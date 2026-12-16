import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { ulid } from 'ulid';
import { UserEntity } from './users.entity.js';
import { NotificationEntity } from './notifications.entity.js';

@Entity('in_app_notifications')
@Index(
  'uq_in_app_notifications_notification_id_user_id',
  ['notificationId', 'userId'],
  { unique: true },
)
@Index('idx_in_app_notifications_user_id_created_at', ['userId', 'createdAt'])
export class InAppNotificationEntity {
  @PrimaryColumn({ name: 'id', type: 'varchar', length: 26 })
  id: string = ulid();

  @Column({ name: 'user_id', type: 'varchar', length: 26 })
  userId: string;

  @ManyToOne(() => UserEntity, (user) => user.notifications, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'fk_in_app_notifications_user_id',
  })
  user: Relation<UserEntity>;

  @Column({ name: 'notification_id', type: 'varchar', length: 26 })
  notificationId: string;

  @ManyToOne(
    () => NotificationEntity,
    (notification) => notification.inAppNotifications,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({
    name: 'notification_id',
    foreignKeyConstraintName: 'fk_in_app_notifications_user_notification_id',
  })
  notification: Relation<NotificationEntity>;

  @Column({ name: 'read_at', type: 'timestamptz', default: null })
  readAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

import { ulid } from 'ulid';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './users.entity.js';

@Entity('notification_preferences')
export class NotificationPreferenceEntity {
  @PrimaryColumn({ name: 'id', type: 'varchar', length: 26 })
  id: string = ulid();

  @Column({ name: 'user_id', type: 'varchar', length: 26 })
  userId: string;

  @OneToOne(() => UserEntity, (user) => user.notificationPreference, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'fk_notifications_preferences_user_id',
  })
  user: Relation<UserEntity>;

  @Column({ name: 'email', type: 'boolean', default: true })
  email: boolean;

  @Column({ name: 'whatsapp', type: 'boolean', default: true })
  whatsapp: boolean;

  @Column({ name: 'promotion', type: 'boolean', default: true })
  promotions: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

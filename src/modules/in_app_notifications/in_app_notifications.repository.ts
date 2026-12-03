import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, MoreThan, Repository } from 'typeorm';
import {
  CreateInAppNotificationDto,
  InAppNotificationDto,
} from './in_app_notifications.dto.js';
import { InAppNotificationEntity } from '../../entities/in_app_notifications.entity.js';

@Injectable()
export class InAppNotificationRepository {
  constructor(
    @InjectRepository(InAppNotificationEntity)
    private readonly repo: Repository<InAppNotificationEntity>,
  ) {}

  async create(
    record: CreateInAppNotificationDto,
    txn: EntityManager | null,
  ): Promise<InAppNotificationDto> {
    // An outbox retry can land here twice; keep the first row.
    const existing = await (
      txn?.getRepository(InAppNotificationEntity) ?? this.repo
    ).findOneBy({
      notificationId: record.notificationId,
      userId: record.userId,
    });
    if (existing) return existing;

    const data = this.repo.create(record);

    if (txn) {
      return await txn.save(data);
    }

    return await this.repo.save(data);
  }

  // The bell only looks back this far.
  static readonly WINDOW_DAYS = 30;

  private since() {
    return new Date(
      Date.now() -
        InAppNotificationRepository.WINDOW_DAYS * 24 * 60 * 60 * 1000,
    );
  }

  async findForUser(userId: string, page: number, size: number) {
    return await this.repo.findAndCount({
      where: { userId, createdAt: MoreThan(this.since()) },
      relations: { notification: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * size,
      take: size,
    });
  }

  async countUnread(userId: string): Promise<number> {
    return await this.repo.countBy({
      userId,
      readAt: IsNull(),
      createdAt: MoreThan(this.since()),
    });
  }

  async markRead(
    userId: string,
    notificationId: string,
    txn: EntityManager | null,
  ) {
    if (txn) {
      await txn.update(
        InAppNotificationEntity,
        { userId, notificationId, readAt: IsNull() },
        { readAt: new Date() },
      );

      return;
    }

    await this.repo.update(
      { userId, notificationId, readAt: IsNull() },
      { readAt: new Date() },
    );
  }

  async markAllRead(userId: string, txn: EntityManager | null) {
    if (txn) {
      await txn.update(
        InAppNotificationEntity,
        { userId, readAt: IsNull() },
        { readAt: new Date() },
      );

      return;
    }

    await this.repo.update(
      { userId, readAt: IsNull() },
      { readAt: new Date() },
    );
  }
}

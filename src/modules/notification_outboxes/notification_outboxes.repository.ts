import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { NotificationOutboxEntity } from '../../entities/notification_outboxes.entity.js';
import { EntityManager, Repository } from 'typeorm';
import {
  CreateNotificationOutboxDto,
  NotificationOutboxDto,
  UpdateNotificationOutboxDto,
} from './notification_outboxes.dto.js';
import { PaginationReqDto } from '../misc/dto.js';
import { ENotificationOutboxStatus } from '../../schemas/notification_outbox.schema.js';

@Injectable()
export class NotificationOutboxRepository {
  constructor(
    @InjectRepository(NotificationOutboxEntity)
    private readonly repo: Repository<NotificationOutboxEntity>,
  ) {}

  async create(
    record: CreateNotificationOutboxDto,
    txn: EntityManager | null,
  ): Promise<NotificationOutboxDto> {
    const data = this.repo.create(record);

    if (txn) return await txn.save(data);

    return await this.repo.save(data);
  }

  async update(
    id: string,
    record: UpdateNotificationOutboxDto,
    txn: EntityManager | null,
  ) {
    if (txn) {
      return await txn.update(NotificationOutboxEntity, { id }, record);
    }

    return await this.repo.update({ id }, record);
  }

  async fetchUnsent(
    params: PaginationReqDto,
  ): Promise<NotificationOutboxDto[]> {
    let page = params.page || 1;
    let size = params.size || 10;
    return await this.repo
      .createQueryBuilder('outbox')
      .select(['outbox.id', 'outbox.notificationId', 'outbox.channel'])
      .where('outbox.status IN (:...statuses)', {
        statuses: [
          ENotificationOutboxStatus.FAILED,
          ENotificationOutboxStatus.PENDING,
        ],
      })
      .andWhere("outbox.createdAt < NOW() - interval '2 minutes'")
      .andWhere('outbox.sentAt IS NULL')
      .andWhere('outbox.attempt <= 3')
      .take(size)
      .skip((page - 1) * size)
      .getMany();
  }

  async getById(id: string): Promise<NotificationOutboxDto | null> {
    return await this.repo.findOneBy({ id });
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { NotificationEntity } from '../../entities/notifications.entity.js';
import { EntityManager, Repository } from 'typeorm';
import { CreateNotificationDto, NotificationDto } from './notifications.dto.js';

@Injectable()
export class NotificationRepository {
  constructor(
    @InjectRepository(NotificationEntity)
    private readonly repo: Repository<NotificationEntity>,
  ) {}

  async create(
    record: CreateNotificationDto,
    txn: EntityManager | null,
  ): Promise<NotificationDto> {
    const data = this.repo.create(record);

    if (txn) {
      return await txn.save(data);
    }

    return await this.repo.save(data);
  }

  async findExistingNotification(
    idempotencyKey: string,
  ): Promise<NotificationDto | null> {
    return await this.repo.findOneBy({ idempotencyKey });
  }

  async getById(id: string): Promise<NotificationDto | null> {
    return await this.repo.findOneBy({ id });
  }
}

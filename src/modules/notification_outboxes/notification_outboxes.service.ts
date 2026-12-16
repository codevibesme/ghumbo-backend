import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationOutboxRepository } from './notification_outboxes.repository.js';
import {
  CreateNotificationOutboxDto,
  NotificationOutboxDto,
  UpdateNotificationOutboxDto,
} from './notification_outboxes.dto.js';
import { EntityManager } from 'typeorm';
import { PaginationReqDto } from '../misc/dto.js';

@Injectable()
export class NotificationOutboxService {
  constructor(private readonly repo: NotificationOutboxRepository) {}

  async create(
    record: CreateNotificationOutboxDto,
    txn: EntityManager | null,
  ): Promise<NotificationOutboxDto> {
    return await this.repo.create(record, txn);
  }

  async update(
    id: string,
    record: UpdateNotificationOutboxDto,
    txn: EntityManager | null,
  ) {
    return await this.repo.update(id, record, txn);
  }

  async fetchUnsent(
    params: PaginationReqDto,
  ): Promise<NotificationOutboxDto[]> {
    return await this.repo.fetchUnsent(params);
  }

  async getById(id: string): Promise<NotificationOutboxDto | null> {
    return await this.repo.getById(id);
  }

  async getByIdOrThrow(id: string): Promise<NotificationOutboxDto> {
    const data = await this.repo.getById(id);
    if (!data) throw new NotFoundException('Outbox not found');

    return data;
  }
}

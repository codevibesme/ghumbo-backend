import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  CreateInAppNotificationDto,
  InAppNotificationDto,
  InAppNotificationItemDto,
} from './in_app_notifications.dto.js';
import { PaginatedResponseDto, PaginationReqDto } from '../misc/dto.js';
import { buildInAppContent } from '../../utilities/in-app-notification.js';
import { InAppNotificationRepository } from './in_app_notifications.repository.js';

@Injectable()
export class InAppNotificationService {
  constructor(private readonly repo: InAppNotificationRepository) {}

  async create(
    record: CreateInAppNotificationDto,
    txn: EntityManager | null,
  ): Promise<InAppNotificationDto> {
    return await this.repo.create(record, txn);
  }

  async findForUser(
    userId: string,
    pageParams: PaginationReqDto,
  ): Promise<PaginatedResponseDto<InAppNotificationItemDto>> {
    const page = pageParams.page ?? 1;
    const size = pageParams.size ?? 20;
    const [rows, total] = await this.repo.findForUser(userId, page, size);
    const now = new Date();

    // Rows whose category no longer shows in the bell are skipped, not errors.
    const data = rows.flatMap((row) => {
      const content = buildInAppContent(row.notification.data, now);
      if (!content) return [];
      return [
        {
          id: row.notificationId,
          ...content,
          createdAt: row.createdAt,
          readAt: row.readAt,
        },
      ];
    });

    return {
      data,
      page,
      size,
      total,
      hasNext: page * size < total,
      hasPrev: page > 1 && total > 0,
    };
  }

  async countUnread(userId: string): Promise<number> {
    return await this.repo.countUnread(userId);
  }

  async markRead(
    userId: string,
    notificationId: string,
    txn: EntityManager | null,
  ) {
    return await this.repo.markRead(userId, notificationId, txn);
  }

  async markAllRead(userId: string, txn: EntityManager | null) {
    return await this.repo.markAllRead(userId, txn);
  }
}

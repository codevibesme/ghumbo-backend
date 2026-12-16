import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  NotificationPreferenceDto,
  UpdateNotificationPreferenceDto,
} from './notification_preferences.dto.js';
import { NotificationPreferenceRepository } from './notification_preferences.repository.js';

@Injectable()
export class NotificationPreferenceService {
  constructor(private readonly repo: NotificationPreferenceRepository) {}

  async createDefault(
    userId: string,
    txn: EntityManager | null,
  ): Promise<NotificationPreferenceDto> {
    return await this.repo.createDefault(userId, txn);
  }

  async update(
    userId: string,
    record: UpdateNotificationPreferenceDto,
    txn: EntityManager | null,
  ) {
    const current = await this.getOrCreateDefault(userId);
    const email = record.email ?? current.email;
    const whatsapp = record.whatsapp ?? current.whatsapp;

    if (!email && !whatsapp)
      throw new UnprocessableEntityException(
        'At least one channel (email or whatsapp) must be toggled on!',
      );

    const changes = Object.fromEntries(
      Object.entries(record).filter(([, value]) => value !== undefined),
    ) as UpdateNotificationPreferenceDto;
    if (!Object.keys(changes).length) return;

    return await this.repo.update(userId, changes, txn);
  }

  async getByUserId(userId: string): Promise<NotificationPreferenceDto | null> {
    return await this.repo.getByUserId(userId);
  }

  async getOrCreateDefault(userId: string): Promise<NotificationPreferenceDto> {
    return await this.repo.getOrCreateDefault(userId);
  }

  async getByUserEmail(
    email: string,
  ): Promise<NotificationPreferenceDto | null> {
    return await this.repo.getByUserEmail(email);
  }

  async getByUserPhone(
    phone: string,
  ): Promise<NotificationPreferenceDto | null> {
    return await this.repo.getByUserPhone(phone);
  }
}

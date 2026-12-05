import { Injectable } from '@nestjs/common';
import {
  NotificationPreferenceDto,
  UpdateNotificationPreferenceDto,
} from './notification_preferences.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { NotificationPreferenceEntity } from '../../entities/notification_preferences.entity.js';
import { EntityManager, Repository } from 'typeorm';

@Injectable()
export class NotificationPreferenceRepository {
  constructor(
    @InjectRepository(NotificationPreferenceEntity)
    private readonly repo: Repository<NotificationPreferenceEntity>,
  ) {}

  async createDefault(
    userId: string,
    txn: EntityManager | null,
  ): Promise<NotificationPreferenceDto> {
    const data = this.repo.create({
      userId,
      email: true,
      whatsapp: true,
      promotions: true,
    });

    if (txn) {
      return await txn.save(data);
    }

    return await this.repo.save(data);
  }

  async update(
    userId: string,
    record: UpdateNotificationPreferenceDto,
    txn: EntityManager | null,
  ) {
    if (txn) {
      return await txn.update(NotificationPreferenceEntity, { userId }, record);
    }

    return await this.repo.update({ userId }, record);
  }

  async getByUserId(userId: string): Promise<NotificationPreferenceDto | null> {
    return await this.repo.findOneBy({ userId });
  }

  async getOrCreateDefault(userId: string): Promise<NotificationPreferenceDto> {
    await this.repo
      .createQueryBuilder()
      .insert()
      .into(NotificationPreferenceEntity)
      .values(
        this.repo.create({
          userId,
          email: true,
          whatsapp: true,
          promotions: true,
        }),
      )
      .orIgnore()
      .execute();

    return await this.repo.findOneByOrFail({ userId });
  }

  async getByUserEmail(
    email: string,
  ): Promise<NotificationPreferenceDto | null> {
    return await this.repo
      .createQueryBuilder('preference')
      .leftJoin('preference.user', 'user')
      .where('user.email = :email', { email })
      .getOne();
  }

  async getByUserPhone(
    phone: string,
  ): Promise<NotificationPreferenceDto | null> {
    return await this.repo
      .createQueryBuilder('preference')
      .leftJoin('preference.user', 'user')
      .where('user.phone = :phone', { phone })
      .getOne();
  }
}

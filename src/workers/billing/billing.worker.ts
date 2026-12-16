import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { BillingService } from '../../modules/billings/billings.service.js';

@Injectable()
export class BillingWorker {
  private readonly logger = new Logger(BillingWorker.name);

  constructor(private readonly billingService: BillingService) {}

  @Cron(CronExpression.EVERY_30_SECONDS)
  async sweepStaleBookings(): Promise<void> {
    await this.billingService.sweepStaleBookings();
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async sweepOrphanRefunds(): Promise<void> {
    return await this.billingService.sweepOrphanRefunds();
  }
}

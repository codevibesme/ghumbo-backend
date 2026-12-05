import { Module } from '@nestjs/common';

import { SqsModule } from '@ssut/nestjs-sqs';
import { producers, consumers } from '../lib/queue/queue.config.js';
import { QueueService } from '../lib/queue/queue.service.js';
import { BillingWorker } from './billing/billing.worker.js';
import { NotificationModule } from '../modules/notifications/notifications.module.js';
import { BillingModule } from '../modules/billings/billings.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import dbConfig from '../configs/db.config.js';
import { SecurityWorker } from './security/security.worker.js';
import { BookingModule } from '../modules/bookings/bookings.module.js';
import { TransactionWorker } from './transaction/transaction.worker.js';
import { NotificationOutboxModule } from '../modules/notification_outboxes/notification_outboxes.module.js';
import { NotificationWorker } from './notification/notification.worker.js';
import { UserModule } from '../modules/users/users.module.js';
import { TripDepartureModule } from '../modules/trip_departures/trip_departures.module.js';
import { TripModule } from '../modules/trips/trips.module.js';

@Module({
  imports: [
    SqsModule.register({
      producers,
      consumers,
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      useFactory: () => dbConfig,
    }),
    UserModule,
    BookingModule,
    NotificationModule,
    NotificationOutboxModule,
    BillingModule,
    TripDepartureModule,
    TripModule,
  ],
  providers: [
    QueueService,
    BillingWorker,
    NotificationWorker,
    TransactionWorker,
    SecurityWorker,
  ],
})
export class WorkerModule {}

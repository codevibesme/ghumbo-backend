import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationOutboxAttempt1796203949524 implements MigrationInterface {
  name = 'NotificationOutboxAttempt1796203949524';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes"
            ADD "attempt" smallint NOT NULL DEFAULT '1'
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes" DROP COLUMN "attempt"
        `);
  }
}

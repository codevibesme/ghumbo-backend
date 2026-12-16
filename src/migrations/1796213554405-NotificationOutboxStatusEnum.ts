import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationOutboxStatusEnum1796213554405 implements MigrationInterface {
  name = 'NotificationOutboxStatusEnum1796213554405';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes" DROP COLUMN "status"
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."notification_outboxes_status_enum" AS ENUM('pending', 'success', 'failed', 'exempted')
        `);
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes"
            ADD "status" "public"."notification_outboxes_status_enum" NOT NULL DEFAULT 'pending'
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes" DROP COLUMN "status"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."notification_outboxes_status_enum"
        `);
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes"
            ADD "status" character varying NOT NULL DEFAULT 'pending'
        `);
  }
}

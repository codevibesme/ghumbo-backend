import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationOutbox1796203009198 implements MigrationInterface {
  name = 'NotificationOutbox1796203009198';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "notification_outboxes" (
                "id" character varying(26) NOT NULL,
                "status" character varying NOT NULL DEFAULT 'pending',
                "channel" character varying NOT NULL,
                "notification_id" character varying(26) NOT NULL,
                "sent_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "uq_notification_outboxes_notification_id_channel" UNIQUE ("notification_id", "channel"),
                CONSTRAINT "PK_3f356bff6c25a7aee9b197a7dc1" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_notification_outboxes_notification_id" ON "notification_outboxes" ("notification_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "notifications" DROP COLUMN "status"
        `);
    await queryRunner.query(`
            ALTER TABLE "notifications" DROP COLUMN "sent_at"
        `);
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes"
            ADD CONSTRAINT "fk_notification_outboxes_notification_id" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "notification_outboxes" DROP CONSTRAINT "fk_notification_outboxes_notification_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD "sent_at" TIMESTAMP WITH TIME ZONE
        `);
    await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD "status" character varying NOT NULL DEFAULT 'pending'
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_notification_outboxes_notification_id"
        `);
    await queryRunner.query(`
            DROP TABLE "notification_outboxes"
        `);
  }
}

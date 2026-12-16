import { MigrationInterface, QueryRunner } from 'typeorm';

// The bell reads in_app_notifications by user, newest first, and counts unread rows.
// Security notifications are never in-app now, so rows saved earlier are removed.
// One row per notification and user: the outbox retry can't add a second.
export class InAppNotificationIndexes1796300000000 implements MigrationInterface {
  name = 'InAppNotificationIndexes1796300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DELETE FROM "in_app_notifications" i
            USING "notifications" n
            WHERE n."id" = i."notification_id" AND n."category" = 'security'
        `);
    await queryRunner.query(`
            DELETE FROM "in_app_notifications" a
            USING "in_app_notifications" b
            WHERE a."notification_id" = b."notification_id"
              AND a."user_id" = b."user_id"
              AND a."id" > b."id"
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_in_app_notifications_notification_id_user_id"
            ON "in_app_notifications" ("notification_id", "user_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_in_app_notifications_user_id_created_at"
            ON "in_app_notifications" ("user_id", "created_at" DESC)
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "idx_in_app_notifications_user_id_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "uq_in_app_notifications_notification_id_user_id"`,
    );
  }
}

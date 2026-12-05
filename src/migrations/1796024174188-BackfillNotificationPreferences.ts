import { MigrationInterface, QueryRunner } from 'typeorm';
import { ulid } from 'ulid';

// Default preferences for users who signed up before notification_preferences existed.
export class BackfillNotificationPreferences1796024174188 implements MigrationInterface {
  name = 'BackfillNotificationPreferences1796024174188';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const users: { id: string }[] = await queryRunner.query(`
            SELECT u."id" FROM "users" u
            LEFT JOIN "notification_preferences" np ON np."user_id" = u."id"
            WHERE np."id" IS NULL
        `);

    for (const { id } of users) {
      await queryRunner.query(
        `
            INSERT INTO "notification_preferences" ("id", "user_id")
            VALUES ($1, $2)
            ON CONFLICT ("user_id") DO NOTHING
        `,
        [ulid(), id],
      );
    }
  }

  public async down(): Promise<void> {
    // Backfilled rows can't be told apart from real ones; leave them.
  }
}

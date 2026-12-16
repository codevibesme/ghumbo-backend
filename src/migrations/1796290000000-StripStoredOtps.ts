import { MigrationInterface, QueryRunner } from 'typeorm';

// Sign-in codes are no longer stored in notifications.data; remove the ones already saved.
export class StripStoredOtps1796290000000 implements MigrationInterface {
  name = 'StripStoredOtps1796290000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            UPDATE "notifications"
            SET "data" = "data" - 'otp'
            WHERE "data" ? 'otp'
        `);
  }

  public async down(): Promise<void> {
    // The codes are gone (and expired); nothing to restore.
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm';

// The trip pack and see-you-tomorrow emails name the departure's coordinator.
export class DepartureCoordinator1796310000000 implements MigrationInterface {
  name = 'DepartureCoordinator1796310000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "trip_departures"
            ADD "coordinator_name" character varying(100),
            ADD "coordinator_phone" character varying(20)
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "trip_departures"
            DROP COLUMN "coordinator_phone",
            DROP COLUMN "coordinator_name"
        `);
  }
}

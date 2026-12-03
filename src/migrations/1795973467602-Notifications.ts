import { MigrationInterface, QueryRunner } from 'typeorm';

export class Notifications1795973467602 implements MigrationInterface {
  name = 'Notifications1795973467602';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TYPE "public"."notifications_category_enum" AS ENUM(
                'promotion',
                'transaction',
                'security',
                'lifecycle'
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "notifications" (
                "id" character varying(26) NOT NULL,
                "idempotency_key" character varying(100),
                "status" character varying NOT NULL DEFAULT 'pending',
                "category" "public"."notifications_category_enum" NOT NULL,
                "channel_config" jsonb NOT NULL DEFAULT '[]',
                "data" jsonb NOT NULL DEFAULT '{}',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "sent_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "UQ_5af2abaf70226e88b27ae3b6391" UNIQUE ("idempotency_key"),
                CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "in_app_notifications" (
                "id" character varying(26) NOT NULL,
                "user_id" character varying(26) NOT NULL,
                "notification_id" character varying(26) NOT NULL,
                "read_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_f871e2a23724692bbb5b3b75c98" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "notification_preferences" (
                "id" character varying(26) NOT NULL,
                "user_id" character varying(26) NOT NULL,
                "email" boolean NOT NULL DEFAULT true,
                "whatsapp" boolean NOT NULL DEFAULT true,
                "promotion" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "REL_64c90edc7310c6be7c10c96f67" UNIQUE ("user_id"),
                CONSTRAINT "PK_e94e2b543f2f218ee68e4f4fad2" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_sessions"
            ADD "session_info" jsonb NOT NULL DEFAULT '{}'
        `);
    await queryRunner.query(`
            ALTER TABLE "in_app_notifications"
            ADD CONSTRAINT "fk_in_app_notifications_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "in_app_notifications"
            ADD CONSTRAINT "fk_in_app_notifications_user_notification_id" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "notification_preferences"
            ADD CONSTRAINT "fk_notifications_preferences_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "notification_preferences" DROP CONSTRAINT "fk_notifications_preferences_user_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "in_app_notifications" DROP CONSTRAINT "fk_in_app_notifications_user_notification_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "in_app_notifications" DROP CONSTRAINT "fk_in_app_notifications_user_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_sessions" DROP COLUMN "session_info"
        `);
    await queryRunner.query(`
            DROP TABLE "notification_preferences"
        `);
    await queryRunner.query(`
            DROP TABLE "in_app_notifications"
        `);
    await queryRunner.query(`
            DROP TABLE "notifications"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."notifications_category_enum"
        `);
  }
}

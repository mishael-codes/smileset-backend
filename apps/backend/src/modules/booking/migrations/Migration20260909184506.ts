import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260909184506 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "booking" ("id" text not null, "service_id" text not null, "full_name" text not null, "email" text not null, "phone" text not null, "address" text not null, "booking_date" text not null, "booking_time" text not null, "status" text not null default 'confirmed', "notes" text null, "payment_reference" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "booking_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_booking_deleted_at" ON "booking" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "booking" cascade;`);
  }

}

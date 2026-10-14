import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260911125443 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "booking" add column if not exists "service_name" text null, add column if not exists "addon_ids" jsonb null, add column if not exists "addon_names" jsonb null, add column if not exists "base_price" integer null, add column if not exists "addon_total" integer null, add column if not exists "quoted_at" timestamptz null, add column if not exists "payment_status" text not null default 'unpaid', add column if not exists "payment_method" text not null default 'offline', add column if not exists "payment_amount" integer null, add column if not exists "payment_currency" text null, add column if not exists "paid_at" timestamptz null, add column if not exists "customer_id" text null, add column if not exists "idempotency_key" text null, add column if not exists "payment_authorization_url" text null, add column if not exists "payment_access_code" text null;`);
    this.addSql(`alter table if exists "booking" alter column "status" set default 'pending_payment';`);
    this.addSql(`create unique index if not exists "IDX_booking_idempotency_key" on "booking" ("idempotency_key") where "idempotency_key" is not null and "deleted_at" is null;`);
    this.addSql(`create unique index if not exists "IDX_booking_payment_reference" on "booking" ("payment_reference") where "payment_reference" is not null and "deleted_at" is null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_booking_idempotency_key"; drop index if exists "IDX_booking_payment_reference";`);
    this.addSql(`alter table if exists "booking" drop column if exists "service_name", drop column if exists "addon_ids", drop column if exists "addon_names", drop column if exists "base_price", drop column if exists "addon_total", drop column if exists "quoted_at", drop column if exists "payment_status", drop column if exists "payment_method", drop column if exists "payment_amount", drop column if exists "payment_currency", drop column if exists "paid_at", drop column if exists "customer_id", drop column if exists "idempotency_key", drop column if exists "payment_authorization_url", drop column if exists "payment_access_code";`);
  }

}

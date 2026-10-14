import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261012160000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table if not exists "checkout_quote" ("id" text not null, "idempotency_key" text not null, "customer_id" text null, "items" jsonb not null, "subtotal" integer not null, "shipping" integer not null, "total" integer not null, "currency_code" text not null, "expires_at" timestamptz not null, "status" text not null default 'open', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "checkout_quote_pkey" primary key ("id"));`);
    this.addSql(`create unique index if not exists "IDX_checkout_quote_key" on "checkout_quote" ("idempotency_key") where "deleted_at" is null;`);
    this.addSql(`create table if not exists "store_order" ("id" text not null, "customer_id" text null, "idempotency_key" text not null, "email" text not null, "name" text not null, "phone" text not null, "address" text not null, "items" jsonb not null, "subtotal" integer not null, "shipping" integer not null, "total" integer not null, "currency_code" text not null, "status" text not null default 'pending_payment', "payment_status" text not null default 'unpaid', "payment_reference" text null, "payment_authorization_url" text null, "payment_access_code" text null, "paid_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "store_order_pkey" primary key ("id"));`);
    this.addSql(`create unique index if not exists "IDX_store_order_key" on "store_order" ("idempotency_key") where "deleted_at" is null;`);
    this.addSql(`create unique index if not exists "IDX_store_order_payment_reference" on "store_order" ("payment_reference") where "payment_reference" is not null and "deleted_at" is null;`);
    this.addSql(`create table if not exists "payment_event" ("id" text not null, "provider" text not null, "provider_event_id" text not null, "event_type" text not null, "payment_reference" text null, "order_id" text null, "booking_id" text null, "payload_hash" text not null, "payload" jsonb null, "processing_status" text not null default 'received', "processing_error" text null, "received_at" timestamptz not null, "processed_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "payment_event_pkey" primary key ("id"));`);
    this.addSql(`create unique index if not exists "IDX_payment_event_provider_id" on "payment_event" ("provider", "provider_event_id") where "deleted_at" is null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "payment_event" cascade; drop table if exists "store_order" cascade; drop table if exists "checkout_quote" cascade;`);
  }
}

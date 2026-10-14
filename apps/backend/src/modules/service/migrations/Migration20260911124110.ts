import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260911124110 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "service" drop constraint if exists "service_slug_unique";`);
    this.addSql(`create table if not exists "service" ("id" text not null, "slug" text not null, "title" text not null, "tagline" text null, "description" text null, "duration_minutes" integer not null, "image_url" text null, "currency_code" text not null default 'ngn', "base_price" integer not null, "is_active" boolean not null default true, "sort_order" integer not null default 0, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "service_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_service_slug_unique" ON "service" ("slug") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_service_deleted_at" ON "service" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "service_addon" ("id" text not null, "service_id" text not null, "name" text not null, "duration_minutes" integer not null, "price" integer not null, "currency_code" text not null default 'ngn', "is_active" boolean not null default true, "sort_order" integer not null default 0, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "service_addon_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_service_addon_deleted_at" ON "service_addon" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "service" cascade;`);

    this.addSql(`drop table if exists "service_addon" cascade;`);
  }

}

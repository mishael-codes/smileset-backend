import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261014230000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      create table if not exists "admin_audit_log" (
        "id" text not null,
        "actor_id" text not null,
        "action" text not null,
        "resource_type" text not null,
        "resource_id" text not null,
        "before" jsonb null,
        "after" jsonb null,
        "request_id" text null,
        "created_at" timestamptz not null default now(),
        constraint "admin_audit_log_pkey" primary key ("id")
      );
    `);
    this.addSql(`create index if not exists "IDX_admin_audit_resource" on "admin_audit_log" ("resource_type", "resource_id");`);
    this.addSql(`create index if not exists "IDX_admin_audit_actor_created" on "admin_audit_log" ("actor_id", "created_at");`);
  }

  async down(): Promise<void> {
    this.addSql(`drop table if exists "admin_audit_log";`);
  }
}

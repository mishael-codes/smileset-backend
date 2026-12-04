import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261204002648 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "booking" add column if not exists "customer_id" text null;`,
    );
  }

  override async down(): Promise<void> {
    // Keep the column: it may have existed before this schema-repair migration.
  }
}

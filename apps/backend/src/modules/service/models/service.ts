import { model } from "@medusajs/framework/utils";

const Service = model.define("service", {
  id: model.id().primaryKey(),
  slug: model.text().unique(),
  title: model.text(),
  tagline: model.text().nullable(),
  description: model.text().nullable(),
  duration_minutes: model.number(),
  image_url: model.text().nullable(),
  currency_code: model.text().default("ngn"),
  base_price: model.number(),
  is_active: model.boolean().default(true),
  sort_order: model.number().default(0),
  metadata: model.json().nullable(),
});

export default Service;

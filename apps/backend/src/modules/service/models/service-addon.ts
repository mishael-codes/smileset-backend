import { model } from "@medusajs/framework/utils";

const ServiceAddon = model.define("service_addon", {
  id: model.id().primaryKey(),
  service_id: model.text(),
  name: model.text(),
  duration_minutes: model.number(),
  price: model.number(),
  currency_code: model.text().default("ngn"),
  is_active: model.boolean().default(true),
  sort_order: model.number().default(0),
  metadata: model.json().nullable(),
});

export default ServiceAddon;

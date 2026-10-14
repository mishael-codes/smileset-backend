import { model } from "@medusajs/framework/utils";

const StoreOrder = model.define("store_order", {
  id: model.id().primaryKey(),
  customer_id: model.text().nullable(),
  idempotency_key: model.text().unique(),
  email: model.text(),
  name: model.text(),
  phone: model.text(),
  address: model.text(),
  items: model.json(),
  subtotal: model.number(),
  shipping: model.number(),
  total: model.number(),
  currency_code: model.text(),
  status: model.text().default("pending_payment"),
  payment_status: model.text().default("unpaid"),
  payment_reference: model.text().nullable(),
  payment_authorization_url: model.text().nullable(),
  payment_access_code: model.text().nullable(),
  paid_at: model.dateTime().nullable(),
});

export default StoreOrder;

import { model } from "@medusajs/framework/utils";

const CheckoutQuote = model.define("checkout_quote", {
  id: model.id().primaryKey(),
  idempotency_key: model.text().unique(),
  customer_id: model.text().nullable(),
  items: model.json(),
  subtotal: model.number(),
  shipping: model.number(),
  total: model.number(),
  currency_code: model.text(),
  expires_at: model.dateTime(),
  status: model.text().default("open"),
});

export default CheckoutQuote;

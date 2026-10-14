import { model } from "@medusajs/framework/utils";

const Booking = model.define("booking", {
  id: model.id().primaryKey(),
  service_id: model.text(),
  customer_id: model.text().nullable(),
  idempotency_key: model.text().nullable(),
  service_name: model.text().nullable(),
  addon_ids: model.json().nullable(),
  addon_names: model.json().nullable(),
  base_price: model.number().nullable(),
  addon_total: model.number().nullable(),
  quoted_at: model.dateTime().nullable(),
  full_name: model.text(),
  email: model.text(),
  phone: model.text(),
  address: model.text(),
  booking_date: model.text(),
  booking_time: model.text(),
  status: model.text().default("pending_payment"),
  notes: model.text().nullable(),
  payment_status: model.text().default("unpaid"),
  payment_method: model.text().default("offline"),
  payment_amount: model.number().nullable(),
  payment_currency: model.text().nullable(),
  payment_reference: model.text().nullable(),
  payment_authorization_url: model.text().nullable(),
  payment_access_code: model.text().nullable(),
  paid_at: model.dateTime().nullable(),
});

export default Booking;

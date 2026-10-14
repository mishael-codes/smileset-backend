import { model } from "@medusajs/framework/utils";

const PaymentEvent = model.define("payment_event", {
  id: model.id().primaryKey(),
  provider: model.text(),
  provider_event_id: model.text(),
  event_type: model.text(),
  payment_reference: model.text().nullable(),
  order_id: model.text().nullable(),
  booking_id: model.text().nullable(),
  payload_hash: model.text(),
  payload: model.json().nullable(),
  processing_status: model.text().default("received"),
  processing_error: model.text().nullable(),
  received_at: model.dateTime(),
  processed_at: model.dateTime().nullable(),
});

export default PaymentEvent;

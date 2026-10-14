import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { BOOKING_MODULE } from "../../../../modules/booking";
import { COMMERCE_MODULE } from "../../../../modules/commerce";

type PaystackEvent = {
  event: string;
  data?: {
    id?: string | number;
    reference?: string;
    status?: string;
  };
};

type Booking = {
  id: string;
  payment_status?: string;
  status?: string;
};

type BookingService = {
  listBookings: (filters: { payment_reference: string }) => Promise<Booking[]>;
  updateBookings: (data: Record<string, unknown>) => Promise<Booking>;
};

function validSignature(rawBody: string, signature: string, secretKey: string) {
  const expected = createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected);
  const signatureBuffer = Buffer.from(signature);

  return (
    expectedBuffer.length === signatureBuffer.length &&
    timingSafeEqual(expectedBuffer, signatureBuffer)
  );
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const signature = req.headers["x-paystack-signature"] as string | undefined;
  const rawBody = (req as MedusaRequest & { rawBody?: string }).rawBody;

  if (
    !secretKey ||
    !signature ||
    !rawBody ||
    !validSignature(rawBody, signature, secretKey)
  ) {
    res.sendStatus(401);
    return;
  }

  const event = req.body as PaystackEvent;
  const reference = event.data?.reference;

  if (!reference) {
    res.sendStatus(200);
    return;
  }

  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    listPaymentEvents: (filters: { provider: string; provider_event_id: string }) => Promise<any[]>;
    createPaymentEvents: (data: Record<string, unknown>) => Promise<any>;
    updatePaymentEvents: (data: Record<string, unknown>) => Promise<any>;
    listStoreOrders: (filters: { payment_reference: string }) => Promise<Booking[]>;
    updateStoreOrders: (data: Record<string, unknown>) => Promise<any>;
  };
  const providerEventId = String(event.data?.id || createHash("sha256").update(rawBody).digest("hex"));
  if ((await commerce.listPaymentEvents({ provider: "paystack", provider_event_id: providerEventId }))[0]) {
    res.sendStatus(200);
    return;
  }
  const paymentEvent = await commerce.createPaymentEvents({
    provider: "paystack",
    provider_event_id: providerEventId,
    event_type: event.event,
    payment_reference: reference,
    payload_hash: createHash("sha256").update(rawBody).digest("hex"),
    payload: event,
    received_at: new Date(),
  });

  const bookingService = req.scope.resolve(BOOKING_MODULE) as BookingService;
  const [booking] = await bookingService.listBookings({
    payment_reference: reference,
  });

  if (
    booking &&
    event.event === "charge.success" &&
    booking.payment_status !== "paid"
  ) {
    await bookingService.updateBookings({
      id: booking.id,
      payment_status: "paid",
      payment_method: "paystack",
      paid_at: new Date(),
      status: "confirmed",
    });
  }

  if (
    booking &&
    event.event === "charge.failed" &&
    booking.payment_status !== "paid"
  ) {
    await bookingService.updateBookings({
      id: booking.id,
      payment_status: "failed",
      payment_method: "paystack",
      status: "payment_failed",
    });
  }

  const [order] = await commerce.listStoreOrders({ payment_reference: reference });
  if (order && event.event === "charge.success") {
    await commerce.updateStoreOrders({
      id: order.id,
      payment_status: "paid",
      status: "paid",
      paid_at: new Date(),
    });
  } else if (order && event.event === "charge.failed") {
    await commerce.updateStoreOrders({
      id: order.id,
      payment_status: "failed",
      status: "payment_failed",
    });
  }

  await commerce.updatePaymentEvents({
    id: paymentEvent.id,
    processing_status: "processed",
    processed_at: new Date(),
  });

  res.sendStatus(200);
}

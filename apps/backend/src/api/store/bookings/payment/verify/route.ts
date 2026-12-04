import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { BOOKING_MODULE } from "../../../../../modules/booking";
import {
  arePaystackCurrenciesEqual,
  isBookingPaystackAmountValid,
} from "../../../../../lib/paystack";

type Booking = {
  id: string;
  payment_status?: string | null;
  payment_amount?: number | null;
  payment_currency?: string | null;
  payment_reference?: string | null;
  status?: string;
};

type BookingService = {
  retrieveBooking: (id: string) => Promise<Booking>;
  updateBookings: (data: Record<string, unknown>) => Promise<Booking>;
};

type PaystackVerifyResponse = {
  status: boolean;
  message: string;
  data?: {
    status: string;
    amount: number;
    currency: string;
    reference: string;
    metadata?: { booking_id?: string };
  };
};

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { booking_id: bookingId, reference } = req.body as {
    booking_id?: string;
    reference?: string;
  };
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const currency = process.env.PAYSTACK_CURRENCY || "NGN";

  if (!bookingId || !reference || !secretKey) {
    res
      .status(400)
      .json({
        message:
          "booking_id, reference, and Paystack configuration are required",
      });
    return;
  }

  const bookingService = req.scope.resolve(BOOKING_MODULE) as BookingService;
  const booking = await bookingService.retrieveBooking(bookingId);
  if (booking.payment_status === "paid") {
    res.json({ booking });
    return;
  }
  if (booking.payment_reference !== reference) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Payment reference does not belong to this booking",
    );
  }
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
    },
  );
  const result = (await response.json()) as PaystackVerifyResponse;
  const payment = result.data;
  if (
    !response.ok ||
    !result.status ||
    !payment ||
    payment.status !== "success" ||
    payment.reference !== reference ||
    payment.reference !== booking.payment_reference ||
    !isBookingPaystackAmountValid(booking.payment_amount ?? 0, payment.amount) ||
    !arePaystackCurrenciesEqual(
      payment.currency,
      booking.payment_currency || currency,
    ) ||
    payment.metadata?.booking_id !== booking.id
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Paystack payment could not be verified",
    );
  }

  const updatedBooking = await bookingService.updateBookings({
    id: booking.id,
    payment_status: "paid",
    payment_method: "paystack",
    payment_reference: reference,
    paid_at: new Date(),
    status: "confirmed",
  });

  res.json({ booking: updatedBooking });
}

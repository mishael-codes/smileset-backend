import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { BOOKING_MODULE } from "../../../../modules/booking";

type Booking = {
  id: string;
  email?: string;
  payment_amount?: number | null;
  payment_currency?: string | null;
  payment_method?: string;
  payment_status?: string;
  payment_reference?: string | null;
  payment_authorization_url?: string | null;
  payment_access_code?: string | null;
  status?: string;
};

export function isPaystackEligibleBooking(booking: Partial<Booking>) {
  if (booking.payment_method === "offline" || booking.payment_status === "offline") {
    return false;
  }

  if (!booking.payment_status) {
    return false;
  }

  return (
    booking.payment_status !== "paid" &&
    booking.payment_status !== "failed"
  );
}

export function shouldReusePendingPaystackPayment(booking: Partial<Booking>) {
  return (
    booking.payment_status === "pending" &&
    Boolean(booking.payment_reference) &&
    Boolean(booking.payment_authorization_url)
  );
}

type BookingService = {
  retrieveBooking: (id: string) => Promise<Booking>;
  updateBookings: (data: Record<string, unknown>) => Promise<Booking>;
};

type PaystackResponse = {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
};

function getPaystackConfig() {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const currency = process.env.PAYSTACK_CURRENCY || "NGN";
  const callbackUrl = process.env.PAYSTACK_CALLBACK_URL;

  if (!secretKey || !callbackUrl) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Paystack is not configured",
    );
  }

  return { secretKey, currency, callbackUrl };
}

async function paystackRequest<T>(
  path: string,
  options: RequestInit,
  secretKey: string,
) {
  const response = await fetch(`https://api.paystack.co${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const result = (await response.json()) as T;

  if (!response.ok) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Paystack request failed",
    );
  }

  return result;
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { booking_id: bookingId } = req.body as { booking_id?: string };

  if (!bookingId) {
    res.status(400).json({ message: "booking_id is required" });
    return;
  }

  const { secretKey, currency, callbackUrl } = getPaystackConfig();
  const bookingService = req.scope.resolve(BOOKING_MODULE) as BookingService;
  const booking = await bookingService.retrieveBooking(bookingId);

  if (!isPaystackEligibleBooking(booking)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Booking is not eligible for Paystack payment",
    );
  }
  if (booking.status === "cancelled" || booking.status === "completed") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Booking is not eligible for payment",
    );
  }
  if (shouldReusePendingPaystackPayment(booking)) {
    res.json({
      authorization_url: booking.payment_authorization_url,
      access_code: booking.payment_access_code || "",
      reference: booking.payment_reference,
    });
    return;
  }

  if (!booking.payment_amount || booking.payment_amount <= 0) {
    res
      .status(400)
      .json({ message: "Booking payment amount is not configured" });
    return;
  }

  const result = await paystackRequest<PaystackResponse>(
    "/transaction/initialize",
    {
      method: "POST",
      body: JSON.stringify({
        email: booking.email,
        amount: booking.payment_amount,
        currency: booking.payment_currency || currency,
        callback_url: callbackUrl,
        metadata: { booking_id: booking.id },
      }),
    },
    secretKey,
  );

  if (!result.status || !result.data) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, result.message);
  }

  await bookingService.updateBookings({
    id: booking.id,
    payment_method: "paystack",
    payment_status: "pending",
    payment_reference: result.data.reference,
    payment_authorization_url: result.data.authorization_url,
    payment_access_code: result.data.access_code,
    payment_currency: booking.payment_currency || currency,
  });

  res.json(result.data);
}

import {
  AuthenticatedMedusaRequest,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";

import { BOOKING_MODULE } from "../../../modules/booking";
import { SERVICE_MODULE } from "../../../modules/service";

const BOOKING_WINDOW_MINUTES = 120;

type BookingInput = {
  service_id?: string;
  addon_ids?: string[];
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  booking_date?: string;
  booking_time?: string;
  notes?: string;
  payment_method?: "paystack" | "offline";
};

type BookingRow = {
  id?: string;
  customer_id?: string | null;
  idempotency_key?: string | null;
  status?: string;
  service_id?: string;
  service_name?: string | null;
  booking_time?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  booking_date?: string;
  payment_status?: string;
  payment_method?: string;
  payment_amount?: number | null;
  payment_currency?: string | null;
  paid_at?: Date | null;
  notes?: string | null;
  created_at?: Date;
};

function minutesFromTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);

  return hours * 60 + minutes;
}

export function validateBookingInput(input: BookingInput) {
  const email = input.email?.trim();
  const date = input.booking_date?.trim();
  const time = input.booking_time?.trim();
  const requiredFields = [
    input.service_id,
    input.full_name,
    email,
    input.phone,
    input.address,
    date,
    time,
  ];

  if (!requiredFields.every((field) => Boolean(field))) {
    return false;
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email!)) {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date!)) {
    return false;
  }

  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time!)) {
    return false;
  }

  return (
    input.full_name!.trim().length <= 160 &&
    input.phone!.trim().length <= 40 &&
    input.address!.trim().length <= 500 &&
    (input.notes?.trim().length ?? 0) <= 2000 &&
    new Date(`${date}T${time}:00Z`).getTime() >= Date.now() - 86_400_000
  );
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const bookingService = req.scope.resolve(BOOKING_MODULE) as {
    listBookings: (filters: {
      booking_date?: string;
      customer_id?: string;
      idempotency_key?: string;
    }) => Promise<BookingRow[]>;
  };
  const bookings = await bookingService.listBookings({
    customer_id: req.auth_context.actor_id,
  });
  res.json({
    bookings: bookings.map((booking) => ({
      id: booking.id,
      service_id: booking.service_id,
      service_name: booking.service_name,
      booking_date: booking.booking_date,
      booking_time: booking.booking_time,
      status: booking.status,
      payment_status: booking.payment_status,
      payment_method: booking.payment_method,
      payment_amount: booking.payment_amount,
      payment_currency: booking.payment_currency,
      paid_at: booking.paid_at,
      notes: booking.notes,
    })),
  });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = req.body as BookingInput;
  const idempotencyKey = req.headers["idempotency-key"];
  const normalizedIdempotencyKey = Array.isArray(idempotencyKey)
    ? idempotencyKey[0]
    : idempotencyKey;

  if (!normalizedIdempotencyKey || normalizedIdempotencyKey.length > 128) {
    res.status(400).json({ message: "A valid Idempotency-Key header is required" });
    return;
  }

  if (!validateBookingInput(input)) {
    res.status(400).json({ message: "Invalid booking fields" });
    return;
  }

  const bookingService = req.scope.resolve(BOOKING_MODULE) as {
    listBookings: (filters: {
      booking_date?: string;
      idempotency_key?: string;
    }) => Promise<BookingRow[]>;
    createBookings: (data: Record<string, unknown>) => Promise<BookingRow>;
  };
  const existingBookings = await bookingService.listBookings({
    idempotency_key: normalizedIdempotencyKey,
  });
  if (existingBookings[0]) {
    res.status(200).json({ booking: existingBookings[0], reused: true });
    return;
  }
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as {
    calculateQuote: (serviceId: string, addonIds?: string[]) => Promise<{
      service: { title: string; base_price: number };
      addons: Array<{ name: string; price: number }>;
      amount: number;
      currency_code: string;
    }>;
  };
  let quote;
  try {
    quote = await serviceModule.calculateQuote(input.service_id!, input.addon_ids || []);
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : "Invalid service selection" });
    return;
  }
  const bookings = await bookingService.listBookings({
    booking_date: input.booking_date!,
  });
  const requestedTime = minutesFromTime(input.booking_time!);
  const hasConflict = bookings.some((booking) => {
    if (
      booking.status !== "confirmed" ||
      booking.service_id !== input.service_id ||
      !booking.booking_time
    ) {
      return false;
    }

    return (
      Math.abs(minutesFromTime(booking.booking_time) - requestedTime) <
      BOOKING_WINDOW_MINUTES
    );
  });

  if (hasConflict) {
    res.status(409).json({ message: "This time is no longer available" });
    return;
  }

  const authContext = (req as MedusaRequest & {
    auth_context?: { actor_id?: string };
  }).auth_context;
  const booking = await bookingService.createBookings({
    service_name: quote.service.title,
    service_id: input.service_id,
    addon_ids: [...new Set(input.addon_ids || [])],
    addon_names: quote.addons.map((addon) => addon.name),
    base_price: quote.service.base_price,
    addon_total: quote.amount - quote.service.base_price,
    payment_amount: quote.amount,
    payment_currency: quote.currency_code,
    payment_method: input.payment_method || "paystack",
    payment_status: "unpaid",
    status: "pending_payment",
    customer_id: authContext?.actor_id || null,
    idempotency_key: normalizedIdempotencyKey,
    full_name: input.full_name!.trim(),
    email: input.email!.trim().toLowerCase(),
    phone: input.phone!.trim(),
    address: input.address!.trim(),
    booking_date: input.booking_date,
    booking_time: input.booking_time,
    notes: input.notes?.trim() || null,
    quoted_at: new Date(),
  });
  res.status(201).json({ booking });
}

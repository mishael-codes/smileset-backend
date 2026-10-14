import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { BOOKING_MODULE } from "../../../../modules/booking";
import { COMMERCE_MODULE } from "../../../../modules/commerce";

const BOOKING_STATUSES = new Set([
  "pending_payment",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "rescheduled",
  "no_show",
  "payment_failed",
]);
const PAYMENT_STATUSES = new Set(["unpaid", "pending", "paid", "failed"]);

type BookingUpdate = {
  status?: string;
  payment_status?: string;
  payment_method?: "paystack" | "offline";
  payment_reference?: string | null;
  notes?: string | null;
};

type BookingService = {
  retrieveBooking: (id: string) => Promise<Record<string, unknown>>;
  updateBookings: (
    data: Record<string, unknown>,
  ) => Promise<Record<string, unknown>>;
};

function badRequest(message: string): never {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message);
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  requireAdmin(req);
  const bookingService = req.scope.resolve(BOOKING_MODULE) as BookingService;
  const booking = await bookingService.retrieveBooking(req.params.id);

  res.json({ booking });
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const actorId = requireAdmin(req);
  const input = req.body as BookingUpdate;
  const update: Record<string, unknown> = { id: req.params.id };

  if (input.status !== undefined) {
    if (!BOOKING_STATUSES.has(input.status)) {
      badRequest("status must be confirmed, completed, or cancelled");
    }

    update.status = input.status;
  }

  if (input.payment_status !== undefined) {
    if (!PAYMENT_STATUSES.has(input.payment_status)) {
      badRequest("Invalid payment status");
    }

    if (input.payment_status === "paid" && input.payment_method !== "offline") {
      badRequest("Only offline payments can be marked paid from the admin");
    }

    update.payment_status = input.payment_status;

    if (input.payment_status === "paid") {
      update.paid_at = new Date();
    }
  }

  if (input.payment_method !== undefined) {
    if (input.payment_method !== "offline") {
      badRequest("Only offline payment updates are supported from the admin");
    }

    update.payment_method = input.payment_method;
  }

  if (input.payment_reference !== undefined) {
    update.payment_reference = input.payment_reference;
  }

  if (input.notes !== undefined) {
    if (input.notes !== null && input.notes.length > 2000) {
      badRequest("notes must be 2000 characters or fewer");
    }
    update.notes = input.notes;
  }

  if (Object.keys(update).length === 1) {
    badRequest("At least one booking field is required");
  }

  const bookingService = req.scope.resolve(BOOKING_MODULE) as BookingService;
  const before = await bookingService.retrieveBooking(req.params.id);
  const booking = await bookingService.updateBookings(update);
  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    createAdminAuditLogs: (data: Record<string, unknown>) => Promise<unknown>;
  };
  await commerce.createAdminAuditLogs({
    actor_id: actorId,
    action: "booking.updated",
    resource_type: "booking",
    resource_id: req.params.id,
    before: summarizeBooking(before),
    after: summarizeBooking(booking),
    request_id: requestId(req),
  });

  res.json({ booking });
}

function requireAdmin(req: MedusaRequest) {
  const actorId = (req as MedusaRequest & { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  if (!actorId) {
    throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Admin authentication is required");
  }
  return actorId;
}

function requestId(req: MedusaRequest) {
  const value = req.headers["x-request-id"];
  return Array.isArray(value) ? value[0] : value || null;
}

function summarizeBooking(booking: Record<string, unknown>) {
  return {
    id: booking.id,
    status: booking.status,
    payment_status: booking.payment_status,
    payment_method: booking.payment_method,
    payment_reference: booking.payment_reference,
    booking_date: booking.booking_date,
    booking_time: booking.booking_time,
  };
}

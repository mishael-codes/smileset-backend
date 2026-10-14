import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { MedusaError } from "@medusajs/framework/utils";

import { BOOKING_MODULE } from "../../../modules/booking";
import { COMMERCE_MODULE } from "../../../modules/commerce";

function requireAdmin(req: MedusaRequest) {
  const actorId = (req as MedusaRequest & { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  if (!actorId) {
    throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Admin authentication is required");
  }
  return actorId;
}

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

type BookingFilters = Record<string, unknown>;

type BookingService = {
  listAndCountBookings: (
    filters: BookingFilters,
    config: {
      skip: number;
      take: number;
      order: Record<string, "ASC" | "DESC">;
    },
  ) => Promise<[unknown[], number]>;
};

function numberQuery(value: unknown, fallback: number) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  requireAdmin(req);
  const query = req.query as Record<string, string | undefined>;
  const limit = Math.min(numberQuery(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const offset = numberQuery(query.offset, 0);
  const filters: BookingFilters = {};

  if (query.status) {
    filters.status = query.status;
  }

  if (query.service_id) {
    filters.service_id = query.service_id;
  }

  if (query.payment_status) {
    filters.payment_status = query.payment_status;
  }

  if (query.date) {
    filters.booking_date = query.date;
  } else if (query.date_from || query.date_to) {
    filters.booking_date = {
      ...(query.date_from ? { $gte: query.date_from } : {}),
      ...(query.date_to ? { $lte: query.date_to } : {}),
    };
  }

  const bookingService = req.scope.resolve(BOOKING_MODULE) as BookingService;
  const [bookings, count] = await bookingService.listAndCountBookings(filters, {
    skip: offset,
    take: limit,
    order: {
      booking_date: "DESC",
      booking_time: "DESC",
    },
  });

  res.json({ bookings, count, limit, offset });
}

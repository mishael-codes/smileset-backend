import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { COMMERCE_MODULE } from "../../../modules/commerce";

const MAX_LIMIT = 100;

type CommerceService = {
  listAndCountStoreOrders: (
    filters: Record<string, unknown>,
    config: Record<string, unknown>,
  ) => Promise<[unknown[], number]>;
};

function requireAdmin(req: MedusaRequest) {
  const actorId = (req as MedusaRequest & { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  if (!actorId) throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Admin authentication is required");
}

function integer(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  requireAdmin(req);
  const query = req.query as Record<string, string | undefined>;
  const limit = Math.min(integer(query.limit, 25), MAX_LIMIT);
  const offset = integer(query.offset, 0);
  const filters: Record<string, unknown> = {};

  if (query.status) filters.status = query.status;
  if (query.payment_status) filters.payment_status = query.payment_status;
  if (query.email) filters.email = query.email.trim().toLowerCase();
  if (query.payment_reference) filters.payment_reference = query.payment_reference;

  const commerce = req.scope.resolve(COMMERCE_MODULE) as CommerceService;
  const [orders, count] = await commerce.listAndCountStoreOrders(filters, {
    skip: offset,
    take: limit,
    order: { created_at: "DESC" },
  });
  res.json({ orders, count, limit, offset });
}

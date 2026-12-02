import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { COMMERCE_MODULE } from "../../../../modules/commerce";

const ORDER_STATUSES = new Set([
  "pending_payment",
  "paid",
  "processing",
  "fulfilled",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "payment_failed",
]);

type CommerceService = {
  retrieveStoreOrder: (id: string) => Promise<Record<string, unknown>>;
  updateStoreOrders: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  createAdminAuditLogs: (data: Record<string, unknown>) => Promise<unknown>;
};

function requireAdmin(req: MedusaRequest) {
  const actorId = (req as MedusaRequest & { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  if (!actorId) throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Admin authentication is required");
  return actorId;
}

function requestId(req: MedusaRequest) {
  const value = req.headers["x-request-id"];
  return Array.isArray(value) ? value[0] : value || null;
}

function summary(order: Record<string, unknown>) {
  return {
    id: order.id,
    status: order.status,
    payment_status: order.payment_status,
    payment_reference: order.payment_reference,
    total: order.total,
    currency_code: order.currency_code,
  };
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  requireAdmin(req);
  const commerce = req.scope.resolve(COMMERCE_MODULE) as CommerceService;
  res.json({ order: await commerce.retrieveStoreOrder(req.params.id) });
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const actorId = requireAdmin(req);
  const input = req.body as { status?: string; payment_status?: string };
  if (input.status !== undefined && !ORDER_STATUSES.has(input.status)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid order status");
  }
  if (input.payment_status !== undefined && input.payment_status !== "failed") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Admin may only record a failed payment; successful payment state requires Paystack verification",
    );
  }
  if (input.status === undefined && input.payment_status === undefined) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "At least one order field is required");
  }

  const commerce = req.scope.resolve(COMMERCE_MODULE) as CommerceService;
  const before = await commerce.retrieveStoreOrder(req.params.id);
  const update: Record<string, unknown> = { id: req.params.id };
  if (input.status !== undefined) update.status = input.status;
  if (input.payment_status !== undefined) update.payment_status = input.payment_status;
  const order = await commerce.updateStoreOrders(update);
  await commerce.createAdminAuditLogs({
    actor_id: actorId,
    action: "order.updated",
    resource_type: "store_order",
    resource_id: req.params.id,
    before: summary(before),
    after: summary(order),
    request_id: requestId(req),
  });
  res.json({ order });
}

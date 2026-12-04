import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";

import { COMMERCE_MODULE } from "../../../../modules/commerce";

type StoreOrderSummary = {
  id: string;
  status: string;
  payment_status: string;
  total: number;
  currency_code: string;
  created_at: Date;
  paid_at: Date | null;
  items: unknown;
};

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    listStoreOrders: (
      filters: { customer_id: string },
      options: { take: number; order: { created_at: "DESC" } },
    ) => Promise<StoreOrderSummary[]>;
  };
  const orders = await commerce.listStoreOrders(
    { customer_id: req.auth_context.actor_id },
    { take: 50, order: { created_at: "DESC" } },
  );
  res.json({
    orders: orders.map((order) => ({
      id: order.id,
      status: order.status,
      payment_status: order.payment_status,
      total: order.total,
      currency_code: order.currency_code,
      created_at: order.created_at.toISOString(),
      paid_at: order.paid_at?.toISOString() || null,
      items: Array.isArray(order.items) ? order.items : [],
    })),
  });
}

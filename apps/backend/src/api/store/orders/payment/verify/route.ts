import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { COMMERCE_MODULE } from "../../../../../modules/commerce";
import { toPaystackAmount } from "../../../../../lib/paystack";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { order_id: orderId, reference } = req.body as { order_id?: string; reference?: string };
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!orderId || !reference || !secretKey) {
    res.status(400).json({ message: "order_id, reference, and payment configuration are required" });
    return;
  }
  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    retrieveStoreOrder: (id: string) => Promise<any>;
    updateStoreOrders: (data: Record<string, unknown>) => Promise<any>;
  };
  const order = await commerce.retrieveStoreOrder(orderId);
  if (order.payment_status === "paid") {
    res.json({
      order: {
        id: order.id,
        status: order.status,
        payment_status: order.payment_status,
      },
    });
    return;
  }
  if (order.payment_reference !== reference) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Payment reference does not belong to this order");
  }
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  const result = (await response.json()) as {
    status: boolean;
    data?: { status: string; amount: number; currency: string; reference: string; metadata?: { order_id?: string } };
  };
  const payment = result.data;
  const expectedAmount = toPaystackAmount(order.total);
  if (!response.ok || !result.status || !payment || payment.status !== "success" ||
      payment.reference !== reference || payment.amount !== expectedAmount ||
      payment.currency.toLowerCase() !== order.currency_code.toLowerCase() ||
      payment.metadata?.order_id !== order.id) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Paystack payment could not be verified");
  }
  const updated = await commerce.updateStoreOrders({
    id: order.id,
    payment_status: "paid",
    status: "paid",
    paid_at: new Date(),
  });
  res.json({
    order: {
      id: updated.id,
      status: updated.status,
      payment_status: updated.payment_status,
    },
  });
}

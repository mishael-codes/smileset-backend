import {
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { MedusaError } from "@medusajs/framework/utils";

import { COMMERCE_MODULE } from "../../../modules/commerce";
import { getPaystackConfig, toPaystackAmount } from "../../../lib/paystack";

type PaystackResponse = {
  status: boolean;
  message: string;
  data?: { authorization_url: string; access_code: string; reference: string };
};

async function initializePaystack(email: string, amountInNaira: number, currency: string, orderId: string) {
  const { secretKey, callbackUrl } = getPaystackConfig();
  if (currency.toLowerCase() !== "ngn") {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Unsupported payment currency");
  }
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      amount: toPaystackAmount(amountInNaira),
      currency: currency.toUpperCase(),
      callback_url: callbackUrl,
      metadata: { order_id: orderId },
    }),
  });
  const result = (await response.json()) as PaystackResponse;
  if (!response.ok || !result.status || !result.data) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Paystack payment initialization failed");
  }
  return result.data;
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = req.body as {
    quote_id?: string;
    email?: string;
    name?: string;
    phone?: string;
    address?: string;
  };
  const key = req.headers["idempotency-key"];
  const idempotencyKey = Array.isArray(key) ? key[0] : key;
  if (!idempotencyKey || !body.quote_id || !body.email || !body.name || !body.phone || !body.address) {
    res.status(400).json({ message: "quote_id, idempotency key, and customer details are required" });
    return;
  }

  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    retrieveCheckoutQuote: (id: string) => Promise<any>;
    listStoreOrders: (filters: { idempotency_key: string }) => Promise<any[]>;
    createStoreOrders: (data: Record<string, unknown>) => Promise<any>;
    updateStoreOrders: (data: Record<string, unknown>) => Promise<any>;
  };
  const existing = await commerce.listStoreOrders({ idempotency_key: idempotencyKey });
  if (existing[0]?.payment_authorization_url) {
    res.json({
      order: { id: existing[0].id, status: existing[0].status },
      authorization: {
        authorization_url: existing[0].payment_authorization_url,
        access_code: existing[0].payment_access_code,
        reference: existing[0].payment_reference,
      },
    });
    return;
  }
  const quote = await commerce.retrieveCheckoutQuote(body.quote_id);
  if (quote.status !== "open" || new Date(quote.expires_at).getTime() <= Date.now()) {
    res.status(409).json({ message: "Checkout quote has expired" });
    return;
  }
  if (
    quote.currency_code?.toLowerCase() !== "ngn" ||
    !Number.isSafeInteger(quote.subtotal) ||
    !Number.isSafeInteger(quote.shipping) ||
    !Number.isSafeInteger(quote.total) ||
    quote.subtotal < 0 ||
    quote.shipping < 0 ||
    quote.total !== quote.subtotal + quote.shipping
  ) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Checkout quote is invalid");
  }
  const order = await commerce.createStoreOrders({
    idempotency_key: idempotencyKey,
    email: body.email.trim().toLowerCase(),
    name: body.name.trim(),
    phone: body.phone.trim(),
    address: body.address.trim(),
    items: quote.items,
    subtotal: quote.subtotal,
    shipping: quote.shipping,
    total: quote.total,
    currency_code: quote.currency_code,
    customer_id:
      (req as MedusaRequest & { auth_context?: { actor_id?: string } }).auth_context
        ?.actor_id || null,
  });
  const authorization = await initializePaystack(order.email, order.total, order.currency_code, order.id);
  const updatedOrder = await commerce.updateStoreOrders({
    id: order.id,
    payment_status: "pending",
    payment_reference: authorization.reference,
    payment_authorization_url: authorization.authorization_url,
    payment_access_code: authorization.access_code,
  });
  res.status(201).json({
    order: { id: updatedOrder.id, status: updatedOrder.status },
    authorization,
  });
}

import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

import { COMMERCE_MODULE } from "../../../../modules/commerce";

type CartInput = {
  product_id?: string;
  variant_id?: string;
  shape?: string;
  size?: string;
  quantity?: number;
};

type ProductVariant = {
  id: string;
  title?: string;
  options?: Array<{ option?: { title?: string }; title?: string; value?: string }>;
  prices?: Array<{ currency_code?: string; amount?: number }>;
  calculated_price?: {
    currency_code?: string;
    calculated_amount?: number;
    original_amount?: number;
  };
  inventory_quantity?: number;
};

type Product = {
  id: string;
  title?: string;
  variants?: ProductVariant[];
};

function badRequest(res: MedusaResponse, message: string) {
  res.status(400).json({ message });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = req.body as { items?: CartInput[] };
  const key = req.headers["idempotency-key"];
  const idempotencyKey = Array.isArray(key) ? key[0] : key;

  if (!idempotencyKey || idempotencyKey.length > 128) {
    badRequest(res, "A valid Idempotency-Key header is required");
    return;
  }
  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 50) {
    badRequest(res, "At least one cart item is required");
    return;
  }

  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    listCheckoutQuotes: (filters: { idempotency_key: string }) => Promise<any[]>;
    createCheckoutQuotes: (data: Record<string, unknown>) => Promise<any>;
  };
  const existing = await commerce.listCheckoutQuotes({ idempotency_key: idempotencyKey });
  if (existing[0]) {
    res.json({ quote: existing[0], reused: true });
    return;
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as {
    graph: (input: {
      entity: string;
      fields: string[];
      filters: { id: string[] };
    }) => Promise<{ data: Product[] }>;
  };
  const productIds = [...new Set(input.items.map((item) => item.product_id).filter(Boolean))] as string[];
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "variants.*",
      "variants.prices.*",
      "variants.options.*",
      "variants.options.option.*",
    ],
    filters: { id: productIds },
  });
  const normalizedItems: Array<Record<string, unknown>> = [];
  let subtotal = 0;

  for (const item of input.items) {
    if (!item.product_id || !Number.isInteger(item.quantity) || item.quantity! < 1 || item.quantity! > 20) {
      badRequest(res, "Invalid cart item");
      return;
    }
    const product = products.find((candidate) => candidate.id === item.product_id);
    const variant = product?.variants?.find((candidate) => {
      if (item.variant_id) {
        return candidate.id === item.variant_id;
      }
      const optionValues = candidate.options?.map((option) => ({
        title: option.option?.title ?? option.title,
        value: option.value,
      })) || [];
      const hasShape = optionValues.some(
        (option) => option.title === "Shape" && option.value === item.shape,
      );
      const hasSize = optionValues.some(
        (option) => option.title === "Size" && option.value === item.size,
      );
      const titleMatches = candidate.title === `${item.shape} / ${item.size}`;
      const isSingleDefaultVariant =
        product.variants?.length === 1 &&
        candidate.title === "Default variant";
      return (hasShape && hasSize) || titleMatches || isSingleDefaultVariant;
    });
    const price =
      variant?.calculated_price?.calculated_amount ??
      variant?.calculated_price?.original_amount ??
      variant?.prices?.find((candidate) => candidate.currency_code?.toLowerCase() === "ngn")?.amount;
    if (!product || !variant || !Number.isInteger(price) || price! < 0) {
      badRequest(res, "One or more cart items are unavailable");
      return;
    }
    if (typeof variant.inventory_quantity === "number" && variant.inventory_quantity < item.quantity!) {
      res.status(409).json({ message: "One or more cart items are out of stock" });
      return;
    }
    subtotal += price! * item.quantity!;
    normalizedItems.push({
      product_id: product.id,
      variant_id: variant.id,
      product_name: product.title,
      shape: item.shape,
      size: item.size,
      quantity: item.quantity,
      unit_price: price,
    });
  }

  const shipping = subtotal > 60000 ? 0 : 2000;
  const quote = await commerce.createCheckoutQuotes({
    idempotency_key: idempotencyKey,
    items: normalizedItems,
    subtotal,
    shipping,
    total: subtotal + shipping,
    currency_code: "ngn",
    expires_at: new Date(Date.now() + 15 * 60 * 1000),
    status: "open",
  });
  res.status(201).json({ quote });
}

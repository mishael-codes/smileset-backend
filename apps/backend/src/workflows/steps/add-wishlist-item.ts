import { MedusaError } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";

type Input = {
  customer_id: string;
  product_id: string;
  product_exists: boolean;
};

type WishlistEntry = {
  id: string;
  customer_id: string;
  product_id: string;
  customer_product_key: string;
};

type CompensationData = {
  id: string;
  created: boolean;
};

type CommerceService = {
  listWishlistItems: (filters: {
    customer_id: string;
    product_id: string;
  }) => Promise<WishlistEntry[]>;
  createWishlistItems: (input: Omit<WishlistEntry, "id">) => Promise<WishlistEntry>;
  deleteWishlistItems: (id: string) => Promise<void>;
};

export const addWishlistItemStep = createStep(
  "add-wishlist-item",
  async (input: Input, { container }) => {
    if (!input.product_exists) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product not found");
    }

    const { customer_id, product_id } = input;
    const commerce = container.resolve("commerce") as CommerceService;
    const existing = await commerce.listWishlistItems({
      customer_id,
      product_id,
    });
    if (existing[0]) {
      return new StepResponse(existing[0], {
        id: existing[0].id,
        created: false,
      });
    }

    const item = await commerce.createWishlistItems({
      customer_id,
      product_id,
      customer_product_key: `${customer_id}:${product_id}`,
    });
    return new StepResponse(item, { id: item.id, created: true });
  },
  async (compensationData: CompensationData, { container }) => {
    if (!compensationData.created) {
      return;
    }
    const commerce = container.resolve("commerce") as CommerceService;
    await commerce.deleteWishlistItems(compensationData.id);
  },
);

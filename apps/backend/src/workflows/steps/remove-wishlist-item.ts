import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";

type Input = {
  customer_id: string;
  product_id: string;
};

type WishlistEntry = {
  id: string;
};

type CompensationData = {
  id: string;
  deleted: boolean;
};

type CommerceService = {
  listWishlistItems: (filters: {
    customer_id: string;
    product_id: string;
  }) => Promise<WishlistEntry[]>;
  deleteWishlistItems: (id: string) => Promise<void>;
  restoreWishlistItems: (id: string) => Promise<void>;
};

export const removeWishlistItemStep = createStep(
  "remove-wishlist-item",
  async (input: Input, { container }) => {
    const commerce = container.resolve("commerce") as CommerceService;
    const [item] = await commerce.listWishlistItems(input);
    if (!item) {
      return new StepResponse(
        { removed: false },
        { id: "", deleted: false },
      );
    }
    await commerce.deleteWishlistItems(item.id);
    return new StepResponse(
      { removed: true },
      { id: item.id, deleted: true },
    );
  },
  async (compensationData: CompensationData, { container }) => {
    if (!compensationData.deleted) {
      return;
    }
    const commerce = container.resolve("commerce") as CommerceService;
    await commerce.restoreWishlistItems(compensationData.id);
  },
);

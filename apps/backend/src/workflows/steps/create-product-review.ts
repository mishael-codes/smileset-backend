import { MedusaError } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";

type Input = {
  customer_id: string;
  order_id: string;
  product_id: string;
  rating: number;
  comment?: string;
};

type OrderItem = {
  product_id?: string;
};

type StoreOrder = {
  id: string;
  customer_id: string | null;
  payment_status: string;
  items: unknown;
};

type ProductReview = {
  id: string;
  customer_id: string;
  product_id: string;
  order_id: string;
  customer_product_key: string;
  rating: number;
  comment: string | null;
  status: string;
};

type CommerceService = {
  retrieveStoreOrder: (id: string) => Promise<StoreOrder>;
  listProductReviews: (filters: {
    customer_product_key: string;
  }) => Promise<ProductReview[]>;
  createProductReviews: (input: Omit<ProductReview, "id">) => Promise<ProductReview>;
  deleteProductReviews: (id: string) => Promise<void>;
};

export function isReviewEligibleOrder(
  order: StoreOrder,
  customerId: string,
  productId: string,
) {
  return (
    order.customer_id === customerId &&
    order.payment_status === "paid" &&
    Array.isArray(order.items) &&
    order.items.some(
      (item: OrderItem) => item.product_id === productId,
    )
  );
}

export const createProductReviewStep = createStep(
  "create-product-review",
  async (input: Input, { container }) => {
    const commerce = container.resolve("commerce") as CommerceService;
    const order = await commerce.retrieveStoreOrder(input.order_id);
    if (!isReviewEligibleOrder(order, input.customer_id, input.product_id)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "A paid order containing this product is required to rate it",
      );
    }

    const customerProductKey = `${input.customer_id}:${input.product_id}`;
    const existing = await commerce.listProductReviews({
      customer_product_key: customerProductKey,
    });
    if (existing[0]) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "You have already rated this product",
      );
    }

    const review = await commerce.createProductReviews({
      ...input,
      comment: input.comment?.trim() || null,
      customer_product_key: customerProductKey,
      status: "pending",
    });
    return new StepResponse(review, review.id);
  },
  async (id, { container }) => {
    if (!id) {
      return;
    }
    const commerce = container.resolve("commerce") as CommerceService;
    await commerce.deleteProductReviews(id);
  },
);

import { useQueryGraphStep } from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";

import { addWishlistItemStep } from "./steps/add-wishlist-item";

type Input = {
  customer_id: string;
  product_id: string;
};

const addWishlistItemWorkflow = createWorkflow(
  "add-wishlist-item",
  function (input: Input) {
    const { data: products } = useQueryGraphStep({
      entity: "product",
      fields: ["id"],
      filters: { id: input.product_id },
    });
    const stepInput = transform(
      { input, products },
      (data) => ({
        ...data.input,
        product_exists: data.products.length > 0,
      }),
    );
    const item = addWishlistItemStep(stepInput);
    return new WorkflowResponse({ item });
  },
);

export default addWishlistItemWorkflow;

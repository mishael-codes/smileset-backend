import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk";

import { removeWishlistItemStep } from "./steps/remove-wishlist-item";

type Input = {
  customer_id: string;
  product_id: string;
};

const removeWishlistItemWorkflow = createWorkflow(
  "remove-wishlist-item",
  function (input: Input) {
    const result = removeWishlistItemStep(input);
    return new WorkflowResponse(result);
  },
);

export default removeWishlistItemWorkflow;

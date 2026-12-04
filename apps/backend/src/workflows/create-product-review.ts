import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk";

import { createProductReviewStep } from "./steps/create-product-review";

type Input = {
  customer_id: string;
  order_id: string;
  product_id: string;
  rating: number;
  comment?: string;
};

const createProductReviewWorkflow = createWorkflow(
  "create-product-review",
  function (input: Input) {
    const review = createProductReviewStep(input);
    return new WorkflowResponse({ review });
  },
);

export default createProductReviewWorkflow;

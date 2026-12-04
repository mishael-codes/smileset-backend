import {
  AuthenticatedMedusaRequest,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";

import { COMMERCE_MODULE } from "../../../../modules/commerce";
import createProductReviewWorkflow from "../../../../workflows/create-product-review";
import { CreateProductReviewInput } from "./middlewares";

type CustomerReview = {
  id: string;
  product_id: string;
  order_id: string;
  rating: number;
  comment: string | null;
  status: string;
  created_at: Date;
};

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    listProductReviews: (filters: {
      customer_id: string;
    }) => Promise<CustomerReview[]>;
  };
  const reviews = await commerce.listProductReviews({
    customer_id: req.auth_context.actor_id,
  });
  res.json({
    reviews: reviews.map((review) => ({
      id: review.id,
      product_id: review.product_id,
      order_id: review.order_id,
      rating: review.rating,
      comment: review.comment,
      status: review.status,
      created_at: review.created_at.toISOString(),
    })),
  });
}

export async function POST(
  req: MedusaRequest<CreateProductReviewInput>,
  res: MedusaResponse,
) {
  const customerId = (req as AuthenticatedMedusaRequest).auth_context.actor_id;
  const { result } = await createProductReviewWorkflow(req.scope).run({
    input: {
      customer_id: customerId,
      ...req.validatedBody,
    },
  });
  res.status(201).json({
    review: {
      id: result.review.id,
      product_id: result.review.product_id,
      order_id: result.review.order_id,
      rating: result.review.rating,
      comment: result.review.comment,
      status: result.review.status,
    },
  });
}

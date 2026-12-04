import {
  MiddlewareRoute,
  validateAndTransformBody,
} from "@medusajs/framework/http";
import { z } from "@medusajs/framework/zod";

export const CreateProductReviewSchema = z.object({
  order_id: z.string().min(1),
  product_id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export type CreateProductReviewInput = z.infer<
  typeof CreateProductReviewSchema
>;

export const reviewMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/account/reviews",
    method: "POST",
    middlewares: [validateAndTransformBody(CreateProductReviewSchema)],
  },
];

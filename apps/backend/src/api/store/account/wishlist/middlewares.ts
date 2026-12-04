import {
  MiddlewareRoute,
  validateAndTransformBody,
} from "@medusajs/framework/http";
import { z } from "@medusajs/framework/zod";

export const AddWishlistItemSchema = z.object({
  product_id: z.string().min(1),
});

export type AddWishlistItemInput = z.infer<typeof AddWishlistItemSchema>;

export const wishlistMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/account/wishlist",
    method: "POST",
    middlewares: [validateAndTransformBody(AddWishlistItemSchema)],
  },
];

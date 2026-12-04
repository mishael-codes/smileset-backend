import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";

import removeWishlistItemWorkflow from "../../../../../workflows/remove-wishlist-item";

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const { product_id: productId } = req.params;
  const { result } = await removeWishlistItemWorkflow(req.scope).run({
    input: {
      customer_id: req.auth_context.actor_id,
      product_id: productId,
    },
  });
  res.json(result);
}

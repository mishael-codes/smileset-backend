import {
  AuthenticatedMedusaRequest,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";

import addWishlistItemWorkflow from "../../../../workflows/add-wishlist-item";
import { COMMERCE_MODULE } from "../../../../modules/commerce";
import { AddWishlistItemInput } from "./middlewares";

type WishlistEntry = {
  product_id: string;
  created_at: Date;
};

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    listWishlistItems: (filters: {
      customer_id: string;
    }) => Promise<WishlistEntry[]>;
  };
  const items = await commerce.listWishlistItems({
    customer_id: req.auth_context.actor_id,
  });
  res.json({
    items: items.map((item) => ({
      product_id: item.product_id,
      created_at: item.created_at.toISOString(),
    })),
  });
}

export async function POST(
  req: MedusaRequest<AddWishlistItemInput>,
  res: MedusaResponse,
) {
  const customerId = (req as AuthenticatedMedusaRequest).auth_context.actor_id;
  const { result } = await addWishlistItemWorkflow(req.scope).run({
    input: {
      customer_id: customerId,
      product_id: req.validatedBody.product_id,
    },
  });
  res.status(201).json({ item: { product_id: result.item.product_id } });
}

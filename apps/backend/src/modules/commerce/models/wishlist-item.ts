import { model } from "@medusajs/framework/utils";

const WishlistItem = model.define("wishlist_item", {
  id: model.id().primaryKey(),
  customer_id: model.text(),
  product_id: model.text(),
  customer_product_key: model.text().unique(),
});

export default WishlistItem;

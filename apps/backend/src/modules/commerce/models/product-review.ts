import { model } from "@medusajs/framework/utils";

const ProductReview = model.define("product_review", {
  id: model.id().primaryKey(),
  customer_id: model.text(),
  product_id: model.text(),
  order_id: model.text(),
  customer_product_key: model.text().unique(),
  rating: model.number(),
  comment: model.text().nullable(),
  status: model.text().default("pending"),
});

export default ProductReview;

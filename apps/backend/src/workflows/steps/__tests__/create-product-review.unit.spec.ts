import { isReviewEligibleOrder } from "../create-product-review";

describe("isReviewEligibleOrder", () => {
  const order = {
    id: "order_1",
    customer_id: "customer_1",
    payment_status: "paid",
    items: [{ product_id: "product_1" }],
  };

  it("allows a customer to rate a product from their paid order", () => {
    expect(isReviewEligibleOrder(order, "customer_1", "product_1")).toBe(true);
  });

  it("rejects a paid order owned by another customer", () => {
    expect(isReviewEligibleOrder(order, "customer_2", "product_1")).toBe(false);
  });

  it("rejects an unpaid order", () => {
    expect(
      isReviewEligibleOrder({ ...order, payment_status: "pending" }, "customer_1", "product_1"),
    ).toBe(false);
  });

  it("rejects a product that is not present in the order", () => {
    expect(isReviewEligibleOrder(order, "customer_1", "product_2")).toBe(false);
  });
});

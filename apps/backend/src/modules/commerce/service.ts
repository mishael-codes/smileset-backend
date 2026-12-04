import { MedusaService } from "@medusajs/framework/utils";

import CheckoutQuote from "./models/checkout-quote";
import PaymentEvent from "./models/payment-event";
import StoreOrder from "./models/store-order";
import AdminAuditLog from "./models/admin-audit-log";
import WishlistItem from "./models/wishlist-item";
import ProductReview from "./models/product-review";

class CommerceModuleService extends MedusaService({
  CheckoutQuote,
  StoreOrder,
  PaymentEvent,
  AdminAuditLog,
  WishlistItem,
  ProductReview,
}) {}

export default CommerceModuleService;

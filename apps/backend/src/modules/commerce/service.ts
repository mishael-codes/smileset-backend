import { MedusaService } from "@medusajs/framework/utils";

import CheckoutQuote from "./models/checkout-quote";
import PaymentEvent from "./models/payment-event";
import StoreOrder from "./models/store-order";
import AdminAuditLog from "./models/admin-audit-log";

class CommerceModuleService extends MedusaService({
  CheckoutQuote,
  StoreOrder,
  PaymentEvent,
  AdminAuditLog,
}) {}

export default CommerceModuleService;

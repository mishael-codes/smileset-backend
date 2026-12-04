import {
  defineMiddlewares,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { wishlistMiddlewares } from "./store/account/wishlist/middlewares";
import { reviewMiddlewares } from "./store/account/reviews/middlewares";
import { supabaseCustomerAuth } from "./utils/supabase-customer-auth";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;
const PUBLIC_MUTATION_LIMIT = 30;
const ADMIN_MUTATION_LIMIT = 120;

function clientKey(req: MedusaRequest) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function rateLimit(limit: number, scope: string) {
  return (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    const now = Date.now();
    const key = `${scope}:${clientKey(req)}`;
    const current = buckets.get(key);
    const bucket = !current || current.resetAt <= now
      ? { count: 0, resetAt: now + WINDOW_MS }
      : current;

    bucket.count += 1;
    buckets.set(key, bucket);
    res.setHeader("X-RateLimit-Limit", String(limit));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, limit - bucket.count)));

    if (bucket.count > limit) {
      res.setHeader("Retry-After", String(Math.ceil((bucket.resetAt - now) / 1000)));
      res.status(429).json({ message: "Too many requests. Please try again shortly." });
      return;
    }

    next();
  };
}

function securityHeaders(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const requestId = req.headers["x-request-id"];
  const value = Array.isArray(requestId) ? requestId[0] : requestId;
  const safeRequestId = value && /^[A-Za-z0-9._:-]{1,128}$/.test(value)
    ? value
    : crypto.randomUUID();

  req.requestId = safeRequestId;
  res.setHeader("X-Request-ID", safeRequestId);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  next();
}

function requireAdminUser(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const auth = (req as MedusaRequest & {
    auth_context?: {
      actor_id?: string;
      actor_type?: string;
      app_metadata?: Record<string, unknown>;
    };
  }).auth_context;
  const roles = auth?.app_metadata?.roles;
  const isAdminRole = Array.isArray(roles) && roles.includes("admin");
  if (!auth || auth.actor_type !== "user" || (roles && !isAdminRole)) {
    res.status(401).json({ message: "Admin authentication is required" });
    return;
  }
  next();
}

export default defineMiddlewares({
  routes: [
    ...wishlistMiddlewares,
    ...reviewMiddlewares,
    {
      matcher: "/store*",
      middlewares: [securityHeaders],
    },
    {
      matcher: "/store/bookings*",
      methods: ["POST", "PATCH", "DELETE"],
      middlewares: [rateLimit(PUBLIC_MUTATION_LIMIT, "store-bookings")],
    },
    {
      matcher: "/store/checkout*",
      methods: ["POST", "PATCH", "DELETE"],
      middlewares: [rateLimit(PUBLIC_MUTATION_LIMIT, "store-checkout")],
    },
    {
      matcher: "/store/orders*",
      methods: ["POST", "PATCH", "DELETE"],
      middlewares: [rateLimit(PUBLIC_MUTATION_LIMIT, "store-orders")],
    },
    {
      matcher: "/store/orders",
      methods: ["POST"],
      middlewares: [supabaseCustomerAuth(false)],
    },
    {
      matcher: "/store/bookings",
      methods: ["GET"],
      middlewares: [supabaseCustomerAuth(true)],
    },
    {
      matcher: "/store/bookings",
      methods: ["POST"],
      middlewares: [supabaseCustomerAuth(false)],
    },
    {
      matcher: "/store/account*",
      middlewares: [supabaseCustomerAuth(true)],
    },
    {
      matcher: "/store/account*",
      methods: ["POST", "DELETE"],
      middlewares: [rateLimit(PUBLIC_MUTATION_LIMIT, "store-account")],
    },
    {
      matcher: "/store/paystack*",
      methods: ["POST"],
      middlewares: [rateLimit(PUBLIC_MUTATION_LIMIT, "store-paystack")],
    },
    {
      matcher: "/admin/bookings*",
      middlewares: [securityHeaders, requireAdminUser, rateLimit(ADMIN_MUTATION_LIMIT, "admin-bookings")],
    },
    {
      matcher: "/admin/store-orders*",
      middlewares: [securityHeaders, requireAdminUser, rateLimit(ADMIN_MUTATION_LIMIT, "admin-orders")],
    },
    {
      matcher: "/admin/services*",
      middlewares: [securityHeaders, requireAdminUser, rateLimit(ADMIN_MUTATION_LIMIT, "admin-services")],
    },
  ],
});

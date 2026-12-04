import {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

export function supabaseCustomerAuth(required: boolean) {
  return async (
    req: MedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction,
  ) => {
    const authorization = req.headers.authorization;
    if (!authorization) {
      if (required) {
        res.status(401).json({ message: "Customer authentication is required" });
        return;
      }
      next();
      return;
    }

    const token = authorization.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length)
      : "";
    if (!token) {
      res.status(401).json({ message: "A valid bearer token is required" });
      return;
    }

    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
    const publishableKey =
      process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!supabaseUrl || !publishableKey) {
      res.status(503).json({ message: "Customer authentication is not configured" });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });
      if (response.status >= 500 || response.status === 429) {
        res.status(503).json({ message: "Customer identity service is unavailable" });
        return;
      }
      if (!response.ok) {
        res.status(401).json({ message: "Customer authentication failed" });
        return;
      }

      const identity = (await response.json()) as { id?: string };
      if (!identity.id) {
        res.status(401).json({ message: "Customer authentication failed" });
        return;
      }

      (req as MedusaRequest & {
        auth_context?: { actor_id?: string; actor_type?: string };
      }).auth_context = {
        actor_id: identity.id,
        actor_type: "customer",
      };
      next();
    } catch (error) {
      const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER);
      logger.error(
        `[supabase-auth] Identity verification failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      res.status(503).json({ message: "Customer identity service is unavailable" });
    } finally {
      clearTimeout(timeout);
    }
  };
}

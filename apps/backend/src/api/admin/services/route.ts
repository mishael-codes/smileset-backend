import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { SERVICE_MODULE } from "../../../modules/service";
import { COMMERCE_MODULE } from "../../../modules/commerce";
import { redactForLog } from "../../../lib/security";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

type ServiceModule = {
  listAndCountServices: (filters: Record<string, unknown>, config: Record<string, unknown>) => Promise<[unknown[], number]>;
  createServices: (data: Record<string, unknown>) => Promise<unknown>;
};

function integer(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

function validateService(input: Record<string, unknown>) {
  if (!input.slug || !input.title || !Number.isInteger(input.base_price) || Number(input.base_price) < 0) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "slug, title, and a non-negative integer base_price are required");
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  requireAdmin(req);
  const query = req.query as Record<string, string | undefined>;
  const limit = Math.min(integer(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const offset = integer(query.offset, 0);
  const filters: Record<string, unknown> = {};

  if (query.is_active !== undefined) filters.is_active = query.is_active === "true";
  if (query.q) filters.title = { $ilike: `%${query.q}%` };

  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const [services, count] = await serviceModule.listAndCountServices(filters, {
    skip: offset,
    take: limit,
    order: { sort_order: "ASC", created_at: "DESC" },
  });

  res.json({ services, count, limit, offset });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actorId = requireAdmin(req);
  const input = req.body as Record<string, unknown>;
  validateService(input);
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const service = await serviceModule.createServices({
    ...input,
    currency_code: input.currency_code || "ngn",
    duration_minutes: integer(input.duration_minutes, 0),
  });
  await audit(req, actorId, "service.created", String((service as { id: string }).id), null, redactForLog(service));
  res.status(201).json({ service });
}

function requireAdmin(req: MedusaRequest) {
  const actorId = (req as MedusaRequest & { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  if (!actorId) throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Admin authentication is required");
  return actorId;
}

async function audit(req: MedusaRequest, actorId: string, action: string, resourceId: string, before: unknown, after: unknown) {
  const commerce = req.scope.resolve(COMMERCE_MODULE) as {
    createAdminAuditLogs: (data: Record<string, unknown>) => Promise<unknown>;
  };
  const requestHeader = req.headers["x-request-id"];
  await commerce.createAdminAuditLogs({
    actor_id: actorId,
    action,
    resource_type: "service",
    resource_id: resourceId,
    before,
    after,
    request_id: Array.isArray(requestHeader) ? requestHeader[0] : requestHeader || null,
  });
}

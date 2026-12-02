import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { SERVICE_MODULE } from "../../../../modules/service";
import { COMMERCE_MODULE } from "../../../../modules/commerce";
import { redactForLog } from "../../../../lib/security";

type ServiceModule = {
  retrieveServiceWithAddons: (id: string) => Promise<Record<string, unknown>>;
  updateServices: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  deleteServices: (ids: string[]) => Promise<void>;
};

function validatePrice(input: Record<string, unknown>) {
  if (input.base_price !== undefined && (!Number.isInteger(input.base_price) || Number(input.base_price) < 0)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "base_price must be a non-negative integer in kobo");
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  requireAdmin(req);
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const service = await serviceModule.retrieveServiceWithAddons(req.params.id);
  res.json({ service });
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const actorId = requireAdmin(req);
  const input = req.body as Record<string, unknown>;
  validatePrice(input);
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const before = await serviceModule.retrieveServiceWithAddons(req.params.id);
  const service = await serviceModule.updateServices({ id: req.params.id, ...input });
  await audit(req, actorId, "service.updated", req.params.id, redactForLog(before), redactForLog(service));
  res.json({ service });
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const actorId = requireAdmin(req);
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const before = await serviceModule.retrieveServiceWithAddons(req.params.id);
  await serviceModule.deleteServices([req.params.id]);
  await audit(req, actorId, "service.deleted", req.params.id, redactForLog(before), null);
  res.status(204).send();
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

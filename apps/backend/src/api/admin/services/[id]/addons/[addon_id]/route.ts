import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { SERVICE_MODULE } from "../../../../../../modules/service";

type Addon = { id: string; service_id: string };
type ServiceModule = {
  retrieveService: (id: string) => Promise<unknown>;
  retrieveServiceAddon: (id: string) => Promise<Addon>;
  updateServiceAddons: (data: Record<string, unknown>) => Promise<unknown>;
  deleteServiceAddons: (ids: string[]) => Promise<void>;
};

function validateUpdate(input: Record<string, unknown>) {
  if (input.price !== undefined && (!Number.isInteger(input.price) || Number(input.price) < 0)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "price must be a non-negative integer in kobo");
  }
  if (input.duration_minutes !== undefined && (!Number.isInteger(input.duration_minutes) || Number(input.duration_minutes) < 1)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "duration_minutes must be a positive integer");
  }
  if (input.name !== undefined && (typeof input.name !== "string" || !input.name.trim())) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "name must be a non-empty string");
  }
}

async function ownedAddon(req: MedusaRequest): Promise<{ serviceModule: ServiceModule; addon: Addon }> {
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const addon = await serviceModule.retrieveServiceAddon(req.params.addon_id);
  if (addon.service_id !== req.params.id) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Add-on not found");
  }
  return { serviceModule, addon };
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { serviceModule, addon } = await ownedAddon(req);
  await serviceModule.retrieveService(req.params.id);
  res.json({ addon });
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const { serviceModule } = await ownedAddon(req);
  const input = req.body as Record<string, unknown>;
  validateUpdate(input);
  const addon = await serviceModule.updateServiceAddons({ id: req.params.addon_id, ...input });
  res.json({ addon });
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const { serviceModule } = await ownedAddon(req);
  await serviceModule.deleteServiceAddons([req.params.addon_id]);
  res.status(204).send();
}

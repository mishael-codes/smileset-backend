import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { SERVICE_MODULE } from "../../../../../modules/service";

const MAX_NAME_LENGTH = 120;

type ServiceModule = {
  retrieveService: (id: string) => Promise<{ id: string }>;
  listServiceAddons: (filters: Record<string, unknown>, config?: Record<string, unknown>) => Promise<unknown[]>;
  createServiceAddons: (data: Record<string, unknown>) => Promise<unknown>;
};

function validateAddon(input: Record<string, unknown>) {
  if (
    typeof input.name !== "string" ||
    !input.name.trim() ||
    input.name.length > MAX_NAME_LENGTH ||
    !Number.isInteger(input.price) ||
    Number(input.price) < 0 ||
    !Number.isInteger(input.duration_minutes) ||
    Number(input.duration_minutes) < 1
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "name, duration_minutes, and a non-negative integer price in kobo are required",
    );
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  await serviceModule.retrieveService(req.params.id);
  const addons = await serviceModule.listServiceAddons(
    { service_id: req.params.id },
    { order: { sort_order: "ASC" } },
  );
  res.json({ addons });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = req.body as Record<string, unknown>;
  validateAddon(input);
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  await serviceModule.retrieveService(req.params.id);
  const addon = await serviceModule.createServiceAddons({
    name: input.name,
    service_id: req.params.id,
    price: input.price,
    duration_minutes: input.duration_minutes,
    currency_code: input.currency_code || "ngn",
    is_active: input.is_active !== false,
    sort_order: Number.isInteger(input.sort_order) ? input.sort_order : 0,
    metadata: input.metadata,
  });
  res.status(201).json({ addon });
}

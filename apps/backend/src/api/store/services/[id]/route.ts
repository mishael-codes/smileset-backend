import { MedusaError } from "@medusajs/framework/utils";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { SERVICE_MODULE } from "../../../../modules/service";

type ServiceModule = {
  retrieveActiveService: (id: string) => Promise<unknown | null>;
};

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const service = await serviceModule.retrieveActiveService(req.params.id);

  if (!service) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Service not found");
  }

  res.json({ service });
}

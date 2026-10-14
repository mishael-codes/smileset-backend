import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { SERVICE_MODULE } from "../../../modules/service";

type ServiceModule = {
  listActiveServices: () => Promise<unknown[]>;
};

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const serviceModule = req.scope.resolve(SERVICE_MODULE) as ServiceModule;
  const services = await serviceModule.listActiveServices();

  res.json({ services });
}

import { MedusaContainer } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { seedSmileSetProducts } from "../seed-smileset-products";
import { seedSmileSetServices } from "../seed-smileset-services";

export default async function seed_smileset_products({
  container,
}: {
  container: MedusaContainer;
}) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: shippingProfiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  });
  const { data: salesChannels } = await query.graph({
    entity: "sales_channel",
    fields: ["id"],
    filters: { name: "Default Sales Channel" },
  });

  if (!shippingProfiles[0] || !salesChannels[0]) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Default shipping profile or sales channel is missing",
    );
  }

  await seedSmileSetProducts(
    container,
    shippingProfiles[0].id,
    salesChannels[0].id,
  );
  await seedSmileSetServices(container);

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  logger.info(`Seeded SmileSet products through ${Modules.PRODUCT} module`);
}

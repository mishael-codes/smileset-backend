import { MedusaError, MedusaService } from "@medusajs/framework/utils";

import Service from "./models/service";
import ServiceAddon from "./models/service-addon";

class ServiceModuleService extends MedusaService({ Service, ServiceAddon }) {
  async listActiveServices() {
    const services = await this.listServices(
      { is_active: true },
      { order: { sort_order: "ASC" } },
    );
    const addons = await this.listServiceAddons(
      { is_active: true },
      { order: { sort_order: "ASC" } },
    );

    return services.map((service) => ({
      ...service,
      addons: addons.filter((addon) => addon.service_id === service.id),
    }));
  }

  async retrieveActiveService(id: string) {
    const service = await this.retrieveService(id);

    if (!service.is_active) {
      return null;
    }

    const addons = await this.listServiceAddons(
      { service_id: id, is_active: true },
      { order: { sort_order: "ASC" } },
    );

    return { ...service, addons };
  }

  async retrieveServiceWithAddons(id: string) {
    const service = await this.retrieveService(id);
    const addons = await this.listServiceAddons(
      { service_id: id },
      { order: { sort_order: "ASC" } },
    );
    return { ...service, addons };
  }

  async calculateQuote(serviceId: string, addonIds: string[] = []) {
    const service = await this.retrieveActiveService(serviceId) as {
      id: string;
      title: string;
      base_price: number;
      currency_code: string;
      addons: Array<{ id: string; name: string; price: number }>;
    } | null;

    if (!service) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Service not found or inactive",
      );
    }

    const selectedAddons = service.addons.filter((addon) => addonIds.includes(addon.id));
    if (selectedAddons.length !== new Set(addonIds).size) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "One or more service add-ons are invalid or inactive",
      );
    }

    return {
      service,
      addons: selectedAddons,
      amount: service.base_price + selectedAddons.reduce((total, addon) => total + addon.price, 0),
      currency_code: service.currency_code,
    };
  }
}

export default ServiceModuleService;

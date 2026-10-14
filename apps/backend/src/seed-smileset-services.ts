import { MedusaContainer } from "@medusajs/framework";

import { SERVICE_MODULE } from "./modules/service";

type ServiceSeed = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  duration_minutes: number;
  image_url: string;
  base_price: number;
  addons: Array<{
    id: string;
    name: string;
    duration_minutes: number;
    price: number;
  }>;
};

const services: ServiceSeed[] = [
  {
    id: "service_home_manicure",
    slug: "home-manicure",
    title: "SmileSet Signature Home Manicure",
    tagline: "Luxury manicure therapy delivered to your home.",
    description: "Transform your living room into an exclusive five-star beauty sanctuary with a fully equipped therapy session.",
    duration_minutes: 75,
    image_url: "/hero-images/hero-1-biab.jpeg",
    base_price: 60.0,
    addons: [
      { id: "addon_biab_reinforce", name: "BIAB Strengthening", duration_minutes: 15, price: 25.0 },
      { id: "addon_paraffin_wax", name: "Rose Paraffin Wax Therapy", duration_minutes: 15, price: 20.0 },
      { id: "addon_french_art", name: "Handpainted French Tip Finish", duration_minutes: 10, price: 25.0 },
    ],
  },
  {
    id: "service_home_pedicure",
    slug: "home-pedicure",
    title: "SmileSet Spa Home Pedicure",
    tagline: "A restorative foot therapy experience at home.",
    description: "An indulgent pedicure session with salt soak, exfoliation, and a hot towel finish.",
    duration_minutes: 90,
    image_url: "/hero-images/pedicure.jpeg",
    base_price: 100.0,
    addons: [
      { id: "addon_jelly_spa", name: "Aloe Jelly Spa Foot Soak", duration_minutes: 15, price: 25.0 },
      { id: "addon_callous_extra", name: "Intensive Callous Peel", duration_minutes: 10, price: 20.0 },
      { id: "addon_mani_pedi_combo", name: "Mani + Pedi Bundle", duration_minutes: 45, price: 20.0 },
    ],
  },
  {
    id: "service_lash_extensions",
    slug: "lash-extensions",
    title: "SmileSet Lash Extensions",
    tagline: "Soft, considered definition for your eyes.",
    description: "A tailored lash appointment in your home, shaped around your eyes and the kind of definition you want to wake up wearing.",
    duration_minutes: 120,
    image_url: "https://images.unsplash.com/photo-1583001931096-959e9a1a6223?auto=format&fit=crop&w=1000&q=80",
    base_price: 180.0,
    addons: [
      { id: "addon_lash_removal", name: "Professional Lash Removal", duration_minutes: 20, price: 30.0 },
      { id: "addon_lash_refill", name: "Three Week Lash Refill", duration_minutes: 75, price: 120.0 },
    ],
  },
  {
    id: "service_home_facial",
    slug: "home-facial",
    title: "SmileSet Glow Facial",
    tagline: "A restorative facial ritual brought to your door.",
    description: "A calm, personalized facial using nourishing products, warm towels, and restorative touch to leave your skin refreshed and luminous.",
    duration_minutes: 75,
    image_url: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80",
    base_price: 150.0,
    addons: [
      { id: "addon_eye_treatment", name: "Cooling Eye Treatment", duration_minutes: 10, price: 25.0 },
      { id: "addon_hand_massage", name: "Extended Hand Massage", duration_minutes: 15, price: 20.0 },
    ],
  },
];

export async function seedSmileSetServices(container: MedusaContainer) {
  const serviceModule = container.resolve(SERVICE_MODULE) as {
    listServices: (filters?: Record<string, unknown>) => Promise<Array<{ id: string }>>;
    createServices: (data: Record<string, unknown>) => Promise<{ id: string }>;
    listServiceAddons: (filters?: Record<string, unknown>) => Promise<Array<{ id: string }>>;
    createServiceAddons: (data: Record<string, unknown>) => Promise<{ id: string }>;
  };

  for (const service of services) {
    const existing = await serviceModule.listServices({ id: service.id });
    if (existing.length) continue;

    await serviceModule.createServices({
      id: service.id,
      slug: service.slug,
      title: service.title,
      tagline: service.tagline,
      description: service.description,
      duration_minutes: service.duration_minutes,
      image_url: service.image_url,
      currency_code: "ngn",
      base_price: Math.round(service.base_price * 100),
      is_active: true,
      sort_order: services.indexOf(service),
    });

    for (const [sort_order, addon] of service.addons.entries()) {
      const existingAddon = await serviceModule.listServiceAddons({ id: addon.id });
      if (existingAddon.length) continue;
      await serviceModule.createServiceAddons({
        service_id: service.id,
        ...addon,
        price: Math.round(addon.price * 100),
        currency_code: "ngn",
        is_active: true,
        sort_order,
      });
    }
  }
}

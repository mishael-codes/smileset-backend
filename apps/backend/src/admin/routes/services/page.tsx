import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Button, Container, Heading } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

type Service = {
  id: string;
  slug: string;
  title: string;
  duration_minutes: number;
  base_price: number;
  currency_code: string;
  is_active: boolean;
  tagline?: string | null;
  description?: string | null;
  image_url?: string | null;
  addons?: Addon[];
};

type Addon = {
  id: string;
  service_id: string;
  name: string;
  duration_minutes: number;
  price: number;
  is_active: boolean;
};

type ServiceResponse = {
  services: Service[];
  count: number;
  limit: number;
  offset: number;
};

async function fetchServices(offset: number) {
  const response = await fetch(`/admin/services?limit=25&offset=${offset}`, {
    credentials: "include",
  });
  if (!response.ok) throw new Error("Unable to load services");
  return (await response.json()) as ServiceResponse;
}

async function saveService(input: Record<string, unknown>) {
  const response = await fetch("/admin/services", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Unable to create service");
  return response.json();
}

async function updateService(id: string, input: Record<string, unknown>) {
  const response = await fetch(`/admin/services/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Unable to update service");
  return response.json();
}

async function fetchService(id: string) {
  const response = await fetch(`/admin/services/${id}`, { credentials: "include" });
  if (!response.ok) throw new Error("Unable to load service details");
  return (await response.json()) as { service: Service };
}

async function saveAddon(serviceId: string, input: Record<string, unknown>, addonId?: string) {
  const response = await fetch(
    `/admin/services/${serviceId}/addons${addonId ? `/${addonId}` : ""}`,
    {
      method: addonId ? "PATCH" : "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  if (!response.ok) throw new Error("Unable to save add-on");
  return response.json();
}

async function deleteAddon(serviceId: string, addonId: string) {
  const response = await fetch(`/admin/services/${serviceId}/addons/${addonId}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok) throw new Error("Unable to delete add-on");
}

const ServicesPage = () => {
  const [offset, setOffset] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("75");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [addonId, setAddonId] = useState<string | null>(null);
  const [addonName, setAddonName] = useState("");
  const [addonPrice, setAddonPrice] = useState("");
  const [addonDuration, setAddonDuration] = useState("15");
  const queryClient = useQueryClient();
  const servicesQuery = useQuery({
    queryKey: ["admin-services", offset],
    queryFn: () => fetchServices(offset),
  });
  const serviceQuery = useQuery({
    queryKey: ["admin-service", selectedServiceId],
    queryFn: () => fetchService(selectedServiceId!),
    enabled: Boolean(selectedServiceId),
  });
  const mutation = useMutation({
    mutationFn: () => {
      const input = {
        title,
        slug,
        base_price: Math.round(Number(price) * 100),
        duration_minutes: Number(duration),
        image_url: imageUrl.trim() ? imageUrl.trim() : null,
        currency_code: "ngn",
      };
      return editingId ? updateService(editingId, input) : saveService(input);
    },
    onSuccess: () => {
      setEditingId(null);
      setTitle("");
      setSlug("");
      setPrice("");
      setImageUrl("");
      queryClient.invalidateQueries({ queryKey: ["admin-services"] });
    },
  });
  const addonMutation = useMutation({
    mutationFn: () => saveAddon(selectedServiceId!, {
      name: addonName,
      price: Math.round(Number(addonPrice) * 100),
      duration_minutes: Number(addonDuration),
    }, addonId || undefined),
    onSuccess: () => {
      setAddonId(null);
      setAddonName("");
      setAddonPrice("");
      setAddonDuration("15");
      queryClient.invalidateQueries({ queryKey: ["admin-service", selectedServiceId] });
    },
  });
  const services = servicesQuery.data?.services || [];
  const count = servicesQuery.data?.count || 0;
  const limit = servicesQuery.data?.limit || 25;

  function edit(service: Service) {
    setSelectedServiceId(service.id);
    setEditingId(service.id);
    setTitle(service.title);
    setSlug(service.slug);
    setPrice(String(service.base_price / 100));
    setDuration(String(service.duration_minutes));
    setImageUrl(service.image_url ?? "");
  }

  function editAddon(addon: Addon) {
    setAddonId(addon.id);
    setAddonName(addon.name);
    setAddonPrice(String(addon.price / 100));
    setAddonDuration(String(addon.duration_minutes));
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading>Services</Heading>
        <span className="text-ui-fg-subtle text-small">{count} total</span>
      </div>
      <form
        className="grid gap-3 px-6 py-4 md:grid-cols-6"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        <input aria-label="Service title" placeholder="Title" value={title} onChange={(event) => setTitle(event.target.value)} required />
        <input aria-label="Service slug" placeholder="Slug" value={slug} onChange={(event) => setSlug(event.target.value)} required />
        <input aria-label="Service price" placeholder="Price in naira" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required />
        <input aria-label="Service duration" placeholder="Minutes" type="number" min="1" value={duration} onChange={(event) => setDuration(event.target.value)} required />
        <input aria-label="Service image URL" placeholder="Image URL" type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} />
        <Button type="submit" disabled={mutation.isPending}>{editingId ? "Save service" : "Add service"}</Button>
      </form>
      {mutation.isError && <p className="px-6 py-3 text-ui-fg-error">{mutation.error.message}</p>}
      {addonMutation.isError && <p className="px-6 py-3 text-ui-fg-error">{addonMutation.error.message}</p>}
      {servicesQuery.isPending && <p className="px-6 py-8">Loading services...</p>}
      {servicesQuery.isError && <p className="px-6 py-8 text-ui-fg-error">Unable to load services</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-small">
          <thead className="bg-ui-bg-subtle text-ui-fg-subtle"><tr><th className="px-6 py-3">Service</th><th className="px-6 py-3">Price</th><th className="px-6 py-3">Duration</th><th className="px-6 py-3">State</th><th className="px-6 py-3" /></tr></thead>
          <tbody className="divide-y">
            {services.map((service) => (
              <tr key={service.id}>
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    {service.image_url && <img src={service.image_url} alt={service.title} className="h-10 w-10 rounded object-cover" />}
                    <div>
                      <div>{service.title}</div>
                      <div className="text-ui-fg-subtle">{service.slug}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-3">₦{(service.base_price / 100).toLocaleString()}</td>
                <td className="px-6 py-3">{service.duration_minutes} mins</td>
                <td className="px-6 py-3">{service.is_active ? "Active" : "Inactive"}</td>
                <td className="px-6 py-3 text-right"><Button variant="secondary" size="small" onClick={() => edit(service)}>Edit</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-6 py-4">
        <Button variant="secondary" size="small" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>Previous</Button>
        <span className="text-ui-fg-subtle text-small">{count === 0 ? 0 : offset + 1} - {Math.min(offset + limit, count)}</span>
        <Button variant="secondary" size="small" disabled={offset + limit >= count} onClick={() => setOffset(offset + limit)}>Next</Button>
      </div>
      {selectedServiceId && (
        <div className="grid gap-4 bg-ui-bg-subtle px-6 py-5">
          <div className="flex items-center justify-between">
            <Heading level="h2">{serviceQuery.data?.service.title || "Service add-ons"}</Heading>
            <Button variant="secondary" size="small" onClick={() => setSelectedServiceId(null)}>Close</Button>
          </div>
          {serviceQuery.isPending && <p>Loading add-ons...</p>}
          {serviceQuery.data && (
            <>
              <form className="grid gap-3 md:grid-cols-4" onSubmit={(event) => { event.preventDefault(); addonMutation.mutate(); }}>
                <input aria-label="Add-on name" placeholder="Add-on name" value={addonName} onChange={(event) => setAddonName(event.target.value)} required />
                <input aria-label="Add-on price" placeholder="Price in naira" type="number" min="0" step="0.01" value={addonPrice} onChange={(event) => setAddonPrice(event.target.value)} required />
                <input aria-label="Add-on duration" placeholder="Minutes" type="number" min="1" value={addonDuration} onChange={(event) => setAddonDuration(event.target.value)} required />
                <Button type="submit" disabled={addonMutation.isPending}>{addonId ? "Save add-on" : "Add add-on"}</Button>
              </form>
              <div className="grid gap-2">
                {(serviceQuery.data.service.addons || []).map((addon) => (
                  <div key={addon.id} className="flex items-center justify-between border-b border-ui-border-base py-2">
                    <span>{addon.name} · ₦{(addon.price / 100).toLocaleString()} · {addon.duration_minutes} mins</span>
                    <span className="flex gap-2"><Button variant="secondary" size="small" onClick={() => editAddon(addon)}>Edit</Button><Button variant="danger" size="small" onClick={() => { if (window.confirm("Delete this add-on?")) void deleteAddon(selectedServiceId, addon.id).then(() => queryClient.invalidateQueries({ queryKey: ["admin-service", selectedServiceId] })); }}>Delete</Button></span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </Container>
  );
};

export const config = defineRouteConfig({ label: "Services", rank: 11 });

export default ServicesPage;

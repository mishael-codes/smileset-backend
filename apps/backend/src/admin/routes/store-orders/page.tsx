import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Button, Container, Heading } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

type Order = {
  id: string;
  email: string;
  name: string;
  total: number;
  currency_code: string;
  status: string;
  payment_status: string;
  payment_reference?: string | null;
  created_at: string;
};

type OrderResponse = { orders: Order[]; count: number; limit: number; offset: number };

const statuses = ["", "pending_payment", "paid", "processing", "fulfilled", "shipped", "delivered", "cancelled", "refunded", "payment_failed"];

async function fetchOrders(params: URLSearchParams) {
  const response = await fetch(`/admin/store-orders?${params.toString()}`, { credentials: "include" });
  if (!response.ok) throw new Error("Unable to load orders");
  return (await response.json()) as OrderResponse;
}

async function updateOrder(id: string, status: string) {
  const response = await fetch(`/admin/store-orders/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const result = (await response.json()) as { message?: string; order?: Order };
  if (!response.ok || !result.order) throw new Error(result.message || "Unable to update order");
  return result.order;
}

const OrdersPage = () => {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const ordersQuery = useQuery({
    queryKey: ["admin-orders", params.toString()],
    queryFn: () => fetchOrders(params),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateOrder(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-orders"] }),
  });
  const data = ordersQuery.data;
  const offset = data?.offset || 0;
  const limit = data?.limit || 25;

  function filter(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set("status", value);
    else next.delete("status");
    next.delete("offset");
    setParams(next);
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading>Orders</Heading>
        <span className="text-ui-fg-subtle text-small">{data?.count || 0} total</span>
      </div>
      <div className="px-6 py-4">
        <select aria-label="Order status" value={params.get("status") || ""} onChange={(event) => filter(event.target.value)}>
          {statuses.map((status) => <option key={status} value={status}>{status || "All order statuses"}</option>)}
        </select>
      </div>
      {ordersQuery.isPending && <p className="px-6 py-8">Loading orders...</p>}
      {ordersQuery.isError && <p className="px-6 py-8 text-ui-fg-error">{ordersQuery.error.message}</p>}
      {data && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-small">
            <thead className="bg-ui-bg-subtle text-ui-fg-subtle">
              <tr><th className="px-6 py-3">Customer</th><th className="px-6 py-3">Created</th><th className="px-6 py-3">Total</th><th className="px-6 py-3">Payment</th><th className="px-6 py-3">Fulfilment</th><th className="px-6 py-3" /></tr>
            </thead>
            <tbody className="divide-y">
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-6 py-3"><div>{order.name}</div><div className="text-ui-fg-subtle">{order.email}</div><div className="text-ui-fg-subtle">{order.id}</div></td>
                  <td className="px-6 py-3">{new Date(order.created_at).toLocaleString()}</td>
                  <td className="px-6 py-3">{order.currency_code.toUpperCase()} {order.total.toLocaleString()}</td>
                  <td className="px-6 py-3">{order.payment_status}</td>
                  <td className="px-6 py-3">
                    <select aria-label={`Status for order ${order.id}`} value={order.status} onChange={(event) => updateMutation.mutate({ id: order.id, status: event.target.value })}>
                      {statuses.filter(Boolean).map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                  <td className="px-6 py-3 text-right"><Button variant="secondary" size="small" onClick={() => navigator.clipboard?.writeText(order.payment_reference || order.id)}>Copy reference</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {updateMutation.isError && <p className="px-6 py-3 text-ui-fg-error">{updateMutation.error.message}</p>}
      <div className="flex items-center justify-between px-6 py-4">
        <Button variant="secondary" size="small" disabled={offset === 0} onClick={() => { const next = new URLSearchParams(params); next.set("offset", String(Math.max(0, offset - limit))); setParams(next); }}>Previous</Button>
        <span className="text-ui-fg-subtle text-small">{data?.count ? `${offset + 1} - ${Math.min(offset + limit, data.count)}` : "0"}</span>
        <Button variant="secondary" size="small" disabled={!data || offset + limit >= data.count} onClick={() => { const next = new URLSearchParams(params); next.set("offset", String(offset + limit)); setParams(next); }}>Next</Button>
      </div>
    </Container>
  );
};

export const config = defineRouteConfig({ label: "Orders", rank: 11 });
export default OrdersPage;

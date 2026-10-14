import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Button, Container, Heading } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

type Booking = {
  id: string;
  service_id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  booking_date: string;
  booking_time: string;
  status: string;
  notes?: string | null;
  payment_status: string;
  payment_method: string;
  payment_amount?: number | null;
  payment_currency?: string | null;
  payment_reference?: string | null;
  paid_at?: string | null;
};

type BookingResponse = {
  bookings: Booking[];
  count: number;
  limit: number;
  offset: number;
};

const statusOptions = ["", "pending_payment", "confirmed", "in_progress", "completed", "cancelled", "rescheduled", "no_show", "payment_failed"];
const paymentStatusOptions = ["", "unpaid", "pending", "paid", "failed"];

async function fetchBookings(searchParams: URLSearchParams) {
  const response = await fetch(`/admin/bookings?${searchParams.toString()}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Unable to load bookings");
  }

  return (await response.json()) as BookingResponse;
}

async function updateBooking(id: string, body: Record<string, string>) {
  const response = await fetch(`/admin/bookings/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const result = (await response.json()) as { message?: string };
    throw new Error(result.message || "Unable to update booking");
  }

  return (await response.json()) as { booking: Booking };
}

function setFilter(current: URLSearchParams, key: string, value: string) {
  const next = new URLSearchParams(current);

  if (value) {
    next.set(key, value);
  } else {
    next.delete(key);
  }

  next.delete("offset");
  return next;
}

const BookingsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const selectedId = searchParams.get("selected") || "";
  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings", searchParams.toString()],
    queryFn: () => fetchBookings(searchParams),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, string> }) =>
      updateBooking(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
    },
  });
  const selectedBooking = bookingsQuery.data?.bookings.find(
    (booking) => booking.id === selectedId,
  );
  const offset = bookingsQuery.data?.offset || 0;
  const limit = bookingsQuery.data?.limit || 25;
  const count = bookingsQuery.data?.count || 0;

  function changeFilter(key: string, value: string) {
    setSearchParams(setFilter(searchParams, key, value));
  }

  function changePage(nextOffset: number) {
    const next = new URLSearchParams(searchParams);
    next.set("offset", String(nextOffset));
    setSearchParams(next);
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading>Bookings</Heading>
        <span className="text-ui-fg-subtle text-small">{count} total</span>
      </div>

      <div className="grid grid-cols-1 gap-3 px-6 py-4 md:grid-cols-5">
        <input
          aria-label="Date from"
          type="date"
          value={searchParams.get("date_from") || ""}
          onChange={(event) => changeFilter("date_from", event.target.value)}
        />
        <input
          aria-label="Date to"
          type="date"
          value={searchParams.get("date_to") || ""}
          onChange={(event) => changeFilter("date_to", event.target.value)}
        />
        <select
          aria-label="Booking status"
          value={searchParams.get("status") || ""}
          onChange={(event) => changeFilter("status", event.target.value)}
        >
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status || "All booking statuses"}
            </option>
          ))}
        </select>
        <input
          aria-label="Service"
          placeholder="Service ID"
          value={searchParams.get("service_id") || ""}
          onChange={(event) => changeFilter("service_id", event.target.value)}
        />
        <select
          aria-label="Payment status"
          value={searchParams.get("payment_status") || ""}
          onChange={(event) =>
            changeFilter("payment_status", event.target.value)
          }
        >
          {paymentStatusOptions.map((status) => (
            <option key={status} value={status}>
              {status || "All payment statuses"}
            </option>
          ))}
        </select>
      </div>

      {bookingsQuery.isPending && (
        <p className="px-6 py-8">Loading bookings...</p>
      )}
      {bookingsQuery.isError && (
        <p className="px-6 py-8">{bookingsQuery.error.message}</p>
      )}

      {bookingsQuery.data && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-small">
            <thead className="bg-ui-bg-subtle text-ui-fg-subtle">
              <tr>
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-6 py-3 font-medium">Appointment</th>
                <th className="px-6 py-3 font-medium">Service</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Payment</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookingsQuery.data.bookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="px-6 py-3">
                    <div>{booking.full_name}</div>
                    <div className="text-ui-fg-subtle">{booking.email}</div>
                  </td>
                  <td className="px-6 py-3">
                    {booking.booking_date} {booking.booking_time}
                  </td>
                  <td className="px-6 py-3">{booking.service_id}</td>
                  <td className="px-6 py-3">{booking.status}</td>
                  <td className="px-6 py-3">{booking.payment_status}</td>
                  <td className="px-6 py-3 text-right">
                    <Button
                      variant="secondary"
                      size="small"
                      onClick={() => {
                        const next = new URLSearchParams(searchParams);
                        next.set("selected", booking.id);
                        setSearchParams(next);
                      }}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between px-6 py-4">
        <Button
          variant="secondary"
          size="small"
          disabled={offset === 0}
          onClick={() => changePage(Math.max(0, offset - limit))}
        >
          Previous
        </Button>
        <span className="text-ui-fg-subtle text-small">
          {count === 0 ? 0 : offset + 1} - {Math.min(offset + limit, count)}
        </span>
        <Button
          variant="secondary"
          size="small"
          disabled={offset + limit >= count}
          onClick={() => changePage(offset + limit)}
        >
          Next
        </Button>
      </div>

      {selectedBooking && (
        <div className="bg-ui-bg-subtle grid gap-4 px-6 py-5 md:grid-cols-2">
          <div>
            <Heading level="h2">Booking details</Heading>
            <p>{selectedBooking.full_name}</p>
            <p>{selectedBooking.email}</p>
            <p>{selectedBooking.phone}</p>
            <p>{selectedBooking.address}</p>
            <p>
              {selectedBooking.booking_date} at {selectedBooking.booking_time}
            </p>
            <p>Service: {selectedBooking.service_id}</p>
            {selectedBooking.notes && <p>Notes: {selectedBooking.notes}</p>}
          </div>
          <div>
            <Heading level="h2">Payment details</Heading>
            <p>Status: {selectedBooking.payment_status}</p>
            <p>Method: {selectedBooking.payment_method}</p>
            <p>
              Amount: {selectedBooking.payment_amount ?? "Not set"}{" "}
              {selectedBooking.payment_currency || ""}
            </p>
            <p>Reference: {selectedBooking.payment_reference || "None"}</p>
            <p>Paid at: {selectedBooking.paid_at || "Not paid"}</p>
            <label className="mt-4 flex items-center gap-2">
              Booking status
              <select
                value={selectedBooking.status}
                onChange={(event) =>
                  updateMutation.mutate({
                    id: selectedBooking.id,
                    body: { status: event.target.value },
                  })
                }
              >
                {statusOptions.filter(Boolean).map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            {selectedBooking.payment_method === "offline" &&
              selectedBooking.payment_status !== "paid" && (
                <Button
                  className="mt-4"
                  variant="secondary"
                  size="small"
                  onClick={() =>
                    updateMutation.mutate({
                      id: selectedBooking.id,
                      body: {
                        payment_method: "offline",
                        payment_status: "paid",
                      },
                    })
                  }
                >
                  Mark payment paid
                </Button>
              )}
            {updateMutation.isError && (
              <p className="text-ui-fg-error mt-2">
                {updateMutation.error.message}
              </p>
            )}
          </div>
        </div>
      )}
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "Bookings",
  rank: 10,
});

export default BookingsPage;

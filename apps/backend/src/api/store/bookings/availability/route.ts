import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { BOOKING_MODULE } from "../../../../modules/booking";

const BOOKING_WINDOW_MINUTES = 120;

function minutesFromTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { date, time, service_id: serviceId } = req.query as {
    date?: string;
    time?: string;
    service_id?: string;
  };

  if (
    !date ||
    !time ||
    !serviceId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    res.status(400).json({
      message: "date, time, and service_id must be valid values",
    });
    return;
  }

  const bookingService = req.scope.resolve(BOOKING_MODULE) as {
    listBookings: (filters: { booking_date: string }) => Promise<Array<{
      status?: string;
      service_id?: string;
      booking_time?: string;
    }>>;
  };
  const bookings = await bookingService.listBookings({ booking_date: date });
  const requestedTime = minutesFromTime(time);
  const conflict = bookings.find(
    (booking) =>
      ["pending_payment", "confirmed", "in_progress"].includes(booking.status || "") &&
      booking.service_id === serviceId &&
      booking.booking_time &&
      Math.abs(minutesFromTime(booking.booking_time) - requestedTime) <
        BOOKING_WINDOW_MINUTES,
  );

  res.json({
    available: !conflict,
    message: conflict
      ? "This time is no longer available."
      : "Your selected slot is available.",
    conflict_time: conflict?.booking_time,
  });
}

import { describe, expect, it } from "@jest/globals";

import {
  isPaystackEligibleBooking,
  shouldReusePendingPaystackPayment,
} from "../api/store/bookings/payment/route";
import { validateBookingInput } from "../api/store/bookings/route";
import {
  arePaystackCurrenciesEqual,
  isBookingPaystackAmountValid,
  toPaystackAmount,
} from "../lib/paystack";

describe("paystack booking state helpers", () => {
  it("converts whole NGN amounts to Paystack kobo", () => {
    expect(toPaystackAmount(1)).toBe(100);
    expect(toPaystackAmount(12500)).toBe(1_250_000);
  });

  it("rejects unsafe, fractional, or negative payment amounts", () => {
    expect(() => toPaystackAmount(1.5)).toThrow();
    expect(() => toPaystackAmount(-1)).toThrow();
    expect(() => toPaystackAmount(Number.MAX_SAFE_INTEGER)).toThrow();
  });

  it("verifies booking amounts in kobo and accepts pending legacy authorizations", () => {
    expect(isBookingPaystackAmountValid(12500, 12500)).toBe(true);
    expect(isBookingPaystackAmountValid(12500, 1_250_000)).toBe(true);
    expect(isBookingPaystackAmountValid(12500, 12501)).toBe(false);
    expect(isBookingPaystackAmountValid(1.5, 150)).toBe(false);
  });

  it("compares Paystack currencies without case sensitivity", () => {
    expect(arePaystackCurrenciesEqual("NGN", "ngn")).toBe(true);
    expect(arePaystackCurrenciesEqual("USD", "NGN")).toBe(false);
  });

  it("reuses an in-flight payment when the authorization details already exist", () => {
    const booking = {
      id: "b_123",
      payment_status: "pending",
      payment_reference: "ref_123",
      payment_authorization_url: "https://paystack.example/checkout",
      payment_access_code: "access_123",
    };

    expect(shouldReusePendingPaystackPayment(booking)).toBe(true);
  });

  it("blocks offline or already failed bookings from Paystack initialization", () => {
    expect(isPaystackEligibleBooking({ payment_status: "offline" })).toBe(false);
    expect(isPaystackEligibleBooking({ payment_method: "offline" })).toBe(false);
    expect(isPaystackEligibleBooking({ payment_status: "failed" })).toBe(false);
    expect(isPaystackEligibleBooking({ payment_status: "paid" })).toBe(false);
    expect(isPaystackEligibleBooking({ payment_status: "unpaid" })).toBe(true);
  });

  it("rejects malformed or stale booking input", () => {
    expect(
      validateBookingInput({
        service_id: "service_1",
        full_name: "Customer",
        email: "customer@example.com",
        phone: "+2348000000000",
        address: "1 Example Street",
        booking_date: "not-a-date",
        booking_time: "10:00",
      }),
    ).toBe(false);

    expect(
      validateBookingInput({
        service_id: "service_1",
        full_name: "Customer",
        email: "customer@example.com",
        phone: "+2348000000000",
        address: "1 Example Street",
        booking_date: "2099-01-01",
        booking_time: "10:00",
      }),
    ).toBe(true);
  });
});

import { MedusaError } from "@medusajs/framework/utils";

const KOBO_PER_NAIRA = 100;

export function toPaystackAmount(amountInNaira: unknown) {
  if (
    typeof amountInNaira !== "number" ||
    !Number.isSafeInteger(amountInNaira) ||
    amountInNaira < 0
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Payment amount must be a non-negative whole NGN amount",
    );
  }

  const amountInKobo = amountInNaira * KOBO_PER_NAIRA;
  if (!Number.isSafeInteger(amountInKobo)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Payment amount is too large",
    );
  }

  return amountInKobo;
}

export function getPaystackConfig() {
  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  const currency = process.env.PAYSTACK_CURRENCY?.trim() || "NGN";
  const callbackUrl = process.env.PAYSTACK_CALLBACK_URL?.trim();
  const missing = [
    !secretKey && "PAYSTACK_SECRET_KEY",
    !callbackUrl && "PAYSTACK_CALLBACK_URL",
  ].filter((name): name is string => Boolean(name));

  if (!secretKey || !callbackUrl) {
    if (process.env.NODE_ENV !== "production") {
      console.error(
        `[SmileSet] Paystack is not configured. Missing: ${missing.join(", ")}`,
      );
    }
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Paystack is not configured",
    );
  }

  return { secretKey, currency, callbackUrl };
}

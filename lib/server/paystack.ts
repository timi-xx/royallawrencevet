import { createHmac, timingSafeEqual } from "node:crypto";
import {
  CHECKOUT_CURRENCY,
  CheckoutError,
  type PaystackServerConfig,
} from "@/lib/server/checkout-config";

const PAYSTACK_INITIALIZE_URL = "https://api.paystack.co/transaction/initialize";
const PAYSTACK_VERIFY_BASE_URL = "https://api.paystack.co/transaction/verify";
const HEX_SIGNATURE_PATTERN = /^[0-9a-f]+$/i;

export interface InitializePaystackInput {
  email: string;
  amountKobo: number;
  reference: string;
  publicOrderId: string;
}

export interface InitializePaystackOutput {
  authorizationUrl: string;
  reference: string;
}

interface RawPaystackResponse {
  status?: unknown;
  data?: {
    authorization_url?: unknown;
    reference?: unknown;
  } | null;
}

export async function initializePaystackTransaction(
  config: PaystackServerConfig,
  input: InitializePaystackInput
): Promise<InitializePaystackOutput> {
  const payload: Record<string, unknown> = {
    email: input.email,
    amount: input.amountKobo,
    currency: CHECKOUT_CURRENCY,
    reference: input.reference,
    metadata: {
      public_order_id: input.publicOrderId,
    },
  };

  if (config.callbackUrl) {
    payload.callback_url = config.callbackUrl;
  }

  let response: Response;
  try {
    response = await fetch(PAYSTACK_INITIALIZE_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    throw new CheckoutError(
      502,
      "PAYMENT_INIT_FAILED",
      "Unable to initialize payment right now.",
      error
    );
  }

  if (!response.ok) {
    throw new CheckoutError(
      502,
      "PAYMENT_INIT_FAILED",
      "Unable to initialize payment right now."
    );
  }

  let body: RawPaystackResponse;
  try {
    body = (await response.json()) as RawPaystackResponse;
  } catch (error) {
    throw new CheckoutError(
      502,
      "PAYMENT_INIT_FAILED",
      "Unable to initialize payment right now.",
      error
    );
  }

  const authorizationUrl =
    typeof body.data?.authorization_url === "string"
      ? body.data.authorization_url
      : null;
  const reference =
    typeof body.data?.reference === "string" ? body.data.reference : null;

  if (
    body.status !== true ||
    !authorizationUrl ||
    !reference ||
    reference !== input.reference
  ) {
    throw new CheckoutError(
      502,
      "PAYMENT_INIT_FAILED",
      "Unable to initialize payment right now."
    );
  }

  return {
    authorizationUrl,
    reference,
  };
}

export interface VerifiedPaystackTransaction {
  reference: string;
  status: string;
  amountKobo: number;
  currency: string;
  paidAtIso: string | null;
}

interface RawPaystackVerifyResponse {
  status?: unknown;
  data?: {
    reference?: unknown;
    status?: unknown;
    amount?: unknown;
    currency?: unknown;
    paid_at?: unknown;
  } | null;
}

/**
 * Verifies Paystack webhook authenticity using HMAC SHA-512 over the raw request
 * body bytes and a constant-time comparison against `x-paystack-signature`.
 */
export function verifyPaystackSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretKey: string
): boolean {
  if (!signatureHeader || !secretKey) {
    return false;
  }

  const trimmedSig = signatureHeader.trim();
  if (!HEX_SIGNATURE_PATTERN.test(trimmedSig)) {
    return false;
  }

  const expectedHex = createHmac("sha512", secretKey)
    .update(rawBody, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const receivedBuf = Buffer.from(trimmedSig.toLowerCase(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Server-side verification against Paystack's Verify Transaction API.
 * Never trusts browser redirect query parameters or unverified webhook bodies.
 */
export async function verifyPaystackTransaction(
  config: PaystackServerConfig,
  reference: string
): Promise<VerifiedPaystackTransaction> {
  let response: Response;
  try {
    response = await fetch(
      `${PAYSTACK_VERIFY_BASE_URL}/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${config.secretKey}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );
  } catch (error) {
    throw new CheckoutError(
      502,
      "PAYMENT_VERIFY_FAILED",
      "Unable to verify payment right now.",
      error
    );
  }

  if (!response.ok) {
    throw new CheckoutError(
      502,
      "PAYMENT_VERIFY_FAILED",
      "Unable to verify payment right now."
    );
  }

  let body: RawPaystackVerifyResponse;
  try {
    body = (await response.json()) as RawPaystackVerifyResponse;
  } catch (error) {
    throw new CheckoutError(
      502,
      "PAYMENT_VERIFY_FAILED",
      "Unable to verify payment right now.",
      error
    );
  }

  const dataRef =
    typeof body.data?.reference === "string" ? body.data.reference : null;
  const dataStatus =
    typeof body.data?.status === "string"
      ? body.data.status.trim().toLowerCase()
      : null;
  const dataAmount =
    typeof body.data?.amount === "number" && Number.isInteger(body.data.amount)
      ? body.data.amount
      : null;
  const dataCurrency =
    typeof body.data?.currency === "string"
      ? body.data.currency.trim().toUpperCase()
      : null;
  const rawPaidAt =
    typeof body.data?.paid_at === "string" ? body.data.paid_at.trim() : null;

  if (
    body.status !== true ||
    !dataRef ||
    !dataStatus ||
    dataAmount === null ||
    dataAmount < 0 ||
    !dataCurrency
  ) {
    throw new CheckoutError(
      502,
      "PAYMENT_VERIFY_FAILED",
      "Unable to verify payment right now."
    );
  }

  let paidAtIso: string | null = null;
  if (rawPaidAt) {
    const parsedTime = Date.parse(rawPaidAt);
    if (Number.isFinite(parsedTime)) {
      paidAtIso = new Date(parsedTime).toISOString();
    }
  }

  return {
    reference: dataRef,
    status: dataStatus,
    amountKobo: dataAmount,
    currency: dataCurrency,
    paidAtIso,
  };
}

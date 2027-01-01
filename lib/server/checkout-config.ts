export const CHECKOUT_SHIPPING_COUNTRY_CODE = "NG" as const;
export const CHECKOUT_MIN_TOTAL_UNITS = 6;
export const CHECKOUT_CURRENCY = "NGN" as const;

/**
 * Single server-controlled source for the flat Nigeria shipping fee (in kobo).
 * Current approved rate: ₦5,000 = 500000 kobo anywhere in Nigeria.
 * May be overridden via the server-only NIGERIA_SHIPPING_FEE_KOBO env var.
 */
export const DEFAULT_NIGERIA_SHIPPING_FEE_KOBO = 500_000;

export class CheckoutError extends Error {
  readonly status: number;
  readonly code: string;
  readonly publicMessage: string;

  constructor(status: number, code: string, publicMessage: string, cause?: unknown) {
    super(publicMessage, cause !== undefined ? { cause } : undefined);
    this.name = "CheckoutError";
    this.status = status;
    this.code = code;
    this.publicMessage = publicMessage;
  }
}

export interface SupabaseServerConfig {
  url: string;
  secretKey: string;
}

export interface PaystackServerConfig {
  secretKey: string;
  callbackUrl: string | null;
}

export interface ResendServerConfig {
  apiKey: string;
  fromEmail: string;
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getNigeriaShippingFeeKobo(env: NodeJS.ProcessEnv = process.env): number {
  const rawOverride = env.NIGERIA_SHIPPING_FEE_KOBO?.trim();
  if (!rawOverride) {
    return DEFAULT_NIGERIA_SHIPPING_FEE_KOBO;
  }

  if (!/^\d+$/.test(rawOverride)) {
    throw new CheckoutError(
      503,
      "CHECKOUT_CONFIG_ERROR",
      "Checkout service is currently unavailable."
    );
  }

  const parsed = Number.parseInt(rawOverride, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new CheckoutError(
      503,
      "CHECKOUT_CONFIG_ERROR",
      "Checkout service is currently unavailable."
    );
  }

  return parsed;
}

export function getSupabaseServerConfig(
  env: NodeJS.ProcessEnv = process.env
): SupabaseServerConfig {
  const rawUrl = env.SUPABASE_URL?.trim();
  const secretKey =
    env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!rawUrl || !secretKey || !isValidHttpUrl(rawUrl)) {
    throw new CheckoutError(
      503,
      "CHECKOUT_CONFIG_ERROR",
      "Checkout service is currently unavailable."
    );
  }

  return {
    url: rawUrl.replace(/\/+$/, ""),
    secretKey,
  };
}

export function getPaystackServerConfig(
  env: NodeJS.ProcessEnv = process.env
): PaystackServerConfig {
  const secretKey = env.PAYSTACK_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new CheckoutError(
      503,
      "CHECKOUT_CONFIG_ERROR",
      "Checkout service is currently unavailable."
    );
  }

  const rawCallbackUrl = env.PAYSTACK_CALLBACK_URL?.trim();
  if (rawCallbackUrl && !isValidHttpUrl(rawCallbackUrl)) {
    throw new CheckoutError(
      503,
      "CHECKOUT_CONFIG_ERROR",
      "Checkout service is currently unavailable."
    );
  }

  return {
    secretKey,
    callbackUrl: rawCallbackUrl || null,
  };
}

/**
 * Returns Resend server configuration if both RESEND_API_KEY and RESEND_FROM_EMAIL
 * are set; returns null when unconfigured so payment verification keeps working
 * cleanly in local/dev environments without email credentials.
 */
export function getResendServerConfig(
  env: NodeJS.ProcessEnv = process.env
): ResendServerConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const fromEmail = env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !fromEmail) {
    return null;
  }

  return {
    apiKey,
    fromEmail,
  };
}

import {
  CheckoutError,
  CHECKOUT_CURRENCY,
  getPaystackServerConfig,
  getResendServerConfig,
  getSupabaseServerConfig,
  type PaystackServerConfig,
  type ResendServerConfig,
  type SupabaseServerConfig,
} from "@/lib/server/checkout-config";
import {
  verifyPaystackSignature,
  verifyPaystackTransaction,
  type VerifiedPaystackTransaction,
} from "@/lib/server/paystack";
import {
  sendOrderConfirmationEmail,
  type OrderConfirmationEmailInput,
  type SendOrderConfirmationEmailResult,
} from "@/lib/server/resend";
import {
  claimOrderConfirmationEmail,
  fetchOrderByPaystackReference,
  markOrderConfirmationEmailSent,
  markOrderPaidAtomically,
  markPendingOrderFailed,
  releaseOrderConfirmationEmailClaim,
  type OrderEmailClaimOutcome,
  type OrderPaymentRecord,
} from "@/lib/server/supabase-rest";

const PAYSTACK_REF_PATTERN = /^[A-Za-z0-9_-]{6,100}$/;
const CONFIRMATION_EMAIL_LEASE_MS = 5 * 60 * 1000;

export type ConfirmationEmailStatus =
  | "sent"
  | "already_handled"
  | "skipped_unconfigured"
  | "skipped_schema_not_ready"
  | "failed_retryable";

export interface PaymentVerificationDependencies {
  getSupabaseConfig: () => SupabaseServerConfig;
  getPaystackConfig: () => PaystackServerConfig;
  getResendConfig: () => ResendServerConfig | null;
  fetchOrderByReference: (
    config: SupabaseServerConfig,
    reference: string
  ) => Promise<OrderPaymentRecord | null>;
  verifyTransaction: (
    config: PaystackServerConfig,
    reference: string
  ) => Promise<VerifiedPaystackTransaction>;
  markOrderPaid: (
    config: SupabaseServerConfig,
    orderId: string,
    paidAtIso: string
  ) => Promise<"updated" | "not_pending">;
  markOrderFailed: (config: SupabaseServerConfig, orderId: string) => Promise<void>;
  claimConfirmationEmail: (
    config: SupabaseServerConfig,
    orderId: string,
    claimedAtIso: string,
    staleBeforeIso: string
  ) => Promise<OrderEmailClaimOutcome>;
  markConfirmationEmailSent: (
    config: SupabaseServerConfig,
    orderId: string,
    sentAtIso: string,
    emailId: string | null
  ) => Promise<void>;
  releaseConfirmationEmailClaim: (
    config: SupabaseServerConfig,
    orderId: string,
    claimedAtIso: string
  ) => Promise<void>;
  sendConfirmationEmail: (
    config: ResendServerConfig,
    input: OrderConfirmationEmailInput
  ) => Promise<SendOrderConfirmationEmailResult>;
  nowIso: () => string;
}

const defaultDependencies: PaymentVerificationDependencies = {
  getSupabaseConfig: () => getSupabaseServerConfig(),
  getPaystackConfig: () => getPaystackServerConfig(),
  getResendConfig: () => getResendServerConfig(),
  fetchOrderByReference: fetchOrderByPaystackReference,
  verifyTransaction: verifyPaystackTransaction,
  markOrderPaid: markOrderPaidAtomically,
  markOrderFailed: markPendingOrderFailed,
  claimConfirmationEmail: claimOrderConfirmationEmail,
  markConfirmationEmailSent: markOrderConfirmationEmailSent,
  releaseConfirmationEmailClaim: releaseOrderConfirmationEmailClaim,
  sendConfirmationEmail: sendOrderConfirmationEmail,
  nowIso: () => new Date().toISOString(),
};

export interface PaymentVerificationResult {
  status: "paid" | "already_paid" | "pending" | "failed";
  publicOrderId: string;
  reference: string;
  confirmationEmailStatus?: ConfirmationEmailStatus;
}

export interface WebhookProcessResult {
  status: "paid" | "already_paid" | "pending" | "failed" | "ignored";
  publicOrderId?: string;
}

/**
 * Sends the payment confirmation email at most once for any verified paid order
 * (guest or signed-in), always to the `customerEmail` stored on that order at
 * checkout. Never reads customer profiles, never throws into payment verification,
 * and releases its DB lease on transient failures so repeated callbacks/webhooks
 * can retry safely without duplicate sends.
 */
async function attemptOrderConfirmationEmail(
  supabaseConfig: SupabaseServerConfig,
  order: OrderPaymentRecord,
  deps: PaymentVerificationDependencies
): Promise<ConfirmationEmailStatus> {
  const resendConfig = deps.getResendConfig();
  if (!resendConfig) {
    return "skipped_unconfigured";
  }

  const claimedAtIso = deps.nowIso();
  const claimedAtMs = Date.parse(claimedAtIso);
  const staleBeforeIso = new Date(
    (Number.isFinite(claimedAtMs) ? claimedAtMs : Date.now()) -
      CONFIRMATION_EMAIL_LEASE_MS
  ).toISOString();

  const claimOutcome = await deps.claimConfirmationEmail(
    supabaseConfig,
    order.id,
    claimedAtIso,
    staleBeforeIso
  );

  if (claimOutcome === "schema_not_ready") {
    return "skipped_schema_not_ready";
  }

  if (claimOutcome !== "claimed") {
    return "already_handled";
  }

  let sendResult: SendOrderConfirmationEmailResult;
  try {
    sendResult = await deps.sendConfirmationEmail(resendConfig, {
      publicOrderId: order.publicOrderId,
      customerFirstName: order.customerFirstName,
      customerEmail: order.customerEmail,
      shippingAddress: order.shippingAddress,
      shippingCity: order.shippingCity,
      shippingState: order.shippingState,
      shippingPostalCode: order.shippingPostalCode,
      customOrderDetails: order.customOrderDetails,
      subtotalKobo: order.subtotalKobo,
      shippingFeeKobo: order.shippingFeeKobo,
      totalKobo: order.totalKobo,
    });
  } catch {
    sendResult = { sent: false };
  }

  if (!sendResult.sent) {
    await deps.releaseConfirmationEmailClaim(
      supabaseConfig,
      order.id,
      claimedAtIso
    );
    return "failed_retryable";
  }

  await deps.markConfirmationEmailSent(
    supabaseConfig,
    order.id,
    deps.nowIso(),
    sendResult.emailId
  );
  return "sent";
}

export function normalizePaystackReference(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!PAYSTACK_REF_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Verifies a Paystack transaction server-side against both the Paystack API and
 * the stored pending order record. Safe to call repeatedly across callbacks and webhooks.
 */
export async function verifyAndFinalizeOrderPayment(
  rawReference: string | null,
  deps: PaymentVerificationDependencies = defaultDependencies
): Promise<PaymentVerificationResult> {
  const reference = normalizePaystackReference(rawReference);
  if (!reference) {
    throw new CheckoutError(
      400,
      "INVALID_REFERENCE",
      "A valid payment reference is required."
    );
  }

  const supabaseConfig = deps.getSupabaseConfig();
  const paystackConfig = deps.getPaystackConfig();

  const order = await deps.fetchOrderByReference(supabaseConfig, reference);
  if (!order) {
    throw new CheckoutError(
      404,
      "ORDER_NOT_FOUND",
      "Order reference was not found."
    );
  }

  // Idempotency fast-path: already-paid orders are never mutated or re-processed,
  // while still allowing a retry-safe confirmation email if not yet sent.
  if (order.paymentStatus === "paid") {
    const confirmationEmailStatus = await attemptOrderConfirmationEmail(
      supabaseConfig,
      order,
      deps
    );
    return {
      status: "already_paid",
      publicOrderId: order.publicOrderId,
      reference: order.paystackReference,
      confirmationEmailStatus,
    };
  }

  if (order.paymentStatus !== "pending") {
    return {
      status: "failed",
      publicOrderId: order.publicOrderId,
      reference: order.paystackReference,
    };
  }

  // Always confirm transaction status, reference, currency, and exact amount with Paystack.
  const verified = await deps.verifyTransaction(paystackConfig, reference);

  if (
    verified.reference !== order.paystackReference ||
    verified.currency !== CHECKOUT_CURRENCY ||
    order.currency !== CHECKOUT_CURRENCY ||
    order.totalKobo !== order.subtotalKobo + order.shippingFeeKobo ||
    verified.amountKobo !== order.totalKobo
  ) {
    throw new CheckoutError(
      409,
      "PAYMENT_MISMATCH",
      "Payment verification did not match the expected order amount."
    );
  }

  if (verified.status === "success") {
    const paidAtIso = verified.paidAtIso ?? deps.nowIso();
    const outcome = await deps.markOrderPaid(supabaseConfig, order.id, paidAtIso);
    if (outcome === "updated") {
      const confirmationEmailStatus = await attemptOrderConfirmationEmail(
        supabaseConfig,
        order,
        deps
      );
      return {
        status: "paid",
        publicOrderId: order.publicOrderId,
        reference: order.paystackReference,
        confirmationEmailStatus,
      };
    }

    // Concurrent update occurred — re-read authoritative order state.
    const latest = await deps.fetchOrderByReference(supabaseConfig, reference);
    if (latest?.paymentStatus === "paid") {
      const confirmationEmailStatus = await attemptOrderConfirmationEmail(
        supabaseConfig,
        latest,
        deps
      );
      return {
        status: "already_paid",
        publicOrderId: latest.publicOrderId,
        reference: latest.paystackReference,
        confirmationEmailStatus,
      };
    }

    return {
      status: latest?.paymentStatus === "failed" ? "failed" : "pending",
      publicOrderId: order.publicOrderId,
      reference: order.paystackReference,
    };
  }

  if (verified.status === "failed" || verified.status === "abandoned") {
    await deps.markOrderFailed(supabaseConfig, order.id);
    return {
      status: "failed",
      publicOrderId: order.publicOrderId,
      reference: order.paystackReference,
    };
  }

  return {
    status: "pending",
    publicOrderId: order.publicOrderId,
    reference: order.paystackReference,
  };
}

interface RawWebhookPayload {
  event?: unknown;
  data?: {
    reference?: unknown;
  } | null;
}

/**
 * Validates the raw Paystack HMAC SHA-512 webhook signature before parsing JSON,
 * then verifies charge events server-side via the Paystack Verify API.
 */
export async function processPaystackWebhook(
  rawBody: string,
  signatureHeader: string | null,
  deps: PaymentVerificationDependencies = defaultDependencies
): Promise<WebhookProcessResult> {
  const paystackConfig = deps.getPaystackConfig();

  const validSignature = verifyPaystackSignature(
    rawBody,
    signatureHeader,
    paystackConfig.secretKey
  );
  if (!validSignature) {
    throw new CheckoutError(
      401,
      "INVALID_WEBHOOK_SIGNATURE",
      "Invalid webhook signature."
    );
  }

  let payload: RawWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as RawWebhookPayload;
  } catch {
    throw new CheckoutError(
      400,
      "INVALID_WEBHOOK_PAYLOAD",
      "Invalid webhook payload."
    );
  }

  const eventName = typeof payload.event === "string" ? payload.event : null;
  if (eventName !== "charge.success" && eventName !== "charge.failed") {
    return { status: "ignored" };
  }

  const rawRef =
    typeof payload.data?.reference === "string" ? payload.data.reference : null;
  const reference = normalizePaystackReference(rawRef);
  if (!reference) {
    throw new CheckoutError(
      400,
      "INVALID_REFERENCE",
      "Missing or invalid payment reference."
    );
  }

  try {
    const result = await verifyAndFinalizeOrderPayment(reference, deps);
    return {
      status: result.status,
      publicOrderId: result.publicOrderId,
    };
  } catch (error) {
    // Unknown reference on an authentic Paystack webhook should be acknowledged safely
    // without failing endlessly on unrelated transactions in the same Paystack account.
    if (error instanceof CheckoutError && error.code === "ORDER_NOT_FOUND") {
      return { status: "ignored" };
    }
    throw error;
  }
}

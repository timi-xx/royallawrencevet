import {
  CHECKOUT_MIN_TOTAL_UNITS,
  CheckoutError,
  getNigeriaShippingFeeKobo,
  getPaystackServerConfig,
  getSupabaseServerConfig,
  type PaystackServerConfig,
  type SupabaseServerConfig,
} from "@/lib/server/checkout-config";
import {
  initializePaystackTransaction,
  type InitializePaystackInput,
  type InitializePaystackOutput,
} from "@/lib/server/paystack";
import {
  createPendingOrderWithItems,
  fetchActiveProductVariants,
  markPendingOrderFailed,
  type AuthoritativeProductVariant,
  type CreatedPendingOrder,
  type CreatePendingOrderInput,
} from "@/lib/server/supabase-rest";
import {
  resolveVerifiedCustomerId,
  type ResolveCookieCustomerId,
} from "@/lib/server/supabase-auth";
import { validateCheckoutStartRequest } from "@/lib/validation/checkout";

export interface CheckoutStartOptions {
  authorizationHeader?: string | null;
  resolveCookieCustomerId?: ResolveCookieCustomerId;
}

export interface CheckoutStartDependencies {
  getSupabaseConfig: () => SupabaseServerConfig;
  getPaystackConfig: () => PaystackServerConfig;
  getShippingFeeKobo: () => number;
  resolveCustomerId: (
    config: SupabaseServerConfig,
    authorizationHeader: string | null,
    resolveCookieCustomerId?: ResolveCookieCustomerId
  ) => Promise<string | null>;
  fetchActiveVariants: (
    config: SupabaseServerConfig,
    variantIds: string[]
  ) => Promise<AuthoritativeProductVariant[]>;
  createPendingOrder: (
    config: SupabaseServerConfig,
    input: CreatePendingOrderInput
  ) => Promise<CreatedPendingOrder>;
  markOrderFailed: (config: SupabaseServerConfig, orderId: string) => Promise<void>;
  initializePaystack: (
    config: PaystackServerConfig,
    input: InitializePaystackInput
  ) => Promise<InitializePaystackOutput>;
}

const defaultDependencies: CheckoutStartDependencies = {
  getSupabaseConfig: () => getSupabaseServerConfig(),
  getPaystackConfig: () => getPaystackServerConfig(),
  getShippingFeeKobo: () => getNigeriaShippingFeeKobo(),
  resolveCustomerId: (config, authorizationHeader, resolveCookieCustomerId) =>
    resolveVerifiedCustomerId(
      config,
      authorizationHeader,
      undefined,
      resolveCookieCustomerId
    ),
  fetchActiveVariants: fetchActiveProductVariants,
  createPendingOrder: createPendingOrderWithItems,
  markOrderFailed: markPendingOrderFailed,
  initializePaystack: initializePaystackTransaction,
};

export interface CheckoutStartResponse {
  authorizationUrl: string;
  reference: string;
}

/**
 * Validates checkout input, prices the order strictly from Supabase, adds the single
 * server-controlled Nigeria shipping fee, inserts a pending order + item snapshots,
 * and initializes Paystack without marking the order paid.
 */
export async function startCheckout(
  rawPayload: unknown,
  deps: CheckoutStartDependencies = defaultDependencies,
  options: CheckoutStartOptions = {}
): Promise<CheckoutStartResponse> {
  const validation = validateCheckoutStartRequest(rawPayload);
  if (!validation.ok) {
    throw new CheckoutError(400, validation.code, validation.message);
  }

  const supabaseConfig = deps.getSupabaseConfig();
  const paystackConfig = deps.getPaystackConfig();
  const shippingFeeKobo = deps.getShippingFeeKobo();

  const customerId = await deps.resolveCustomerId(
    supabaseConfig,
    options.authorizationHeader ?? null,
    options.resolveCookieCustomerId
  );

  const request = validation.data;
  const requestedIds = request.items.map((item) => item.variantId);
  const activeVariants = await deps.fetchActiveVariants(supabaseConfig, requestedIds);

  const variantById = new Map(activeVariants.map((variant) => [variant.id, variant]));
  let subtotalKobo = 0;
  let totalActualUnits = 0;

  const orderItems = request.items.map((item) => {
    const variant = variantById.get(item.variantId);
    if (!variant) {
      throw new CheckoutError(
        400,
        "INVALID_PRODUCT_VARIANT",
        "One or more selected products are unavailable."
      );
    }

    const lineUnits = item.quantity * variant.unitsPerPackage;
    totalActualUnits += lineUnits;
    if (!Number.isSafeInteger(totalActualUnits) || lineUnits <= 0) {
      throw new CheckoutError(
        400,
        "INVALID_QUANTITY",
        "Requested quantity exceeds the supported limit."
      );
    }

    const lineTotalKobo = variant.priceKobo * item.quantity;
    if (!Number.isSafeInteger(lineTotalKobo) || lineTotalKobo <= 0) {
      throw new CheckoutError(
        400,
        "INVALID_QUANTITY",
        "Requested quantity exceeds the supported limit."
      );
    }

    subtotalKobo += lineTotalKobo;
    if (!Number.isSafeInteger(subtotalKobo)) {
      throw new CheckoutError(
        400,
        "INVALID_TOTAL",
        "Unable to calculate order total."
      );
    }

    return {
      productId: variant.productId,
      variantId: variant.id,
      productName: variant.productName,
      sizeLabel: variant.sizeLabel,
      packageType: variant.packageType,
      unitsPerPackage: variant.unitsPerPackage,
      quantity: item.quantity,
      unitPriceKobo: variant.priceKobo,
    };
  });

  if (totalActualUnits < CHECKOUT_MIN_TOTAL_UNITS) {
    throw new CheckoutError(
      400,
      "MINIMUM_UNITS_NOT_MET",
      `Orders require at least ${CHECKOUT_MIN_TOTAL_UNITS} total product units before checkout.`
    );
  }

  const totalKobo = subtotalKobo + shippingFeeKobo;
  if (!Number.isSafeInteger(totalKobo) || totalKobo <= 0) {
    throw new CheckoutError(
      500,
      "INVALID_TOTAL",
      "Unable to calculate order total."
    );
  }

  const pendingOrder = await deps.createPendingOrder(supabaseConfig, {
    customerId,
    customerFirstName: request.firstName,
    customerLastName: request.lastName,
    customerPhone: request.phone,
    customerEmail: request.email,
    shippingAddress: request.address,
    shippingCity: request.city,
    shippingState: request.state,
    shippingPostalCode: request.postalCode,
    shippingCountryCode: request.countryCode,
    customOrderDetails: request.customOrderDetails,
    subtotalKobo,
    shippingFeeKobo,
    totalKobo,
    items: orderItems,
  });

  try {
    const paystack = await deps.initializePaystack(paystackConfig, {
      email: request.email,
      amountKobo: totalKobo,
      reference: pendingOrder.paystackReference,
      publicOrderId: pendingOrder.publicOrderId,
    });

    return {
      authorizationUrl: paystack.authorizationUrl,
      reference: paystack.reference,
    };
  } catch (error) {
    await deps.markOrderFailed(supabaseConfig, pendingOrder.id);
    if (error instanceof CheckoutError) {
      throw error;
    }
    throw new CheckoutError(
      502,
      "PAYMENT_INIT_FAILED",
      "Unable to initialize payment right now.",
      error
    );
  }
}

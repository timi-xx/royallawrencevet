import { randomUUID } from "node:crypto";
import {
  CHECKOUT_CURRENCY,
  CHECKOUT_SHIPPING_COUNTRY_CODE,
  CheckoutError,
  type SupabaseServerConfig,
} from "@/lib/server/checkout-config";
import { isProductSize } from "@/lib/cart-utils";
import type { PackageType, ProductSize } from "@/types/site";

const EXPECTED_UNITS_BY_PACKAGE: Record<PackageType, 1 | 6 | 12> = {
  single: 1,
  half_box: 6,
  full_box: 12,
};

function isPackageType(value: unknown): value is PackageType {
  return value === "single" || value === "half_box" || value === "full_box";
}

export interface AuthoritativeProductVariant {
  id: string;
  productId: string;
  productName: string;
  sizeLabel: string;
  packageType: PackageType;
  unitsPerPackage: 1 | 6 | 12;
  priceKobo: number;
  currency: typeof CHECKOUT_CURRENCY;
}

export interface CreatePendingOrderInput {
  customerId: string | null;
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string | null;
  shippingCountryCode: typeof CHECKOUT_SHIPPING_COUNTRY_CODE;
  customOrderDetails: string | null;
  subtotalKobo: number;
  shippingFeeKobo: number;
  totalKobo: number;
  items: Array<{
    productId: string;
    variantId: string;
    productName: string;
    sizeLabel: string;
    packageType: PackageType;
    unitsPerPackage: 1 | 6 | 12;
    quantity: number;
    unitPriceKobo: number;
  }>;
}

export interface CreatedPendingOrder {
  id: string;
  publicOrderId: string;
  paystackReference: string;
}

interface RawVariantRow {
  id?: unknown;
  product_id?: unknown;
  size_label?: unknown;
  package_type?: unknown;
  units_per_package?: unknown;
  price_kobo?: unknown;
  currency?: unknown;
  product?: {
    order_name?: unknown;
    display_name?: unknown;
  } | null;
}

interface RawCreatedOrderRow {
  id?: unknown;
  public_order_id?: unknown;
  paystack_reference?: unknown;
}

function buildHeaders(secretKey: string, extra?: Record<string, string>): Headers {
  return new Headers({
    apikey: secretKey,
    Authorization: `Bearer ${secretKey}`,
    "Content-Type": "application/json",
    ...extra,
  });
}

function generatePaystackReference(): string {
  return `RLPAY-${randomUUID().replaceAll("-", "").toUpperCase()}`;
}

export interface PublicCatalogueVariant {
  id: string;
  productOrderName: string;
  productDisplayName: string;
  productSlug: string;
  sizeLabel: ProductSize;
  packageType: PackageType;
  unitsPerPackage: 1 | 6 | 12;
  priceKobo: number;
  currency: typeof CHECKOUT_CURRENCY;
}

interface RawCatalogueVariantRow extends RawVariantRow {
  sort_order?: unknown;
  product?: {
    slug?: unknown;
    order_name?: unknown;
    display_name?: unknown;
    sort_order?: unknown;
  } | null;
}

export async function fetchActiveCatalogueVariants(
  config: SupabaseServerConfig
): Promise<PublicCatalogueVariant[]> {
  const query = new URLSearchParams({
    select:
      "id,size_label,package_type,units_per_package,price_kobo,currency,sort_order,product:products!inner(slug,order_name,display_name,sort_order,is_active)",
    is_active: "eq.true",
    "product.is_active": "eq.true",
    order: "sort_order.asc",
  });

  const response = await fetch(
    `${config.url}/rest/v1/product_variants?${query.toString()}`,
    {
      method: "GET",
      headers: buildHeaders(config.secretKey),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new CheckoutError(
      502,
      "CATALOGUE_LOOKUP_FAILED",
      "Unable to load products right now."
    );
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) {
    throw new CheckoutError(
      502,
      "CATALOGUE_LOOKUP_FAILED",
      "Unable to load products right now."
    );
  }

  const parsed: Array<{
    productSort: number;
    variantSort: number;
    variant: PublicCatalogueVariant;
  }> = [];

  for (const row of rows as RawCatalogueVariantRow[]) {
    // Skip sizes this build does not sell (e.g. 200ml before the catalogue
    // migration is applied) instead of failing the whole catalogue.
    if (!isProductSize(row.size_label)) continue;
    const sizeLabel = row.size_label;
    const id = typeof row.id === "string" ? row.id.toLowerCase() : null;
    const packageType = isPackageType(row.package_type) ? row.package_type : null;
    const unitsPerPackage =
      packageType !== null &&
      row.units_per_package === EXPECTED_UNITS_BY_PACKAGE[packageType]
        ? EXPECTED_UNITS_BY_PACKAGE[packageType]
        : null;
    const priceKobo =
      typeof row.price_kobo === "number" && Number.isInteger(row.price_kobo)
        ? row.price_kobo
        : null;
    const currency = row.currency;
    const productSlug =
      typeof row.product?.slug === "string" ? row.product.slug : null;
    const productOrderName =
      typeof row.product?.order_name === "string" ? row.product.order_name : null;
    const productDisplayName =
      typeof row.product?.display_name === "string"
        ? row.product.display_name
        : productOrderName;
    const productSort =
      typeof row.product?.sort_order === "number" ? row.product.sort_order : 999;
    const variantSort =
      typeof row.sort_order === "number" ? row.sort_order : 999;

    if (
      !id ||
      !packageType ||
      unitsPerPackage === null ||
      priceKobo === null ||
      priceKobo <= 0 ||
      currency !== CHECKOUT_CURRENCY ||
      !productSlug ||
      !productOrderName ||
      !productDisplayName
    ) {
      throw new CheckoutError(
        502,
        "CATALOGUE_DATA_INVALID",
        "Unable to load products right now."
      );
    }

    parsed.push({
      productSort,
      variantSort,
      variant: {
        id,
        productOrderName,
        productDisplayName,
        productSlug,
        sizeLabel,
        packageType,
        unitsPerPackage,
        priceKobo,
        currency: CHECKOUT_CURRENCY,
      },
    });
  }

  parsed.sort(
    (a, b) => a.productSort - b.productSort || a.variantSort - b.variantSort
  );

  return parsed.map((entry) => entry.variant);
}

export async function fetchActiveProductVariants(
  config: SupabaseServerConfig,
  variantIds: string[]
): Promise<AuthoritativeProductVariant[]> {
  const uniqueIds = Array.from(new Set(variantIds));
  const query = new URLSearchParams({
    select:
      "id,product_id,size_label,package_type,units_per_package,price_kobo,currency,product:products!inner(order_name,display_name,is_active)",
    id: `in.(${uniqueIds.join(",")})`,
    is_active: "eq.true",
    "product.is_active": "eq.true",
  });

  const response = await fetch(`${config.url}/rest/v1/product_variants?${query.toString()}`, {
    method: "GET",
    headers: buildHeaders(config.secretKey),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new CheckoutError(
      502,
      "CATALOGUE_LOOKUP_FAILED",
      "Unable to verify selected products right now."
    );
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) {
    throw new CheckoutError(
      502,
      "CATALOGUE_LOOKUP_FAILED",
      "Unable to verify selected products right now."
    );
  }

  const variants: AuthoritativeProductVariant[] = [];
  for (const row of rows as RawVariantRow[]) {
    const id = typeof row.id === "string" ? row.id.toLowerCase() : null;
    const productId = typeof row.product_id === "string" ? row.product_id : null;
    const sizeLabel = typeof row.size_label === "string" ? row.size_label : null;
    const packageType = isPackageType(row.package_type) ? row.package_type : null;
    const unitsPerPackage =
      packageType !== null && row.units_per_package === EXPECTED_UNITS_BY_PACKAGE[packageType]
        ? EXPECTED_UNITS_BY_PACKAGE[packageType]
        : null;
    const priceKobo =
      typeof row.price_kobo === "number" && Number.isInteger(row.price_kobo)
        ? row.price_kobo
        : null;
    const currency = row.currency;
    const productName =
      typeof row.product?.order_name === "string"
        ? row.product.order_name
        : typeof row.product?.display_name === "string"
          ? row.product.display_name
          : null;

    if (
      !id ||
      !productId ||
      !sizeLabel ||
      !packageType ||
      unitsPerPackage === null ||
      priceKobo === null ||
      priceKobo <= 0 ||
      currency !== CHECKOUT_CURRENCY ||
      !productName
    ) {
      throw new CheckoutError(
        502,
        "CATALOGUE_DATA_INVALID",
        "Unable to verify selected products right now."
      );
    }

    variants.push({
      id,
      productId,
      productName,
      sizeLabel,
      packageType,
      unitsPerPackage,
      priceKobo,
      currency: CHECKOUT_CURRENCY,
    });
  }

  return variants;
}

export async function createPendingOrderWithItems(
  config: SupabaseServerConfig,
  input: CreatePendingOrderInput
): Promise<CreatedPendingOrder> {
  const paystackReference = generatePaystackReference();

  const orderResponse = await fetch(`${config.url}/rest/v1/orders`, {
    method: "POST",
    headers: buildHeaders(config.secretKey, {
      Prefer: "return=representation",
    }),
    body: JSON.stringify({
      customer_id: input.customerId,
      customer_first_name: input.customerFirstName,
      customer_last_name: input.customerLastName,
      customer_phone: input.customerPhone,
      customer_email: input.customerEmail,
      shipping_address: input.shippingAddress,
      shipping_city: input.shippingCity,
      shipping_state: input.shippingState,
      shipping_postal_code: input.shippingPostalCode,
      shipping_country_code: input.shippingCountryCode,
      custom_order_details: input.customOrderDetails,
      payment_status: "pending",
      delivery_status: null,
      currency: CHECKOUT_CURRENCY,
      subtotal_kobo: input.subtotalKobo,
      shipping_fee_kobo: input.shippingFeeKobo,
      total_kobo: input.totalKobo,
      paystack_reference: paystackReference,
      paid_at: null,
    }),
    cache: "no-store",
  });

  if (!orderResponse.ok) {
    throw new CheckoutError(
      502,
      "ORDER_CREATE_FAILED",
      "Unable to create your order right now."
    );
  }

  const orderRows: unknown = await orderResponse.json();
  const createdOrder = Array.isArray(orderRows)
    ? (orderRows[0] as RawCreatedOrderRow | undefined)
    : undefined;

  if (
    !createdOrder ||
    typeof createdOrder.id !== "string" ||
    typeof createdOrder.public_order_id !== "string" ||
    typeof createdOrder.paystack_reference !== "string"
  ) {
    throw new CheckoutError(
      502,
      "ORDER_CREATE_FAILED",
      "Unable to create your order right now."
    );
  }

  const itemPayload = input.items.map((item) => ({
    order_id: createdOrder.id,
    product_id: item.productId,
    variant_id: item.variantId,
    product_name: item.productName,
    size_label: item.sizeLabel,
    package_type: item.packageType,
    units_per_package: item.unitsPerPackage,
    quantity: item.quantity,
    unit_price_kobo: item.unitPriceKobo,
    currency: CHECKOUT_CURRENCY,
  }));

  const itemsResponse = await fetch(`${config.url}/rest/v1/order_items`, {
    method: "POST",
    headers: buildHeaders(config.secretKey, {
      Prefer: "return=minimal",
    }),
    body: JSON.stringify(itemPayload),
    cache: "no-store",
  });

  if (!itemsResponse.ok) {
    // Best-effort cleanup so no orphan pending order without items remains.
    await fetch(
      `${config.url}/rest/v1/orders?id=eq.${encodeURIComponent(createdOrder.id)}&payment_status=eq.pending`,
      {
        method: "DELETE",
        headers: buildHeaders(config.secretKey),
        cache: "no-store",
      }
    ).catch(() => undefined);

    throw new CheckoutError(
      502,
      "ORDER_ITEMS_CREATE_FAILED",
      "Unable to save your order items right now."
    );
  }

  return {
    id: createdOrder.id,
    publicOrderId: createdOrder.public_order_id,
    paystackReference: createdOrder.paystack_reference,
  };
}

export interface OrderPaymentRecord {
  id: string;
  publicOrderId: string;
  paystackReference: string;
  customerId: string | null;
  customerFirstName: string;
  customerEmail: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string | null;
  customOrderDetails: string | null;
  paymentStatus: "pending" | "paid" | "failed";
  deliveryStatus: string | null;
  currency: string;
  subtotalKobo: number;
  shippingFeeKobo: number;
  totalKobo: number;
  paidAt: string | null;
}

interface RawOrderPaymentRow {
  id?: unknown;
  public_order_id?: unknown;
  paystack_reference?: unknown;
  customer_id?: unknown;
  customer_first_name?: unknown;
  customer_email?: unknown;
  shipping_address?: unknown;
  shipping_city?: unknown;
  shipping_state?: unknown;
  shipping_postal_code?: unknown;
  custom_order_details?: unknown;
  payment_status?: unknown;
  delivery_status?: unknown;
  currency?: unknown;
  subtotal_kobo?: unknown;
  shipping_fee_kobo?: unknown;
  total_kobo?: unknown;
  paid_at?: unknown;
}

export async function fetchOrderByPaystackReference(
  config: SupabaseServerConfig,
  reference: string
): Promise<OrderPaymentRecord | null> {
  const query = new URLSearchParams({
    select:
      "id,public_order_id,paystack_reference,customer_id,customer_first_name,customer_email,shipping_address,shipping_city,shipping_state,shipping_postal_code,custom_order_details,payment_status,delivery_status,currency,subtotal_kobo,shipping_fee_kobo,total_kobo,paid_at",
    paystack_reference: `eq.${reference}`,
    limit: "1",
  });

  const response = await fetch(`${config.url}/rest/v1/orders?${query.toString()}`, {
    method: "GET",
    headers: buildHeaders(config.secretKey),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new CheckoutError(
      502,
      "ORDER_LOOKUP_FAILED",
      "Unable to verify your order right now."
    );
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) {
    throw new CheckoutError(
      502,
      "ORDER_LOOKUP_FAILED",
      "Unable to verify your order right now."
    );
  }

  const row = rows[0] as RawOrderPaymentRow | undefined;
  if (!row) {
    return null;
  }

  const paymentStatus =
    row.payment_status === "pending" ||
    row.payment_status === "paid" ||
    row.payment_status === "failed"
      ? row.payment_status
      : null;

  if (
    typeof row.id !== "string" ||
    typeof row.public_order_id !== "string" ||
    typeof row.paystack_reference !== "string" ||
    (row.customer_id !== null && typeof row.customer_id !== "string") ||
    typeof row.customer_first_name !== "string" ||
    typeof row.customer_email !== "string" ||
    typeof row.shipping_address !== "string" ||
    typeof row.shipping_city !== "string" ||
    typeof row.shipping_state !== "string" ||
    !paymentStatus ||
    typeof row.currency !== "string" ||
    typeof row.subtotal_kobo !== "number" ||
    !Number.isInteger(row.subtotal_kobo) ||
    typeof row.shipping_fee_kobo !== "number" ||
    !Number.isInteger(row.shipping_fee_kobo) ||
    typeof row.total_kobo !== "number" ||
    !Number.isInteger(row.total_kobo)
  ) {
    throw new CheckoutError(
      502,
      "ORDER_DATA_INVALID",
      "Unable to verify your order right now."
    );
  }

  return {
    id: row.id,
    publicOrderId: row.public_order_id,
    paystackReference: row.paystack_reference,
    customerId: typeof row.customer_id === "string" ? row.customer_id : null,
    customerFirstName: row.customer_first_name,
    customerEmail: row.customer_email,
    shippingAddress: row.shipping_address,
    shippingCity: row.shipping_city,
    shippingState: row.shipping_state,
    shippingPostalCode:
      typeof row.shipping_postal_code === "string"
        ? row.shipping_postal_code
        : null,
    customOrderDetails:
      typeof row.custom_order_details === "string"
        ? row.custom_order_details
        : null,
    paymentStatus,
    deliveryStatus:
      typeof row.delivery_status === "string" ? row.delivery_status : null,
    currency: row.currency,
    subtotalKobo: row.subtotal_kobo,
    shippingFeeKobo: row.shipping_fee_kobo,
    totalKobo: row.total_kobo,
    paidAt: typeof row.paid_at === "string" ? row.paid_at : null,
  };
}

/**
 * Atomically transitions an order from `pending` -> `paid` with initial
 * `delivery_status = 'Pending delivery'`. Because the WHERE clause requires
 * `payment_status=eq.pending`, concurrent or repeated deliveries are idempotent
 * and can never overwrite an already-paid order or delivery status.
 */
export async function markOrderPaidAtomically(
  config: SupabaseServerConfig,
  orderId: string,
  paidAtIso: string
): Promise<"updated" | "not_pending"> {
  const response = await fetch(
    `${config.url}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&payment_status=eq.pending`,
    {
      method: "PATCH",
      headers: buildHeaders(config.secretKey, {
        Prefer: "return=representation",
      }),
      body: JSON.stringify({
        payment_status: "paid",
        delivery_status: "Pending delivery",
        paid_at: paidAtIso,
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new CheckoutError(
      502,
      "ORDER_UPDATE_FAILED",
      "Unable to update order payment status right now."
    );
  }

  const rows: unknown = await response.json();
  return Array.isArray(rows) && rows.length > 0 ? "updated" : "not_pending";
}

/**
 * Read-only server check returning only the authoritative payment status for a
 * public order ID. Never exposes customer PII or internal UUIDs.
 */
export async function fetchOrderPaymentStatusByPublicId(
  config: SupabaseServerConfig,
  publicOrderId: string
): Promise<"pending" | "paid" | "failed" | null> {
  const query = new URLSearchParams({
    select: "payment_status",
    public_order_id: `eq.${publicOrderId}`,
    limit: "1",
  });

  const response = await fetch(`${config.url}/rest/v1/orders?${query.toString()}`, {
    method: "GET",
    headers: buildHeaders(config.secretKey),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }

  const status = (rows[0] as { payment_status?: unknown } | undefined)
    ?.payment_status;
  return status === "pending" || status === "paid" || status === "failed"
    ? status
    : null;
}

export type OrderEmailClaimOutcome =
  | "claimed"
  | "already_handled"
  | "schema_not_ready";

async function isMissingEmailColumnResponse(response: Response): Promise<boolean> {
  if (response.status !== 400 && response.status !== 404) {
    return false;
  }
  try {
    const body = (await response.json()) as { code?: unknown };
    return body?.code === "PGRST204" || body?.code === "42703";
  } catch {
    return false;
  }
}

/**
 * Atomically claims a short-lived lease to send the payment confirmation email for
 * any verified paid order (guest or signed-in), reusing the existing
 * `guest_confirmation_email_*` tracking columns preserved across migrations.
 * Returns `schema_not_ready` when those columns are absent so payment verification
 * still succeeds without risking duplicate sends.
 */
export async function claimOrderConfirmationEmail(
  config: SupabaseServerConfig,
  orderId: string,
  claimedAtIso: string,
  staleBeforeIso: string
): Promise<OrderEmailClaimOutcome> {
  const query = new URLSearchParams({
    id: `eq.${orderId}`,
    payment_status: "eq.paid",
    guest_confirmation_email_sent_at: "is.null",
    or: `(guest_confirmation_email_claimed_at.is.null,guest_confirmation_email_claimed_at.lt.${staleBeforeIso})`,
  });

  let response: Response;
  try {
    response = await fetch(`${config.url}/rest/v1/orders?${query.toString()}`, {
      method: "PATCH",
      headers: buildHeaders(config.secretKey, {
        Prefer: "return=representation",
      }),
      body: JSON.stringify({
        guest_confirmation_email_claimed_at: claimedAtIso,
      }),
      cache: "no-store",
    });
  } catch {
    return "already_handled";
  }

  if (!response.ok) {
    if (await isMissingEmailColumnResponse(response)) {
      return "schema_not_ready";
    }
    return "already_handled";
  }

  const rows: unknown = await response.json();
  return Array.isArray(rows) && rows.length > 0 ? "claimed" : "already_handled";
}

export async function markOrderConfirmationEmailSent(
  config: SupabaseServerConfig,
  orderId: string,
  sentAtIso: string,
  emailId: string | null
): Promise<void> {
  const query = new URLSearchParams({
    id: `eq.${orderId}`,
    payment_status: "eq.paid",
  });

  await fetch(`${config.url}/rest/v1/orders?${query.toString()}`, {
    method: "PATCH",
    headers: buildHeaders(config.secretKey, {
      Prefer: "return=minimal",
    }),
    body: JSON.stringify({
      guest_confirmation_email_sent_at: sentAtIso,
      guest_confirmation_email_claimed_at: null,
      guest_confirmation_email_id: emailId,
    }),
    cache: "no-store",
  }).catch(() => undefined);
}

export async function releaseOrderConfirmationEmailClaim(
  config: SupabaseServerConfig,
  orderId: string,
  claimedAtIso: string
): Promise<void> {
  const query = new URLSearchParams({
    id: `eq.${orderId}`,
    payment_status: "eq.paid",
    guest_confirmation_email_sent_at: "is.null",
    guest_confirmation_email_claimed_at: `eq.${claimedAtIso}`,
  });

  await fetch(`${config.url}/rest/v1/orders?${query.toString()}`, {
    method: "PATCH",
    headers: buildHeaders(config.secretKey, {
      Prefer: "return=minimal",
    }),
    body: JSON.stringify({
      guest_confirmation_email_claimed_at: null,
    }),
    cache: "no-store",
  }).catch(() => undefined);
}

export async function markPendingOrderFailed(
  config: SupabaseServerConfig,
  orderId: string
): Promise<void> {
  await fetch(
    `${config.url}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&payment_status=eq.pending`,
    {
      method: "PATCH",
      headers: buildHeaders(config.secretKey, {
        Prefer: "return=minimal",
      }),
      body: JSON.stringify({
        payment_status: "failed",
        delivery_status: null,
        paid_at: null,
      }),
      cache: "no-store",
    }
  ).catch(() => undefined);
}

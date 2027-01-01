import { CHECKOUT_SHIPPING_COUNTRY_CODE } from "@/lib/server/checkout-config";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MAX_QUANTITY_PER_LINE = 10_000;
const MAX_LINE_ITEMS = 100;

export interface ValidatedCheckoutItem {
  variantId: string;
  quantity: number;
}

export interface ValidatedCheckoutRequest {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string | null;
  countryCode: typeof CHECKOUT_SHIPPING_COUNTRY_CODE;
  customOrderDetails: string | null;
  items: ValidatedCheckoutItem[];
}

export type CheckoutValidationResult =
  | { ok: true; data: ValidatedCheckoutRequest }
  | { ok: false; code: string; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRequiredText(
  record: Record<string, unknown>,
  key: string
): string | null {
  const value = record[key];
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readOptionalText(
  record: Record<string, unknown>,
  key: string
): { valid: true; value: string | null } | { valid: false } {
  const value = record[key];
  if (value === undefined || value === null) {
    return { valid: true, value: null };
  }
  if (typeof value !== "string") {
    return { valid: false };
  }
  const trimmed = value.trim();
  return { valid: true, value: trimmed.length > 0 ? trimmed : null };
}

/**
 * Validates customer info, Nigeria-only shipping fields, and requested variant quantities.
 * Deliberately ignores any client-supplied prices, subtotals, shipping fees, totals,
 * payment/delivery statuses, roles, or customer IDs.
 */
export function validateCheckoutStartRequest(
  payload: unknown
): CheckoutValidationResult {
  if (!isRecord(payload)) {
    return {
      ok: false,
      code: "INVALID_REQUEST",
      message: "Request body must be a valid JSON object.",
    };
  }

  const firstName = readRequiredText(payload, "firstName");
  const lastName = readRequiredText(payload, "lastName");
  const phone = readRequiredText(payload, "phone");
  const rawEmail = readRequiredText(payload, "email");
  const address = readRequiredText(payload, "address");
  const city = readRequiredText(payload, "city");
  const state = readRequiredText(payload, "state");
  const countryCode = readRequiredText(payload, "countryCode");

  if (!firstName || !lastName || !phone || !rawEmail) {
    return {
      ok: false,
      code: "MISSING_CUSTOMER_FIELDS",
      message: "First name, last name, phone number, and email are required.",
    };
  }

  const email = rawEmail.toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    return {
      ok: false,
      code: "INVALID_EMAIL",
      message: "Please provide a valid email address.",
    };
  }

  if (!address || !city || !state) {
    return {
      ok: false,
      code: "MISSING_SHIPPING_FIELDS",
      message: "Street address, city, and state are required.",
    };
  }

  if (countryCode !== CHECKOUT_SHIPPING_COUNTRY_CODE) {
    return {
      ok: false,
      code: "INVALID_COUNTRY",
      message: "Shipping is currently limited to Nigeria (NG).",
    };
  }

  const postalCodeResult = readOptionalText(payload, "postalCode");
  if (!postalCodeResult.valid) {
    return {
      ok: false,
      code: "INVALID_POSTAL_CODE",
      message: "Postal code must be a text value when provided.",
    };
  }

  const customDetailsResult = readOptionalText(payload, "customOrderDetails");
  if (!customDetailsResult.valid) {
    return {
      ok: false,
      code: "INVALID_CUSTOM_ORDER_DETAILS",
      message: "Custom order details must be a text value when provided.",
    };
  }

  const rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      ok: false,
      code: "MISSING_ITEMS",
      message: "Please select at least one product variant.",
    };
  }

  if (rawItems.length > MAX_LINE_ITEMS) {
    return {
      ok: false,
      code: "TOO_MANY_ITEMS",
      message: "Too many product lines were submitted.",
    };
  }

  const mergedQuantities = new Map<string, number>();

  for (const rawItem of rawItems) {
    if (!isRecord(rawItem)) {
      return {
        ok: false,
        code: "INVALID_ITEM",
        message: "Each selected item must include a valid variant ID and quantity.",
      };
    }

    const rawVariantId = rawItem.variantId;
    const rawQuantity = rawItem.quantity;

    if (typeof rawVariantId !== "string" || !UUID_PATTERN.test(rawVariantId.trim())) {
      return {
        ok: false,
        code: "INVALID_VARIANT_ID",
        message: "Each selected item must include a valid product variant ID.",
      };
    }

    if (
      typeof rawQuantity !== "number" ||
      !Number.isInteger(rawQuantity) ||
      rawQuantity <= 0 ||
      rawQuantity > MAX_QUANTITY_PER_LINE
    ) {
      return {
        ok: false,
        code: "INVALID_QUANTITY",
        message: "Each item quantity must be a positive whole number.",
      };
    }

    const normalizedId = rawVariantId.trim().toLowerCase();
    const nextQty = (mergedQuantities.get(normalizedId) ?? 0) + rawQuantity;
    if (!Number.isSafeInteger(nextQty) || nextQty > MAX_QUANTITY_PER_LINE) {
      return {
        ok: false,
        code: "INVALID_QUANTITY",
        message: "Requested quantity exceeds the supported limit.",
      };
    }

    mergedQuantities.set(normalizedId, nextQty);
  }

  const items: ValidatedCheckoutItem[] = Array.from(
    mergedQuantities.entries(),
    ([variantId, quantity]) => ({ variantId, quantity })
  );

  // Actual product-unit minimum (SUM(quantity * units_per_package) >= 6) is enforced
  // in checkout-service.ts after loading authoritative package metadata from Supabase,
  // so a single half box (6 units) or full box (12 units) meets the threshold by itself.
  return {
    ok: true,
    data: {
      firstName,
      lastName,
      phone,
      email,
      address,
      city,
      state,
      postalCode: postalCodeResult.value,
      countryCode: CHECKOUT_SHIPPING_COUNTRY_CODE,
      customOrderDetails: customDetailsResult.value,
      items,
    },
  };
}

import type { PackageType } from "@/types/site";
import type {
  CustomerOrderItem,
  DeliveryStatus,
} from "@/lib/orders/order-history";

export const ALLOWED_DELIVERY_STATUSES: readonly DeliveryStatus[] = [
  "Pending delivery",
  "Out for delivery",
  "Delivered",
  "Cancelled",
] as const;

const DELIVERY_STATUS_SET = new Set<string>(ALLOWED_DELIVERY_STATUSES);
const PACKAGE_TYPE_SET = new Set<PackageType>([
  "single",
  "half_box",
  "full_box",
]);

export interface AdminPaidOrder {
  id: string;
  publicOrderId: string;
  createdAt: string;
  paidAt: string;
  paymentStatus: "paid";
  deliveryStatus: DeliveryStatus;
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string | null;
  shippingCountryCode: string;
  customOrderDetails: string | null;
  subtotalKobo: number;
  shippingFeeKobo: number;
  totalKobo: number;
  items: CustomerOrderItem[];
}

export function isValidDeliveryStatus(
  value: unknown
): value is DeliveryStatus {
  return typeof value === "string" && DELIVERY_STATUS_SET.has(value);
}

export type DeliveryStatusValidationResult =
  | { ok: true; deliveryStatus: DeliveryStatus }
  | { ok: false; message: string };

/**
 * Validates staff delivery-status update payloads strictly.
 * Only accepts the four approved delivery states; ignores any other fields.
 */
export function validateDeliveryStatusUpdate(
  raw: unknown
): DeliveryStatusValidationResult {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, message: "Invalid request payload." };
  }

  const record = raw as Record<string, unknown>;
  if (!isValidDeliveryStatus(record.deliveryStatus)) {
    return {
      ok: false,
      message:
        "Delivery status must be Pending delivery, Out for delivery, Delivered, or Cancelled.",
    };
  }

  return { ok: true, deliveryStatus: record.deliveryStatus };
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function mapItem(raw: unknown): CustomerOrderItem | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }

  const row = raw as Record<string, unknown>;
  if (
    typeof row.id !== "string" ||
    typeof row.product_name !== "string" ||
    typeof row.size_label !== "string" ||
    typeof row.package_type !== "string" ||
    !PACKAGE_TYPE_SET.has(row.package_type as PackageType) ||
    !isPositiveInt(row.units_per_package) ||
    !isPositiveInt(row.quantity) ||
    !isPositiveInt(row.unit_price_kobo)
  ) {
    return null;
  }

  const computedLineTotal = row.quantity * row.unit_price_kobo;
  const lineTotalKobo = isNonNegativeInt(row.line_total_kobo)
    ? row.line_total_kobo
    : computedLineTotal;

  return {
    id: row.id,
    productName: row.product_name,
    sizeLabel: row.size_label,
    packageType: row.package_type as PackageType,
    unitsPerPackage: row.units_per_package,
    quantity: row.quantity,
    actualUnits: row.quantity * row.units_per_package,
    unitPriceKobo: row.unit_price_kobo,
    lineTotalKobo,
  };
}

/**
 * Maps Supabase query rows into staff fulfillment view models.
 * Strictly retains only `payment_status === 'paid'` orders with a valid delivery status.
 */
export function mapAdminPaidOrderRows(rows: unknown): AdminPaidOrder[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const orders: AdminPaidOrder[] = [];
  for (const raw of rows) {
    if (typeof raw !== "object" || raw === null) {
      continue;
    }

    const row = raw as Record<string, unknown>;
    if (
      row.payment_status !== "paid" ||
      !isValidDeliveryStatus(row.delivery_status) ||
      typeof row.id !== "string" ||
      typeof row.public_order_id !== "string" ||
      typeof row.created_at !== "string" ||
      typeof row.paid_at !== "string" ||
      typeof row.customer_first_name !== "string" ||
      typeof row.customer_last_name !== "string" ||
      typeof row.customer_phone !== "string" ||
      typeof row.customer_email !== "string" ||
      typeof row.shipping_address !== "string" ||
      typeof row.shipping_city !== "string" ||
      typeof row.shipping_state !== "string" ||
      typeof row.shipping_country_code !== "string" ||
      !isNonNegativeInt(row.subtotal_kobo) ||
      !isNonNegativeInt(row.shipping_fee_kobo) ||
      !isNonNegativeInt(row.total_kobo)
    ) {
      continue;
    }

    const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
    const items: CustomerOrderItem[] = [];
    for (const rawItem of rawItems) {
      const mapped = mapItem(rawItem);
      if (mapped) {
        items.push(mapped);
      }
    }

    orders.push({
      id: row.id,
      publicOrderId: row.public_order_id,
      createdAt: row.created_at,
      paidAt: row.paid_at,
      paymentStatus: "paid",
      deliveryStatus: row.delivery_status,
      customerFirstName: row.customer_first_name,
      customerLastName: row.customer_last_name,
      customerPhone: row.customer_phone,
      customerEmail: row.customer_email,
      shippingAddress: row.shipping_address,
      shippingCity: row.shipping_city,
      shippingState: row.shipping_state,
      shippingPostalCode: optionalString(row.shipping_postal_code),
      shippingCountryCode: row.shipping_country_code,
      customOrderDetails: optionalString(row.custom_order_details),
      subtotalKobo: row.subtotal_kobo,
      shippingFeeKobo: row.shipping_fee_kobo,
      totalKobo: row.total_kobo,
      items,
    });
  }

  return orders;
}

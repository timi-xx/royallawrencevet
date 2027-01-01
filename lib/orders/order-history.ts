import type { PackageType } from "@/types/site";

export type PaymentStatus = "pending" | "paid" | "failed";
export type DeliveryStatus =
  | "Pending delivery"
  | "Out for delivery"
  | "Delivered"
  | "Cancelled";

export interface CustomerOrderItem {
  id: string;
  productName: string;
  sizeLabel: string;
  packageType: PackageType;
  unitsPerPackage: number;
  quantity: number;
  actualUnits: number;
  unitPriceKobo: number;
  lineTotalKobo: number;
}

export interface CustomerOrder {
  id: string;
  publicOrderId: string;
  createdAt: string;
  paymentStatus: PaymentStatus;
  deliveryStatus: DeliveryStatus | null;
  subtotalKobo: number;
  shippingFeeKobo: number;
  totalKobo: number;
  items: CustomerOrderItem[];
}

export interface RawOrderItemRow {
  id?: unknown;
  product_name?: unknown;
  size_label?: unknown;
  package_type?: unknown;
  units_per_package?: unknown;
  quantity?: unknown;
  unit_price_kobo?: unknown;
  line_total_kobo?: unknown;
}

export interface RawOrderRow {
  id?: unknown;
  public_order_id?: unknown;
  created_at?: unknown;
  payment_status?: unknown;
  delivery_status?: unknown;
  subtotal_kobo?: unknown;
  shipping_fee_kobo?: unknown;
  total_kobo?: unknown;
  order_items?: unknown;
}

const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>([
  "pending",
  "paid",
  "failed",
]);

const VALID_DELIVERY_STATUSES = new Set<DeliveryStatus>([
  "Pending delivery",
  "Out for delivery",
  "Delivered",
  "Cancelled",
]);

const VALID_PACKAGE_TYPES = new Set<PackageType>([
  "single",
  "half_box",
  "full_box",
]);

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function mapOrderItemRow(raw: unknown): CustomerOrderItem | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }

  const row = raw as RawOrderItemRow;
  if (
    typeof row.id !== "string" ||
    typeof row.product_name !== "string" ||
    typeof row.size_label !== "string" ||
    typeof row.package_type !== "string" ||
    !VALID_PACKAGE_TYPES.has(row.package_type as PackageType) ||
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
 * Safely maps rows returned from Supabase under customer RLS into view models.
 * Enforces the schema rule that delivery status is only shown for `paid` orders.
 */
export function mapOrderRowsToCustomerOrders(rows: unknown): CustomerOrder[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const orders: CustomerOrder[] = [];
  for (const raw of rows) {
    if (typeof raw !== "object" || raw === null) {
      continue;
    }

    const row = raw as RawOrderRow;
    if (
      typeof row.id !== "string" ||
      typeof row.public_order_id !== "string" ||
      typeof row.created_at !== "string" ||
      typeof row.payment_status !== "string" ||
      !VALID_PAYMENT_STATUSES.has(row.payment_status as PaymentStatus) ||
      !isNonNegativeInt(row.subtotal_kobo) ||
      !isNonNegativeInt(row.shipping_fee_kobo) ||
      !isNonNegativeInt(row.total_kobo)
    ) {
      continue;
    }

    const paymentStatus = row.payment_status as PaymentStatus;
    const deliveryStatus =
      paymentStatus === "paid" &&
      typeof row.delivery_status === "string" &&
      VALID_DELIVERY_STATUSES.has(row.delivery_status as DeliveryStatus)
        ? (row.delivery_status as DeliveryStatus)
        : null;

    const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
    const items: CustomerOrderItem[] = [];
    for (const rawItem of rawItems) {
      const mapped = mapOrderItemRow(rawItem);
      if (mapped) {
        items.push(mapped);
      }
    }

    orders.push({
      id: row.id,
      publicOrderId: row.public_order_id,
      createdAt: row.created_at,
      paymentStatus,
      deliveryStatus,
      subtotalKobo: row.subtotal_kobo,
      shippingFeeKobo: row.shipping_fee_kobo,
      totalKobo: row.total_kobo,
      items,
    });
  }

  return orders;
}

export function getPaymentStatusMeta(status: PaymentStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "paid":
      return {
        label: "Paid",
        className: "border-[rgba(17,75,60,0.28)] bg-success-bg text-success",
      };
    case "pending":
      return {
        label: "Payment pending",
        className: "border-[var(--border-gold-strong)] bg-champagne text-navy",
      };
    case "failed":
      return {
        label: "Payment failed",
        className:
          "border-[rgba(139,30,36,0.28)] bg-emergency-bg text-emergency",
      };
  }
}

export function getDeliveryStatusMeta(status: DeliveryStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "Pending delivery":
      return {
        label: "Pending delivery",
        className: "border-[var(--border-gold-strong)] bg-ivory text-navy",
      };
    case "Out for delivery":
      return {
        label: "Out for delivery",
        className: "border-[rgba(14,90,111,0.3)] bg-open-bg text-open",
      };
    case "Delivered":
      return {
        label: "Delivered",
        className: "border-[rgba(17,75,60,0.28)] bg-success-bg text-success",
      };
    case "Cancelled":
      return {
        label: "Cancelled",
        className:
          "border-[rgba(139,30,36,0.28)] bg-emergency-bg text-emergency",
      };
  }
}

export function formatOrderDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

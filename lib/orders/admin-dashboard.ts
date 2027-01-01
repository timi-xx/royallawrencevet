import { isValidDeliveryStatus } from "@/lib/orders/admin-orders";
import type { DeliveryStatus } from "@/lib/orders/order-history";

export const ADMIN_DASHBOARD_TIME_ZONE = "Africa/Lagos";
export const RECENT_ORDERS_PREVIEW_LIMIT = 5;

export interface AdminDashboardOrderSummary {
  id: string;
  publicOrderId: string;
  paidAt: string;
  deliveryStatus: DeliveryStatus;
  customerFirstName: string;
  customerLastName: string;
  shippingCity: string;
  shippingState: string;
  totalKobo: number;
}

export interface AdminDashboardMetrics {
  paidOrdersToday: number;
  totalPaidOrders: number;
  totalCollectedKobo: number;
  statusCounts: Record<DeliveryStatus, number>;
  recentOrders: AdminDashboardOrderSummary[];
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function formatDayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Maps Supabase paid-order rows into lightweight summary records for `/admin`.
 * Strictly keeps only `payment_status === 'paid'` rows with valid delivery status.
 */
export function mapAdminDashboardRows(
  rows: unknown
): AdminDashboardOrderSummary[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const summaries: AdminDashboardOrderSummary[] = [];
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
      typeof row.paid_at !== "string" ||
      typeof row.customer_first_name !== "string" ||
      typeof row.customer_last_name !== "string" ||
      typeof row.shipping_city !== "string" ||
      typeof row.shipping_state !== "string" ||
      !isNonNegativeInt(row.total_kobo)
    ) {
      continue;
    }

    summaries.push({
      id: row.id,
      publicOrderId: row.public_order_id,
      paidAt: row.paid_at,
      deliveryStatus: row.delivery_status,
      customerFirstName: row.customer_first_name,
      customerLastName: row.customer_last_name,
      shippingCity: row.shipping_city,
      shippingState: row.shipping_state,
      totalKobo: row.total_kobo,
    });
  }

  return summaries;
}

/**
 * Computes summary counts and total collected from verified paid orders only.
 * Totals reflect gross paid order amounts collected (never labeled as profit).
 */
export function buildAdminDashboardMetrics(
  orders: AdminDashboardOrderSummary[],
  now: Date = new Date(),
  timeZone: string = ADMIN_DASHBOARD_TIME_ZONE
): AdminDashboardMetrics {
  const todayKey = formatDayKey(now, timeZone);

  let paidOrdersToday = 0;
  let totalCollectedKobo = 0;
  const statusCounts: Record<DeliveryStatus, number> = {
    "Pending delivery": 0,
    "Out for delivery": 0,
    Delivered: 0,
    Cancelled: 0,
  };

  for (const order of orders) {
    totalCollectedKobo += order.totalKobo;
    statusCounts[order.deliveryStatus] += 1;

    const paidDate = new Date(order.paidAt);
    if (
      !Number.isNaN(paidDate.getTime()) &&
      formatDayKey(paidDate, timeZone) === todayKey
    ) {
      paidOrdersToday += 1;
    }
  }

  return {
    paidOrdersToday,
    totalPaidOrders: orders.length,
    totalCollectedKobo,
    statusCounts,
    recentOrders: orders.slice(0, RECENT_ORDERS_PREVIEW_LIMIT),
  };
}

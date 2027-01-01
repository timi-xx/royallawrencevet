"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatNairaFromKobo, formatPackageLabel } from "@/lib/cart-utils";
import {
  ALLOWED_DELIVERY_STATUSES,
  type AdminPaidOrder,
} from "@/lib/orders/admin-orders";
import {
  formatOrderDate,
  getDeliveryStatusMeta,
  type DeliveryStatus,
} from "@/lib/orders/order-history";

interface AdminOrdersTableProps {
  initialOrders: AdminPaidOrder[];
}

type FilterValue = "all" | DeliveryStatus;

export function AdminOrdersTable({ initialOrders }: AdminOrdersTableProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminPaidOrder[]>(initialOrders);
  const [filter, setFilter] = useState<FilterValue>("all");
  const [draftStatuses, setDraftStatuses] = useState<Record<string, DeliveryStatus>>(
    () =>
      Object.fromEntries(
        initialOrders.map((order) => [order.id, order.deliveryStatus])
      )
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<
    Record<string, { type: "success" | "error"; message: string }>
  >({});

  const visibleOrders =
    filter === "all"
      ? orders
      : orders.filter((order) => order.deliveryStatus === filter);

  async function handleUpdateStatus(order: AdminPaidOrder) {
    const nextStatus = draftStatuses[order.id] ?? order.deliveryStatus;
    if (nextStatus === order.deliveryStatus) {
      return;
    }

    setSavingId(order.id);
    setFeedback((prev) => {
      const next = { ...prev };
      delete next[order.id];
      return next;
    });

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(order.id)}/delivery-status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deliveryStatus: nextStatus }),
        }
      );

      if (response.status === 401) {
        router.push("/sign-in?next=/admin/orders");
        router.refresh();
        return;
      }

      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Unable to update delivery status.";
        setFeedback((prev) => ({
          ...prev,
          [order.id]: { type: "error", message },
        }));
        return;
      }

      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, deliveryStatus: nextStatus } : item
        )
      );
      setFeedback((prev) => ({
        ...prev,
        [order.id]: {
          type: "success",
          message: `Delivery status updated to ${nextStatus}.`,
        },
      }));
      router.refresh();
    } catch {
      setFeedback((prev) => ({
        ...prev,
        [order.id]: {
          type: "error",
          message: "Unable to reach the server right now. Please try again.",
        },
      }));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="grid gap-6">
      <div
        role="group"
        aria-label="Filter paid orders by delivery status"
        className="flex flex-wrap items-center gap-2"
      >
        {(["all", ...ALLOWED_DELIVERY_STATUSES] as const).map((value) => {
          const isActive = filter === value;
          const count =
            value === "all"
              ? orders.length
              : orders.filter((order) => order.deliveryStatus === value).length;

          return (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={isActive}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 text-[13px] font-semibold transition-colors duration-180 ${
                isActive
                  ? "border-navy bg-navy text-ivory"
                  : "border-[var(--border-gold)] bg-surface text-navy hover:border-navy hover:bg-champagne"
              }`}
            >
              <span>{value === "all" ? "All paid" : value}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                  isActive
                    ? "bg-[rgba(250,248,245,0.16)] text-ivory"
                    : "bg-ivory text-muted"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {visibleOrders.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border-gold)] bg-surface px-6 py-12 text-center shadow-card">
          <h2 className="font-heading text-[1.45rem] font-semibold text-navy">
            {orders.length === 0
              ? "No paid orders yet"
              : "No orders match this status"}
          </h2>
          <p className="mt-2 text-[14.5px] text-muted">
            {orders.length === 0
              ? "Only Paystack-verified paid orders enter this fulfilment queue."
              : "Choose another delivery status filter to view paid orders."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5">
          {visibleOrders.map((order) => {
            const draftStatus = draftStatuses[order.id] ?? order.deliveryStatus;
            const statusMeta = getDeliveryStatusMeta(order.deliveryStatus);
            const isSaving = savingId === order.id;
            const rowFeedback = feedback[order.id];

            return (
              <article
                key={order.id}
                className="grid gap-5 rounded-[12px] border border-[var(--border-gold)] bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(212,175,55,0.22)] pb-4">
                  <div>
                    <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                      Paid Order
                    </p>
                    <h2 className="mt-0.5 font-heading text-[1.35rem] font-semibold tracking-[0.02em] text-navy">
                      {order.publicOrderId}
                    </h2>
                    <p className="mt-1 text-[13px] text-muted">
                      Paid {formatOrderDate(order.paidAt)} &middot; Placed{" "}
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-[rgba(17,75,60,0.28)] bg-success-bg px-3 py-1 text-[12px] font-bold text-success">
                      Paid
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-[12px] font-bold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                  <section
                    aria-label={`Customer and delivery details for ${order.publicOrderId}`}
                    className="grid content-start gap-2 rounded-[8px] border border-[rgba(212,175,55,0.22)] bg-ivory p-4 text-[13.5px]"
                  >
                    <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                      Contact &amp; Delivery (Order Snapshot)
                    </h3>
                    <p className="font-semibold text-navy">
                      {order.customerFirstName} {order.customerLastName}
                    </p>
                    <p className="text-ink">
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="text-navy underline decoration-[rgba(212,175,55,0.55)] underline-offset-4 hover:text-sapphire"
                      >
                        {order.customerPhone}
                      </a>
                    </p>
                    <p className="break-all text-ink">
                      <a
                        href={`mailto:${order.customerEmail}`}
                        className="text-navy underline decoration-[rgba(212,175,55,0.55)] underline-offset-4 hover:text-sapphire"
                      >
                        {order.customerEmail}
                      </a>
                    </p>
                    <address className="mt-1 not-italic leading-[1.5] text-ink">
                      {order.shippingAddress}
                      <br />
                      {order.shippingCity}, {order.shippingState}
                      {order.shippingPostalCode
                        ? ` ${order.shippingPostalCode}`
                        : ""}
                      <br />
                      Nigeria ({order.shippingCountryCode})
                    </address>
                    {order.customOrderDetails && (
                      <div className="mt-2 border-t border-[rgba(212,175,55,0.2)] pt-2">
                        <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted">
                          Custom-order details
                        </p>
                        <p className="mt-0.5 whitespace-pre-line text-ink">
                          {order.customOrderDetails}
                        </p>
                      </div>
                    )}
                  </section>

                  <section
                    aria-label={`Items and totals for ${order.publicOrderId}`}
                    className="grid content-start gap-3"
                  >
                    <ul className="m-0 grid list-none gap-2 p-0">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-start justify-between gap-2 rounded-[8px] border border-[rgba(212,175,55,0.2)] bg-ivory px-3.5 py-2.5 text-[13.5px]"
                        >
                          <div className="grid gap-0.5">
                            <span className="font-semibold text-navy">
                              {item.productName}
                            </span>
                            <span className="text-[12.5px] text-muted">
                              {item.sizeLabel} &middot; {item.quantity} &times;{" "}
                              {formatPackageLabel(item.packageType)} (
                              {item.actualUnits}{" "}
                              {item.actualUnits === 1 ? "unit" : "units"})
                            </span>
                          </div>
                          <span className="font-semibold text-navy">
                            {formatNairaFromKobo(item.lineTotalKobo)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <dl className="m-0 grid gap-1 border-t border-[rgba(212,175,55,0.2)] pt-2.5 text-[13.5px]">
                      <div className="flex items-center justify-between text-muted">
                        <dt>Subtotal</dt>
                        <dd className="m-0 font-semibold text-ink">
                          {formatNairaFromKobo(order.subtotalKobo)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between text-muted">
                        <dt>Flat Nigeria shipping</dt>
                        <dd className="m-0 font-semibold text-ink">
                          {formatNairaFromKobo(order.shippingFeeKobo)}
                        </dd>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between border-t border-[rgba(212,175,55,0.2)] pt-1.5 text-[15px]">
                        <dt className="font-bold text-navy">Total</dt>
                        <dd className="m-0 font-heading text-[1.2rem] font-bold text-navy">
                          {formatNairaFromKobo(order.totalKobo)}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[rgba(212,175,55,0.22)] pt-4">
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="grid gap-1">
                      <span className="text-[12.5px] font-semibold text-navy">
                        Delivery status
                      </span>
                      <select
                        value={draftStatus}
                        disabled={isSaving}
                        onChange={(e) =>
                          setDraftStatuses((prev) => ({
                            ...prev,
                            [order.id]: e.target.value as DeliveryStatus,
                          }))
                        }
                        className="min-h-[42px] min-w-[200px] rounded-[6px] border border-[var(--border-subtle)] bg-surface px-3 py-2 text-[14px] font-medium text-ink"
                      >
                        {ALLOWED_DELIVERY_STATUSES.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      disabled={isSaving || draftStatus === order.deliveryStatus}
                      onClick={() => handleUpdateStatus(order)}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-4 py-2 text-[14px] font-bold text-navy transition-colors duration-180 hover:bg-gold-hover disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[#E9E6DF] disabled:text-muted"
                    >
                      {isSaving ? "Updating..." : "Update status"}
                    </button>
                  </div>

                  <p className="text-[12px] text-muted">
                    Payment status is locked to <strong>Paid</strong> and cannot
                    be edited here.
                  </p>
                </div>

                {rowFeedback && (
                  <p
                    role={rowFeedback.type === "error" ? "alert" : "status"}
                    className={`rounded-[8px] border px-3.5 py-2.5 text-[13.5px] font-medium ${
                      rowFeedback.type === "error"
                        ? "border-[rgba(139,30,36,0.28)] bg-emergency-bg text-emergency"
                        : "border-[rgba(17,75,60,0.28)] bg-success-bg text-success"
                    }`}
                  >
                    {rowFeedback.message}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

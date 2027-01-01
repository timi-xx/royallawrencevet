import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { formatNairaFromKobo, formatPackageLabel } from "@/lib/cart-utils";
import {
  formatOrderDate,
  getDeliveryStatusMeta,
  getPaymentStatusMeta,
  mapOrderRowsToCustomerOrders,
} from "@/lib/orders/order-history";
import { SITE_CONTACT } from "@/lib/site-data";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Orders | Royal Lawrence Vet",
};

const ORDER_SELECT_COLUMNS = `
  id,
  public_order_id,
  payment_status,
  delivery_status,
  subtotal_kobo,
  shipping_fee_kobo,
  total_kobo,
  created_at,
  order_items (
    id,
    product_name,
    size_label,
    package_type,
    units_per_package,
    quantity,
    unit_price_kobo,
    line_total_kobo
  )
`;

export default async function OrdersPage() {
  if (!getSupabasePublicConfig()) {
    return (
      <>
        <a
          href="#orders-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
        >
          Skip to orders
        </a>
        <SiteHeader />
        <main
          id="orders-main"
          className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
        >
          <div className="mx-auto w-[min(680px,calc(100%-clamp(36px,8vw,64px)))] rounded-[12px] border border-[var(--border-gold)] bg-surface p-8 text-center shadow-card">
            <h1 className="font-heading text-[1.8rem] font-semibold text-navy">
              Order history unavailable
            </h1>
            <p className="mt-2 text-[15px] text-muted">
              Customer accounts are not configured in this environment yet.
            </p>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/sign-in?next=/orders");
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user || authData.user.is_anonymous === true) {
    redirect("/sign-in?next=/orders");
  }

  // Uses the signed-in customer's own session cookies + RLS only (never service_role).
  // Matches strictly on customer_id = auth.uid(); guest orders are never queried by email.
  const { data: rows, error: queryError } = await supabase
    .from("orders")
    .select(ORDER_SELECT_COLUMNS)
    .eq("customer_id", authData.user.id)
    .order("created_at", { ascending: false });

  const orders = queryError ? [] : mapOrderRowsToCustomerOrders(rows);

  return (
    <>
      <a
        href="#orders-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
      >
        Skip to orders
      </a>
      <SiteHeader />

      <main
        id="orders-main"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
      >
        <div className="mx-auto grid w-[min(960px,calc(100%-clamp(36px,8vw,64px)))] gap-7">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-gold)] pb-6">
            <div className="grid gap-1.5">
              <p className="eyebrow-rule inline-flex items-center gap-2.5 text-[12px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark [--eyebrow-rule-color:var(--brand-gold-dark)]">
                Customer Account
              </p>
              <h1 className="font-heading text-[clamp(1.9rem,3.6vw,2.55rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-navy">
                My orders
              </h1>
              <p className="max-w-[60ch] text-[14.5px] leading-[1.55] text-muted">
                Showing orders placed while signed in to this account. Guest
                orders placed before signing in are not linked here.
              </p>
            </div>

            <Link
              href="/#services"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] border border-[var(--border-gold)] bg-surface px-4 py-2 text-[14px] font-semibold text-navy no-underline transition-colors duration-180 hover:border-navy hover:bg-champagne"
            >
              Browse products
            </Link>
          </div>

          {queryError && (
            <div
              role="alert"
              className="rounded-[10px] border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-5 py-4 text-[14.5px] font-medium text-emergency"
            >
              Unable to load your orders right now. Please refresh the page or
              try again shortly.
            </div>
          )}

          {!queryError && orders.length === 0 && (
            <div className="mx-auto grid w-full max-w-[560px] place-items-center gap-5 rounded-[12px] border border-[var(--border-gold)] bg-surface px-6 py-14 text-center shadow-card">
              <i
                className="fas fa-box-open text-[30px] text-gold-dark"
                aria-hidden="true"
              />
              <div className="grid gap-2">
                <h2 className="font-heading text-[1.55rem] font-semibold text-navy">
                  No orders yet
                </h2>
                <p className="text-[15px] leading-[1.6] text-muted">
                  Orders placed while signed in to this account will appear here
                  with payment status, package details, and delivery updates.
                </p>
              </div>
              <Link
                href="/#services"
                className="inline-flex min-h-[48px] items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold text-navy no-underline transition-colors duration-180 hover:bg-gold-hover"
              >
                Browse products
              </Link>
            </div>
          )}

          {!queryError && orders.length > 0 && (
            <div className="grid gap-5">
              {orders.map((order) => {
                const paymentMeta = getPaymentStatusMeta(order.paymentStatus);
                const deliveryMeta = order.deliveryStatus
                  ? getDeliveryStatusMeta(order.deliveryStatus)
                  : null;
                const whatsappUrl = `https://wa.me/${SITE_CONTACT.whatsappDigits}?text=${encodeURIComponent(
                  `Hello Royal Lawrence Veterinary, I would like an update on my order ${order.publicOrderId}.`
                )}`;

                return (
                  <article
                    key={order.id}
                    className="grid gap-5 rounded-[12px] border border-[var(--border-gold)] bg-surface p-5 shadow-card sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(212,175,55,0.22)] pb-4">
                      <div>
                        <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                          Order ID
                        </p>
                        <h2 className="mt-0.5 font-heading text-[1.3rem] font-semibold tracking-[0.02em] text-navy">
                          {order.publicOrderId}
                        </h2>
                        <p className="mt-1 text-[13.5px] text-muted">
                          Placed {formatOrderDate(order.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-3 py-1 text-[12px] font-bold ${paymentMeta.className}`}
                        >
                          {paymentMeta.label}
                        </span>
                        {deliveryMeta && (
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-1 text-[12px] font-bold ${deliveryMeta.className}`}
                          >
                            {deliveryMeta.label}
                          </span>
                        )}
                      </div>
                    </div>

                    {order.items.length > 0 && (
                      <ul className="m-0 grid list-none gap-2.5 p-0">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex flex-wrap items-start justify-between gap-2 rounded-[8px] border border-[rgba(212,175,55,0.2)] bg-ivory px-4 py-3 text-[14px]"
                          >
                            <div className="grid gap-0.5">
                              <span className="font-semibold text-navy">
                                {item.productName}
                              </span>
                              <span className="text-[13px] text-muted">
                                {item.sizeLabel} &middot;{" "}
                                {item.quantity} &times;{" "}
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
                    )}

                    <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[rgba(212,175,55,0.22)] pt-4">
                      <dl className="m-0 grid min-w-[220px] gap-1 text-[13.5px]">
                        <div className="flex items-center justify-between gap-6 text-muted">
                          <dt>Subtotal</dt>
                          <dd className="m-0 font-semibold text-ink">
                            {formatNairaFromKobo(order.subtotalKobo)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-6 text-muted">
                          <dt>Flat Nigeria shipping</dt>
                          <dd className="m-0 font-semibold text-ink">
                            {formatNairaFromKobo(order.shippingFeeKobo)}
                          </dd>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-6 border-t border-[rgba(212,175,55,0.2)] pt-1.5 text-[15px]">
                          <dt className="font-bold text-navy">Total</dt>
                          <dd className="m-0 font-heading text-[1.2rem] font-bold text-navy">
                            {formatNairaFromKobo(order.totalKobo)}
                          </dd>
                        </div>
                      </dl>

                      {order.paymentStatus === "paid" && (
                        <div className="grid justify-items-start gap-1 sm:justify-items-end">
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[6px] border border-[var(--border-gold-strong)] bg-champagne px-4 py-2 text-[13.5px] font-bold text-navy no-underline transition-colors duration-180 hover:border-navy hover:bg-[rgba(243,233,210,0.85)]"
                          >
                            <i
                              className="fab fa-whatsapp text-[15px]"
                              aria-hidden="true"
                            />
                            Ask on WhatsApp
                          </a>
                          <span className="text-[11.5px] text-muted">
                            Manual order inquiry (not live tracking)
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

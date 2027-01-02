import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AdminSignInForm } from "@/components/AdminSignInForm";
import { formatNairaFromKobo } from "@/lib/cart-utils";
import {
  buildAdminDashboardMetrics,
  mapAdminDashboardRows,
} from "@/lib/orders/admin-dashboard";
import { ALLOWED_DELIVERY_STATUSES } from "@/lib/orders/admin-orders";
import {
  formatOrderDate,
  getDeliveryStatusMeta,
} from "@/lib/orders/order-history";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard | Royal Lawrence Vet",
};

// Snapshot columns on public.orders only — never queries public.profiles.
const ADMIN_DASHBOARD_SELECT_COLUMNS =
  "id,public_order_id,paid_at,payment_status,delivery_status,customer_first_name,customer_last_name,shipping_city,shipping_state,total_kobo";

function SkipLink({ label = "Skip to admin content" }: { label?: string }) {
  return (
    <a
      href="#admin-main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
    >
      {label}
    </a>
  );
}

export default async function AdminPage() {
  const isAuthConfigured = Boolean(getSupabasePublicConfig());

  if (!isAuthConfigured) {
    return (
      <>
        <SkipLink label="Skip to admin sign in" />
        <SiteHeader />
        <main
          id="admin-main"
          className="grid min-h-[calc(100svh-180px)] place-items-center bg-ivory py-[clamp(44px,7vw,84px)]"
        >
          <div className="w-[min(496px,calc(100%-clamp(36px,8vw,64px)))]">
            <AdminSignInForm isAuthConfigured={false} />
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const supabase = await createSupabaseServerClient();
  const authResult = supabase ? await supabase.auth.getUser() : null;
  const user =
    authResult && !authResult.error && authResult.data.user?.is_anonymous !== true
      ? authResult.data.user
      : null;

  // Signed-out / expired / anonymous visitors see the staff sign-in form only.
  if (!supabase || !user) {
    return (
      <>
        <SkipLink label="Skip to admin sign in" />
        <SiteHeader />
        <main
          id="admin-main"
          className="grid min-h-[calc(100svh-180px)] place-items-center bg-ivory py-[clamp(44px,7vw,84px)]"
        >
          <div className="w-[min(496px,calc(100%-clamp(36px,8vw,64px)))]">
            <AdminSignInForm isAuthConfigured={true} />
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  // Verify existing staff_admin role strictly via DB boolean RPC
  // (never reads public.profiles and never uses service_role).
  const { data: isStaff, error: roleError } = await supabase.rpc(
    "is_staff_admin"
  );

  if (roleError || isStaff !== true) {
    return (
      <>
        <SkipLink label="Skip to access notice" />
        <SiteHeader />
        <main
          id="admin-main"
          className="grid min-h-[calc(100svh-180px)] place-items-center bg-ivory py-[clamp(44px,7vw,84px)]"
        >
          <div className="mx-auto grid w-[min(600px,calc(100%-clamp(36px,8vw,64px)))] gap-4 rounded-[12px] border border-[rgba(139,30,36,0.28)] bg-surface p-8 text-center shadow-card">
            <p className="eyebrow-rule mx-auto inline-flex items-center gap-2.5 text-[12px] font-bold uppercase leading-tight tracking-[0.12em] text-emergency [--eyebrow-rule-color:var(--state-emergency)]">
              Access Restricted
            </p>
            <h1 className="font-heading text-[1.85rem] font-semibold text-navy">
              Staff access required
            </h1>
            <p className="text-[15px] leading-[1.6] text-muted">
              You are signed in with a customer account. The admin dashboard is
              restricted to authorized Royal Lawrence Veterinary Clinic staff accounts,
              and no dashboard data is available here.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/orders"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-gold bg-gold px-5 py-2.5 text-[14.5px] font-bold text-navy no-underline transition-colors duration-180 hover:bg-gold-hover"
              >
                View my orders
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-gold bg-navy px-5 py-2.5 text-[14.5px] font-bold text-ivory no-underline transition-colors duration-180 hover:bg-sapphire"
              >
                Return home
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  // Query paid orders strictly under the verified staff session + existing RLS.
  // Never queries public.profiles and never uses service_role.
  const { data: rows, error: queryError } = await supabase
    .from("orders")
    .select(ADMIN_DASHBOARD_SELECT_COLUMNS)
    .eq("payment_status", "paid")
    .order("paid_at", { ascending: false });

  const orders = queryError ? [] : mapAdminDashboardRows(rows);
  const metrics = buildAdminDashboardMetrics(orders);

  return (
    <>
      <SkipLink label="Skip to admin dashboard" />
      <SiteHeader />

      <main
        id="admin-main"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
      >
        <div className="mx-auto grid w-[min(1120px,calc(100%-clamp(36px,8vw,64px)))] gap-7">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-gold)] pb-6">
            <div>
              <p className="eyebrow-rule inline-flex items-center gap-2.5 text-[12px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark [--eyebrow-rule-color:var(--brand-gold-dark)]">
                Staff Portal
              </p>
              <h1 className="mt-2 font-heading text-[clamp(1.9rem,3.6vw,2.55rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-navy">
                Admin dashboard
              </h1>
              <p className="mt-1.5 max-w-[65ch] text-[14.5px] leading-[1.55] text-muted">
                Summary of server-verified paid orders using order snapshots
                only. Delivery updates are managed on the paid orders page.
              </p>
            </div>

            <Link
              href="/admin/orders"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-[6px] border border-gold bg-gold px-5 py-2.5 text-[14.5px] font-bold text-navy no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover"
            >
              Manage paid orders
              <i className="fas fa-arrow-right text-[12px]" aria-hidden="true" />
            </Link>
          </div>

          {queryError ? (
            <div
              role="alert"
              className="rounded-[10px] border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-5 py-4 text-[14.5px] font-medium text-emergency"
            >
              Unable to load paid order summary right now. Please refresh or try
              again shortly.
            </div>
          ) : (
            <>
              {/* Key paid-order metrics */}
              <section
                aria-label="Paid order summary"
                className="grid grid-cols-1 gap-4 sm:grid-cols-3"
              >
                <article className="rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card">
                  <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                    Paid orders today (WAT)
                  </p>
                  <p className="mt-2 font-heading text-[2.2rem] font-semibold leading-none text-navy">
                    {metrics.paidOrdersToday}
                  </p>
                  <p className="mt-2 text-[13px] text-muted">
                    Verified payments recorded today in Africa/Lagos time.
                  </p>
                </article>

                <article className="rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card">
                  <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                    Total paid orders
                  </p>
                  <p className="mt-2 font-heading text-[2.2rem] font-semibold leading-none text-navy">
                    {metrics.totalPaidOrders}
                  </p>
                  <p className="mt-2 text-[13px] text-muted">
                    All verified paid orders across fulfilment states.
                  </p>
                </article>

                <article className="rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card">
                  <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                    Total collected (paid orders)
                  </p>
                  <p className="mt-2 font-heading text-[2.2rem] font-semibold leading-none text-navy">
                    {formatNairaFromKobo(metrics.totalCollectedKobo)}
                  </p>
                  <p className="mt-2 text-[13px] text-muted">
                    Sum of paid order totals including flat shipping (not profit).
                  </p>
                </article>
              </section>

              {/* Delivery status counts */}
              <section
                aria-labelledby="status-counts-heading"
                className="grid gap-3"
              >
                <h2
                  id="status-counts-heading"
                  className="font-heading text-[1.35rem] font-semibold text-navy"
                >
                  Delivery status breakdown
                </h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {ALLOWED_DELIVERY_STATUSES.map((status) => {
                    const meta = getDeliveryStatusMeta(status);
                    return (
                      <article
                        key={status}
                        className="flex flex-col justify-between gap-3 rounded-[10px] border border-[var(--border-gold)] bg-surface p-4 shadow-card"
                      >
                        <span
                          className={`inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-[11.5px] font-bold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                        <p className="font-heading text-[1.85rem] font-semibold leading-none text-navy">
                          {metrics.statusCounts[status]}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Compact recent-orders preview */}
              <section
                aria-labelledby="recent-orders-heading"
                className="grid gap-4 rounded-[12px] border border-[var(--border-gold)] bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(212,175,55,0.22)] pb-3.5">
                  <h2
                    id="recent-orders-heading"
                    className="font-heading text-[1.35rem] font-semibold text-navy"
                  >
                    Recent paid orders
                  </h2>
                  <Link
                    href="/admin/orders"
                    className="text-[13.5px] font-bold text-navy underline decoration-gold underline-offset-4 transition-colors duration-180 hover:text-sapphire"
                  >
                    View all paid orders
                  </Link>
                </div>

                {metrics.recentOrders.length === 0 ? (
                  <p className="py-6 text-center text-[14.5px] text-muted">
                    No paid orders yet. Only Paystack-verified paid orders appear
                    here.
                  </p>
                ) : (
                  <ul className="m-0 grid list-none divide-y divide-[rgba(212,175,55,0.2)] p-0">
                    {metrics.recentOrders.map((order) => {
                      const statusMeta = getDeliveryStatusMeta(
                        order.deliveryStatus
                      );
                      return (
                        <li
                          key={order.id}
                          className="flex flex-col justify-between gap-2.5 py-3.5 sm:flex-row sm:items-center sm:gap-4"
                        >
                          <div className="grid gap-0.5">
                            <p className="font-heading text-[1.08rem] font-semibold text-navy">
                              {order.publicOrderId}
                            </p>
                            <p className="text-[13px] text-muted">
                              {order.customerFirstName} {order.customerLastName}{" "}
                              &middot; {order.shippingCity}, {order.shippingState}{" "}
                              &middot; Paid {formatOrderDate(order.paidAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                            <span className="text-[14.5px] font-bold text-navy">
                              {formatNairaFromKobo(order.totalKobo)}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11.5px] font-bold ${statusMeta.className}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

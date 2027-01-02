import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AdminOrdersTable } from "@/components/AdminOrdersTable";
import { mapAdminPaidOrderRows } from "@/lib/orders/admin-orders";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Staff Order Fulfilment | Royal Lawrence Vet",
};

const ADMIN_ORDER_SELECT_COLUMNS = `
  id,
  public_order_id,
  created_at,
  paid_at,
  payment_status,
  delivery_status,
  customer_first_name,
  customer_last_name,
  customer_phone,
  customer_email,
  shipping_address,
  shipping_city,
  shipping_state,
  shipping_postal_code,
  shipping_country_code,
  custom_order_details,
  subtotal_kobo,
  shipping_fee_kobo,
  total_kobo,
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

export default async function AdminOrdersPage() {
  if (!getSupabasePublicConfig()) {
    return (
      <>
        <a
          href="#admin-orders-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
        >
          Skip to staff orders
        </a>
        <SiteHeader />
        <main
          id="admin-orders-main"
          className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
        >
          <div className="mx-auto w-[min(680px,calc(100%-clamp(36px,8vw,64px)))] rounded-[12px] border border-[var(--border-gold)] bg-surface p-8 text-center shadow-card">
            <h1 className="font-heading text-[1.8rem] font-semibold text-navy">
              Staff orders unavailable
            </h1>
            <p className="mt-2 text-[15px] text-muted">
              Supabase Auth is not configured in this environment yet.
            </p>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/sign-in?next=/admin/orders");
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user || authData.user.is_anonymous === true) {
    redirect("/sign-in?next=/admin/orders");
  }

  // Verify existing staff_admin role via boolean DB helper (never reads profiles or uses service_role).
  const { data: isStaff, error: roleError } = await supabase.rpc(
    "is_staff_admin"
  );
  if (roleError || isStaff !== true) {
    return (
      <>
        <a
          href="#admin-orders-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
        >
          Skip to access notice
        </a>
        <SiteHeader />
        <main
          id="admin-orders-main"
          className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
        >
          <div className="mx-auto grid w-[min(600px,calc(100%-clamp(36px,8vw,64px)))] gap-4 rounded-[12px] border border-[rgba(139,30,36,0.28)] bg-surface p-8 text-center shadow-card">
            <h1 className="font-heading text-[1.85rem] font-semibold text-navy">
              Staff access required
            </h1>
            <p className="text-[15px] leading-[1.6] text-muted">
              This page is restricted to authorized Royal Lawrence Veterinary Clinic
              staff accounts. Customer accounts cannot view or manage other
              orders.
            </p>
            <div className="pt-2">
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

  // Query paid orders strictly under the staff user's own session cookies + RLS.
  // Contact/delivery details come directly from each order snapshot (never public.profiles).
  const { data: rows, error: queryError } = await supabase
    .from("orders")
    .select(ADMIN_ORDER_SELECT_COLUMNS)
    .eq("payment_status", "paid")
    .order("paid_at", { ascending: false });

  const orders = queryError ? [] : mapAdminPaidOrderRows(rows);

  return (
    <>
      <a
        href="#admin-orders-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
      >
        Skip to staff orders
      </a>
      <SiteHeader />

      <main
        id="admin-orders-main"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
      >
        <div className="mx-auto grid w-[min(1120px,calc(100%-clamp(36px,8vw,64px)))] gap-7">
          <div className="border-b border-[var(--border-gold)] pb-6">
            <p className="eyebrow-rule inline-flex items-center gap-2.5 text-[12px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark [--eyebrow-rule-color:var(--brand-gold-dark)]">
              Staff Fulfilment
            </p>
            <h1 className="mt-2 font-heading text-[clamp(1.9rem,3.6vw,2.55rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-navy">
              Paid orders
            </h1>
            <p className="mt-1.5 max-w-[65ch] text-[14.5px] leading-[1.55] text-muted">
              Only server-verified paid orders appear here. Contact and shipping
              details are read directly from each order snapshot. Staff updates
              are limited to delivery status.
            </p>
          </div>

          {queryError ? (
            <div
              role="alert"
              className="rounded-[10px] border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-5 py-4 text-[14.5px] font-medium text-emergency"
            >
              Unable to load paid orders right now. Please refresh or try again
              shortly.
            </div>
          ) : (
            <AdminOrdersTable initialOrders={orders} />
          )}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ClearCartOnSuccess } from "@/components/ClearCartOnSuccess";
import { getSupabaseServerConfig } from "@/lib/server/checkout-config";
import { fetchOrderPaymentStatusByPublicId } from "@/lib/server/supabase-rest";
import { SITE_CONTACT } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Payment Status — Royal Lawrence Veterinary Clinic",
  description: "View your verified Paystack order payment status.",
};

export const dynamic = "force-dynamic";

const ORDER_ID_PATTERN = /^RL-[A-Z0-9]{8,20}$/;

interface CheckoutStatusPageProps {
  searchParams: Promise<{
    status?: string;
    order?: string;
  }>;
}

export default async function CheckoutStatusPage({
  searchParams,
}: CheckoutStatusPageProps) {
  const params = await searchParams;
  const rawStatus = params.status;
  const rawOrder = params.order?.trim();
  const safeOrderId =
    rawOrder && ORDER_ID_PATTERN.test(rawOrder) ? rawOrder : null;

  let status: "paid" | "pending" | "failed" | "error" =
    rawStatus === "paid" || rawStatus === "pending" || rawStatus === "failed"
      ? rawStatus
      : "error";

  // Confirm `paid` strictly against Supabase on the server before clearing the cart
  // or displaying verified success (prevents spoofed `?status=paid` URLs from clearing cart).
  let serverConfirmedPaid = false;
  if (status === "paid") {
    if (!safeOrderId) {
      status = "error";
    } else {
      try {
        const supabaseConfig = getSupabaseServerConfig();
        const dbStatus = await fetchOrderPaymentStatusByPublicId(
          supabaseConfig,
          safeOrderId
        );
        if (dbStatus === "paid") {
          serverConfirmedPaid = true;
        } else if (dbStatus === "pending" || dbStatus === "failed") {
          status = dbStatus;
        } else {
          status = "error";
        }
      } catch {
        status = "error";
      }
    }
  }

  const whatsappMessage = safeOrderId
    ? `Hello Royal Lawrence Veterinary, I would like an update on my order ${safeOrderId}.`
    : "Hello Royal Lawrence Veterinary, I need help checking my recent order payment.";
  const whatsappUrl = `https://wa.me/${SITE_CONTACT.whatsappDigits}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  return (
    <>
      {serverConfirmedPaid && <ClearCartOnSuccess />}
      <SiteHeader />

      <main className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(48px,8vw,96px)]">
        <div className="mx-auto w-[min(640px,calc(100%-clamp(36px,8vw,64px)))]">
          <div className="grid gap-6 rounded-[12px] border border-[var(--border-gold)] bg-surface p-7 shadow-card sm:p-10">
            {status === "paid" && (
              <>
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[rgba(17,75,60,0.28)] bg-success-bg px-3.5 py-1.5 text-[12.5px] font-bold uppercase tracking-[0.08em] text-success">
                  Payment Verified
                </span>
                <div className="grid gap-2">
                  <h1 className="font-heading text-[clamp(1.85rem,3.4vw,2.4rem)] font-semibold leading-tight text-navy">
                    Thank you for your order
                  </h1>
                  <p className="text-[15px] leading-[1.6] text-muted">
                    Your Paystack payment has been verified on our server and
                    your order is now queued as{" "}
                    <strong className="text-navy">Pending delivery</strong>.
                  </p>
                </div>
              </>
            )}

            {status === "pending" && (
              <>
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-gold-strong)] bg-champagne px-3.5 py-1.5 text-[12.5px] font-bold uppercase tracking-[0.08em] text-navy">
                  Verification Pending
                </span>
                <div className="grid gap-2">
                  <h1 className="font-heading text-[clamp(1.85rem,3.4vw,2.4rem)] font-semibold leading-tight text-navy">
                    Payment confirmation in progress
                  </h1>
                  <p className="text-[15px] leading-[1.6] text-muted">
                    Paystack has not confirmed completion yet. Your order will
                    only enter delivery once payment is verified on our server.
                  </p>
                </div>
              </>
            )}

            {(status === "failed" || status === "error") && (
              <>
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-3.5 py-1.5 text-[12.5px] font-bold uppercase tracking-[0.08em] text-emergency">
                  {status === "failed" ? "Payment Not Completed" : "Unable to Verify"}
                </span>
                <div className="grid gap-2">
                  <h1 className="font-heading text-[clamp(1.85rem,3.4vw,2.4rem)] font-semibold leading-tight text-navy">
                    We could not confirm this payment
                  </h1>
                  <p className="text-[15px] leading-[1.6] text-muted">
                    No order has been marked paid. If you were debited, please
                    contact Royal Lawrence Veterinary Clinic on WhatsApp with your
                    reference before retrying.
                  </p>
                </div>
              </>
            )}

            {safeOrderId && (
              <div className="rounded-[10px] border border-[var(--border-gold)] bg-ivory px-5 py-4">
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                  Order ID
                </p>
                <p className="mt-1 font-heading text-[1.45rem] font-bold tracking-[0.04em] text-navy">
                  {safeOrderId}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-[1.5] text-muted">
                  Save this Order ID for manual WhatsApp inquiries with Royal
                  Lawrence Veterinary Clinic (this is not live order tracking).
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[6px] border border-gold bg-gold px-5 py-3 text-[14.5px] font-bold text-navy no-underline transition-colors duration-180 hover:bg-gold-hover"
              >
                <i className="fab fa-whatsapp text-[16px]" aria-hidden="true" />
                Ask on WhatsApp
              </a>

              <Link
                href={status === "paid" ? "/" : "/checkout"}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center whitespace-nowrap rounded-[6px] border border-gold bg-navy px-5 py-3 text-[14.5px] font-bold text-ivory no-underline transition-colors duration-180 hover:bg-sapphire"
              >
                {status === "paid" ? "Back to home" : "Return to checkout"}
              </Link>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

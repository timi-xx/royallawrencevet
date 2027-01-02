import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Terms of Service — Royal Lawrence Veterinary Clinic",
  description:
    "Terms of Service for Royal Lawrence Veterinary Clinic orders, discounts, payments, and returns.",
};

// Company-approved wording. Do not reword without approval; update the date when it changes.
const LAST_UPDATED = "September 19, 2026";
const TERMS = [
  "We may modify these terms or any additional terms that apply to a Service, for example, reflect changes to the law or changes to our Services. You should look at the terms regularly. We'll post notice of modifications to these terms on this page.",
  "Discounts on the Solution-C, Solution-E and Royal Solution products are solely based on quantities. There are no discounts on the Royal Combact products.",
  "50% of the total amount must be paid in advance before the order is processed. The remaining 50% must be paid upon delivery or at an agreed time.",
  "Goods sold in good condition are not returnable.",
];
const CONFLICT_NOTE =
  "If there is a conflict between these terms and the additional terms, the additional terms will control for that conflict.";

export default function TermsPage() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:text-[14px] focus:font-bold focus:text-ivory focus:shadow-card"
      >
        Skip to main content
      </a>

      <SiteHeader />

      <main
        id="main-content"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(40px,7vw,88px)]"
      >
        <div className="mx-auto w-[min(760px,calc(100%-clamp(36px,8vw,64px)))]">
          <article
            aria-labelledby="terms-heading"
            className="rounded-[12px] border border-[var(--border-gold)] bg-surface px-[clamp(22px,5vw,52px)] py-[clamp(30px,5vw,52px)] shadow-card"
          >
            <h1
              id="terms-heading"
              className="font-heading text-[clamp(1.95rem,3.6vw,2.65rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy"
            >
              Terms of Service
            </h1>
            <p className="mt-3 text-[14px] text-muted">
              Last updated {LAST_UPDATED}
            </p>
            <hr className="mt-5 h-[1.5px] w-14 border-0 bg-gold" />

            <ol className="mt-7 grid list-decimal gap-5 pl-5 text-[clamp(0.98rem,1.2vw,1.06rem)] leading-[1.7] text-ink marker:font-bold marker:text-gold-dark">
              {TERMS.map((term) => (
                <li key={term} className="pl-2">
                  {term}
                </li>
              ))}
            </ol>

            <p className="mt-7 border-t border-[rgba(212,175,55,0.28)] pt-5 text-[14.5px] leading-[1.7] text-muted">
              {CONFLICT_NOTE}
            </p>

            <p className="mt-5 text-[14.5px] leading-[1.7] text-muted">
              Questions about these terms?{" "}
              <Link
                href="/#contact"
                className="font-bold text-navy underline decoration-gold underline-offset-4 transition-colors duration-180 hover:text-sapphire focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-gold-dark"
              >
                Contact us
              </Link>
            </p>
          </article>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

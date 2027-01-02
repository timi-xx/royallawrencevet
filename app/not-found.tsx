import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page Not Found — Royal Lawrence Veterinary Clinic",
  description:
    "The requested page could not be found. Return home or browse Royal Lawrence Veterinary Clinic products.",
};

export default function NotFound() {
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
        className="grid min-h-[calc(100svh-180px)] place-items-center bg-ivory py-[clamp(56px,10vw,112px)]"
      >
        <div className="mx-auto w-[min(620px,calc(100%-clamp(36px,8vw,64px)))]">
          <section
            aria-labelledby="not-found-heading"
            className="rounded-[12px] border border-[var(--border-gold)] bg-surface px-[clamp(24px,5vw,52px)] py-[clamp(36px,6vw,56px)] text-center shadow-card"
          >
            <p className="eyebrow-rule mb-4 inline-flex items-center justify-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark">
              Error 404
            </p>

            <p
              aria-hidden="true"
              className="mb-2 font-brand text-[clamp(3.25rem,8vw,4.75rem)] font-semibold leading-none tracking-[0.06em] text-gold"
            >
              404
            </p>

            <h1
              id="not-found-heading"
              className="font-heading text-[clamp(1.95rem,3.6vw,2.65rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy"
            >
              Page not found
            </h1>

            <hr className="mx-auto mt-5 h-[1.5px] w-14 border-0 bg-gold" />

            <p className="mx-auto mt-5 max-w-[44ch] text-[clamp(0.98rem,1.2vw,1.06rem)] leading-[1.7] text-muted">
              The page you are looking for may have been moved or is no longer
              available. Return to the homepage or browse our animal health
              products.
            </p>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-3.5">
              <Link
                href="/"
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold leading-tight text-navy no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-gold-dark sm:w-auto sm:min-w-[168px]"
              >
                Return home
              </Link>
              <Link
                href="/#services"
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-[6px] border border-gold bg-navy px-6 py-3 text-[15px] font-bold leading-tight text-ivory no-underline transition-all duration-180 hover:-translate-y-px hover:bg-sapphire focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-gold-dark sm:w-auto sm:min-w-[180px]"
              >
                Browse products
              </Link>
            </div>

            <p className="mt-7 text-[14px] leading-[1.5] text-muted">
              Need help finding something?{" "}
              <Link
                href="/#contact"
                className="font-bold text-navy underline decoration-gold underline-offset-4 transition-colors duration-180 hover:text-sapphire focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-gold-dark"
              >
                Contact Royal Lawrence Veterinary Clinic
              </Link>
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

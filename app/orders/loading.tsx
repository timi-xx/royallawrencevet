import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function OrdersLoading() {
  return (
    <>
      <SiteHeader />
      <main
        aria-busy="true"
        aria-live="polite"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
      >
        <div className="mx-auto grid w-[min(960px,calc(100%-clamp(36px,8vw,64px)))] gap-6">
          <div className="border-b border-[var(--border-gold)] pb-6">
            <div className="h-3.5 w-32 animate-pulse rounded bg-[rgba(212,175,55,0.22)]" />
            <div className="mt-3 h-9 w-48 animate-pulse rounded bg-[rgba(11,29,81,0.1)]" />
            <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded bg-[rgba(11,29,81,0.08)]" />
          </div>

          {[0, 1].map((key) => (
            <div
              key={key}
              className="grid gap-4 rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(212,175,55,0.2)] pb-4">
                <div className="h-6 w-40 animate-pulse rounded bg-[rgba(11,29,81,0.1)]" />
                <div className="flex gap-2">
                  <div className="h-7 w-24 animate-pulse rounded-full bg-[rgba(212,175,55,0.2)]" />
                  <div className="h-7 w-28 animate-pulse rounded-full bg-[rgba(11,29,81,0.08)]" />
                </div>
              </div>
              <div className="h-4 w-full animate-pulse rounded bg-[rgba(11,29,81,0.07)]" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-[rgba(11,29,81,0.07)]" />
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

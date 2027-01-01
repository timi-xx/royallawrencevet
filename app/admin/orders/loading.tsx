import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AdminOrdersLoading() {
  return (
    <>
      <SiteHeader />
      <main
        aria-busy="true"
        aria-live="polite"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
      >
        <div className="mx-auto grid w-[min(1120px,calc(100%-clamp(36px,8vw,64px)))] gap-6">
          <div className="border-b border-[var(--border-gold)] pb-6">
            <div className="h-3.5 w-36 animate-pulse rounded bg-[rgba(212,175,55,0.22)]" />
            <div className="mt-3 h-9 w-64 animate-pulse rounded bg-[rgba(11,29,81,0.1)]" />
          </div>

          <div className="flex gap-2">
            {[0, 1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-9 w-28 animate-pulse rounded-full bg-[rgba(11,29,81,0.08)]"
              />
            ))}
          </div>

          <div className="grid gap-4 rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card">
            <div className="h-6 w-48 animate-pulse rounded bg-[rgba(11,29,81,0.1)]" />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="h-36 animate-pulse rounded-[8px] bg-ivory" />
              <div className="h-36 animate-pulse rounded-[8px] bg-ivory" />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

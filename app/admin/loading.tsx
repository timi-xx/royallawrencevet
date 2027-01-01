import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AdminLoading() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]">
        <div className="mx-auto grid w-[min(1120px,calc(100%-clamp(36px,8vw,64px)))] gap-7">
          <div className="grid gap-3 border-b border-[var(--border-gold)] pb-6">
            <div className="h-3.5 w-28 animate-pulse rounded bg-[rgba(11,29,81,0.08)]" />
            <div className="h-9 w-64 animate-pulse rounded bg-[rgba(11,29,81,0.1)]" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-[12px] border border-[var(--border-gold)] bg-surface shadow-card"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-[12px] border border-[var(--border-gold)] bg-surface shadow-card" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

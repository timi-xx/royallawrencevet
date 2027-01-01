import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SettingsForm } from "@/components/SettingsForm";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mapProfileRowToSettings } from "@/lib/validation/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings | Royal Lawrence Vet",
};

export default async function SettingsPage() {
  if (!getSupabasePublicConfig()) {
    return (
      <>
        <a
          href="#settings-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
        >
          Skip to settings
        </a>
        <SiteHeader />
        <main
          id="settings-main"
          className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
        >
          <div className="mx-auto w-[min(680px,calc(100%-clamp(36px,8vw,64px)))] rounded-[12px] border border-[var(--border-gold)] bg-surface p-8 text-center shadow-card">
            <h1 className="font-heading text-[1.8rem] font-semibold text-navy">
              Settings unavailable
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
    redirect("/sign-in?next=/settings");
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || data.user.is_anonymous === true) {
    redirect("/sign-in?next=/settings");
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select(
      "first_name, last_name, phone, shipping_address, shipping_city, shipping_state, shipping_postal_code"
    )
    .eq("id", data.user.id)
    .maybeSingle();

  const initialSettings = mapProfileRowToSettings(
    data.user.email ?? "",
    profileRow
  );

  return (
    <>
      <a
        href="#settings-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
      >
        Skip to settings
      </a>
      <SiteHeader />
      <main
        id="settings-main"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]"
      >
        <div className="mx-auto w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))]">
          <SettingsForm initialSettings={initialSettings} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

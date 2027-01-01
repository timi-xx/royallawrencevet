import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AuthForm } from "@/components/AuthForm";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { sanitizeNextPath } from "@/lib/supabase/auth-redirect";

export const metadata: Metadata = {
  title: "Create Account | Royal Lawrence Vet",
};

interface SignUpPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const params = await searchParams;
  const isAuthConfigured = getSupabasePublicConfig() !== null;
  const nextPath = sanitizeNextPath(params.next, "/");

  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(44px,7vw,84px)]">
        <div className="mx-auto w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))]">
          <AuthForm
            mode="sign-up"
            nextPath={nextPath}
            initialError={params.error ?? null}
            isAuthConfigured={isAuthConfigured}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

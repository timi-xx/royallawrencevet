"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthNavControlsProps {
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
}

export function AuthNavControls({
  variant,
  onNavigate,
}: AuthNavControlsProps) {
  const router = useRouter();
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    let active = true;

    // Verify active user against Supabase Auth for accurate header display.
    // Protected routes (e.g. /orders, /settings, /api/checkout/start) independently re-verify cookies.
    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data.user || data.user.is_anonymous === true) {
          setIsSignedIn(false);
          return;
        }
        setIsSignedIn(true);
      })
      .catch(() => {
        if (!active) return;
        setIsSignedIn(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        const user = session?.user ?? null;
        setIsSignedIn(Boolean(user && user.is_anonymous !== true));
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut().catch(() => null);
      }
      setIsSignedIn(false);
      onNavigate?.();
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (variant === "mobile") {
    if (isSignedIn) {
      return (
        <div className="mt-1 grid gap-2 border-t border-[rgba(212,175,55,0.22)] px-2 pt-3">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/orders"
              onClick={onNavigate}
              className="text-[16px] font-semibold text-navy no-underline transition-colors duration-180 hover:text-sapphire"
            >
              My orders
            </Link>
            <Link
              href="/settings"
              onClick={onNavigate}
              className="text-[16px] font-semibold text-navy no-underline transition-colors duration-180 hover:text-sapphire"
            >
              Settings
            </Link>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex min-h-[38px] w-fit cursor-pointer items-center justify-center rounded-[6px] border border-[var(--border-gold-strong)] bg-surface px-3.5 py-1.5 text-[13.5px] font-semibold text-navy transition-colors duration-180 hover:border-navy hover:bg-champagne disabled:opacity-60"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      );
    }

    return (
      <div className="mt-1 border-t border-[rgba(212,175,55,0.22)] pt-2">
        <Link
          href="/sign-in"
          onClick={onNavigate}
          className="block rounded-[6px] px-2 py-2.5 text-[16px] font-semibold text-navy no-underline transition-colors duration-180 hover:text-sapphire"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (isSignedIn) {
    return (
      <div className="hidden items-center gap-1.5 lg:inline-flex">
        <Link
          href="/orders"
          className="inline-flex min-h-[42px] items-center justify-center whitespace-nowrap rounded-[6px] border border-transparent px-3 py-2 text-[14px] font-semibold text-navy no-underline transition-colors duration-180 hover:bg-champagne hover:text-sapphire"
        >
          My orders
        </Link>
        <Link
          href="/settings"
          className="inline-flex min-h-[42px] items-center justify-center whitespace-nowrap rounded-[6px] border border-transparent px-3 py-2 text-[14px] font-semibold text-navy no-underline transition-colors duration-180 hover:bg-champagne hover:text-sapphire"
        >
          Settings
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[6px] border border-[var(--border-gold-strong)] bg-surface px-3 py-2 text-[13.5px] font-semibold text-navy transition-colors duration-180 hover:border-navy hover:bg-champagne disabled:opacity-60"
        >
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/sign-in"
      className="hidden min-h-[42px] items-center justify-center whitespace-nowrap rounded-[6px] border border-transparent px-3 py-2 text-[14px] font-semibold text-navy no-underline transition-colors duration-180 hover:bg-champagne hover:text-sapphire lg:inline-flex"
    >
      Sign in
    </Link>
  );
}

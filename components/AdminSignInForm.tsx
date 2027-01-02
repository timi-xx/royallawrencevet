"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const INPUT_CLASS =
  "min-h-[46px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-surface px-3.5 py-[11px] text-[15px] leading-[1.4] text-ink placeholder:text-[#6E7A90] transition-colors duration-180 hover:border-[rgba(11,29,81,0.28)]";

const LABEL_CLASS = "text-[13px] font-semibold text-navy";

interface AdminSignInFormProps {
  isAuthConfigured: boolean;
}

/**
 * Staff-only sign-in entry point for `/admin`.
 * Intentionally omits any sign-up link, account creation, or role selector;
 * staff_admin roles are provisioned solely by existing admins/ops.
 */
export function AdminSignInForm({ isAuthConfigured }: AdminSignInFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setErrorMessage("Please enter your staff email address and password.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Admin sign-in is not configured in this environment yet."
      );
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        setErrorMessage(
          "Invalid email or password, or this account cannot sign in right now."
        );
        setSubmitting(false);
        return;
      }

      // Refresh so the `/admin` Server Component verifies the new session cookie
      // and checks `public.is_staff_admin()` before querying any data.
      router.refresh();
    } catch {
      setErrorMessage(
        "Unable to reach the sign-in service right now. Please try again."
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[460px] gap-6 rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card sm:p-8">
      <div className="grid gap-1.5">
        <p className="eyebrow-rule inline-flex items-center gap-2.5 text-[12px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark [--eyebrow-rule-color:var(--brand-gold-dark)]">
          Staff Portal
        </p>
        <h1 className="font-heading text-[clamp(1.8rem,3.2vw,2.2rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy">
          Admin sign in
        </h1>
        <p className="text-[14.5px] leading-[1.55] text-muted">
          Sign in with an existing authorized Royal Lawrence Veterinary Clinic staff
          account to access the order dashboard.
        </p>
      </div>

      {!isAuthConfigured && (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--border-gold-strong)] bg-champagne px-4 py-3 text-[13.5px] leading-[1.5] text-navy"
        >
          Supabase Auth is not configured in this environment yet.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[8px] border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-4 py-3 text-[14px] font-medium text-emergency"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-4">
        <label className="grid gap-1.5">
          <span className={LABEL_CLASS}>Email address *</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="grid gap-1.5">
          <span className={LABEL_CLASS}>Password *</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <button
          type="submit"
          disabled={submitting || !isAuthConfigured}
          className="mt-1 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[#E9E6DF] disabled:text-muted disabled:hover:translate-y-0"
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="border-t border-[rgba(212,175,55,0.25)] pt-4 text-center text-[13.5px] text-muted">
        <p>
          Staff access is provisioned by existing administrators.{" "}
          <Link
            href="/"
            className="font-semibold text-navy underline decoration-[rgba(212,175,55,0.65)] underline-offset-4 hover:text-sapphire"
          >
            Return home
          </Link>
        </p>
      </div>
    </div>
  );
}

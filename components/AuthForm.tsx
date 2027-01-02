"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { sanitizeNextPath } from "@/lib/supabase/auth-redirect";

const INPUT_CLASS =
  "min-h-[46px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-surface px-3.5 py-[11px] text-[15px] leading-[1.4] text-ink placeholder:text-[#6E7A90] transition-colors duration-180 hover:border-[rgba(11,29,81,0.28)]";

const LABEL_CLASS = "text-[13px] font-semibold text-navy";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  nextPath: string;
  initialError?: string | null;
  isAuthConfigured: boolean;
}

const INITIAL_ERROR_MESSAGES: Record<string, string> = {
  confirmation_failed:
    "That confirmation link is invalid or has expired. Please try signing in or create a new account.",
  auth_unavailable:
    "Customer sign-in is not configured in this environment yet. You can still check out as a guest.",
};

export function AuthForm({
  mode,
  nextPath,
  initialError = null,
  isAuthConfigured,
}: AuthFormProps) {
  const router = useRouter();
  const safeNext = sanitizeNextPath(nextPath, "/");
  const isSignUp = mode === "sign-up";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError ? (INITIAL_ERROR_MESSAGES[initialError] ?? null) : null
  );
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );

  const switchHref = `${isSignUp ? "/sign-in" : "/sign-up"}${
    safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : ""
  }`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setConfirmationMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setErrorMessage("Please enter your email address and password.");
      return;
    }

    if (isSignUp && password.length < 8) {
      setErrorMessage("Please choose a password with at least 8 characters.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Customer sign-in is not configured in this environment yet. You can continue as a guest at checkout."
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        const trimmedName = fullName.trim();
        const emailRedirectTo =
          safeNext === "/"
            ? `${window.location.origin}/auth/confirm`
            : `${window.location.origin}/auth/confirm?next=${encodeURIComponent(
                safeNext
              )}`;

        // Public sign-up creates customer accounts only.
        // Database trigger `public.handle_new_user()` enforces role = 'customer'.
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo,
            ...(trimmedName ? { data: { full_name: trimmedName } } : {}),
          },
        });

        if (error) {
          setErrorMessage(
            error.message ||
              "Unable to create your account right now. Please try again."
          );
          setSubmitting(false);
          return;
        }

        if (data.session) {
          router.push(safeNext);
          router.refresh();
          return;
        }

        setConfirmationMessage(
          "Your customer account request has been received. Please check your email to confirm your address before signing in."
        );
        setPassword("");
        setSubmitting(false);
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        setErrorMessage(
          "Invalid email or password, or your email address has not been confirmed yet."
        );
        setSubmitting(false);
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMessage(
        "Unable to reach the sign-in service right now. Please try again."
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[480px] gap-6 rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card sm:p-8">
      <div className="grid gap-1.5">
        <p className="eyebrow-rule inline-flex items-center gap-2.5 text-[12px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark [--eyebrow-rule-color:var(--brand-gold-dark)]">
          Customer Account
        </p>
        <h1 className="font-heading text-[clamp(1.8rem,3.2vw,2.2rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy">
          {isSignUp ? "Create your account" : "Sign in"}
        </h1>
        <p className="text-[14.5px] leading-[1.55] text-muted">
          {isSignUp
            ? "Create a customer account for future order history. Public registration creates customer accounts only."
            : "Sign in to link new checkout orders to your customer account automatically."}
        </p>
      </div>

      {!isAuthConfigured && (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--border-gold-strong)] bg-champagne px-4 py-3 text-[13.5px] leading-[1.5] text-navy"
        >
          Customer accounts are not configured in this environment yet. You can
          still place orders using guest checkout.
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

      {confirmationMessage && (
        <div
          role="status"
          className="rounded-[8px] border border-[rgba(17,75,60,0.28)] bg-success-bg px-4 py-3 text-[14px] font-medium text-success"
        >
          {confirmationMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-4">
        {isSignUp && (
          <label className="grid gap-1.5">
            <span className={LABEL_CLASS}>Full name (optional)</span>
            <input
              type="text"
              name="fullName"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        )}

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
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? 8 : undefined}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={INPUT_CLASS}
          />
          {isSignUp && (
            <span className="text-[12px] text-muted">
              Minimum 8 characters.
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={submitting || !isAuthConfigured}
          className="mt-1 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[#E9E6DF] disabled:text-muted disabled:hover:translate-y-0"
        >
          {submitting
            ? isSignUp
              ? "Creating account..."
              : "Signing in..."
            : isSignUp
              ? "Create customer account"
              : "Sign in"}
        </button>
      </form>

      <div className="grid gap-2.5 border-t border-[rgba(212,175,55,0.25)] pt-4 text-center text-[13.5px] text-muted">
        <p>
          {isSignUp ? "Already have an account?" : "New to Royal Lawrence Veterinary Clinic?"}{" "}
          <Link
            href={switchHref}
            className="font-semibold text-navy underline decoration-[rgba(212,175,55,0.65)] underline-offset-4 hover:text-sapphire"
          >
            {isSignUp ? "Sign in" : "Create an account"}
          </Link>
        </p>
        <p>
          Just placing an order?{" "}
          <Link
            href="/checkout"
            className="font-semibold text-navy underline decoration-[rgba(212,175,55,0.65)] underline-offset-4 hover:text-sapphire"
          >
            Continue as guest at checkout
          </Link>
        </p>
      </div>
    </div>
  );
}

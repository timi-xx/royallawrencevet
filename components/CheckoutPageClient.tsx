"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useCart } from "@/components/CartProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CustomerProfileSettings } from "@/lib/validation/profile";
import {
  CART_MIN_ACTUAL_UNITS,
  formatNairaFromKobo,
  formatPackageLabel,
} from "@/lib/cart-utils";

const INPUT_CLASS =
  "min-h-[46px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-surface px-3.5 py-[11px] text-[15px] leading-[1.4] text-ink placeholder:text-[#6E7A90] transition-colors duration-180 hover:border-[rgba(11,29,81,0.28)]";

const LABEL_CLASS = "text-[13px] font-semibold text-navy";

interface CheckoutFormState {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  customOrderDetails: string;
}

const INITIAL_FORM: CheckoutFormState = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  customOrderDetails: "",
};

export function CheckoutPageClient() {
  const {
    items,
    summary,
    isHydrated,
    updateQuantity,
    removeItem,
    catalogueVariants,
    refreshCatalogueVariants,
  } = useCart();
  const router = useRouter();
  const [form, setForm] = useState<CheckoutFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [clearingSession, setClearingSession] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [loadingSavedDetails, setLoadingSavedDetails] = useState(false);
  const [showSettingsHint, setShowSettingsHint] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    let active = true;
    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active) return;
        setIsSignedIn(Boolean(!error && data.user && data.user.is_anonymous !== true));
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

  async function handleUseSavedDetails() {
    setLoadingSavedDetails(true);
    setErrorMessage(null);
    setSessionNotice(null);
    setShowSettingsHint(false);
    setSessionExpired(false);

    try {
      const response = await fetch("/api/account/profile", {
        method: "GET",
        cache: "no-store",
      });

      if (response.status === 401) {
        setSessionExpired(true);
        setErrorMessage(
          "Your session has expired or is invalid. Please sign in again, or continue as a guest."
        );
        return;
      }

      if (!response.ok) {
        setErrorMessage("Unable to load your saved details right now.");
        return;
      }

      const saved = (await response.json()) as CustomerProfileSettings;
      setForm((prev) => ({
        ...prev,
        firstName: saved.firstName || prev.firstName,
        lastName: saved.lastName || prev.lastName,
        phone: saved.phone || prev.phone,
        email: saved.authEmail || prev.email,
        address: saved.shippingAddress || prev.address,
        city: saved.shippingCity || prev.city,
        state: saved.shippingState || prev.state,
        postalCode: saved.shippingPostalCode || prev.postalCode,
      }));

      const hasAddressOrContact = Boolean(
        saved.firstName ||
          saved.lastName ||
          saved.phone ||
          saved.shippingAddress ||
          saved.shippingCity ||
          saved.shippingState ||
          saved.shippingPostalCode
      );

      if (hasAddressOrContact) {
        setSessionNotice(
          "Saved details filled below. You can still edit any field before paying."
        );
      } else {
        setSessionNotice("Loaded your account email.");
        setShowSettingsHint(true);
      }
    } catch {
      setErrorMessage("Unable to load your saved details right now.");
    } finally {
      setLoadingSavedDetails(false);
    }
  }

  function setField<K extends keyof CheckoutFormState>(
    key: K,
    value: CheckoutFormState[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleContinueAsGuest() {
    setClearingSession(true);
    setSessionNotice(null);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut().catch(() => null);
      }
      setSessionExpired(false);
      setErrorMessage(null);
      setSessionNotice(
        "Expired session cleared. You can now submit this order as a guest."
      );
      router.refresh();
    } finally {
      setClearingSession(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSessionExpired(false);
    setSessionNotice(null);

    if (items.length === 0) {
      setErrorMessage("Your cart is empty. Add products before checking out.");
      return;
    }

    if (!summary.meetsMinimumUnits) {
      setErrorMessage(
        `Orders require at least ${CART_MIN_ACTUAL_UNITS} actual product units. Add ${summary.unitsRemaining} more ${
          summary.unitsRemaining === 1 ? "unit" : "units"
        } to continue.`
      );
      return;
    }

    setSubmitting(true);
    try {
      // Ensure every cart item maps to a verified active database variant UUID before submit.
      let availableVariants = catalogueVariants;
      if (items.some((item) => !item.variantId)) {
        const refreshed = await refreshCatalogueVariants();
        if (refreshed) {
          availableVariants = refreshed;
        }
      }

      const resolvedItems: Array<{ variantId: string; quantity: number }> = [];
      for (const item of items) {
        const resolvedId =
          item.variantId ??
          availableVariants.find(
            (v) =>
              v.productOrderName === item.productOrderName &&
              v.sizeLabel === item.sizeLabel &&
              v.packageType === item.packageType
          )?.id ??
          null;

        if (!resolvedId) {
          setErrorMessage(
            "Unable to verify selected product options against the live catalogue right now. Please try again in a moment."
          );
          setSubmitting(false);
          return;
        }

        resolvedItems.push({
          variantId: resolvedId,
          quantity: item.quantity,
        });
      }

      // Submit ONLY active database variant IDs and package quantities.
      // Never send prices, subtotals, shipping fees, totals, or customerId.
      const response = await fetch("/api/checkout/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          countryCode: "NG",
          postalCode: form.postalCode.trim() || undefined,
          customOrderDetails: form.customOrderDetails.trim() || undefined,
          items: resolvedItems,
        }),
      });

      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const code =
          typeof body === "object" &&
          body !== null &&
          "code" in body &&
          typeof body.code === "string"
            ? body.code
            : null;
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Unable to start checkout right now. Please try again.";
        setSessionExpired(response.status === 401 && code === "INVALID_AUTH_SESSION");
        setErrorMessage(message);
        setSubmitting(false);
        return;
      }

      const authorizationUrl =
        typeof body === "object" &&
        body !== null &&
        "authorizationUrl" in body &&
        typeof body.authorizationUrl === "string"
          ? body.authorizationUrl
          : null;

      if (!authorizationUrl || !authorizationUrl.startsWith("https://")) {
        setErrorMessage("Payment session could not be opened. Please try again.");
        setSubmitting(false);
        return;
      }

      setRedirecting(true);
      window.location.assign(authorizationUrl);
    } catch {
      setErrorMessage(
        "Unable to reach checkout right now. Please check your connection and try again."
      );
      setSubmitting(false);
    }
  }

  return (
    <>
      <a
        href="#checkout-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
      >
        Skip to checkout
      </a>

      <SiteHeader />

      <main
        id="checkout-main"
        className="min-h-[calc(100svh-180px)] bg-ivory py-[clamp(40px,6vw,72px)]"
      >
        <div className="mx-auto w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))]">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-gold)] pb-6">
            <div>
              <p className="eyebrow-rule mb-2.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark [--eyebrow-rule-color:var(--brand-gold-dark)]">
                Secure Checkout
              </p>
              <h1 className="font-heading text-[clamp(2rem,3.6vw,2.75rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-navy">
                Complete your order
              </h1>
            </div>

            <Link
              href="/#services"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] border border-[var(--border-gold)] bg-surface px-4 py-2 text-[14px] font-semibold text-navy no-underline transition-colors duration-180 hover:border-navy hover:bg-champagne"
            >
              <i className="fas fa-arrow-left text-[12px]" aria-hidden="true" />
              Continue shopping
            </Link>
          </div>

          {!isHydrated ? (
            <div className="rounded-[12px] border border-[var(--border-gold)] bg-surface p-10 text-center text-[15px] text-muted shadow-card">
              Loading your cart...
            </div>
          ) : items.length === 0 ? (
            <div className="mx-auto grid max-w-[540px] place-items-center gap-5 rounded-[12px] border border-[var(--border-gold)] bg-surface px-6 py-14 text-center shadow-card">
              <i
                className="fas fa-shopping-bag text-[30px] text-gold-dark"
                aria-hidden="true"
              />
              <div className="grid gap-2">
                <h2 className="font-heading text-[1.55rem] font-semibold text-navy">
                  Your cart is empty
                </h2>
                <p className="text-[15px] leading-[1.6] text-muted">
                  Choose products and package options on the homepage to begin
                  checkout.
                </p>
              </div>
              <Link
                href="/#services"
                className="inline-flex min-h-[48px] items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold text-navy no-underline transition-colors duration-180 hover:bg-gold-hover"
              >
                Browse products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.85fr)]">
              <form
                onSubmit={handleSubmit}
                className="grid gap-6 rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card sm:p-8"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid gap-1">
                    <h2 className="font-heading text-[1.4rem] font-semibold text-navy">
                      Customer &amp; Nigeria shipping details
                    </h2>
                    <p className="text-[14px] leading-[1.55] text-muted">
                      Shipping is limited to Nigeria. Payment is processed
                      securely via Paystack.
                      {!isSignedIn && (
                        <>
                          {" "}
                          Guest checkout is available, or you can{" "}
                          <Link
                            href="/sign-in?next=/checkout"
                            className="font-semibold text-navy underline decoration-[rgba(212,175,55,0.65)] underline-offset-4 hover:text-sapphire"
                          >
                            sign in
                          </Link>{" "}
                          or{" "}
                          <Link
                            href="/sign-up?next=/checkout"
                            className="font-semibold text-navy underline decoration-[rgba(212,175,55,0.65)] underline-offset-4 hover:text-sapphire"
                          >
                            create a customer account
                          </Link>
                          .
                        </>
                      )}
                    </p>
                  </div>

                  {isSignedIn && (
                    <button
                      type="button"
                      onClick={handleUseSavedDetails}
                      disabled={loadingSavedDetails}
                      className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-[var(--border-gold-strong)] bg-champagne px-4 py-2 text-[13.5px] font-bold text-navy transition-colors duration-180 hover:border-navy hover:bg-[rgba(243,233,210,0.85)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loadingSavedDetails ? "Loading..." : "Use saved details"}
                    </button>
                  )}
                </div>

                {sessionNotice && (
                  <div
                    role="status"
                    className="rounded-[8px] border border-[rgba(17,75,60,0.28)] bg-success-bg px-4 py-3 text-[14px] font-medium text-success"
                  >
                    {sessionNotice}
                    {showSettingsHint && (
                      <>
                        {" "}
                        You can save shipping details in{" "}
                        <Link
                          href="/settings"
                          className="font-semibold underline underline-offset-4"
                        >
                          Settings
                        </Link>
                        .
                      </>
                    )}
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="grid gap-3 rounded-[8px] border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-4 py-3 text-[14px] font-medium text-emergency"
                  >
                    <p>{errorMessage}</p>
                    {sessionExpired && (
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href="/sign-in?next=/checkout"
                          className="inline-flex min-h-[38px] items-center justify-center rounded-[6px] border border-gold bg-gold px-4 py-1.5 text-[13.5px] font-bold text-navy no-underline transition-colors duration-180 hover:bg-gold-hover"
                        >
                          Sign in again
                        </Link>
                        <button
                          type="button"
                          onClick={handleContinueAsGuest}
                          disabled={clearingSession}
                          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-[6px] border border-navy bg-surface px-4 py-1.5 text-[13.5px] font-semibold text-navy transition-colors duration-180 hover:bg-champagne disabled:opacity-60"
                        >
                          {clearingSession
                            ? "Clearing session..."
                            : "Continue as guest"}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>First name *</span>
                      <input
                        type="text"
                        name="firstName"
                        autoComplete="given-name"
                        required
                        value={form.firstName}
                        onChange={(e) => setField("firstName", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>Last name *</span>
                      <input
                        type="text"
                        name="lastName"
                        autoComplete="family-name"
                        required
                        value={form.lastName}
                        onChange={(e) => setField("lastName", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>Phone number *</span>
                      <input
                        type="tel"
                        name="phone"
                        autoComplete="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setField("phone", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>Email address *</span>
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        value={form.email}
                        onChange={(e) => setField("email", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>

                  <label className="grid gap-1.5">
                    <span className={LABEL_CLASS}>Street address *</span>
                    <input
                      type="text"
                      name="address"
                      autoComplete="street-address"
                      required
                      value={form.address}
                      onChange={(e) => setField("address", e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>City *</span>
                      <input
                        type="text"
                        name="city"
                        autoComplete="address-level2"
                        required
                        value={form.city}
                        onChange={(e) => setField("city", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>State *</span>
                      <input
                        type="text"
                        name="state"
                        autoComplete="address-level1"
                        required
                        value={form.state}
                        onChange={(e) => setField("state", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>
                        ZIP / Postal code (optional)
                      </span>
                      <input
                        type="text"
                        name="postalCode"
                        autoComplete="postal-code"
                        value={form.postalCode}
                        onChange={(e) => setField("postalCode", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="grid gap-1.5">
                      <span className={LABEL_CLASS}>Country *</span>
                      <input
                        type="text"
                        name="country"
                        value="Nigeria (NG)"
                        readOnly
                        aria-readonly="true"
                        className={`${INPUT_CLASS} bg-ivory font-semibold text-navy`}
                      />
                    </label>
                  </div>

                  <label className="grid gap-1.5">
                    <span className={LABEL_CLASS}>
                      Custom-order details (optional)
                    </span>
                    <textarea
                      name="customOrderDetails"
                      rows={3}
                      value={form.customOrderDetails}
                      onChange={(e) =>
                        setField("customOrderDetails", e.target.value)
                      }
                      className={`${INPUT_CLASS} min-h-[92px] resize-y`}
                    />
                  </label>
                </div>

                {!summary.meetsMinimumUnits && (
                  <p className="rounded-[8px] border border-[var(--border-gold-strong)] bg-champagne px-4 py-3 text-[13.5px] font-semibold text-navy">
                    Orders require at least {CART_MIN_ACTUAL_UNITS} actual
                    product units. Add {summary.unitsRemaining} more{" "}
                    {summary.unitsRemaining === 1 ? "unit" : "units"} to unlock
                    payment.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || redirecting || !summary.meetsMinimumUnits}
                  className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15.5px] font-bold text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[#E9E6DF] disabled:text-muted disabled:hover:translate-y-0"
                >
                  {redirecting
                    ? "Redirecting to Paystack..."
                    : submitting
                      ? "Starting checkout..."
                      : `Pay ${formatNairaFromKobo(summary.totalKobo)} with Paystack`}
                </button>

                <p className="text-center text-[12.5px] leading-[1.5] text-muted">
                  Final prices and totals are verified on the server using the
                  active product catalogue before Paystack opens.
                </p>
              </form>

              <aside
                aria-label="Order summary"
                className="grid gap-5 rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card lg:sticky lg:top-[112px]"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-heading text-[1.35rem] font-semibold text-navy">
                    Order Summary
                  </h2>
                  <span
                    className={`rounded-full border px-3 py-1 text-[12px] font-bold ${
                      summary.meetsMinimumUnits
                        ? "border-[rgba(17,75,60,0.28)] bg-success-bg text-success"
                        : "border-[var(--border-gold-strong)] bg-champagne text-navy"
                    }`}
                  >
                    {summary.totalActualUnits}{" "}
                    {summary.totalActualUnits === 1 ? "unit" : "units"}
                  </span>
                </div>

                <ul className="m-0 grid list-none gap-3 p-0">
                  {items.map((item) => {
                    const lineUnits = item.quantity * item.unitsPerPackage;
                    const linePriceKobo = item.quantity * item.packagePriceKobo;
                    return (
                      <li
                        key={item.id}
                        className="grid grid-cols-[50px_minmax(0,1fr)] gap-3 rounded-[8px] border border-[rgba(212,175,55,0.25)] bg-ivory p-3"
                      >
                        <img
                          src={item.image}
                          alt={item.productDisplayName}
                          width={50}
                          height={58}
                          className="h-[58px] w-[50px] rounded-[5px] border border-[rgba(212,175,55,0.2)] bg-surface object-contain p-1 mix-blend-multiply"
                        />
                        <div className="grid min-w-0 gap-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-heading text-[15px] font-semibold leading-snug text-navy">
                              {item.productDisplayName}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.productDisplayName}`}
                              className="cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold text-muted hover:text-emergency"
                            >
                              Remove
                            </button>
                          </div>
                          <p className="text-[12.5px] text-muted">
                            {item.sizeLabel} &middot;{" "}
                            {formatPackageLabel(item.packageType)} ({lineUnits}{" "}
                            {lineUnits === 1 ? "unit" : "units"})
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="h-[26px] w-[26px] cursor-pointer rounded-[5px] border border-navy bg-navy text-[14px] font-bold leading-none text-ivory hover:bg-sapphire"
                              >
                                -
                              </button>
                              <span className="min-w-[26px] text-center text-[13px] font-bold text-navy">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="h-[26px] w-[26px] cursor-pointer rounded-[5px] border border-navy bg-navy text-[14px] font-bold leading-none text-ivory hover:bg-sapphire"
                              >
                                +
                              </button>
                            </div>
                            <span className="text-[13.5px] font-bold text-navy">
                              {formatNairaFromKobo(linePriceKobo)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <dl className="m-0 grid gap-2 border-t border-[rgba(212,175,55,0.28)] pt-4 text-[14px]">
                  <div className="flex items-center justify-between text-muted">
                    <dt>Product subtotal</dt>
                    <dd className="m-0 font-semibold text-ink">
                      {formatNairaFromKobo(summary.subtotalKobo)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-muted">
                    <dt>Flat Nigeria shipping</dt>
                    <dd className="m-0 font-semibold text-ink">
                      {formatNairaFromKobo(summary.shippingFeeKobo)}
                    </dd>
                  </div>
                  <div className="mt-1 flex items-center justify-between border-t border-[rgba(212,175,55,0.28)] pt-3 text-[15.5px]">
                    <dt className="font-bold text-navy">Total</dt>
                    <dd className="m-0 font-heading text-[1.35rem] font-bold text-navy">
                      {formatNairaFromKobo(summary.totalKobo)}
                    </dd>
                  </div>
                </dl>
              </aside>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

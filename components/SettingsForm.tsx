"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CustomerProfileSettings } from "@/lib/validation/profile";

const INPUT_CLASS =
  "min-h-[46px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-surface px-3.5 py-[11px] text-[15px] leading-[1.4] text-ink placeholder:text-[#6E7A90] transition-colors duration-180 hover:border-[rgba(11,29,81,0.28)]";

const LABEL_CLASS = "text-[13px] font-semibold text-navy";

interface SettingsFormProps {
  initialSettings: CustomerProfileSettings;
}

export function SettingsForm({ initialSettings }: SettingsFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: initialSettings.firstName,
    lastName: initialSettings.lastName,
    phone: initialSettings.phone,
    shippingAddress: initialSettings.shippingAddress,
    shippingCity: initialSettings.shippingCity,
    shippingState: initialSettings.shippingState,
    shippingPostalCode: initialSettings.shippingPostalCode,
  });
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function setField<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setSaving(true);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (response.status === 401) {
        router.push("/sign-in?next=/settings");
        router.refresh();
        return;
      }

      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Unable to save your settings right now.";
        setErrorMessage(message);
        setSaving(false);
        return;
      }

      if (
        typeof body === "object" &&
        body !== null &&
        "firstName" in body &&
        typeof body.firstName === "string"
      ) {
        const saved = body as CustomerProfileSettings;
        setForm({
          firstName: saved.firstName,
          lastName: saved.lastName,
          phone: saved.phone,
          shippingAddress: saved.shippingAddress,
          shippingCity: saved.shippingCity,
          shippingState: saved.shippingState,
          shippingPostalCode: saved.shippingPostalCode,
        });
      }

      setSuccessMessage(
        "Your details have been saved and are ready to use at checkout."
      );
      setSaving(false);
      router.refresh();
    } catch {
      setErrorMessage(
        "Unable to reach the server right now. Please try again."
      );
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto grid w-full max-w-[680px] gap-6 rounded-[12px] border border-[var(--border-gold)] bg-surface p-6 shadow-card sm:p-8"
    >
      <div className="grid gap-1.5 border-b border-[rgba(212,175,55,0.25)] pb-5">
        <p className="eyebrow-rule inline-flex items-center gap-2.5 text-[12px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark [--eyebrow-rule-color:var(--brand-gold-dark)]">
          Customer Account
        </p>
        <h1 className="font-heading text-[clamp(1.85rem,3.4vw,2.35rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy">
          Settings
        </h1>
        <p className="text-[14.5px] leading-[1.55] text-muted">
          Save your contact and Nigeria delivery details so you can fill checkout
          in one click.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[8px] border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-4 py-3 text-[14px] font-medium text-emergency"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-[8px] border border-[rgba(17,75,60,0.28)] bg-success-bg px-4 py-3 text-[14px] font-medium text-success"
        >
          {successMessage}
        </div>
      )}

      <div className="grid gap-4">
        <label className="grid gap-1.5">
          <span className={LABEL_CLASS}>Account email</span>
          <input
            type="email"
            value={initialSettings.authEmail}
            readOnly
            aria-readonly="true"
            className={`${INPUT_CLASS} bg-ivory text-muted`}
          />
          <span className="text-[12.5px] leading-[1.45] text-muted">
            Shown directly from your sign-in account. Email changes require a
            confirmed email-change flow and cannot be edited here.
          </span>
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className={LABEL_CLASS}>First name</span>
            <input
              type="text"
              name="firstName"
              autoComplete="given-name"
              maxLength={100}
              value={form.firstName}
              onChange={(e) => setField("firstName", e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="grid gap-1.5">
            <span className={LABEL_CLASS}>Last name</span>
            <input
              type="text"
              name="lastName"
              autoComplete="family-name"
              maxLength={100}
              value={form.lastName}
              onChange={(e) => setField("lastName", e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        </div>

        <label className="grid gap-1.5">
          <span className={LABEL_CLASS}>Phone number</span>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            maxLength={40}
            value={form.phone}
            onChange={(e) => setField("phone", e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="grid gap-1.5">
          <span className={LABEL_CLASS}>Street address</span>
          <input
            type="text"
            name="shippingAddress"
            autoComplete="street-address"
            maxLength={300}
            value={form.shippingAddress}
            onChange={(e) => setField("shippingAddress", e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className={LABEL_CLASS}>City</span>
            <input
              type="text"
              name="shippingCity"
              autoComplete="address-level2"
              maxLength={100}
              value={form.shippingCity}
              onChange={(e) => setField("shippingCity", e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="grid gap-1.5">
            <span className={LABEL_CLASS}>State / Province</span>
            <input
              type="text"
              name="shippingState"
              autoComplete="address-level1"
              maxLength={100}
              value={form.shippingState}
              onChange={(e) => setField("shippingState", e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className={LABEL_CLASS}>ZIP / Postal code (optional)</span>
            <input
              type="text"
              name="shippingPostalCode"
              autoComplete="postal-code"
              maxLength={24}
              value={form.shippingPostalCode}
              onChange={(e) => setField("shippingPostalCode", e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="grid gap-1.5">
            <span className={LABEL_CLASS}>Delivery country</span>
            <input
              type="text"
              value="Nigeria (NG)"
              readOnly
              aria-readonly="true"
              className={`${INPUT_CLASS} bg-ivory font-semibold text-navy`}
            />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Link
          href="/checkout"
          className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-[var(--border-gold)] bg-surface px-4 py-2 text-[14px] font-semibold text-navy no-underline transition-colors duration-180 hover:border-navy hover:bg-champagne"
        >
          Go to checkout
        </Link>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-2.5 text-[15px] font-bold text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {saving ? "Saving..." : "Save details"}
        </button>
      </div>
    </form>
  );
}

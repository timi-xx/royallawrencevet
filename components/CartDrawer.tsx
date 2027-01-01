"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/components/CartProvider";
import {
  CART_MIN_ACTUAL_UNITS,
  formatNairaFromKobo,
  formatPackageLabel,
} from "@/lib/cart-utils";

export function CartDrawer() {
  const {
    items,
    summary,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeDrawer();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.div
          className="fixed inset-0 z-[1050] flex justify-end bg-[rgba(11,29,81,0.62)] backdrop-blur-[4px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cartDrawerTitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeDrawer();
            }
          }}
        >
          <motion.aside
            className="flex h-full w-full max-w-[460px] flex-col border-l border-[var(--border-gold)] bg-ivory shadow-modal"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-gold)] bg-surface px-5 py-4 sm:px-6">
              <div>
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                  Shared Cart
                </p>
                <h2
                  id="cartDrawerTitle"
                  className="font-heading text-[1.4rem] font-semibold leading-tight text-navy"
                >
                  Your Order
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart"
                className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[var(--border-gold)] bg-ivory text-[22px] leading-none text-navy transition-colors duration-180 hover:border-navy hover:bg-navy hover:text-surface"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {items.length === 0 ? (
                <div className="grid place-items-center gap-4 rounded-[10px] border border-[var(--border-gold)] bg-surface px-6 py-12 text-center shadow-card">
                  <i
                    className="fas fa-shopping-bag text-[26px] text-gold-dark"
                    aria-hidden="true"
                  />
                  <div className="grid gap-1.5">
                    <p className="font-heading text-[1.15rem] font-semibold text-navy">
                      Your cart is empty
                    </p>
                    <p className="text-[14px] leading-[1.55] text-muted">
                      Select any product card to choose a size and package
                      option.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-5 py-2.5 text-[14px] font-bold text-navy transition-colors duration-180 hover:bg-gold-hover"
                  >
                    Continue shopping
                  </button>
                </div>
              ) : (
                <ul className="m-0 grid list-none gap-3.5 p-0">
                  {items.map((item) => {
                    const lineUnits = item.quantity * item.unitsPerPackage;
                    const linePriceKobo = item.quantity * item.packagePriceKobo;
                    return (
                      <li
                        key={item.id}
                        className="grid grid-cols-[56px_minmax(0,1fr)] gap-3.5 rounded-[10px] border border-[var(--border-gold)] bg-surface p-3.5 shadow-card"
                      >
                        <img
                          src={item.image}
                          alt={item.productDisplayName}
                          width={56}
                          height={64}
                          className="h-16 w-14 rounded-[6px] border border-[rgba(212,175,55,0.22)] bg-ivory object-contain p-1 mix-blend-multiply"
                        />

                        <div className="grid min-w-0 gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-heading text-[15.5px] font-semibold leading-snug text-navy">
                                {item.productDisplayName}
                              </p>
                              <p className="text-[13px] leading-[1.45] text-muted">
                                {item.sizeLabel} &middot;{" "}
                                {formatPackageLabel(item.packageType)} (
                                {item.unitsPerPackage}{" "}
                                {item.unitsPerPackage === 1 ? "unit" : "units"})
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.productDisplayName} ${item.sizeLabel} ${formatPackageLabel(item.packageType)}`}
                              className="cursor-pointer rounded-[4px] border-0 bg-transparent px-1.5 py-1 text-[12.5px] font-semibold text-muted transition-colors duration-180 hover:text-emergency"
                            >
                              Remove
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                aria-label={`Decrease quantity for ${item.productDisplayName} ${item.sizeLabel} ${formatPackageLabel(item.packageType)}`}
                                className="h-[30px] w-[30px] cursor-pointer rounded-[6px] border border-navy bg-navy text-[15px] font-semibold leading-none text-ivory transition-colors duration-180 hover:bg-sapphire"
                              >
                                -
                              </button>
                              <span
                                className="min-w-[34px] px-1 text-center text-[13.5px] font-bold text-navy"
                                aria-label="Package quantity"
                              >
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                aria-label={`Increase quantity for ${item.productDisplayName} ${item.sizeLabel} ${formatPackageLabel(item.packageType)}`}
                                className="h-[30px] w-[30px] cursor-pointer rounded-[6px] border border-navy bg-navy text-[15px] font-semibold leading-none text-ivory transition-colors duration-180 hover:bg-sapphire"
                              >
                                +
                              </button>
                            </div>

                            <div className="text-right">
                              <p className="text-[14px] font-bold text-navy">
                                {formatNairaFromKobo(linePriceKobo)}
                              </p>
                              <p className="text-[12px] text-muted">
                                {lineUnits}{" "}
                                {lineUnits === 1 ? "actual unit" : "actual units"}
                              </p>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="grid gap-3.5 border-t border-[var(--border-gold)] bg-surface px-5 py-5 sm:px-6">
                <div
                  className={`flex items-center justify-between rounded-[8px] border px-3.5 py-2.5 text-[13px] font-semibold ${
                    summary.meetsMinimumUnits
                      ? "border-[rgba(17,75,60,0.28)] bg-success-bg text-success"
                      : "border-[var(--border-gold-strong)] bg-champagne text-navy"
                  }`}
                >
                  <span>
                    Actual units: {summary.totalActualUnits} /{" "}
                    {CART_MIN_ACTUAL_UNITS} min
                  </span>
                  <span>
                    {summary.meetsMinimumUnits
                      ? "Ready for checkout"
                      : `Add ${summary.unitsRemaining} more ${
                          summary.unitsRemaining === 1 ? "unit" : "units"
                        }`}
                  </span>
                </div>

                <dl className="m-0 grid gap-1.5 text-[14px]">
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
                  <div className="mt-1 flex items-center justify-between border-t border-[rgba(212,175,55,0.28)] pt-2.5 text-[15.5px]">
                    <dt className="font-bold text-navy">Total</dt>
                    <dd className="m-0 font-heading text-[1.25rem] font-bold text-navy">
                      {formatNairaFromKobo(summary.totalKobo)}
                    </dd>
                  </div>
                </dl>

                <div className="grid gap-2.5">
                  {summary.meetsMinimumUnits ? (
                    <Link
                      href="/checkout"
                      onClick={closeDrawer}
                      className="inline-flex min-h-[48px] w-full items-center justify-center rounded-[6px] border border-gold bg-gold px-5 py-3 text-[15px] font-bold text-navy no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover"
                    >
                      Go to checkout
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[#E9E6DF] px-5 py-3 text-[14.5px] font-bold text-muted"
                    >
                      Minimum 6 actual units required
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-navy px-5 py-2.5 text-[14px] font-bold text-ivory transition-colors duration-180 hover:bg-sapphire"
                  >
                    Continue shopping
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

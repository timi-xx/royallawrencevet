"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/components/CartProvider";
import {
  formatNairaFromKobo,
  formatPackageLabel,
} from "@/lib/cart-utils";
import type { PackageType, Product, ProductSize } from "@/types/site";

interface ProductQuickAddModalProps {
  product: Product | null;
  onClose: () => void;
}

const PACKAGES: PackageType[] = ["single", "half_box", "full_box"];

export function ProductQuickAddModal({
  product,
  onClose,
}: ProductQuickAddModalProps) {
  const {
    addItem,
    openDrawer,
    summary,
    catalogueVariants,
    variantsStatus,
    variantsError,
    refreshCatalogueVariants,
  } = useCart();

  const [selectedSize, setSelectedSize] = useState<ProductSize>("500ml");
  const [selectedPackage, setSelectedPackage] = useState<PackageType>("half_box");
  const [quantity, setQuantity] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelectedSize(product.sizes[0].size);
    setSelectedPackage("half_box");
    setQuantity(1);
    setAddedFeedback(false);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [product, onClose]);

  const availableSizes = useMemo(
    () => Array.from(new Set(product?.sizes.map((opt) => opt.size) ?? [])),
    [product]
  );

  const approvedOption = useMemo(() => {
    if (!product) return null;
    return (
      product.sizes.find(
        (opt) => opt.size === selectedSize && opt.packageType === selectedPackage
      ) ?? null
    );
  }, [product, selectedSize, selectedPackage]);

  const matchedDbVariant = useMemo(() => {
    if (!product) return null;
    return (
      catalogueVariants.find(
        (v) =>
          v.productOrderName === product.orderName &&
          v.sizeLabel === selectedSize &&
          v.packageType === selectedPackage
      ) ?? null
    );
  }, [product, catalogueVariants, selectedSize, selectedPackage]);

  const activePriceKobo = matchedDbVariant?.priceKobo ?? approvedOption?.priceKobo ?? 0;
  const activeUnitsPerPkg =
    matchedDbVariant?.unitsPerPackage ?? approvedOption?.unitsPerPackage ?? 1;
  const linePriceKobo = activePriceKobo * quantity;
  const lineActualUnits = activeUnitsPerPkg * quantity;
  const unavailableInLiveCatalogue =
    variantsStatus === "ready" && !matchedDbVariant;
  const canAddToCart =
    Boolean(product && approvedOption) && !unavailableInLiveCatalogue;

  function handleAddToCart() {
    if (!product || !approvedOption || unavailableInLiveCatalogue) return;
    addItem(
      {
        variantId: matchedDbVariant?.id ?? null,
        productOrderName: matchedDbVariant?.productOrderName ?? product.orderName,
        productDisplayName:
          matchedDbVariant?.productDisplayName ?? product.cardTitle,
        image: product.image,
        sizeLabel: matchedDbVariant?.sizeLabel ?? approvedOption.size,
        packageType: matchedDbVariant?.packageType ?? approvedOption.packageType,
        unitsPerPackage:
          matchedDbVariant?.unitsPerPackage ?? approvedOption.unitsPerPackage,
        packagePriceKobo: matchedDbVariant?.priceKobo ?? approvedOption.priceKobo,
      },
      quantity
    );
    setAddedFeedback(true);
  }

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="fixed inset-0 z-[1020] flex items-center justify-center bg-[rgba(11,29,81,0.72)] p-3 backdrop-blur-[5px] sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quickAddTitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            className="relative max-h-[92vh] w-[min(540px,100%)] overflow-y-auto rounded-[12px] border border-[var(--border-gold)] bg-surface p-5 shadow-modal sm:p-7"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product selector"
              className="absolute top-4 right-4 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-[var(--border-gold)] bg-ivory text-[22px] leading-none text-navy transition-colors duration-180 hover:border-navy hover:bg-navy hover:text-surface"
            >
              &times;
            </button>

            <div className="flex items-start gap-4 pr-10">
              <div className="grid h-[76px] w-[68px] shrink-0 place-items-center rounded-[8px] border border-[rgba(212,175,55,0.28)] bg-ivory p-2">
                <img
                  src={product.image}
                  alt={product.orderAlt}
                  width={56}
                  height={64}
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </div>
              <div className="grid gap-1">
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                  Quick Add
                </p>
                <h2
                  id="quickAddTitle"
                  className="font-heading text-[1.45rem] font-semibold leading-tight text-navy"
                >
                  {product.cardTitle}
                </h2>
                <p className="text-[13px] text-muted">
                  {product.availability} &middot; {product.priceRange}
                </p>
              </div>
            </div>

            {addedFeedback ? (
              <div className="mt-6 grid gap-4 rounded-[10px] border border-[rgba(17,75,60,0.25)] bg-success-bg p-5">
                <div className="grid gap-1">
                  <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-success">
                    Added to cart
                  </p>
                  <p className="text-[15px] font-semibold text-navy">
                    {quantity} &times; {product.cardTitle} ({selectedSize},{" "}
                    {formatPackageLabel(selectedPackage)})
                  </p>
                  <p className="text-[13.5px] text-muted">
                    Cart now has{" "}
                    <strong className="text-navy">
                      {summary.totalActualUnits} actual{" "}
                      {summary.totalActualUnits === 1 ? "unit" : "units"}
                    </strong>
                    {summary.meetsMinimumUnits
                      ? " — ready for checkout."
                      : ` — add ${summary.unitsRemaining} more to reach the 6-unit minimum.`}
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-navy px-4 py-2.5 text-[14px] font-bold text-ivory transition-colors duration-180 hover:bg-sapphire"
                  >
                    Continue shopping
                  </button>
                  {summary.meetsMinimumUnits ? (
                    <Link
                      href="/checkout"
                      onClick={onClose}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-[6px] border border-gold bg-gold px-4 py-2.5 text-[14px] font-bold text-navy no-underline transition-colors duration-180 hover:bg-gold-hover"
                    >
                      Go to checkout
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        openDrawer();
                      }}
                      className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-4 py-2.5 text-[14px] font-bold text-navy transition-colors duration-180 hover:bg-gold-hover"
                    >
                      View cart
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-6 grid gap-5">
                <fieldset className="m-0 grid gap-2 border-0 p-0">
                  <legend className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-navy">
                    1. Choose size
                  </legend>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                    {availableSizes.map((size) => {
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={active}
                          className={`min-h-[44px] cursor-pointer rounded-[6px] border px-2 py-2 text-[14.5px] font-bold transition-all duration-180 ${
                            active
                              ? "border-gold bg-navy text-ivory"
                              : "border-[var(--border-gold)] bg-ivory text-navy hover:border-navy"
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="m-0 grid gap-2 border-0 p-0">
                  <legend className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-navy">
                    2. Choose purchase option
                  </legend>
                  <div className="grid gap-2">
                    {PACKAGES.map((pkg) => {
                      const opt = product.sizes.find(
                        (s) => s.size === selectedSize && s.packageType === pkg
                      );
                      if (!opt) return null;
                      const active = selectedPackage === pkg;
                      const dbMatch = catalogueVariants.find(
                        (v) =>
                          v.productOrderName === product.orderName &&
                          v.sizeLabel === selectedSize &&
                          v.packageType === pkg
                      );
                      const displayKobo = dbMatch?.priceKobo ?? opt.priceKobo;

                      return (
                        <button
                          key={pkg}
                          type="button"
                          onClick={() => setSelectedPackage(pkg)}
                          aria-pressed={active}
                          className={`flex min-h-[52px] w-full cursor-pointer items-center justify-between rounded-[8px] border px-4 py-2.5 text-left transition-all duration-180 ${
                            active
                              ? "border-gold bg-navy text-ivory"
                              : "border-[var(--border-gold)] bg-ivory text-navy hover:border-navy"
                          }`}
                        >
                          <span className="grid gap-0.5">
                            <span className="text-[14.5px] font-bold">
                              {formatPackageLabel(pkg)}
                            </span>
                            <span
                              className={`text-[12.5px] ${
                                active ? "text-[var(--text-on-dark-muted)]" : "text-muted"
                              }`}
                            >
                              {opt.unitsPerPackage}{" "}
                              {opt.unitsPerPackage === 1 ? "unit" : "units"}
                              {opt.unitsPerPackage >= 6
                                ? " · meets 6-unit minimum"
                                : ""}
                            </span>
                          </span>
                          <span
                            className={`text-[15px] font-bold ${
                              active ? "text-gold" : "text-navy"
                            }`}
                          >
                            {formatNairaFromKobo(displayKobo)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[var(--border-gold)] bg-ivory px-4 py-3">
                  <div className="grid gap-0.5">
                    <span className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-muted">
                      Package quantity
                    </span>
                    <span className="text-[13px] text-navy">
                      {lineActualUnits}{" "}
                      {lineActualUnits === 1 ? "actual unit" : "actual units"}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease package quantity"
                      className="h-[34px] w-[34px] cursor-pointer rounded-[6px] border border-navy bg-navy text-[16px] font-bold leading-none text-ivory transition-colors duration-180 hover:bg-sapphire"
                    >
                      -
                    </button>
                    <span
                      className="min-w-[34px] text-center text-[15px] font-bold text-navy"
                      aria-live="polite"
                    >
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase package quantity"
                      className="h-[34px] w-[34px] cursor-pointer rounded-[6px] border border-navy bg-navy text-[16px] font-bold leading-none text-ivory transition-colors duration-180 hover:bg-sapphire"
                    >
                      +
                    </button>
                  </div>
                </div>

                {variantsStatus === "error" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--border-gold-strong)] bg-champagne px-4 py-3 text-[13px] text-navy">
                    <span>
                      {variantsError ??
                        "Live checkout options are temporarily unavailable."}{" "}
                      You can still add items to your cart; options will sync
                      before payment.
                    </span>
                    <button
                      type="button"
                      onClick={() => void refreshCatalogueVariants()}
                      className="cursor-pointer rounded-[4px] border border-navy bg-surface px-2.5 py-1 text-[12.5px] font-bold text-navy hover:bg-navy hover:text-ivory"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {unavailableInLiveCatalogue && (
                  <div className="rounded-[8px] border border-[rgba(139,30,36,0.28)] bg-emergency-bg px-4 py-3 text-[13.5px] text-emergency">
                    This size and package option is currently unavailable.
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-[rgba(212,175,55,0.28)] pt-4">
                  <div>
                    <p className="text-[12.5px] text-muted">Line total</p>
                    <p className="font-heading text-[1.4rem] font-bold text-navy">
                      {formatNairaFromKobo(linePriceKobo)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!canAddToCart}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[#E9E6DF] disabled:text-muted disabled:hover:translate-y-0"
                  >
                    {unavailableInLiveCatalogue ? "Unavailable" : "Add to cart"}
                  </button>
                </div>

                <p className="text-[12.5px] leading-[1.5] text-muted">
                  Checkout requires at least 6 actual product units across your
                  cart. Flat ₦5,000 shipping applies anywhere in Nigeria.
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

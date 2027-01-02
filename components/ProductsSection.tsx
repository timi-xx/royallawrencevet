"use client";

import { motion } from "framer-motion";
import { useCart } from "@/components/CartProvider";
import {
  SECTION_VIEWPORT,
  SECTION_VIEWPORT_TALL,
  makeSlideFromBottom,
  makeSlideFromRight,
} from "@/lib/motion";
import { PRODUCTS } from "@/lib/site-data";
import type { Product } from "@/types/site";

interface ProductsSectionProps {
  onSelectProduct: (product: Product) => void;
  onOpenAppointmentModal: () => void;
}

const headerVariants = makeSlideFromRight(0.15);
const bannerVariants = makeSlideFromRight(0.25);

export function ProductsSection({
  onSelectProduct,
  onOpenAppointmentModal,
}: ProductsSectionProps) {
  const { openDrawer, summary } = useCart();

  return (
    <section
      className="overflow-x-clip border-y border-[var(--border-gold)] bg-champagne py-[clamp(56px,8vw,96px)]"
      id="services"
    >
      <div className="mx-auto w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))]">
        <motion.div
          className="mb-[clamp(28px,4vw,44px)] flex flex-wrap items-end justify-between gap-5"
          variants={headerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
        >
          <div className="max-w-[640px]">
            <p className="eyebrow-rule mb-3.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-navy [--eyebrow-rule-color:var(--brand-gold-dark)]">
              Services &amp; Products
            </p>
            <h2 className="font-heading text-[clamp(1.95rem,3.2vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy">
              Animal Health Products
            </h2>
            <hr className="mt-[18px] h-[1.5px] w-14 border-0 bg-gold" />
          </div>

          <button
            className="call-btn inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold leading-tight text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover"
            type="button"
            onClick={openDrawer}
          >
            <i className="fas fa-shopping-bag text-[14px]" aria-hidden="true" />
            View Cart{summary.totalPackages > 0 ? ` (${summary.totalPackages})` : ""}
          </button>
        </motion.div>

        <motion.ul
          className="services m-0 grid list-none grid-cols-1 gap-[22px] p-0 sm:grid-cols-2 lg:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT_TALL}
        >
          {PRODUCTS.map((product, idx) => (
            <motion.li
              key={product.orderName}
              variants={makeSlideFromBottom(0.28 + idx * 0.1)}
            >
              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                aria-label={`Choose options for ${product.cardTitle}`}
                className="flex h-full w-full cursor-pointer flex-col rounded-[10px] border border-[var(--border-gold)] bg-surface p-[18px] pb-[22px] text-left shadow-card transition-all duration-180 hover:-translate-y-[3px] hover:border-[var(--border-gold-strong)] hover:shadow-card-hover"
              >
                <div className="mb-[18px] grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[7px] border border-[rgba(212,175,55,0.2)] bg-ivory p-4 sm:aspect-square">
                  <img
                    className="service-image h-full w-full object-contain mix-blend-multiply"
                    src={product.image}
                    alt={product.cardAlt}
                    loading="lazy"
                    decoding="async"
                    width={220}
                    height={220}
                  />
                </div>

                <h3 className="mb-3 font-heading text-[1.25rem] font-semibold leading-[1.25] text-navy">
                  {product.cardTitle}
                </h3>

                <div className="grid w-full flex-1 content-start gap-1.5 border-t border-[rgba(212,175,55,0.28)] pt-3">
                  <p className="text-[13.5px] leading-[1.5] text-muted">
                    {product.availability}
                  </p>
                  <p className="text-[14px] font-bold leading-[1.5] text-navy">
                    {product.priceRange}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-bold text-gold-dark">
                    Select size &amp; option{" "}
                    <i className="fas fa-arrow-right text-[11px]" aria-hidden="true" />
                  </span>
                </div>
              </button>
            </motion.li>
          ))}
        </motion.ul>

        <motion.div
          className="mt-9 flex flex-col items-stretch justify-between gap-5 rounded-[10px] border border-[var(--border-gold)] bg-surface px-[26px] py-[22px] shadow-card sm:flex-row sm:flex-wrap sm:items-center"
          variants={bannerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
        >
          <div className="flex max-w-[58ch] items-center gap-3 text-[14.5px] leading-[1.55] text-ink">
            <i
              className="fas fa-stethoscope shrink-0 text-[18px] text-gold-dark"
              aria-hidden="true"
            />
            <span>
              Need veterinary advice or help choosing a product?{" "}
              <button
                type="button"
                onClick={onOpenAppointmentModal}
                className="cursor-pointer border-0 bg-transparent p-0 font-bold text-navy underline decoration-gold underline-offset-4 transition-colors duration-180 hover:text-sapphire"
              >
                Set an appointment
              </button>{" "}
              to consult with Royal Lawrence Veterinary Clinic.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              className="call-btn inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold leading-tight text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover sm:w-auto"
              type="button"
              onClick={openDrawer}
            >
              View Cart{summary.totalPackages > 0 ? ` (${summary.totalPackages})` : ""}
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

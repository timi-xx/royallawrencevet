"use client";

import { motion } from "framer-motion";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { HERO_BANNER_SRC, HERO_SLIDES } from "@/lib/site-data";

interface HeroSectionProps {
  onOpenAppointmentModal: () => void;
  slideshowAutoPlay?: boolean;
}

export function HeroSection({
  onOpenAppointmentModal,
  slideshowAutoPlay = false,
}: HeroSectionProps) {
  return (
    <section className="hero dark-surface relative isolate flex min-h-[clamp(460px,calc(100svh-80px),680px)] items-center overflow-hidden border-b-2 border-gold bg-navy py-[44px] lg:h-[calc(100svh-94px)] lg:min-h-[460px] lg:max-h-[760px] lg:py-[clamp(36px,5vw,68px)]">
      <img
        className="hero-bg-img absolute inset-0 -z-20 h-full w-full scale-[1.06] object-cover object-center [filter:saturate(0.95)_sepia(0.06)_contrast(1.02)] lg:object-[62%_center]"
        src={HERO_BANNER_SRC}
        alt=""
        aria-hidden="true"
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />
      <div
        className="hero-scrim pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />

      <div className="mx-auto grid w-[min(1240px,calc(100%-clamp(36px,8vw,64px)))] grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
        <motion.div
          className="relative max-w-none lg:max-w-[600px]"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="eyebrow-rule mb-3.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold [--eyebrow-rule-color:var(--brand-gold)]">
            Royal Lawrence Veterinary Clinic
          </p>

          <h1 className="font-heading text-[clamp(2.65rem,5.4vw,4.45rem)] font-semibold leading-[1.05] tracking-[-0.025em] text-ivory [text-shadow:0_2px_18px_rgba(11,29,81,0.35)]">
            Guaranteed Livestock
            <br />
            Health
          </h1>

          <div
            className="mt-[26px] flex flex-wrap items-center gap-2.5"
            aria-label="Clinic status and credentials"
          >
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[rgba(250,248,245,0.32)] bg-open px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-surface before:h-2 before:w-2 before:rounded-full before:bg-ivory before:shadow-[0_0_0_3px_rgba(250,248,245,0.22)]">
              Open Now
            </span>
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-ivory">
              <i className="fas fa-clock text-[12px] text-gold" aria-hidden="true" />{" "}
              24/7 Care
            </span>
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-ivory">
              <i className="fas fa-award text-[12px] text-gold" aria-hidden="true" />{" "}
              Board Certified
            </span>
          </div>

          <div className="mt-[34px] flex flex-wrap items-center gap-3.5">
            <a
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold leading-tight text-navy no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover sm:w-auto"
              href="#services"
            >
              Browse Products
            </a>
            <button
              type="button"
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-navy px-6 py-3 text-[15px] font-bold leading-tight text-ivory transition-all duration-[180ms] hover:-translate-y-px hover:bg-sapphire sm:w-auto"
              onClick={onOpenAppointmentModal}
            >
              Set an appointment
            </button>
          </div>
        </motion.div>

        <div className="w-full max-w-[600px] lg:max-w-none lg:justify-self-end">
          <HeroSlideshow
            slides={HERO_SLIDES}
            autoPlayEnabled={slideshowAutoPlay}
          />
        </div>
      </div>
    </section>
  );
}

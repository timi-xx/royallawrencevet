"use client";

import { motion } from "framer-motion";
import {
  SECTION_VIEWPORT,
  makeSlideFromBottom,
  makeSlideFromRight,
} from "@/lib/motion";
import { CONSULTATION_IMAGE_SRC, SITE_CONTACT } from "@/lib/site-data";

interface ConsultationSectionProps {
  onOpenAppointmentModal: () => void;
}

const copyVariants = makeSlideFromRight(0.15);
const imageVariants = makeSlideFromBottom(0.42);

export function ConsultationSection({
  onOpenAppointmentModal,
}: ConsultationSectionProps) {
  return (
    <section
      className="dark-surface overflow-x-clip border-y-2 border-gold bg-navy py-[clamp(56px,8vw,96px)] text-ivory"
      id="consultation"
    >
      <motion.div
        className="mx-auto grid w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))] grid-cols-1 items-center gap-[clamp(32px,5vw,64px)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
        initial="hidden"
        whileInView="visible"
        viewport={SECTION_VIEWPORT}
      >
        <motion.div variants={copyVariants}>
          <p className="eyebrow-rule mb-3.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold [--eyebrow-rule-color:var(--brand-gold)]">
            Veterinary Consultation
          </p>
          <h2 className="font-heading text-[clamp(2rem,3.4vw,2.9rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-ivory">
            Direct Guidance for Your Livestock
          </h2>
          <p className="mt-[18px] max-w-[52ch] text-[1.03rem] leading-[1.75] text-[var(--text-on-dark-muted)]">
            Request a veterinary appointment with Royal Lawrence Veterinary Clinic when you
            need advice for sick animals or guidance before placing an order.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-ivory">
              <i className="fas fa-clock text-[12px] text-gold" aria-hidden="true" />{" "}
              24/7 Care
            </span>
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-ivory">
              <i className="fas fa-award text-[12px] text-gold" aria-hidden="true" />{" "}
              Board Certified
            </span>
          </div>

          <div className="mt-[30px] flex flex-wrap gap-3.5">
            <button
              type="button"
              onClick={onOpenAppointmentModal}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold leading-tight text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover sm:w-auto"
            >
              Set an appointment
            </button>
            <a
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[6px] border border-gold bg-transparent px-6 py-3 text-[15px] font-bold leading-tight text-ivory no-underline transition-all duration-180 hover:-translate-y-px hover:bg-sapphire sm:w-auto"
              href={SITE_CONTACT.telHref}
            >
              <i className="fas fa-phone" aria-hidden="true" /> Call{" "}
              {SITE_CONTACT.displayPhone}
            </a>
          </div>
        </motion.div>

        <motion.div
          className="order-first rounded-[12px] border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.06)] p-2.5 lg:order-last"
          variants={imageVariants}
        >
          <img
            src={CONSULTATION_IMAGE_SRC}
            alt="Veterinarian examining poultry with a stethoscope"
            loading="lazy"
            decoding="async"
            className="block aspect-[4/3] w-full rounded-[7px] object-cover object-top [filter:saturate(0.84)_sepia(0.08)_contrast(1.03)]"
          />
        </motion.div>
      </motion.div>
    </section>
  );
}

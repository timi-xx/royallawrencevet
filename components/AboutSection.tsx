"use client";

import { motion } from "framer-motion";
import {
  SECTION_VIEWPORT,
  makeSlideFromBottom,
  makeSlideFromRight,
} from "@/lib/motion";
import { ABOUT_COPY, SITE_CONTACT } from "@/lib/site-data";

interface AboutSectionProps {
  onOpenAppointmentModal: () => void;
}

// 1. About + What we offer: fade in together from right to left
const introVariants = makeSlideFromRight(0.15);

// 2. Royal Lawrence Veterinary Clinic / Trusted Care: follow next, fade in from bottom to top
const clinicCardVariants = makeSlideFromBottom(0.42);

// 3. Urgent Care: follow last, matching right-to-left fade in
const urgentCareVariants = makeSlideFromRight(0.68);

export function AboutSection({ onOpenAppointmentModal }: AboutSectionProps) {
  return (
    <section
      className="overflow-x-clip border-y border-[var(--border-gold)] bg-surface py-[clamp(56px,8vw,96px)]"
      id="about"
    >
      <motion.div
        className="about mx-auto grid w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))] grid-cols-1 items-start gap-[clamp(28px,5vw,56px)] lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]"
        initial="hidden"
        whileInView="visible"
        viewport={SECTION_VIEWPORT}
      >
        <div>
          <motion.div variants={introVariants}>
            <p className="eyebrow-rule mb-3.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark">
              About
            </p>
            <h2 className="font-heading text-[clamp(1.95rem,3.2vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy">
              What we offer
            </h2>
            <hr className="mt-[18px] h-[1.5px] w-14 border-0 bg-gold" />
            <p className="mt-5 max-w-[65ch] text-[clamp(1rem,1.2vw,1.08rem)] leading-[1.8] text-ink">
              {ABOUT_COPY}
            </p>
          </motion.div>

          <motion.div
            className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[var(--state-emergency-border)] border-l-4 border-l-emergency bg-emergency-bg px-6 py-[22px]"
            variants={urgentCareVariants}
          >
            <div>
              <div className="mb-1 flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.1em] text-emergency">
                <i className="fas fa-phone-volume" aria-hidden="true" /> Urgent Care
              </div>
              <p className="text-[14px] leading-[1.5] text-ink">
                Direct emergency line for urgent livestock needs.
              </p>
            </div>
            <button
              className="call-btn inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-emergency bg-emergency px-6 py-3 text-[15px] font-bold leading-tight text-surface transition-all duration-180 hover:-translate-y-px hover:border-emergency-hover hover:bg-emergency-hover sm:w-auto"
              type="button"
            >
              For emergencies call: {SITE_CONTACT.displayPhone}
            </button>
          </motion.div>
        </div>

        <motion.aside
          className="rounded-[10px] border border-[var(--border-gold)] bg-surface p-7 shadow-card"
          aria-label="Clinic standards"
          variants={clinicCardVariants}
        >
          <p className="eyebrow-rule mb-3.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark">
            Royal Lawrence Veterinary Clinic
          </p>
          <h3 className="mb-[18px] font-heading text-[1.3rem] font-semibold leading-[1.15] text-navy">
            Trusted Care
          </h3>
          <ul className="m-0 grid list-none gap-4 p-0">
            <li className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--border-gold)] bg-ivory text-[14px] text-navy">
                <i className="fas fa-clock" aria-hidden="true" />
              </div>
              <div>
                <strong className="block text-[14.5px] font-bold leading-[1.3] text-navy">
                  24/7 Care
                </strong>
                <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-muted">
                  Available for emergency enquiries at {SITE_CONTACT.displayPhone}.
                </span>
              </div>
            </li>

            <li className="flex items-start gap-3 border-t border-[var(--border-gold)] pt-4">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--border-gold)] bg-ivory text-[14px] text-navy">
                <i className="fas fa-award" aria-hidden="true" />
              </div>
              <div>
                <strong className="block text-[14.5px] font-bold leading-[1.3] text-navy">
                  Board Certified
                </strong>
                <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-muted">
                  Royal Lawrence Veterinary
                </span>
              </div>
            </li>

            <li className="flex items-start gap-3 border-t border-[var(--border-gold)] pt-4">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--border-gold)] bg-ivory text-[14px] text-navy">
                <i className="fas fa-calendar-check" aria-hidden="true" />
              </div>
              <div>
                <strong className="block text-[14.5px] font-bold leading-[1.3] text-navy">
                  Veterinary Consultation
                </strong>
                <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-muted">
                  <button
                    type="button"
                    onClick={onOpenAppointmentModal}
                    className="cursor-pointer border-0 bg-transparent p-0 font-bold text-navy underline decoration-gold underline-offset-4 transition-colors duration-180 hover:text-sapphire"
                  >
                    Set an appointment
                  </button>{" "}
                  for tailored advice.
                </span>
              </div>
            </li>
          </ul>
        </motion.aside>
      </motion.div>
    </section>
  );
}

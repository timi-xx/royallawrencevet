"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  EASE_SMOOTH,
  SECTION_VIEWPORT,
  makeSlideFromBottom,
  makeSlideFromRight,
} from "@/lib/motion";
import { TESTIMONIALS } from "@/lib/site-data";

const AUTO_ADVANCE_MS = 6000;
const EASE_IN_LIGHT: [number, number, number, number] = [0.4, 0, 1, 1];
const headerVariants = makeSlideFromRight(0.15);
const deckVariants = makeSlideFromBottom(0.42);

export function TestimonialsSection() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const count = TESTIMONIALS.length;
  const current = TESTIMONIALS[activeIndex];

  const goTo = useCallback(
    (nextIndex: number, dir?: number) => {
      const normalized = ((nextIndex % count) + count) % count;
      if (normalized === activeIndex) return;
      setDirection(dir ?? (normalized > activeIndex ? 1 : -1));
      setActiveIndex(normalized);
    },
    [activeIndex, count]
  );

  const next = useCallback(() => {
    goTo(activeIndex + 1, 1);
  }, [activeIndex, goTo]);

  const prev = useCallback(() => {
    goTo(activeIndex - 1, -1);
  }, [activeIndex, goTo]);

  useEffect(() => {
    function handleVisibilityChange() {
      setIsTabHidden(document.hidden);
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || isPaused || isTabHidden || count < 2) {
      return;
    }
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((idx) => (idx + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isPaused, isTabHidden, count]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      prev();
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0, -1);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(count - 1, 1);
    }
  }

  const cardVariants = prefersReducedMotion
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1, transition: { duration: 0.25 } },
        exit: { opacity: 0, transition: { duration: 0.2 } },
      }
    : {
        enter: (dir: number) => ({
          opacity: 0,
          rotateY: dir > 0 ? 72 : -72,
          scale: 0.96,
        }),
        center: {
          opacity: 1,
          rotateY: 0,
          scale: 1,
          transition: { duration: 0.38, ease: EASE_SMOOTH },
        },
        exit: (dir: number) => ({
          opacity: 0,
          rotateY: dir > 0 ? -72 : 72,
          scale: 0.96,
          transition: { duration: 0.28, ease: EASE_IN_LIGHT },
        }),
      };

  return (
    <section className="testimonials-section overflow-x-clip bg-ivory py-[clamp(56px,8vw,96px)]">
      <motion.div
        className="mx-auto w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))]"
        initial="hidden"
        whileInView="visible"
        viewport={SECTION_VIEWPORT}
      >
        <motion.div
          className="mx-auto mb-[clamp(32px,4.5vw,48px)] max-w-[640px] text-center"
          variants={headerVariants}
        >
          <p className="eyebrow-rule mb-3.5 inline-flex items-center justify-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark">
            Testimonials
          </p>
          <h2 className="font-heading text-[clamp(1.95rem,3.2vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy">
            What Our Customers Say
          </h2>
          <hr className="mx-auto mt-[18px] h-[1.5px] w-14 border-0 bg-gold" />
        </motion.div>

        <motion.div
          className="testimonial-container mx-auto max-w-[760px] rounded-[12px] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
          variants={deckVariants}
          role="region"
          aria-roledescription="carousel"
          aria-label="Customer testimonials"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setIsPaused(false);
            }
          }}
        >
          {/* Subtle stacked card-deck stage with fixed min-height to keep section boundaries stable */}
          <div className="relative px-2 pb-5 pt-1 sm:px-5">
            {/* Back deck card 2 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 bottom-1 top-5 rounded-[12px] border border-[rgba(212,175,55,0.22)] bg-[var(--bg-secondary)] opacity-60 sm:inset-x-10"
            />
            {/* Back deck card 1 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 bottom-3 top-3 rounded-[12px] border border-[rgba(212,175,55,0.3)] bg-[#FCFBF7] shadow-[0_6px_18px_rgba(11,29,81,0.04)] sm:inset-x-7"
            />

            {/* 3D perspective slot */}
            <div className="relative [perspective:1200px]">
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                <motion.article
                  key={current.author}
                  custom={direction}
                  variants={cardVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  onClick={next}
                  title="Click to read the next testimonial"
                  aria-live="polite"
                  aria-atomic="true"
                  className="testimonial relative flex min-h-[268px] cursor-pointer flex-col justify-between gap-6 rounded-[12px] border border-[var(--border-gold)] bg-surface p-[clamp(26px,4vw,44px)] shadow-card [backface-visibility:hidden] [transform-style:preserve-3d] sm:min-h-[256px]"
                >
                  <div>
                    <div
                      className="mb-1 select-none font-heading text-[3.1rem] leading-[0.72] text-gold"
                      aria-hidden="true"
                    >
                      &ldquo;
                    </div>
                    <p className="testimonial-text max-w-[58ch] font-heading text-[clamp(1.08rem,1.55vw,1.26rem)] italic leading-[1.68] text-ink">
                      {current.quote}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(212,175,55,0.28)] pt-4">
                    <p className="testimonial-author text-[14.5px] font-bold tracking-[0.01em] text-navy">
                      {current.author}
                    </p>
                    <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-gold-dark">
                      {activeIndex + 1} / {count}
                    </span>
                  </div>
                </motion.article>
              </AnimatePresence>
            </div>
          </div>

          {/* Minimalist controls: previous/next circles + indicator pills */}
          <div className="mt-5 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous testimonial"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-[var(--border-gold)] bg-surface text-navy transition-colors duration-180 hover:border-navy hover:bg-navy hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              <i className="fas fa-chevron-left text-[11px]" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2" role="tablist" aria-label="Choose a testimonial">
              {TESTIMONIALS.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.author}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show testimonial ${idx + 1} of ${count}`}
                    onClick={() => goTo(idx)}
                    className={`h-2.5 cursor-pointer rounded-full border-0 transition-all duration-250 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${
                      isActive
                        ? "w-8 bg-gold"
                        : "w-2.5 bg-[rgba(11,29,81,0.22)] hover:bg-[rgba(11,29,81,0.45)]"
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={next}
              aria-label="Next testimonial"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-[var(--border-gold)] bg-surface text-navy transition-colors duration-180 hover:border-navy hover:bg-navy hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              <i className="fas fa-chevron-right text-[11px]" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

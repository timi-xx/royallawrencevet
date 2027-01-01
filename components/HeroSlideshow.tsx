"use client";

import { useCallback, useEffect, useState } from "react";
import type { KeyboardEvent } from "react";
import type { HeroSlide } from "@/types/site";

interface HeroSlideshowProps {
  slides: HeroSlide[];
  autoPlayEnabled: boolean;
}

const SLIDE_INTERVAL_MS = 5000;

export function HeroSlideshow({
  slides,
  autoPlayEnabled,
}: HeroSlideshowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  // Only mount slide 0 initially so off-screen slides do not compete with first paint.
  const [loadedIndices, setLoadedIndices] = useState<number[]>([0]);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [manualAnnouncement, setManualAnnouncement] = useState("");
  const [resetKey, setResetKey] = useState(0);

  const count = slides.length;
  const currentSlide = slides[activeIndex];

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    function handleMotionChange(event: MediaQueryListEvent) {
      setPrefersReducedMotion(event.matches);
    }

    mediaQuery.addEventListener("change", handleMotionChange);
    return () => mediaQuery.removeEventListener("change", handleMotionChange);
  }, []);

  useEffect(() => {
    function handleVisibilityChange() {
      setIsTabHidden(document.hidden);
    }

    setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const ensureSlideLoaded = useCallback((index: number) => {
    setLoadedIndices((prev) => (prev.includes(index) ? prev : [...prev, index]));
  }, []);

  const goToSlide = useCallback(
    (index: number, announce = true) => {
      if (count === 0) return;
      const nextIndex = ((index % count) + count) % count;
      ensureSlideLoaded(nextIndex);
      setActiveIndex(nextIndex);
      setResetKey((prev) => prev + 1);
      if (announce) {
        const nextSlide = slides[nextIndex];
        setManualAnnouncement(
          `Slide ${nextIndex + 1} of ${count}: ${nextSlide.label}`
        );
      }
    },
    [count, slides, ensureSlideLoaded]
  );

  // Preload only the upcoming slide once the Royal Intro completes (never all slides upfront).
  useEffect(() => {
    if (count <= 1 || !autoPlayEnabled || prefersReducedMotion || isTabHidden) {
      return;
    }
    const nextIndex = (activeIndex + 1) % count;
    if (loadedIndices.includes(nextIndex)) {
      return;
    }
    const preloadTimer = window.setTimeout(() => {
      ensureSlideLoaded(nextIndex);
    }, 1500);
    return () => window.clearTimeout(preloadTimer);
  }, [
    count,
    autoPlayEnabled,
    prefersReducedMotion,
    isTabHidden,
    activeIndex,
    loadedIndices,
    ensureSlideLoaded,
  ]);

  // Auto-advance only after the Royal Intro finishes, and pause when reduced
  // motion is preferred, while hovered/focused, or when the tab is hidden.
  useEffect(() => {
    if (
      count <= 1 ||
      !autoPlayEnabled ||
      prefersReducedMotion ||
      isHovered ||
      hasFocus ||
      isTabHidden
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % count;
        ensureSlideLoaded(next);
        return next;
      });
      setManualAnnouncement("");
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [
    count,
    autoPlayEnabled,
    prefersReducedMotion,
    isHovered,
    hasFocus,
    isTabHidden,
    resetKey,
    ensureSlideLoaded,
  ]);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToSlide(activeIndex - 1, true);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToSlide(activeIndex + 1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToSlide(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      goToSlide(count - 1, true);
    }
  }

  if (count === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Livestock care photos"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={() => setHasFocus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setHasFocus(false);
        }
      }}
      className="w-full rounded-[10px] border border-[var(--border-on-dark)] bg-navy/85 p-2 shadow-[0_18px_44px_rgba(11,29,81,0.4)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
    >
      {/* Photo frame sized to match the 1024x571 source ratio so animals stay uncropped */}
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[6px] border border-gold/25 bg-navy">
        {slides.map((slide, index) => {
          if (!loadedIndices.includes(index)) {
            return null;
          }
          const isActive = index === activeIndex;
          return (
            <img
              key={slide.id}
              src={slide.src}
              alt={slide.alt}
              aria-hidden={!isActive}
              loading="eager"
              fetchPriority={index === 0 ? "high" : "low"}
              decoding="async"
              style={{ objectPosition: slide.objectPosition }}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none ${
                isActive ? "z-10 opacity-100" : "z-0 opacity-0 pointer-events-none"
              }`}
            />
          );
        })}
      </div>

      {/* Unobtrusive control bar below the photo so nothing covers the animals */}
      <div className="mt-2.5 flex items-center justify-between gap-3 px-1 pb-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-gold">
            {currentSlide.label}
          </span>
          <span
            className="text-[12px] font-medium tabular-nums text-ivory/75"
            aria-hidden="true"
          >
            {activeIndex + 1} / {count}
          </span>
        </div>

        <div className="flex items-center gap-1" aria-label="Slide indicators">
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to slide ${index + 1} of ${count}: ${slide.label}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => goToSlide(index, true)}
                className="inline-flex h-7 cursor-pointer items-center justify-center px-1"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${
                    isActive
                      ? "w-6 bg-gold"
                      : "w-2 bg-ivory/45 hover:bg-ivory/75"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Only announced when the user manually navigates slides */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {manualAnnouncement}
      </p>
    </div>
  );
}

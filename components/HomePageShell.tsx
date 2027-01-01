"use client";

import { useCallback, useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { HeroSection } from "@/components/HeroSection";
import { AboutSection } from "@/components/AboutSection";
import { ProductsSection } from "@/components/ProductsSection";
import { ConsultationSection } from "@/components/ConsultationSection";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { ContactSection } from "@/components/ContactSection";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductQuickAddModal } from "@/components/ProductQuickAddModal";
import { AppointmentModal } from "@/components/AppointmentModal";
import { RoyalIntro, type RoyalIntroHostPhase } from "@/components/RoyalIntro";
// Ultra-fast tiled WebP rope (Option 1) — legacy SVG version kept in components/SectionRope.tsx
import { SectionRopeTiled } from "@/components/SectionRopeTiled";
import type { Product } from "@/types/site";

export function HomePageShell() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [introPhase, setIntroPhase] = useState<RoyalIntroHostPhase>("idle");
  const [introCompleted, setIntroCompleted] = useState(false);

  const handleIntroComplete = useCallback(() => {
    setIntroCompleted(true);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedProduct(null);
        setAppointmentModalOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <RoyalIntro
        onPhaseChange={setIntroPhase}
        onIntroComplete={handleIntroComplete}
      />

      <div
        inert={introPhase === "active" || undefined}
        data-rl-page-reveal={introPhase !== "idle" ? introPhase : undefined}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[12000] focus:rounded-[6px] focus:border focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ivory focus:no-underline"
        >
          Skip to main content
        </a>

        <SiteHeader />

        <div className="relative overflow-x-clip">
          <SectionRopeTiled />

          <main id="main-content">
            <HeroSection
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
              slideshowAutoPlay={introCompleted}
            />
            <AboutSection
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
            />
            <ProductsSection
              onSelectProduct={(product) => setSelectedProduct(product)}
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
            />
            <ConsultationSection
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
            />
            <TestimonialsSection />
            <ContactSection />
          </main>

          <SiteFooter />
        </div>

        <ProductQuickAddModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
        <AppointmentModal
          isOpen={appointmentModalOpen}
          onClose={() => setAppointmentModalOpen(false)}
        />
      </div>
    </>
  );
}

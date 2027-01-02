"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import { AuthNavControls } from "@/components/AuthNavControls";
import { useCart } from "@/components/CartProvider";
import { EASE_SMOOTH } from "@/lib/motion";
import { SITE_CONTACT } from "@/lib/site-data";

const NAV_LINKS = [
  { href: "/#about", label: "About" },
  { href: "/#services", label: "Products" },
  { href: "/#contact", label: "Contact" },
  { href: `/${SITE_CONTACT.termsHref}`, label: "Terms" },
];

export function SiteHeader() {
  const { openDrawer, summary } = useCart();
  const [navOpen, setNavOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mobileNavRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!navOpen) return;

    function handleDocumentClick(event: MouseEvent) {
      const target = event.target as Node;
      if (
        toggleRef.current &&
        mobileNavRef.current &&
        !toggleRef.current.contains(target) &&
        !mobileNavRef.current.contains(target)
      ) {
        setNavOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNavOpen(false);
        toggleRef.current?.focus();
      }
    }

    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [navOpen]);

  return (
    <header className="site-header sticky top-0 z-[90] w-full border-b border-[var(--border-gold)] bg-[rgba(250,248,245,0.94)] backdrop-blur-[10px]">
      <div className="relative mx-auto flex min-h-[78px] w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))] items-center justify-between gap-2 lg:min-h-[92px] lg:gap-6">
        <div className="flex min-w-0 flex-1 items-center lg:w-auto lg:flex-none">
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-[6px] px-1 py-1.5 text-left no-underline transition-opacity duration-180 hover:opacity-90 lg:w-auto lg:justify-start"
            aria-label="Royal Lawrence Veterinary Clinic home"
          >
            <BrandLogo variant="header" />
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:gap-5">
          {/* Desktop primary nav — slides in smoothly from the right */}
          <nav
            className="main-nav hidden lg:block"
            id="mainNav"
            aria-label="Primary"
          >
            <ul className="m-0 flex list-none flex-row items-center gap-7 p-0">
              {NAV_LINKS.map((link, index) => (
                <motion.li
                  key={link.label}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: index * 0.06,
                    ease: EASE_SMOOTH,
                  }}
                >
                  {link.href.startsWith("/#") ? (
                    <Link
                      href={link.href}
                      className="nav-link-underline relative inline-block px-0.5 py-1.5 text-[14.5px] font-semibold text-navy no-underline transition-colors duration-180 hover:text-sapphire"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      className="nav-link-underline relative inline-block px-0.5 py-1.5 text-[14.5px] font-semibold text-navy no-underline transition-colors duration-180 hover:text-sapphire"
                    >
                      {link.label}
                    </a>
                  )}
                </motion.li>
              ))}
            </ul>
          </nav>

          {/* Mobile dropdown nav — glides down smoothly on toggle */}
          <AnimatePresence initial={false}>
            {navOpen && (
              <motion.nav
                ref={mobileNavRef}
                key="mobile-nav"
                id="mobileNav"
                aria-label="Primary mobile"
                initial={{ opacity: 0, y: -12, scaleY: 0.96 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scaleY: 1,
                  transition: { duration: 0.3, ease: EASE_SMOOTH },
                }}
                exit={{
                  opacity: 0,
                  y: -10,
                  scaleY: 0.96,
                  transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                }}
                className="main-nav open absolute top-[calc(100%+1px)] left-[calc(clamp(18px,4vw,32px)*-1)] right-[calc(clamp(18px,4vw,32px)*-1)] origin-top border-b-2 border-gold bg-surface px-[clamp(18px,4vw,32px)] pt-3 pb-[18px] shadow-[0_18px_36px_rgba(11,29,81,0.12)] lg:hidden"
              >
                <ul className="m-0 flex list-none flex-col items-stretch gap-1 p-0">
                  {NAV_LINKS.map((link, index) => (
                    <motion.li
                      key={link.label}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.24,
                        delay: 0.04 + index * 0.04,
                        ease: EASE_SMOOTH,
                      }}
                    >
                      {link.href.startsWith("/#") ? (
                        <Link
                          href={link.href}
                          onClick={() => setNavOpen(false)}
                          className={`nav-link-underline relative block px-2 py-3 text-[16px] font-semibold text-navy no-underline transition-colors duration-180 hover:text-sapphire ${
                            index < NAV_LINKS.length - 1
                              ? "border-b border-[rgba(212,175,55,0.18)]"
                              : ""
                          }`}
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <a
                          href={link.href}
                          onClick={() => setNavOpen(false)}
                          className={`nav-link-underline relative block px-2 py-3 text-[16px] font-semibold text-navy no-underline transition-colors duration-180 hover:text-sapphire ${
                            index < NAV_LINKS.length - 1
                              ? "border-b border-[rgba(212,175,55,0.18)]"
                              : ""
                          }`}
                        >
                          {link.label}
                        </a>
                      )}
                    </motion.li>
                  ))}
                </ul>
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: 0.2,
                    ease: EASE_SMOOTH,
                  }}
                >
                  <AuthNavControls
                    variant="mobile"
                    onNavigate={() => setNavOpen(false)}
                  />
                </motion.div>
              </motion.nav>
            )}
          </AnimatePresence>

          <AuthNavControls variant="desktop" />

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open cart, ${summary.totalPackages} ${summary.totalPackages === 1 ? "package" : "packages"}`}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[6px] border border-[var(--border-gold-strong)] bg-surface px-3 py-2 text-[14px] font-bold leading-tight text-navy transition-colors duration-180 hover:border-navy hover:bg-champagne"
          >
            <i className="fas fa-shopping-bag text-[14px] text-gold-dark" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            {summary.totalPackages > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-navy px-1.5 text-[11.5px] font-bold text-ivory">
                {summary.totalPackages}
              </span>
            )}
          </button>

          <Link
            href="/#services"
            className="hidden min-h-[42px] items-center justify-center whitespace-nowrap rounded-[6px] border border-gold bg-gold px-[18px] py-[9px] text-[14px] font-bold leading-tight text-navy no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover lg:inline-flex"
          >
            Order Now
          </Link>

          <button
            ref={toggleRef}
            type="button"
            aria-label={navOpen ? "Close navigation menu" : "Toggle navigation menu"}
            aria-expanded={navOpen}
            aria-controls="mobileNav"
            onClick={() => setNavOpen((prev) => !prev)}
            className="inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-[var(--border-gold-strong)] bg-surface text-[17px] text-navy transition-colors duration-180 hover:border-navy hover:bg-champagne lg:hidden"
          >
            <i
              className={`fas ${navOpen ? "fa-times" : "fa-bars"} transition-transform duration-200 ${
                navOpen ? "rotate-90" : "rotate-0"
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </header>
  );
}

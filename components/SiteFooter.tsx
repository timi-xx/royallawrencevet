import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { SITE_CONTACT } from "@/lib/site-data";

export function SiteFooter() {
  return (
    <footer className="footer dark-surface border-t-2 border-gold bg-navy pt-[52px] pb-8 text-ivory">
      <div className="mx-auto w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))]">
        <div className="flex flex-col items-center justify-between gap-7 border-b border-[var(--border-on-dark)] pb-7 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center justify-center gap-3.5 sm:justify-start">
            <BrandLogo variant="footer" />
          </div>

          <nav
            className="flex w-full flex-wrap items-center justify-center gap-[22px] text-center sm:w-auto sm:justify-start sm:text-left"
            aria-label="Footer"
          >
            <Link
              href="/#about"
              className="text-[14px] font-medium text-[var(--text-on-dark-muted)] no-underline transition-colors duration-180 hover:text-gold"
            >
              About
            </Link>
            <Link
              href="/#services"
              className="text-[14px] font-medium text-[var(--text-on-dark-muted)] no-underline transition-colors duration-180 hover:text-gold"
            >
              Products
            </Link>
            <Link
              href="/#contact"
              className="text-[14px] font-medium text-[var(--text-on-dark-muted)] no-underline transition-colors duration-180 hover:text-gold"
            >
              Contact
            </Link>
            <a
              href={`/${SITE_CONTACT.termsHref}`}
              className="text-[14px] font-medium text-[var(--text-on-dark-muted)] no-underline transition-colors duration-180 hover:text-gold"
            >
              Terms
            </a>
          </nav>

          <div className="social-icons flex w-full items-center justify-center gap-3 sm:w-auto sm:justify-start">
            <a
              href={SITE_CONTACT.telHref}
              title="Call Us"
              aria-label="Call Us"
              className="grid h-[42px] w-[42px] place-items-center rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] text-[17px] text-ivory no-underline transition-all duration-180 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-navy"
            >
              <i className="fas fa-phone" aria-hidden="true" />
            </a>
            <a
              href={SITE_CONTACT.whatsappHref}
              target="_blank"
              rel="noopener"
              title="Chat on WhatsApp"
              aria-label="Chat on WhatsApp"
              className="grid h-[42px] w-[42px] place-items-center rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] text-[17px] text-ivory no-underline transition-all duration-180 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-navy"
            >
              <i className="fab fa-whatsapp" aria-hidden="true" />
            </a>
            <a
              href={SITE_CONTACT.instagramHref}
              target="_blank"
              rel="noopener"
              title="Instagram"
              aria-label="Instagram"
              className="grid h-[42px] w-[42px] place-items-center rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] text-[17px] text-ivory no-underline transition-all duration-180 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-navy"
            >
              <i className="fab fa-instagram" aria-hidden="true" />
            </a>
            <a
              href={SITE_CONTACT.mailtoHref}
              target="_blank"
              rel="noopener"
              title="Email"
              aria-label="Email"
              className="grid h-[42px] w-[42px] place-items-center rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] text-[17px] text-ivory no-underline transition-all duration-180 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-navy"
            >
              <i className="fas fa-envelope" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3.5 pt-[22px] text-center text-[13.5px] text-[var(--text-on-dark-muted)]">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-ivory">
              <i className="fas fa-clock text-[12px] text-gold" aria-hidden="true" />{" "}
              24/7 Care
            </span>
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[var(--border-on-dark)] bg-[rgba(250,248,245,0.08)] px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-ivory">
              <i className="fas fa-award text-[12px] text-gold" aria-hidden="true" />{" "}
              Board Certified
            </span>
          </div>
          <p className="text-[13.5px] text-[var(--text-on-dark-muted)]">
            &copy; 2025, Royal Lawrence Vet
          </p>
        </div>
      </div>
    </footer>
  );
}

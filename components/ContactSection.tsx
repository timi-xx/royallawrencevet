"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  SECTION_VIEWPORT,
  makeSlideFromBottom,
  makeSlideFromRight,
} from "@/lib/motion";
import { SITE_CONTACT } from "@/lib/site-data";

const contactInfoVariants = makeSlideFromRight(0.15);
const messageCardVariants = makeSlideFromBottom(0.42);

export function ContactSection() {
  const [messageText, setMessageText] = useState("");

  function sendMessage() {
    const trimmed = messageText.trim();

    if (!trimmed) {
      window.alert("Please enter a message.");
      return;
    }

    const whatsappLink = `https://wa.me/${SITE_CONTACT.whatsappMessagePhone}?text=${encodeURIComponent(trimmed)}`;
    const emailLink = `mailto:${SITE_CONTACT.email}?subject=${encodeURIComponent("Message")}&body=${encodeURIComponent(trimmed)}`;

    window.open(whatsappLink, "_blank");
    window.location.href = emailLink;
  }

  return (
    <section
      className="overflow-x-clip border-t border-[var(--border-gold)] bg-surface py-[clamp(56px,8vw,96px)]"
      id="contact"
    >
      <motion.div
        className="mx-auto grid w-[min(1180px,calc(100%-clamp(36px,8vw,64px)))] grid-cols-1 items-start gap-[clamp(28px,5vw,56px)] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]"
        initial="hidden"
        whileInView="visible"
        viewport={SECTION_VIEWPORT}
      >
        <motion.div variants={contactInfoVariants}>
          <p className="eyebrow-rule mb-3.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark">
            Contact
          </p>
          <h2 className="font-heading text-[clamp(1.95rem,3.2vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-navy">
            Contact Us
          </h2>
          <hr className="mt-[18px] h-[1.5px] w-14 border-0 bg-gold" />

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border border-[var(--state-open-border)] bg-open-bg px-3 py-1.5 text-[12.5px] font-semibold leading-tight tracking-[0.02em] text-open before:h-2 before:w-2 before:rounded-full before:bg-open before:shadow-[0_0_0_3px_rgba(14,90,111,0.16)]">
              Open Now
            </span>
          </div>

          <div className="mt-6 grid gap-4">
            <a
              className="flex items-center gap-3.5 rounded-[10px] border border-[var(--border-gold)] bg-ivory px-[18px] py-4 text-ink no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold hover:bg-champagne"
              href={SITE_CONTACT.telHref}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-[15px] text-gold">
                <i className="fas fa-phone" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[12px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                  Phone
                </span>
                <span className="block text-[15px] font-semibold text-navy [overflow-wrap:anywhere]">
                  {SITE_CONTACT.displayPhone}
                </span>
              </span>
            </a>

            <a
              className="flex items-center gap-3.5 rounded-[10px] border border-[var(--border-gold)] bg-ivory px-[18px] py-4 text-ink no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold hover:bg-champagne"
              href={SITE_CONTACT.whatsappHref}
              target="_blank"
              rel="noopener"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-[15px] text-gold">
                <i className="fab fa-whatsapp" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[12px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                  WhatsApp
                </span>
                <span className="block text-[15px] font-semibold text-navy">
                  Chat on WhatsApp
                </span>
              </span>
            </a>

            <a
              className="flex items-center gap-3.5 rounded-[10px] border border-[var(--border-gold)] bg-ivory px-[18px] py-4 text-ink no-underline transition-all duration-180 hover:-translate-y-px hover:border-gold hover:bg-champagne"
              href={SITE_CONTACT.mailtoHref}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-[15px] text-gold">
                <i className="fas fa-envelope" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[12px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                  Email
                </span>
                <span className="block text-[15px] font-semibold text-navy [overflow-wrap:anywhere]">
                  {SITE_CONTACT.email}
                </span>
              </span>
            </a>
          </div>
        </motion.div>

        <motion.div
          className="contact rounded-[10px] border border-[var(--border-gold)] bg-ivory p-[clamp(24px,4vw,36px)] shadow-card"
          variants={messageCardVariants}
        >
          <h3 className="mb-2 font-heading text-[1.5rem] font-semibold leading-[1.15] text-navy">
            send us a message
          </h3>
          <p className="mb-[22px] text-[14px] leading-[1.6] text-muted">
            Your message will open in WhatsApp and your email app so you can send
            it directly.
          </p>

          <div className="flex flex-col gap-4">
            <label
              className="block text-[13px] font-bold uppercase tracking-[0.04em] text-navy"
              htmlFor="message"
            >
              Your message
            </label>
            <input
              type="text"
              id="message"
              name="user"
              placeholder="enter your message here"
              value={messageText}
              onChange={(event) => setMessageText(event.target.value)}
              className="min-h-[46px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-surface px-3.5 py-[11px] text-[15px] leading-[1.4] text-ink placeholder:text-[#6E7A90] transition-colors duration-180 hover:border-[rgba(11,29,81,0.28)]"
            />
            <button
              className="call-btn inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15px] font-bold leading-tight text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover sm:w-auto sm:min-w-[160px] sm:self-start"
              type="button"
              onClick={sendMessage}
            >
              Send
            </button>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

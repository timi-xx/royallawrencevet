"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SITE_CONTACT } from "@/lib/site-data";

interface AppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const INPUT_CLASS =
  "min-h-[46px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-surface px-3.5 py-[11px] text-[15px] leading-[1.4] text-ink placeholder:text-[#6E7A90] transition-colors duration-180 hover:border-[rgba(11,29,81,0.28)]";

export function AppointmentModal({ isOpen, onClose }: AppointmentModalProps) {
  const [dateInputType, setDateInputType] = useState<"text" | "date">("text");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const inputs = event.currentTarget.querySelectorAll("input, textarea");
    const name = (inputs[0] as HTMLInputElement).value.trim();
    const phone = (inputs[1] as HTMLInputElement).value.trim();
    const email = (inputs[2] as HTMLInputElement).value.trim();
    const date = (inputs[3] as HTMLInputElement).value.trim();
    const reason = (inputs[4] as HTMLTextAreaElement).value.trim();

    const message = `New Appointment Request:
        Name: ${name}
        Phone: ${phone}
        Email: ${email}
        Preferred Date: ${date}
        Reason: ${reason}`;

    const encodedMsg = encodeURIComponent(message);
    const whatsappURL = `https://wa.me/${SITE_CONTACT.whatsappDigits}?text=${encodedMsg}`;
    const emailURL = `mailto:${SITE_CONTACT.email}?subject=New Appointment Request&body=${encodedMsg}`;

    window.open(whatsappURL, "_blank");
    window.open(emailURL, "_blank");

    onClose();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id="appointmentModal"
          className="modal fixed inset-0 z-[1000] flex items-center justify-center bg-[rgba(11,29,81,0.72)] p-2.5 backdrop-blur-[6px] sm:p-[18px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="appointmentModalTitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            className="modal-content relative max-h-[94vh] w-[min(540px,100%)] overflow-y-auto rounded-[12px] border border-[var(--border-gold)] bg-surface p-[22px_16px] shadow-modal sm:max-h-[92vh] sm:p-[clamp(24px,4vw,40px)]"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              type="button"
              className="close absolute top-4 right-4 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[var(--border-gold)] bg-ivory text-[24px] leading-none text-navy transition-colors duration-180 hover:border-navy hover:bg-navy hover:text-surface"
              onClick={onClose}
              aria-label="Close appointment form"
            >
              &times;
            </button>

            <p className="eyebrow-rule mb-3.5 inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase leading-tight tracking-[0.12em] text-gold-dark">
              Veterinary Consultation
            </p>
            <h2
              id="appointmentModalTitle"
              className="font-heading text-[clamp(1.65rem,3vw,2.15rem)] font-semibold leading-[1.15] text-navy"
            >
              Set an Appointment
            </h2>
            <p className="mt-2 text-[14.5px] leading-[1.55] text-muted">
              Share your details and reason for the appointment to prepare a
              request via WhatsApp and email.
            </p>

            <form
              id="appointmentForm"
              className="mt-5 grid gap-3.5"
              onSubmit={handleSubmit}
            >
              <input
                type="text"
                placeholder="Full Name"
                required
                aria-label="Full Name"
                className={INPUT_CLASS}
              />
              <input
                type="tel"
                placeholder="Phone Number"
                required
                aria-label="Phone Number"
                className={INPUT_CLASS}
              />
              <input
                type="email"
                placeholder="Email"
                required
                aria-label="Email"
                className={INPUT_CLASS}
              />
              <input
                type={dateInputType}
                placeholder="Preferred Date"
                onFocus={() => setDateInputType("date")}
                required
                aria-label="Preferred Date"
                className={INPUT_CLASS}
              />
              <textarea
                placeholder="Reason for appointment"
                required
                aria-label="Reason for appointment"
                className={`${INPUT_CLASS} min-h-[120px] resize-y`}
              />
              <button
                type="submit"
                className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-[6px] border border-gold bg-gold px-6 py-3 text-[15.5px] font-bold leading-tight text-navy transition-all duration-180 hover:-translate-y-px hover:border-gold-hover hover:bg-gold-hover"
              >
                Submit Appointment
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

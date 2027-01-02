import type { Metadata } from "next";
import { CheckoutPageClient } from "@/components/CheckoutPageClient";

export const metadata: Metadata = {
  title: "Checkout — Royal Lawrence Veterinary Clinic",
  description:
    "Review your cart and submit your Nigeria delivery details to continue to Paystack payment.",
};

export default function CheckoutPage() {
  return <CheckoutPageClient />;
}

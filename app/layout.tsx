import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontVariables } from "@/app/fonts";
import { MotionProvider } from "@/components/MotionProvider";
import { CartProvider } from "@/components/CartProvider";
import { CartDrawer } from "@/components/CartDrawer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Royal Lawrence Vet",
  description:
    "Royal Lawrence Veterinary Clinic — livestock health essentials, veterinary consultations, and animal health products.",
  icons: {
    icon: [
      { url: "/icon-crest-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-crest-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
        />
      </head>
      <body className="bg-[var(--bg-base)] text-[var(--text-primary)] font-[var(--font-sans)]">
        <MotionProvider>
          <CartProvider>
            {children}
            <CartDrawer />
          </CartProvider>
        </MotionProvider>
      </body>
    </html>
  );
}

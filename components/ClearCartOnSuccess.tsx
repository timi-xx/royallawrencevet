"use client";

import { useEffect, useRef } from "react";
import { useCart } from "@/components/CartProvider";

/**
 * Clears the shared sessionStorage cart exactly once after the server confirms
 * the order payment status is `paid`. Waits for cart hydration so stored items
 * cannot overwrite the clear call.
 */
export function ClearCartOnSuccess() {
  const { isHydrated, clearCart } = useCart();
  const hasClearedRef = useRef(false);

  useEffect(() => {
    if (!isHydrated || hasClearedRef.current) return;
    hasClearedRef.current = true;
    clearCart();
  }, [isHydrated, clearCart]);

  return null;
}

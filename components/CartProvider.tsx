"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  CART_STORAGE_KEY,
  buildCartItemKey,
  calculateCartSummary,
  isValidCartItem,
  type CartSummary,
} from "@/lib/cart-utils";
import type { CartItem, CatalogueVariant } from "@/types/site";

type VariantsStatus = "idle" | "loading" | "ready" | "error";

interface CartContextValue {
  items: CartItem[];
  summary: CartSummary;
  isHydrated: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "quantity" | "id">, quantity: number) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  catalogueVariants: CatalogueVariant[];
  variantsStatus: VariantsStatus;
  variantsError: string | null;
  refreshCatalogueVariants: () => Promise<CatalogueVariant[] | null>;
}

const CartContext = createContext<CartContextValue | null>(null);

interface CartProviderProps {
  children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [catalogueVariants, setCatalogueVariants] = useState<CatalogueVariant[]>(
    []
  );
  const [variantsStatus, setVariantsStatus] = useState<VariantsStatus>("idle");
  const [variantsError, setVariantsError] = useState<string | null>(null);

  // Hydrate cart from sessionStorage (persists across route navigation in current session).
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed.filter(isValidCartItem));
        }
      }
    } catch {
      // Ignore storage access errors and keep an empty in-memory cart.
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Persist cart changes for the current browser session.
  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (items.length === 0) {
        window.sessionStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      }
    } catch {
      // Ignore quota / privacy mode errors.
    }
  }, [items, isHydrated]);

  const refreshCatalogueVariants = useCallback(async (): Promise<
    CatalogueVariant[] | null
  > => {
    setVariantsStatus("loading");
    setVariantsError(null);
    try {
      const response = await fetch("/api/catalogue/variants", {
        method: "GET",
        cache: "no-store",
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Live product options are temporarily unavailable.";
        setVariantsStatus("error");
        setVariantsError(message);
        setCatalogueVariants([]);
        return null;
      }

      const list =
        typeof body === "object" &&
        body !== null &&
        "variants" in body &&
        Array.isArray(body.variants)
          ? (body.variants as CatalogueVariant[])
          : null;

      if (!list) {
        setVariantsStatus("error");
        setVariantsError("Live product options are temporarily unavailable.");
        setCatalogueVariants([]);
        return null;
      }

      setCatalogueVariants(list);
      setVariantsStatus("ready");
      return list;
    } catch {
      setVariantsStatus("error");
      setVariantsError("Unable to reach the product catalogue. Please retry.");
      setCatalogueVariants([]);
      return null;
    }
  }, []);

  useEffect(() => {
    void refreshCatalogueVariants();
  }, [refreshCatalogueVariants]);

  // Attach authoritative database variant IDs and prices once the live catalogue loads.
  useEffect(() => {
    if (variantsStatus !== "ready" || catalogueVariants.length === 0) return;
    setItems((prev) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((entry) => {
        const match = catalogueVariants.find(
          (v) =>
            v.productOrderName === entry.productOrderName &&
            v.sizeLabel === entry.sizeLabel &&
            v.packageType === entry.packageType
        );
        if (!match) {
          if (entry.variantId !== null) {
            changed = true;
            return { ...entry, variantId: null };
          }
          return entry;
        }
        if (
          entry.variantId !== match.id ||
          entry.packagePriceKobo !== match.priceKobo ||
          entry.unitsPerPackage !== match.unitsPerPackage
        ) {
          changed = true;
          return {
            ...entry,
            variantId: match.id,
            packagePriceKobo: match.priceKobo,
            unitsPerPackage: match.unitsPerPackage,
            productDisplayName: match.productDisplayName,
          };
        }
        return entry;
      });
      return changed ? next : prev;
    });
  }, [catalogueVariants, variantsStatus]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (incoming: Omit<CartItem, "quantity" | "id">, quantity: number) => {
      if (!Number.isInteger(quantity) || quantity <= 0) return;
      const id = buildCartItemKey(
        incoming.productOrderName,
        incoming.sizeLabel,
        incoming.packageType
      );
      setItems((prev) => {
        const existingIndex = prev.findIndex((entry) => entry.id === id);
        if (existingIndex === -1) {
          return [...prev, { ...incoming, id, quantity }];
        }
        return prev.map((entry, idx) =>
          idx === existingIndex
            ? {
                ...entry,
                variantId: incoming.variantId ?? entry.variantId,
                packagePriceKobo: incoming.packagePriceKobo,
                quantity: entry.quantity + quantity,
              }
            : entry
        );
      });
    },
    []
  );

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (!Number.isInteger(quantity)) return;
    if (quantity <= 0) {
      setItems((prev) => prev.filter((entry) => entry.id !== itemId));
      return;
    }
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === itemId ? { ...entry, quantity } : entry
      )
    );
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setItems((prev) => prev.filter((entry) => entry.id !== itemId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const summary = useMemo(() => calculateCartSummary(items), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      summary,
      isHydrated,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      catalogueVariants,
      variantsStatus,
      variantsError,
      refreshCatalogueVariants,
    }),
    [
      items,
      summary,
      isHydrated,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      catalogueVariants,
      variantsStatus,
      variantsError,
      refreshCatalogueVariants,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}

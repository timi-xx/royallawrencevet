import type { CartItem, PackageType, ProductSize } from "@/types/site";

export const CART_STORAGE_KEY = "rl_vet_cart_v1";
export const CART_MIN_ACTUAL_UNITS = 6;
export const CART_DISPLAY_SHIPPING_FEE_KOBO = 500_000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PRODUCT_SIZES: readonly ProductSize[] = [
  "250ml",
  "500ml",
  "1L",
  "2L",
  "4L",
  "5L",
];

export function isProductSize(value: unknown): value is ProductSize {
  return PRODUCT_SIZES.some((size) => size === value);
}

export const PACKAGE_LABELS: Record<PackageType, string> = {
  single: "Single",
  half_box: "Half box",
  full_box: "Full box",
};

export const PACKAGE_UNITS: Record<PackageType, 1 | 6 | 12> = {
  single: 1,
  half_box: 6,
  full_box: 12,
};

export function buildCartItemKey(
  productOrderName: string,
  sizeLabel: ProductSize,
  packageType: PackageType
): string {
  return `${productOrderName}::${sizeLabel}::${packageType}`;
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function formatNairaFromKobo(kobo: number): string {
  const naira = kobo / 100;
  return `₦${naira.toLocaleString("en-NG", {
    minimumFractionDigits: naira % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPackageLabel(packageType: PackageType): string {
  return PACKAGE_LABELS[packageType];
}

export interface CartSummary {
  totalPackages: number;
  totalActualUnits: number;
  subtotalKobo: number;
  shippingFeeKobo: number;
  totalKobo: number;
  meetsMinimumUnits: boolean;
  unitsRemaining: number;
}

export function calculateCartSummary(items: CartItem[]): CartSummary {
  let totalPackages = 0;
  let totalActualUnits = 0;
  let subtotalKobo = 0;

  for (const item of items) {
    totalPackages += item.quantity;
    totalActualUnits += item.quantity * item.unitsPerPackage;
    subtotalKobo += item.quantity * item.packagePriceKobo;
  }

  const shippingFeeKobo =
    items.length > 0 ? CART_DISPLAY_SHIPPING_FEE_KOBO : 0;
  const totalKobo = subtotalKobo + shippingFeeKobo;
  const meetsMinimumUnits = totalActualUnits >= CART_MIN_ACTUAL_UNITS;
  const unitsRemaining = Math.max(0, CART_MIN_ACTUAL_UNITS - totalActualUnits);

  return {
    totalPackages,
    totalActualUnits,
    subtotalKobo,
    shippingFeeKobo,
    totalKobo,
    meetsMinimumUnits,
    unitsRemaining,
  };
}

export function isValidCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const item = value as Record<string, unknown>;
  const packageType = item.packageType;
  const isValidPackage =
    packageType === "single" ||
    packageType === "half_box" ||
    packageType === "full_box";
  if (!isValidPackage) return false;

  const variantIdValid =
    item.variantId === null || isValidUuid(item.variantId);

  return (
    typeof item.id === "string" &&
    item.id.length > 0 &&
    variantIdValid &&
    typeof item.productOrderName === "string" &&
    typeof item.productDisplayName === "string" &&
    typeof item.image === "string" &&
    isProductSize(item.sizeLabel) &&
    item.unitsPerPackage === PACKAGE_UNITS[packageType] &&
    typeof item.packagePriceKobo === "number" &&
    Number.isInteger(item.packagePriceKobo) &&
    item.packagePriceKobo > 0 &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  );
}

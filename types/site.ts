export type ProductSize = "250ml" | "500ml" | "1L" | "2L" | "4L" | "5L";

export type PackageType = "single" | "half_box" | "full_box";

export interface CatalogueVariant {
  id: string;
  productOrderName: string;
  productDisplayName: string;
  productSlug: string;
  sizeLabel: ProductSize;
  packageType: PackageType;
  unitsPerPackage: 1 | 6 | 12;
  priceKobo: number;
  currency: "NGN";
}

export interface CartItem {
  id: string;
  variantId: string | null;
  productOrderName: string;
  productDisplayName: string;
  image: string;
  sizeLabel: ProductSize;
  packageType: PackageType;
  unitsPerPackage: 1 | 6 | 12;
  packagePriceKobo: number;
  quantity: number;
}

export interface ProductSizeOption {
  label: string;
  size: ProductSize;
  packageType: PackageType;
  unitsPerPackage: 1 | 6 | 12;
  price: number;
  priceKobo: number;
}

export interface Product {
  index: number;
  cardTitle: string;
  orderName: string;
  image: string;
  cardAlt: string;
  orderAlt: string;
  availability: string;
  priceRange: string;
  startingPrice: string;
  sizes: ProductSizeOption[];
}

export interface HeroSlide {
  id: string;
  label: string;
  src: string;
  alt: string;
  objectPosition: string;
}

export interface Testimonial {
  quote: string;
  author: string;
}

export interface SiteContactInfo {
  displayPhone: string;
  telHref: string;
  whatsappDigits: string;
  whatsappMessagePhone: string;
  whatsappHref: string;
  email: string;
  mailtoHref: string;
  instagramHref: string;
  termsHref: string;
}

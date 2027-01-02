import {
  PACKAGE_LABELS,
  PACKAGE_UNITS,
  formatNairaFromKobo,
} from "@/lib/cart-utils";
import type {
  HeroSlide,
  PackageType,
  Product,
  ProductSize,
  ProductSizeOption,
  SiteContactInfo,
  Testimonial,
} from "@/types/site";

export const SITE_CONTACT: SiteContactInfo = {
  displayPhone: "+234-803-044-1358",
  telHref: "tel:+2348030441358",
  whatsappDigits: "2348030441358",
  whatsappMessagePhone: "+2348030441358",
  whatsappHref: "https://wa.me/2348030441358",
  email: "royallawrenceofficial@gmail.com",
  mailtoHref: "mailto:royallawrenceofficial@gmail.com",
  instagramHref: "https://instagram.com",
  termsHref: "Terms.html",
};

export const BRAND_LOGO_SRC = "/royal-veterinary-clinic-logo-photo-feathers.svg";
export const HERO_BANNER_SRC = "/hero-banner.webp";
export const CONSULTATION_IMAGE_SRC = "/consultation-vet.webp";

// Hero slideshow images in required order: poultry, pigs, cattle
export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "poultry",
    label: "Poultry",
    src: "/hero-slide-poultry.webp",
    alt: "Veterinarian in a white coat holding a brown hen in front of a wooden poultry coop",
    objectPosition: "50% 25%",
  },
  {
    id: "pigs",
    label: "Pigs",
    src: "/hero-slide-pigs.webp",
    alt: "Handler in blue RL overalls smiling while holding a piglet inside a pig pen",
    objectPosition: "50% 20%",
  },
  {
    id: "cattle",
    label: "Cattle",
    src: "/hero-slide-cattle.webp",
    alt: "Handler smiling beside a black-and-white dairy cow inside a barn",
    objectPosition: "50% 22%",
  },
];

export const ABOUT_COPY =
  "Medicated solutions, Broad spectrum antibiotics, essential vitamins and supplements including... Anti-coccidial, Bactericidal, Fungicidal and Virucidal cures and preventions of Gumboro, Fowl thyphoid, Coccidiosis, Fowl Cholera and New Castle disease of Poultry. Solutions aiding stress especially from chilling, overheating or post vaccinations, reduction of early chick mortality or mortality due to infections susceptible to Solution-E and increase in egg production and good appetite. As we also specialize in the selling of imported poultry, poultry animal feeds, additives, medication and essentials.";

type SinglePrice = readonly [size: ProductSize, nairaPerUnit: number];

// Approved single-unit prices in naira, smallest size first.
const ROYAL_COMBACT_PRICES: SinglePrice[] = [
  ["500ml", 1500],
  ["1L", 2500],
  ["2L", 4000],
  ["4L", 7200],
  ["5L", 8000],
];
const ROYAL_SOLUTION_PRICES: SinglePrice[] = [
  ["500ml", 1000],
  ["1L", 1500],
  ["2L", 2500],
  ["4L", 4200],
  ["5L", 5000],
];
// Shared by Solution-C, Solution-E, Kappasol 300, and RoyalVite Super.
const STANDARD_PRICES: SinglePrice[] = [
  ["250ml", 500],
  ["500ml", 1000],
  ["1L", 2000],
  ["2L", 4000],
  ["4L", 8000],
];

// Boxes keep the existing discount: 6 units cost 5.5x and 12 units cost 11x a single.
const PACKAGE_PRICE_MULTIPLIERS: Record<PackageType, number> = {
  single: 1,
  half_box: 5.5,
  full_box: 11,
};
const PACKAGE_TYPES: PackageType[] = ["single", "half_box", "full_box"];

function buildPricing(
  prices: SinglePrice[]
): Pick<Product, "availability" | "priceRange" | "startingPrice" | "sizes"> {
  const sizes = prices.flatMap(([size, singlePrice]) =>
    PACKAGE_TYPES.map((packageType): ProductSizeOption => {
      const units = PACKAGE_UNITS[packageType];
      const price = singlePrice * PACKAGE_PRICE_MULTIPLIERS[packageType];
      return {
        label: `${size} - ${PACKAGE_LABELS[packageType]} (${units} ${units === 1 ? "unit" : "units"})`,
        size,
        packageType,
        unitsPerPackage: units,
        price,
        priceKobo: price * 100,
      };
    })
  );
  const allKobo = sizes.map((option) => option.priceKobo);
  const lowest = formatNairaFromKobo(Math.min(...allKobo));
  const highest = formatNairaFromKobo(Math.max(...allKobo));

  return {
    availability: `Available In - [${prices[0][0]} - ${prices[prices.length - 1][0]}]`,
    priceRange: `Prices range from ${lowest} - ${highest}`,
    startingPrice: `From ${lowest}`,
    sizes,
  };
}

export const PRODUCTS: Product[] = [
  {
    index: 0,
    cardTitle: "Royal (Super) Combact",
    orderName: "Royal Super Combact",
    image: "/product-royal-combact.webp",
    cardAlt: "Royal Super Combact product",
    orderAlt: "Royal Super Combact",
    ...buildPricing(ROYAL_COMBACT_PRICES),
  },
  {
    index: 1,
    cardTitle: "Solution-C",
    orderName: "Solution-C",
    image: "/product-solution-c.webp",
    cardAlt: "Solution-C product",
    orderAlt: "Solution-C",
    ...buildPricing(STANDARD_PRICES),
  },
  {
    index: 2,
    cardTitle: "Solution-E",
    orderName: "Solution-E",
    image: "/product-solution-e.webp",
    cardAlt: "Solution-E product",
    orderAlt: "Solution-E",
    ...buildPricing(STANDARD_PRICES),
  },
  {
    index: 3,
    cardTitle: "Royal (Cure) Solution",
    orderName: "Royal Cure Solution",
    image: "/product-royal-solution.webp",
    cardAlt: "Royal Cure Solution product",
    orderAlt: "Royal Cure Solution",
    ...buildPricing(ROYAL_SOLUTION_PRICES),
  },
  {
    index: 4,
    cardTitle: "Kappasol 300",
    orderName: "Kappasol 300",
    image: "/product-kappasol-300.webp",
    cardAlt: "Kappasol 300 product",
    orderAlt: "Kappasol 300",
    ...buildPricing(STANDARD_PRICES),
  },
  {
    index: 5,
    cardTitle: "RoyalVite Super",
    orderName: "RoyalVite Super",
    image: "/product-royalvite-super.webp",
    cardAlt: "RoyalVite Super product",
    orderAlt: "RoyalVite Super",
    ...buildPricing(STANDARD_PRICES),
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "Solution-E has been a real game changer for our layer chickens, boosting their egg production to over 30% more than they did before Solution-E.",
    author: "- Dr Kemi ( Obasanjo Farms )",
  },
  {
    quote:
      "As someone who cares about quality, i was impressed with the consistency and effectiveness of Royal Combact. And its now a part of our regular treatment routine.",
    author: "- Dr Taiwo ( Crown Vet. )",
  },
  {
    quote:
      "Royal (cure) Solution is very reliable, works better and costs less.",
    author: "- Summed Vet. PH",
  },
  {
    quote:
      "Royal (super) Combact really turned the tides around for our farms, with over 600 of our chickens saved last year while struggling with recurring infections and high mortality rates.",
    author: "- Dr. Chi ( Animal Affairs )",
  },
];

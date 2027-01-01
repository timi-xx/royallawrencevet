import type {
  HeroSlide,
  Product,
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

export const PRODUCTS: Product[] = [
  {
    index: 0,
    cardTitle: "Royal (Super) Combact",
    orderName: "Royal Super Combact",
    image: "/product-royal-combact.webp",
    cardAlt: "Royal Super Combact product",
    orderAlt: "Royal Super Combact",
    availability: "Available In - [200ml & 500ml]",
    priceRange: "Prices range from ₦1,000 - ₦16,500",
    startingPrice: "From ₦1,000",
    sizes: [
      { label: "200ml - Single (1 unit)", size: "200ml", packageType: "single", unitsPerPackage: 1, price: 1000, priceKobo: 100000 },
      { label: "200ml - Half box (6 units)", size: "200ml", packageType: "half_box", unitsPerPackage: 6, price: 5500, priceKobo: 550000 },
      { label: "200ml - Full box (12 units)", size: "200ml", packageType: "full_box", unitsPerPackage: 12, price: 11000, priceKobo: 1100000 },
      { label: "500ml - Single (1 unit)", size: "500ml", packageType: "single", unitsPerPackage: 1, price: 1500, priceKobo: 150000 },
      { label: "500ml - Half box (6 units)", size: "500ml", packageType: "half_box", unitsPerPackage: 6, price: 8250, priceKobo: 825000 },
      { label: "500ml - Full box (12 units)", size: "500ml", packageType: "full_box", unitsPerPackage: 12, price: 16500, priceKobo: 1650000 },
    ],
  },
  {
    index: 1,
    cardTitle: "Solution-C",
    orderName: "Solution-C",
    image: "/product-solution-c.webp",
    cardAlt: "Solution-C product",
    orderAlt: "Solution-C",
    availability: "Available In - [200ml & 500ml]",
    priceRange: "Prices range from ₦1,000 - ₦16,500",
    startingPrice: "From ₦1,000",
    sizes: [
      { label: "200ml - Single (1 unit)", size: "200ml", packageType: "single", unitsPerPackage: 1, price: 1000, priceKobo: 100000 },
      { label: "200ml - Half box (6 units)", size: "200ml", packageType: "half_box", unitsPerPackage: 6, price: 5500, priceKobo: 550000 },
      { label: "200ml - Full box (12 units)", size: "200ml", packageType: "full_box", unitsPerPackage: 12, price: 11000, priceKobo: 1100000 },
      { label: "500ml - Single (1 unit)", size: "500ml", packageType: "single", unitsPerPackage: 1, price: 1500, priceKobo: 150000 },
      { label: "500ml - Half box (6 units)", size: "500ml", packageType: "half_box", unitsPerPackage: 6, price: 8250, priceKobo: 825000 },
      { label: "500ml - Full box (12 units)", size: "500ml", packageType: "full_box", unitsPerPackage: 12, price: 16500, priceKobo: 1650000 },
    ],
  },
  {
    index: 2,
    cardTitle: "Solution-E",
    orderName: "Solution-E",
    image: "/product-solution-e.webp",
    cardAlt: "Solution-E product",
    orderAlt: "Solution-E",
    availability: "Available In - [200ml & 500ml]",
    priceRange: "Prices range from ₦1,000 - ₦16,500",
    startingPrice: "From ₦1,000",
    sizes: [
      { label: "200ml - Single (1 unit)", size: "200ml", packageType: "single", unitsPerPackage: 1, price: 1000, priceKobo: 100000 },
      { label: "200ml - Half box (6 units)", size: "200ml", packageType: "half_box", unitsPerPackage: 6, price: 5500, priceKobo: 550000 },
      { label: "200ml - Full box (12 units)", size: "200ml", packageType: "full_box", unitsPerPackage: 12, price: 11000, priceKobo: 1100000 },
      { label: "500ml - Single (1 unit)", size: "500ml", packageType: "single", unitsPerPackage: 1, price: 1500, priceKobo: 150000 },
      { label: "500ml - Half box (6 units)", size: "500ml", packageType: "half_box", unitsPerPackage: 6, price: 8250, priceKobo: 825000 },
      { label: "500ml - Full box (12 units)", size: "500ml", packageType: "full_box", unitsPerPackage: 12, price: 16500, priceKobo: 1650000 },
    ],
  },
  {
    index: 3,
    cardTitle: "Royal (Cure) Solution",
    orderName: "Royal Cure Solution",
    image: "/product-royal-solution.webp",
    cardAlt: "Royal Cure Solution product",
    orderAlt: "Royal Cure Solution",
    availability: "Available In - [200ml & 500ml]",
    priceRange: "Prices range from ₦800 - ₦13,200",
    startingPrice: "From ₦800",
    sizes: [
      { label: "200ml - Single (1 unit)", size: "200ml", packageType: "single", unitsPerPackage: 1, price: 800, priceKobo: 80000 },
      { label: "200ml - Half box (6 units)", size: "200ml", packageType: "half_box", unitsPerPackage: 6, price: 4400, priceKobo: 440000 },
      { label: "200ml - Full box (12 units)", size: "200ml", packageType: "full_box", unitsPerPackage: 12, price: 8800, priceKobo: 880000 },
      { label: "500ml - Single (1 unit)", size: "500ml", packageType: "single", unitsPerPackage: 1, price: 1200, priceKobo: 120000 },
      { label: "500ml - Half box (6 units)", size: "500ml", packageType: "half_box", unitsPerPackage: 6, price: 6600, priceKobo: 660000 },
      { label: "500ml - Full box (12 units)", size: "500ml", packageType: "full_box", unitsPerPackage: 12, price: 13200, priceKobo: 1320000 },
    ],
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

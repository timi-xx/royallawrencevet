# UI Context

## Brand Personality and Aesthetic

- **Brand label:** Keep “Royal Veterinary Clinic” as supplied.
- **Personality:** Regal, trustworthy, warm, and boutique clinical luxury, presented with a modern minimalist layout.
- **Color balance:** Approximately 60% warm ivory, 30% imperial navy, and 10% royal gold.
- **Photography:** Use warm, well-lit images relevant to livestock, poultry, pigs, farmers, and veterinary care. Avoid cold blue-tinted imagery. Keep imagery relevant to Royal Lawrence’s livestock customers.
- **Trust badges:** Keep “24/7 Care” and “Board Certified” as supplied.
- **Existing UI direction:** The generated `index.html` is the current visual reference for this project. The previous bright-blue-and-yellow palette is retired.

## Colors

Use CSS custom properties for shared color values.

### Surfaces and backgrounds

| Role | CSS Variable | Value |
| --- | --- | --- |
| Primary canvas | `--bg-base` | `#FAF8F5` |
| Elevated surface / cards | `--bg-surface` | `#FFFFFF` |
| Secondary surface | `--bg-secondary` | `#F3E9D2` |
| Dark brand surface | `--bg-brand` | `#0B1D51` |

### Brand and accents

| Role | CSS Variable | Value |
| --- | --- | --- |
| Primary navy | `--brand-navy` | `#0B1D51` |
| Secondary blue / hover | `--brand-blue-hover` | `#153280` |
| Primary gold accent | `--brand-gold` | `#D4AF37` |
| Darker gold | `--brand-gold-dark` | `#9A7B1C` |
| Gold button hover | `--brand-gold-hover` | `#C5A028` |

### Typography and status colors

| Role | CSS Variable | Value |
| --- | --- | --- |
| Heading text on light surfaces | `--text-heading` | `#0B1D51` |
| Body text | `--text-primary` | `#1E2433` |
| Muted text | `--text-muted` | `#525E75` |
| Text on dark surfaces | `--text-on-dark` | `#FAF8F5` |
| Muted text on dark surfaces | `--text-on-dark-muted` | `rgba(250, 248, 245, 0.8)` |
| Text on gold buttons | `--text-on-gold` | `#0B1D51` |
| Success | `--state-success` | `#114B3C` |
| Success background | `--state-success-bg` | `#ECF5F2` |
| Open now | `--state-open` | `#0E5A6F` |
| Open now background | `--state-open-bg` | `#EAF4F7` |
| Emergency / urgent care | `--state-emergency` | `#8B1E24` |
| Emergency hover | `--state-emergency-hover` | `#6E161B` |
| Emergency background | `--state-emergency-bg` | `#FDF2F2` |

## Typography

| Role | Font | Variable |
| --- | --- | --- |
| Headings | Playfair Display, Georgia, serif | `--font-heading` |
| Body and UI | DM Sans with system sans-serif fallbacks | `--font-sans` |
| Brand lettering | Cinzel, with Playfair Display and Georgia fallbacks | `--font-brand` |

The current page loads Playfair Display, DM Sans, and Cinzel from Google Fonts. Eyebrow labels use uppercase lettering, bold weight, 12–13px size, and approximately 0.12em letter spacing in darker gold.

## Component Guidelines

- **Primary button:** Gold `#D4AF37` background, navy `#0B1D51` bold text, 6px radius, and a subtle hover shift to `#C5A028`.
- **Secondary button:** Navy `#0B1D51` background, ivory `#FAF8F5` text, and a 1px gold border.
- **Cards:** White background, subtle gold border using `rgba(212, 175, 55, 0.3)`, and a soft navy shadow such as `0 8px 24px rgba(11, 29, 81, 0.06)`.
- **Status badges:** Pill-shaped, clearly differentiated for “Open Now,” success, and emergency states. “Open Now” uses the separate teal token `#0E5A6F`.
- **Dividers:** Thin gold rules and restrained gold accents. On the homepage, the hybrid braided-gold spiral-binding rope (`SectionRopeTiled`) wraps all six section boundaries using six tiny `@2x` transparent WebP sprites (`17.3 KB` total: seamless spiral tile, clean final-ring end cap without a trailing upward rear arc, horizontal bridge tile, vertical cord tile, smooth open rounded corner bend, and silk tassel — zero inline `<svg>` or full-page `<mask>`), revealing each segment individually on scroll via GPU-composited `clip-path: inset(...)` with cached measurements, `IntersectionObserver` offscreen sleep, and full static display under `prefers-reduced-motion: reduce`. (Legacy inline SVG implementation remains untouched in `components/SectionRope.tsx`, and straight-line Option 3 is archived in `docs/section-rope-straight-braided-option-3.md`.)
- **Keyboard focus:** Use clearly visible, high-contrast focus styles for links, buttons, fields, navigation, and modal controls.
- **Motion:** Use Framer Motion for smooth, restrained transitions within the page. Preserve a calm reading experience and respect reduced-motion preferences.

## Layout Patterns

- **Homepage intro:** Ports `royal-intro-test.html` verbatim (royal gold feathers, parting velvet curtains, inline RL crest reveal; silent, zero autoplay audio) inside `HomePageShell` only (`/`). Plays on every homepage load in development and once per browser in production via a versioned `localStorage` flag (`rl_vet_royal_intro_completed = "v1"`, written only after finish or skip; never tied to auth/account state). A synchronous homepage-only inline boot script in `app/page.tsx` sets `html[data-rl-intro="pending"]` before first paint when playback is due (displaying a matching radial `#ffffff → #faf6ec → #f0e6d0` cover via `app/globals.css` so the homepage never flashes before the intro); returning production visitors never receive the attribute and paint the homepage immediately with zero blank flash. Renders `null` on SSR to prevent hydration mismatches, provides a focusable **Skip** button + `Escape` support, marks page content `inert` while playing, and respects `prefers-reduced-motion`.
- **Utility strip:** A slim top row shows Open Now, 24/7 Care, Board Certified, and the phone number.
- **Sticky header:** Compact brand crest and wordmark, simple navigation, auth controls (**Sign in** when signed out; **My orders** link, **Settings** link, and **Sign out** when signed in — do not display the signed-in email in the header), cart action, and a prominent Order Now action. On small screens, navigation collapses behind a menu control.
- **Hero:** Wide static livestock-themed background image with a navy overlay, left-aligned headline, trust badges, and two clear actions to browse products or request an appointment, paired with a right-side gold-bordered photo slideshow (`16:9` frame, order: poultry, pigs, cattle) with gentle crossfade, slide indicators, keyboard controls (`ArrowLeft`/`ArrowRight`/`Home`/`End`), reduced-motion support, and auto-advance gated on Royal Intro completion.
- **About:** Two-column section with the company introduction and urgent-care details alongside a compact clinic-credentials panel.
- **Products:** Champagne-tinted section with four product cards in a responsive grid. Each card is an accessible button that opens a quick-add panel showing the product image, name, and existing size/price options.
- **Quick-add panel:** Let the customer select 200ml or 500ml, then choose a single, half box of six, or full box of twelve. Show the approved price for that exact size/package option; the 500ml price is 50% higher than its matching 200ml option. Do not add color variants or invent product claims/instructions.
- **Cart and checkout:** Maintain a shared cart across products and package variants. The cart shows quantities, the six-unit minimum, product subtotal, flat ₦5,000 Nigeria shipping, and total. Checkout is a separate step for customer and delivery details, then Paystack payment.
- **Consultation:** Full-width navy feature band with consultation copy, appointment and phone actions, trust badges, and an image of veterinary care.
- **Testimonials:** Centered section heading and a stacked card-deck slideshow (`TestimonialsSection`) showcasing one existing customer quote at a time with a light, smooth 3D half-turn `rotateY` card-flip transition (`±72°`, fixed min-height to keep section boundaries stable for `SectionRope`), subtle previous/next buttons, gold indicator pills, `1 / 4` counter, click-to-advance, keyboard controls (`ArrowLeft`/`ArrowRight`/`Home`/`End`), auto-advance pausing on hover/focus/hidden tab, and reduced-motion crossfade support.
- **Contact:** Two-column section with phone, WhatsApp, and email contact cards beside the message form.
- **Forms:** Keep the appointment request form in a modal. Product selection uses a quick-add panel, shared cart, and separate checkout flow instead of a single all-products order modal.
- **Responsive behavior:** Keep navigation, product cards, testimonials, contact details, and forms usable on desktop, tablet, and phone screens.
- **Staff admin:** Protected `/admin` entry point (staff-only sign-in form when signed out with no sign-up or role selector; access-restricted message for signed-in customers; paid-order summary dashboard for verified staff with paid orders today in WAT, total paid orders, total collected including shipping—never labeled profit—delivery-status counts, recent paid orders preview, and link to `/admin/orders`) and `/admin/orders` fulfilment area (no public navbar link) showing server-verified paid orders with order-snapshot contact/delivery details, line items, totals, delivery-status filter pills, and inline `delivery_status` updates (payment status locked to Paid). Staff admins never browse customer profiles.

## Implementation Context

The generated `index.html` prototype uses plain HTML, CSS, and JavaScript with CSS variables. The planned implementation uses Next.js and Tailwind CSS. Framer Motion provides the approved motion behavior. Font Awesome 6.4.0 is currently loaded from a CDN. The final component-library decision remains open.

## Design-Only Change Boundary

Preserve existing site behavior, links, forms, product data, prices, and business copy when working on the prototype’s visual design. Do not add or remove functionality, change checkout behavior, or invent veterinary claims. Keep “Royal Veterinary Clinic,” “24/7 Care,” and “Board Certified” as supplied.

## Open UI Decision

- Review whether the initial `/admin/orders` card layout needs additional sorting, search, or pagination once order volume grows.

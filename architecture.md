# Architecture Context

## Stack

The current public repository is `https://github.com/timi-xx/royallawrencevet`. It contains a static site built primarily in one `index.html` file, with HTML, CSS, and JavaScript in the same file, plus image assets. The homepage links to a Terms page, but no approved terms or policy content is available. The existing site is deployed through GitHub Pages. The redesign will use Next.js with the App Router and TypeScript, Tailwind CSS, and Framer Motion. Vercel is the planned host. Supabase is the selected backend for PostgreSQL data and authentication. Resend is the planned email service.

| Layer | Technology | Role |
| --- | --- | --- |
| Framework | Next.js App Router with TypeScript | Public website, server-side routes, customer account pages, and staff admin area |
| UI | Tailwind CSS | Page styling and responsive layouts |
| Motion | Framer Motion | Smooth transitions and in-page animations |
| Backend | Next.js route handlers and server-side functions | Paystack initialization and verification, webhook handling, order operations, and email sending |
| Database | Supabase Postgres | Products, customer profiles, orders, order items, payment states, and delivery states |
| Authentication | Supabase Auth | Customer accounts and protected staff access |
| Email | Resend | Planned transactional email, including account and order confirmations |
| Payments | Paystack | Primary online checkout provider |
| Current hosting | GitHub Pages | Hosts the existing static website |
| Planned hosting | Vercel | Production host for the redesigned Next.js site and server-side routes |

## System Boundaries

- Public website — the current static site has a hero, company information, product listings, testimonials, contact form, and footer. The source homepage links to `Terms.html`, but approved terms and policy content do not exist yet. Keep this page deferred until the company provides approved content. The redesign follows the new visual context.
- Customer accounts — customers can create accounts and sign in. Signed-in customers can view their own previous orders. Both guests and signed-in customers receive a payment confirmation email with their unique order ID via Resend after server-verified payment (sent to the email address stored on the order at checkout, never read from customer profiles).
- Product catalogue and checkout — clicking a product card opens a quick-add panel. Customers choose a product and one of its available sizes (250ml, 500ml, 1L, 2L, 4L, or 5L, depending on the product), then choose a single, half box of six, or full box of twelve, and add it to a shared cart. Each size/package combination has its own price; a half box costs 5.5x and a full box 11x the single price. Checkout is a separate step. The six-unit minimum counts actual product units inside packages. No color variants are modeled. It collects first name, last name, phone, email, optional custom-order details, shipping address, city, state/province, optional ZIP/postal code, and Nigeria-only country. The flat ₦5,000 shipping fee is added to the product subtotal. The server validates the cart and starts Paystack. Checkout blocks submission below six total product units across the cart, regardless of price.
- Staff admin area — authorized staff can view paid orders and change delivery status. Admin accounts are created by invitation or an existing admin. Public self-signup must not grant admin access.
- Consultation requests — the current appointment modal collects a name, phone, email, preferred date, and reason, then opens WhatsApp and an email draft. The new request flow should serve customers seeking veterinary advice before purchase. Request storage and management are still open.
- Contact — the current contact form opens a WhatsApp message and an email draft. No server-side message handling was found in the existing page.
- Testimonials and reviews — current testimonials are written directly into `index.html`. Customer review submission and moderation remain to be decided.
- Newsletter — subscription signup and marketing campaigns are deferred to a later phase.
- Media and styling — product and brand images are static repository files. The approved UI context defines the new visual style.

## Storage Model

- **Products and prices:** Hard-coded in `index.html` in the current site. The new database is Supabase Postgres. Staff product and price management is deferred for a later decision.
- **Customer accounts:** Supabase Auth manages customer identity and current sign-in email. `public.profiles` stores optional saved contact and Nigeria shipping details (first name, last name, phone, street address, city, state/province, optional postal code) for the protected `/settings` page and checkout `"Use saved details"` prefill; email is read directly from Supabase Auth rather than duplicated in Settings, and country remains fixed to Nigeria (`NG`). Customer profile data stays limited to what the application needs.
- **Orders:** Store persistent order records, line items, payment state, delivery state, customer reference, and unique order ID in Supabase Postgres. Signed-in customers can read only their own orders. Both guest and signed-in paid orders are emailed a unique order ID and payment confirmation via Resend using `orders.customer_email` (stored at checkout). Authorized staff can view paid orders through the admin area.
- **Payments:** Paystack is the primary checkout provider. A Next.js server-side component verifies payment before an order is treated as paid. Only paid orders can enter delivery fulfilment.
- **Delivery status:** Pending delivery, Out for delivery, Delivered, or Cancelled. Payment status is stored separately from delivery status.
- **Order updates:** After verified payment, show a success page with the order ID and a WhatsApp option for manual order inquiries. This is not live tracking.
- **Email:** Resend sends transactional payment confirmation emails (including the public order ID) for both guest and signed-in paid orders strictly after server-side Paystack verification, using `orders.customer_email` stored at checkout (never reading `public.profiles`). Delivery requires a verified sending domain before emails can reach arbitrary customer addresses. Whether Resend will also provide custom SMTP for Supabase Auth messages remains open.
- **Consultation and contact requests:** The current site hands these off through WhatsApp and email. Whether the redesigned site stores requests is undecided.
- **Testimonials:** Stored as page content in the current site. Future review storage depends on the review decision.
- **Media:** Product and brand images are repository files in the current site. Keep actual product images paired with accurate product data.

## Auth and Access Model

- Visitors can browse public pages without signing in.
- Customers can create accounts, sign in through Supabase Auth, and manage their own saved contact/Nigeria shipping details at `/settings`. The signed-in email is displayed read-only from Supabase Auth (never editable without a confirmed email-change flow) and is not shown in the navbar (replaced by a **Settings** link).
- Signed-in customers can view only their own order history at `/orders`, queried directly under the verified customer session and RLS (`customer_id = auth.uid()`). Guest orders placed before signing in are not matched by email or linked to account history.
- Staff sign in at the protected `/admin` entry point (dashboard summarizing paid orders today in WAT, total paid orders, gross total collected from paid order totals, counts for all four delivery statuses, recent paid-orders preview, and link to `/admin/orders`) and manage delivery status at `/admin/orders` (`PATCH /api/admin/orders/[id]/delivery-status`). Both routes verify `supabase.auth.getUser()` and `public.is_staff_admin()` without `service_role` access or `public.profiles` reads, never expose dashboard data to signed-out visitors or signed-in customers, and never offer public admin sign-up or role selection.
- Staff admins must not read customer profiles. Staff use contact details stored on paid orders for fulfillment.
- Admin accounts are created by invitation or an existing admin. Public registration must not automatically grant an admin role.
- Apply Supabase Row Level Security to exposed tables and enforce authorization on server-side operations.
- Guests can check out without signing in. Signed-in customers can view their own order history. Resend emails the unique order ID and payment confirmation to `orders.customer_email` after server-verified payment for both guest and signed-in orders.

## Invariants

1. Preserve verified product names, sizes, prices, and company-approved product information.
2. Use the approved ivory, navy, and gold design context.
3. Customers who need diagnosis, treatment advice, or help choosing medicine must be directed to veterinary consultation rather than automated recommendations.
4. Keep customer data private. Customers can access only their own orders. Only authorized staff can access the admin order list, and staff admins must not read customer profiles (fulfillment uses contact details stored on paid orders).
5. Keep all Paystack secret keys on the server. Verify payment status and amount server-side before marking an order paid.
6. Only successfully paid orders may enter the delivery workflow.
7. Use the four agreed delivery statuses: Pending delivery, Out for delivery, Delivered, and Cancelled. Staff can view orders and change their delivery status.
8. After verified payment, provide an order ID and a WhatsApp route for manual inquiries. Do not describe this as live tracking.
9. Do not add the newsletter to the initial release. It is planned for a later phase.
10. Use Resend for planned transactional emails. Keep authentication and transactional messages distinct from future newsletter campaigns.
11. Rate-limit the public checkout-start route with Vercel Firewall when the Vercel project is configured. Do not add Redis solely for this; use a generous initial threshold and review real traffic before tightening it. Expire abandoned pending orders separately.

## Open Architecture Questions

- Product and price management by staff is deferred for a later decision.
- The current shipping fee is a flat ₦5,000 anywhere in Nigeria; it may be updated later. Delivery estimates remain undecided.
- What should happen when staff cancel an already-paid order, including refund handling?
- Should consultation requests be stored and managed in the system or continue through WhatsApp and email?
- Should customers be able to submit reviews, or should testimonials remain staff-managed?
- Should Resend send both application order emails and Supabase Auth emails through custom SMTP?
- What Instagram profile should the site link to? The current source links to the Instagram homepage.
- Approved terms of service and privacy policy content are not available; keep the page deferred.

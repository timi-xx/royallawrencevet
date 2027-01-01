# Code Standards

## General

- Keep files and components focused on one responsibility.
- Make small, reviewable changes that follow the approved context files.
- Preserve existing product details, prices, business copy, links, and agreed user flows unless the relevant context file is updated first.
- Use clear names and readable code. Avoid unnecessary abstractions and duplicated logic.
- Keep secrets and payment credentials out of source code and browser-delivered files.

## TypeScript

- Use TypeScript for application code and keep strict type checking enabled.
- Avoid `any`. Use explicit types or `unknown` with validation at system boundaries.
- Type component props, route inputs, database records, and service responses.
- Validate data received from forms, URLs, webhooks, and third-party services before using it. The validation library is not selected yet.

## Next.js

- Use the App Router as the project convention unless the implementation setup records a different choice.
- Keep pages and layouts as Server Components by default.
- Add Client Components only when browser interactivity, local state, event handlers, or Framer Motion requires them.
- Keep server-only logic, credentials, and database operations out of client components.
- Use Next.js Route Handlers for focused server endpoints such as Paystack initialization, payment callbacks, and webhooks.
- Keep route handlers small. Put reusable payment, database, and validation logic in focused server modules.

## Tailwind CSS and UI

- Use Tailwind CSS utilities for layout, spacing, responsive behavior, and component styling.
- Use the color, type, spacing, radius, and shadow tokens documented in `ui-context.md`.
- Keep styling consistent across the public site and staff admin area.
- Prefer mobile-first responsive styles and semantic HTML.
- Avoid arbitrary hard-coded color values when an approved UI token exists.
- Use custom CSS only for shared theme tokens or styling that is awkward or unclear in utility classes.
- Preserve visible keyboard focus states and accessible form labels.

## Framer Motion

- Use motion for short, purposeful transitions that support navigation or feedback.
- Respect the user’s reduced-motion preference. Replace or reduce large movement effects when reduced motion is enabled.
- Avoid continuous, distracting, or decorative animation that competes with product information or calls to action.
- Keep motion-driven components client-side only where required.

## API Routes and Payments

- Parse and validate request data before running business logic.
- Validate that the combined actual product units (`SUM(quantity * units_per_package)`) are at least six before allowing an order submission for dispatch; a half box (`6` units) or full box (`12` units) meets the minimum by itself. Do not use price as a substitute for unit count.
- Include the current flat ₦5,000 shipping fee for Nigeria in the amount sent to Paystack; keep the rate in one configurable server-side source so it can be updated later.
- Keep Paystack secret keys in server-side environment variables only.
- Protect the public checkout-start route with a Vercel Firewall rate-limit rule at deployment; do not add Redis solely for rate limiting. Choose a generous initial limit and monitor legitimate traffic. Handle expiry of abandoned pending orders separately.
- Initialize and verify Paystack transactions from the server.
- Verify the transaction reference, successful payment status, and expected amount before marking an order paid or allowing it into the delivery workflow.
- Verify Paystack webhook signatures and make payment processing safe to repeat.
- Do not accept payment success based only on a browser redirect or client-submitted status.
- Return consistent, predictable responses and avoid exposing internal errors or secrets.

## Data, Auth, and Storage

- Store products, customer profiles, orders, order items, payment status, delivery status, and generated order IDs in Supabase Postgres.
- Keep payment status separate from delivery status. Only successfully paid orders can receive a delivery status.
- Protect the staff admin area with Supabase Auth and enforce authorization on every protected read and write.
- Staff admins must not read customer profiles. Use contact details stored on paid orders for fulfillment.
- Admin accounts are created through invitation or by an existing admin. Never let public signup grant an admin role.
- Customers can view only their own previous orders.
- Enable and configure Supabase Row Level Security for exposed tables. Do not expose a service-role key to the browser.
- Store image and media assets in the project's public asset location or an approved media store. Keep real product photos paired with accurate product data.
- Do not store payment card details in the application database.
- Use Resend for approved transactional emails. Keep order and account messages separate from future newsletter marketing.

## File Organization

- `app/` — App Router pages, layouts, and focused route handlers.
- `components/` — reusable public-site and admin UI components.
- `lib/server/` — server-only Paystack, database, and order services.
- `lib/validation/` — shared schemas for validated request and form data.
- `public/` — logo, product images, and other public assets.
- `types/` — shared application types when they are used by multiple modules.

## Decisions to Confirm

- Choose a request validation library if one is needed.
- Implement guest checkout without sign-in. Email both guest and signed-in customers their order ID and payment confirmation through Resend after server-verified payment, always using the email address stored on the order at checkout (never reading `public.profiles` or trusting browser-supplied email, payment status, or totals). Signed-in customers can view only their own order history.
- Confirm whether Resend will send Supabase Auth emails through custom SMTP or handle only application-generated emails.

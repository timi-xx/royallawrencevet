# Royal Lawrence — Proposed Supabase Database Design

> **Status:** Initial schema, function-privilege hardening, and 200ml/500ml purchase-option catalogue applied and verified on dedicated dev/test project `royallawrenceofficial_dev` only (production `royallawren-prod` untouched). The 250ml-5L catalogue migration (`20270102090000`) is written but not yet applied.
> **Migration files:**
> - [`supabase/migrations/20261230123432_initial_schema.sql`](../supabase/migrations/20261230123432_initial_schema.sql) (recorded on dev as `20261230123432` / `initial_schema`)
> - [`supabase/migrations/20261230124051_revoke_function_execute.sql`](../supabase/migrations/20261230124051_revoke_function_execute.sql) (recorded on dev as `20261230124051` / `revoke_function_execute`)
> - [`supabase/migrations/20261230134116_package_options_catalogue.sql`](../supabase/migrations/20261230134116_package_options_catalogue.sql) (recorded on dev as `20261230134116` / `package_options_catalogue`)
> - [`supabase/migrations/20261230164126_guest_confirmation_email_tracking.sql`](../supabase/migrations/20261230164126_guest_confirmation_email_tracking.sql) (recorded on dev as `20261230164126` / `guest_confirmation_email_tracking`)
> - [`supabase/migrations/20261231130409_customer_settings_profile_fields.sql`](../supabase/migrations/20261231130409_customer_settings_profile_fields.sql) (recorded on dev as `20261231130409` / `customer_settings_profile_fields`)
> - [`supabase/migrations/20270101092604_order_confirmation_email_signed_in.sql`](../supabase/migrations/20270101092604_order_confirmation_email_signed_in.sql) (recorded on dev as `20270101092604` / `order_confirmation_email_signed_in`)
> **Production impact:** None. Do not apply to `royallawren-prod` until open decisions and security review are complete.

---

## 1. Schema Overview

The schema covers the agreed first-release persistence model for the catalogue, customer/staff profiles, orders, and immutable order line items.

| Table | Purpose | Key Constraints |
| --- | --- | --- |
| `public.products` | Public catalogue items matching current `index.html` / `lib/site-data.ts` facts (no invented claims). | Unique `slug` and `sort_order`; non-blank labels/paths; `is_active` flag. |
| `public.product_variants` | Distinct sellable product + size + purchase-option variants (`250ml` to `5L` × `single` / `half_box` / `full_box`) with `units_per_package` and exact package price in **kobo** (`integer`). Retired rows (such as `200ml`) stay in the table with `is_active = false`. | FK → `products(id)` (`ON DELETE RESTRICT`); `package_type` ↔ `units_per_package` check (`single=1`, `half_box=6`, `full_box=12`); `price_kobo > 0`; `currency = 'NGN'`; unique `(product_id, size_label, package_type)` and `(product_id, sort_order)`. |
| `public.profiles` | Minimal user profile linked 1:1 to `auth.users(id)` (`email` legacy, `full_name`, `phone`, `role`, plus optional saved checkout contact & Nigeria shipping fields: `first_name`, `last_name`, `shipping_address`, `shipping_city`, `shipping_state`, `shipping_postal_code`). Settings displays email directly from Supabase Auth and keeps country fixed to Nigeria (`NG`). | `role` enum (`customer` \| `staff_admin`), default `'customer'`; non-blank check on saved text fields when non-`NULL`; role protected by trigger + column grants. |
| `public.orders` | Customer or guest orders with unique non-sequential `public_order_id` (`RL-XXXXXXXXXXXX`), Paystack reference, required customer contact and Nigeria shipping fields, optional ZIP/postal code and custom-order details, `shipping_fee_kobo` snapshot, totals, timestamps, and separate payment/delivery states. | `customer_id` nullable for guest checkout (`ON DELETE SET NULL`); required `customer_first_name`, `customer_last_name`, `customer_phone`, normalized `customer_email`, `shipping_address`, `shipping_city`, `shipping_state`, and `shipping_country_code = 'NG'`; optional `shipping_postal_code` and `custom_order_details` (non-blank when present); `paystack_reference` unique; `shipping_fee_kobo >= 0`; `total_kobo = subtotal_kobo + shipping_fee_kobo`; strict check constraints tying delivery state and `paid_at` to `payment_status = 'paid'`. |
| `public.order_items` | Purchase-time snapshots (`product_name`, `size_label`, `package_type`, `units_per_package`, package `quantity`, package `unit_price_kobo`, generated `line_total_kobo`). | Optional FKs → `products(id)` / `product_variants(id)` (`ON DELETE SET NULL`) so catalogue updates never alter past orders; `package_type` ↔ `units_per_package` check (`single=1`, `half_box=6`, `full_box=12`); `quantity > 0`; `unit_price_kobo > 0`. |

### Enum Types

- **`public.app_role`**: `customer`, `staff_admin`
- **`public.package_type`**: `single` (1 unit), `half_box` (6 units), `full_box` (12 units)
- **`public.payment_status`** (minimal Paystack flow states): `pending`, `paid`, `failed`
- **`public.delivery_status`** (exact agreed fulfilment states): `Pending delivery`, `Out for delivery`, `Delivered`, `Cancelled`

### Payment & Delivery State Separation

| `payment_status` | `delivery_status` | `paid_at` | Allowed |
| --- | --- | --- | --- |
| `'pending'` | `NULL` | `NULL` | Yes (awaiting Paystack verification) |
| `'failed'` | `NULL` | `NULL` | Yes (failed/abandoned payment; excluded from fulfilment) |
| `'paid'` | `'Pending delivery'` \| `'Out for delivery'` \| `'Delivered'` \| `'Cancelled'` | non-`NULL` | Yes (only after server-side Paystack verification) |
| `'pending'` / `'failed'` | any non-`NULL` value | any | **Blocked by `orders_delivery_requires_paid`** |
| `'paid'` | `NULL` | any | **Blocked by `orders_delivery_requires_paid`** |

Once `payment_status` becomes `'paid'`, the `enforce_order_update_rules` trigger prevents reverting it to `'pending'` or `'failed'`.

### Confirmed Checkout Fields & Order Submission Rules

| Field / Rule | Database Representation (`public.orders`) | Requirement |
| --- | --- | --- |
| First name | `customer_first_name` (`text not null`) | Required, non-blank after trim. |
| Last name | `customer_last_name` (`text not null`) | Required, non-blank after trim. |
| Phone | `customer_phone` (`text not null`) | Required, non-blank after trim. |
| Email | `customer_email` (`text not null`) | Required, lowercased/trimmed, basic email format check. Used for payment confirmation and order-ID delivery via Resend for both guest and signed-in orders (never read from `public.profiles`). |
| Street address | `shipping_address` (`text not null`) | Required, non-blank after trim. |
| City | `shipping_city` (`text not null`) | Required, non-blank after trim. |
| State / province | `shipping_state` (`text not null`) | Required, non-blank after trim. |
| Country | `shipping_country_code` (`text not null default 'NG'`) | Required; **Nigeria-only** enforced by `CHECK (shipping_country_code = 'NG')` using ISO 3166-1 alpha-2 code `'NG'` (UI displays "Nigeria"). |
| ZIP / postal code | `shipping_postal_code` (`text`, nullable) | Optional; store `NULL` instead of blank strings (`length(btrim(...)) > 0` when non-`NULL`). |
| Custom-order details | `custom_order_details` (`text`, nullable) | Optional text; store `NULL` instead of blank strings (`length(btrim(...)) > 0` when non-`NULL`). |
| Six-unit minimum | **Not** a row-level `CHECK` on `order_items` | Confirmed rule: combined actual product units **`SUM(quantity * units_per_package)`** across all selected variants must be **at least 6 units**, regardless of price. A single `half_box` (6 units) or `full_box` (12 units) meets the threshold by itself. The server-side checkout start flow enforces this after loading authoritative variant metadata from Supabase and before creating an order or initializing Paystack. |
| Shipping fee | `shipping_fee_kobo` (`integer not null check (shipping_fee_kobo >= 0)`) | Required order-time snapshot. Current rate is a flat **₦5,000 (`500000` kobo)** anywhere in Nigeria, sourced from **one server-controlled config** (never client-supplied). No DB default and no hard-coded `= 500000` check so historical orders remain valid if the rate changes later. Server sets `total_kobo = subtotal_kobo + shipping_fee_kobo`. Locked against staff updates by `enforce_order_update_rules()`. No delivery estimate or other shipping zones are modeled. |

---

## 2. Active Catalogue Data (90 Sellable Variants)

Matches `lib/site-data.ts` (stored in exact integer **kobo**; `₦1 = 100 kobo`) once `20270102090000_sizes_prices_new_products.sql` is applied. Each of the six products has five active sizes and three purchase options (`single` = 1 unit, `half_box` = 6 units, `full_box` = 12 units). A half box costs 5.5x and a full box 11x the single price.

| Product (`display_name`) | Size | `single` (1 unit) | `half_box` (6 units) | `full_box` (12 units) |
| --- | --- | ---: | ---: | ---: |
| `Solution-C`, `Solution-E`, `Kappasol 300`, `RoyalVite Super` | `250ml` | ₦500 (`50000`) | ₦2,750 (`275000`) | ₦5,500 (`550000`) |
| `Solution-C`, `Solution-E`, `Kappasol 300`, `RoyalVite Super` | `500ml` | ₦1,000 (`100000`) | ₦5,500 (`550000`) | ₦11,000 (`1100000`) |
| `Solution-C`, `Solution-E`, `Kappasol 300`, `RoyalVite Super` | `1L` | ₦2,000 (`200000`) | ₦11,000 (`1100000`) | ₦22,000 (`2200000`) |
| `Solution-C`, `Solution-E`, `Kappasol 300`, `RoyalVite Super` | `2L` | ₦4,000 (`400000`) | ₦22,000 (`2200000`) | ₦44,000 (`4400000`) |
| `Solution-C`, `Solution-E`, `Kappasol 300`, `RoyalVite Super` | `4L` | ₦8,000 (`800000`) | ₦44,000 (`4400000`) | ₦88,000 (`8800000`) |
| `Royal (Super) Combact` | `500ml` | ₦1,500 (`150000`) | ₦8,250 (`825000`) | ₦16,500 (`1650000`) |
| `Royal (Super) Combact` | `1L` | ₦2,500 (`250000`) | ₦13,750 (`1375000`) | ₦27,500 (`2750000`) |
| `Royal (Super) Combact` | `2L` | ₦4,000 (`400000`) | ₦22,000 (`2200000`) | ₦44,000 (`4400000`) |
| `Royal (Super) Combact` | `4L` | ₦7,200 (`720000`) | ₦39,600 (`3960000`) | ₦79,200 (`7920000`) |
| `Royal (Super) Combact` | `5L` | ₦8,000 (`800000`) | ₦44,000 (`4400000`) | ₦88,000 (`8800000`) |
| `Royal (Cure) Solution` | `500ml` | ₦1,000 (`100000`) | ₦5,500 (`550000`) | ₦11,000 (`1100000`) |
| `Royal (Cure) Solution` | `1L` | ₦1,500 (`150000`) | ₦8,250 (`825000`) | ₦16,500 (`1650000`) |
| `Royal (Cure) Solution` | `2L` | ₦2,500 (`250000`) | ₦13,750 (`1375000`) | ₦27,500 (`2750000`) |
| `Royal (Cure) Solution` | `4L` | ₦4,200 (`420000`) | ₦23,100 (`2310000`) | ₦46,200 (`4620000`) |
| `Royal (Cure) Solution` | `5L` | ₦5,000 (`500000`) | ₦27,500 (`2750000`) | ₦55,000 (`5500000`) |

Variants no longer sold (all `200ml`, plus legacy `5L` for Solution-C and Solution-E) remain in `public.product_variants` with `is_active = false` (never deleted) so historical order references remain intact while checkout rejects them.

---

## 3. Row Level Security & Privilege Matrix

RLS is enabled on all five tables with default-deny (`REVOKE ALL` from `anon, authenticated`) followed by minimal column/table grants:

| Table | `anon` (Public Visitor / Guest) | `authenticated` (`customer`) | `authenticated` (`staff_admin`) | Server (`service_role`) |
| --- | --- | --- | --- | --- |
| `products` | `SELECT` active rows (shopping columns only) | `SELECT` active rows (shopping columns only) | `SELECT` all rows | Full access (server/admin ops) |
| `product_variants` | `SELECT` active variants of active products (shopping columns only) | `SELECT` active variants of active products (shopping columns only) | `SELECT` all rows | Full access |
| `profiles` | **None** | `SELECT` own row; `UPDATE` own `full_name`, `phone`, `first_name`, `last_name`, `shipping_address`, `shipping_city`, `shipping_state`, `shipping_postal_code` only | `SELECT` own row only (cannot read customer profiles); `UPDATE` own editable fields only | Full access (role promotion) |
| `orders` | **None** (guest IDs & details unqueryable) | `SELECT` own rows (`customer_id = auth.uid()`) | `SELECT` paid rows only; `UPDATE (delivery_status)` on paid rows only | Full access (checkout, Paystack verify, webhooks) |
| `order_items` | **None** | `SELECT` items belonging to own orders | `SELECT` items belonging to paid orders | Full access |

### Privilege Escalation Protections

1. **Public signup cannot assign admin role:** `handle_new_user()` (`SECURITY DEFINER`, `SET search_path = ''`) always inserts `role = 'customer'`, ignoring `raw_user_meta_data` and any client payload.
2. **Role column locked down:** `authenticated` has no `INSERT`, `DELETE`, or `UPDATE (role)` grant on `profiles`. In addition, `prevent_profile_role_escalation()` blocks any `role` change unless executed by `service_role` or database owner (`postgres` / `supabase_admin`).
3. **No RLS recursion:** `public.is_staff_admin()` runs as `SECURITY DEFINER` with `SET search_path = ''` and returns only a boolean for `auth.uid()`.
4. **Staff order mutations isolated:** `authenticated` only holds `UPDATE (delivery_status)` on `orders`, and `enforce_order_update_rules()` rejects changes to any other column or any unpaid order by non-`service_role` callers.
5. **No guest order lookup from client:** `anon` has zero grants or policies on `orders` and `order_items`. Post-payment success pages and Resend order-ID emails must be served strictly via server-side route handlers using validated Paystack verification / server credentials.
6. **No staff access to customer profiles:** Staff admins cannot read customer rows in `public.profiles` (each authenticated user, including staff, can read and update only their own profile row). For order fulfillment, staff use the contact details stored directly on paid rows in `public.orders`.
7. **Function `EXECUTE` hardening (`20261230124051_revoke_function_execute.sql`):** Because Supabase default privileges explicitly grant `EXECUTE` on new `public` functions to `anon` and `authenticated` (in addition to `PUBLIC`), the forward migration explicitly revokes `EXECUTE` from `public, anon, authenticated` on `set_updated_at()`, `generate_public_order_id()`, `handle_new_user()`, `prevent_profile_role_escalation()`, and `enforce_order_update_rules()`, and revokes `EXECUTE` from `public, anon` on `is_staff_admin()` (preserving `authenticated` and `service_role` for RLS). Platform-installed `public.rls_auto_enable()` is left untouched.

---

## 4. Assumptions

1. **Currency & minor units:** All current prices are in Nigerian Naira (`NGN`), so monetary values are stored as integer **kobo** (`1 NGN = 100 kobo`) to align with Paystack's API and eliminate floating-point rounding drift.
2. **Server-side order lifecycle:** Order creation (after validating required Nigeria-only checkout fields and `SUM(quantity) >= 6` across all selected product variants, applying the flat Nigeria shipping fee from one server-controlled source, and setting `total_kobo = subtotal_kobo + shipping_fee_kobo`), line-item snapshot insertion, Paystack reference assignment, payment verification (`pending` → `paid` / `failed`), and guest email lookup run only in Next.js server modules using `service_role`. Client SDKs never write directly to `orders`, `order_items`, `products`, or `product_variants`, and clients can never choose or alter `shipping_fee_kobo`.
3. **Initial delivery status on verified payment:** Server code sets `payment_status = 'paid'`, `paid_at = now()`, and `delivery_status = 'Pending delivery'` atomically in the same database update.
4. **Public order ID entropy:** Default format `RL-` + 12 uppercase hex chars (48 bits from `gen_random_uuid()`) avoids sequential order IDs and collision risk without exposing internal UUIDs.
5. **Product/price management:** Deferred per context files; no `INSERT`/`UPDATE`/`DELETE` policies are granted to `staff_admin` on `products` or `product_variants` in this initial migration.
6. **Admin provisioning:** Admin accounts are created via invitation / privileged server or Supabase Dashboard SQL setting `role = 'staff_admin'`. Public signup never grants `staff_admin`.
7. **Dual naming preserved:** Both `display_name` (card title, e.g., `Royal (Super) Combact`) and `order_name` (order modal label, e.g., `Royal Super Combact`) are retained to match existing UI facts without altering business copy.
8. **Nigeria country code representation:** Checkout displays "Nigeria" while the database enforces the canonical uppercase ISO 3166-1 alpha-2 code `'NG'` in `shipping_country_code` to prevent spelling/casing variants (`Nigeria`, `nigeria`, `NGN`).
9. **Cross-row minimum quantity validation:** Because Postgres `CHECK` constraints only evaluate a single row, the six-unit minimum (`SUM(quantity) >= 6` across `order_items`) cannot be expressed as a normal row-level `CHECK`. It must be enforced in the server-side order submission transaction before inserting the order and initializing Paystack (plus client-side checkout validation for UX).
10. **Configurable single-source shipping fee snapshot:** The current flat Nigeria shipping rate (`500000` kobo / ₦5,000) lives in one server-controlled source (e.g., a server-only config module in `lib/server/`). `orders.shipping_fee_kobo` intentionally omits a column default and a fixed `= 500000` check so the server must always pass the active rate explicitly and historical orders stay valid when the rate is later updated.

---

## 5. Open Decisions That Cannot Be Resolved From Context Files

1. **Delivery estimates:** The flat ₦5,000 shipping rate applies anywhere in Nigeria; delivery estimates remain undecided (collection/pickup is not part of the current agreed checkout).
2. **Cancellation & refund handling for paid orders:** If staff set `delivery_status = 'Cancelled'` on a paid order, should `payment_status` gain a `'refunded'` state (plus refund amount/timestamp/reference)? Excluded here until decided.
3. **Allowed delivery status transitions:** May staff move backward (e.g., `Delivered` → `Out for delivery`) or reopen a `Cancelled` order, or should a strict forward-only state machine trigger be added?
4. **Admin invite mechanism:** Should existing `staff_admin` users be able to invite new admins inside the app (via a server route using `service_role` + Supabase Auth invite API), or strictly through the Supabase Dashboard / ops scripts?
5. **Product descriptions & intended species:** When Royal Lawrence approves written product descriptions, intended species, and usage instructions, add dedicated nullable columns via a subsequent migration.
6. **Stock/inventory tracking:** Are variants tracked by stock quantity or unlimited until manually marked `is_active = false`?
7. **Paystack webhook idempotency log:** Should a dedicated `payment_events` table store verified Paystack webhook event IDs/payloads (without card data) for auditability and replay protection?
8. **Guest order linkage after signup:** If a guest later creates an account using the same email, should past guest orders stay unlinked (`customer_id IS NULL`) for privacy, or be claimed after verified email confirmation?
9. **Consultation requests & customer reviews:** Excluded until storage/moderation rules are decided.
10. **Approved `Terms.html` / Terms & Privacy consent recording:** Should `orders` store `terms_accepted_at` / `terms_version` once approved legal copy is supplied?
11. **Nigeria state list validation:** Should `shipping_state` be constrained to a canonical list of Nigerian states + FCT (via table/enum/validation schema), or remain trimmed non-empty text?
12. **Custom-order details handling & length limit:** Should `custom_order_details` have a max character limit and be surfaced directly on the staff fulfillment order view, or also trigger manual follow-up rules?

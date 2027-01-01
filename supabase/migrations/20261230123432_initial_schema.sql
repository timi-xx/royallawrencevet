-- =============================================================================
-- Royal Lawrence Veterinary Clinic — Proposed Initial Supabase Schema
-- Migration: 20261223000100_initial_schema.sql
-- Status:    PROPOSED ONLY — Do not apply to production without review.
-- Scope:     Products, product variants, customer profiles, orders, order items,
--            state/integrity constraints, helper triggers, RLS policies, and
--            initial catalogue seed matching lib/site-data.ts / index.html.
--
-- Out of scope (intentionally excluded):
--   - Consultation request storage (open decision)
--   - Customer reviews / testimonials storage (open decision)
--   - Newsletter / marketing tables (deferred)
--   - Refund / cancellation settlement tables (open decision)
--   - Delivery estimates and pickup/collection options (open decision)
--   - Payment card details (never stored in this database)
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Enum Types
-- -----------------------------------------------------------------------------

create type public.app_role as enum (
  'customer',
  'staff_admin'
);

-- Payment states strictly needed for the agreed Paystack checkout flow.
-- Refunds are excluded until cancellation/refund rules are confirmed.
create type public.payment_status as enum (
  'pending',
  'paid',
  'failed'
);

-- Exact agreed delivery states (only allowed when payment_status = 'paid').
create type public.delivery_status as enum (
  'Pending delivery',
  'Out for delivery',
  'Delivered',
  'Cancelled'
);

-- -----------------------------------------------------------------------------
-- 2. Shared Trigger Helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

-- Generates a non-sequential, collision-resistant public order ID (e.g. RL-A1B2C3D4E5F6).
-- Uses built-in gen_random_uuid() (Postgres 13+, no extra extension required).
create or replace function public.generate_public_order_id()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'RL-' || pg_catalog.upper(pg_catalog.substr(pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', ''), 1, 12));
$$;

-- -----------------------------------------------------------------------------
-- 3. Tables
-- -----------------------------------------------------------------------------

-- 3.1 Products (exact current catalogue facts; no invented claims/descriptions)
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (length(btrim(display_name)) > 0),
  order_name text not null check (length(btrim(order_name)) > 0),
  availability_label text not null check (length(btrim(availability_label)) > 0),
  price_range_label text not null check (length(btrim(price_range_label)) > 0),
  image_path text not null check (length(btrim(image_path)) > 0),
  image_alt text not null check (length(btrim(image_alt)) > 0),
  sort_order integer not null unique check (sort_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 3.2 Product Variants (sizes and prices in minor units / kobo for Paystack)
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  size_label text not null check (length(btrim(size_label)) > 0),
  price_kobo integer not null check (price_kobo > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  sort_order integer not null check (sort_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size_label),
  unique (product_id, sort_order)
);

create index idx_product_variants_product_id
  on public.product_variants (product_id);

create trigger trg_product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

-- 3.3 Customer & Staff Profiles (1:1 with Supabase Auth users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  full_name text,
  phone text,
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_staff_admin
  on public.profiles (id)
  where role = 'staff_admin';

create trigger trg_profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3.4 Orders
-- Guest checkout leaves customer_id NULL and stores customer_email for order ID delivery via Resend.
-- Shipping is restricted to Nigeria using ISO 3166-1 alpha-2 country code 'NG'.
-- Minimum dispatch rule: SUM(order_items.quantity) >= 6 across all selected variants regardless of price.
--   Do NOT model that cross-row rule as a row-level CHECK on order_items; the server-side order
--   submission path must validate the combined quantity before creating the order and initializing Paystack.
-- Shipping fee rule: flat ₦5,000 (500000 kobo) for any address in Nigeria (subject to future update).
--   Keep the active rate in one clearly documented, server-controlled source (never client-supplied).
--   shipping_fee_kobo stores an order-time snapshot (no DB default and no hard-coded = 500000 check
--   so historical orders stay valid if the rate changes later). Server code sets
--   total_kobo = subtotal_kobo + shipping_fee_kobo.
-- Delivery estimates and other shipping zones remain intentionally excluded.
-- Payment state and delivery state are strictly separated; delivery_status is NULL until paid.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_order_id text not null unique default public.generate_public_order_id()
    check (public_order_id ~ '^RL-[A-Z0-9]{8,20}$'),
  customer_id uuid references public.profiles(id) on delete set null,
  customer_first_name text not null check (length(btrim(customer_first_name)) > 0),
  customer_last_name text not null check (length(btrim(customer_last_name)) > 0),
  customer_phone text not null check (length(btrim(customer_phone)) > 0),
  customer_email text not null
    check (customer_email = lower(btrim(customer_email)) and customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  shipping_address text not null check (length(btrim(shipping_address)) > 0),
  shipping_city text not null check (length(btrim(shipping_city)) > 0),
  shipping_state text not null check (length(btrim(shipping_state)) > 0),
  shipping_postal_code text check (shipping_postal_code is null or length(btrim(shipping_postal_code)) > 0),
  shipping_country_code text not null default 'NG' check (shipping_country_code = 'NG'),
  custom_order_details text check (custom_order_details is null or length(btrim(custom_order_details)) > 0),
  payment_status public.payment_status not null default 'pending',
  delivery_status public.delivery_status default null,
  currency text not null default 'NGN' check (currency = 'NGN'),
  subtotal_kobo integer not null check (subtotal_kobo >= 0),
  shipping_fee_kobo integer not null check (shipping_fee_kobo >= 0),
  total_kobo integer not null check (total_kobo = subtotal_kobo + shipping_fee_kobo),
  paystack_reference text unique check (paystack_reference is null or length(btrim(paystack_reference)) > 0),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Hard invariant: only paid orders may enter the delivery workflow.
  constraint orders_delivery_requires_paid check (
    (payment_status = 'paid' and delivery_status is not null)
    or
    (payment_status <> 'paid' and delivery_status is null)
  ),

  -- Hard invariant: paid_at timestamp must match payment_status = 'paid'.
  constraint orders_paid_at_matches_status check (
    (payment_status = 'paid' and paid_at is not null)
    or
    (payment_status <> 'paid' and paid_at is null)
  )
);

create index idx_orders_customer_created_at
  on public.orders (customer_id, created_at desc)
  where customer_id is not null;

create index idx_orders_paid_queue
  on public.orders (delivery_status, paid_at desc)
  where payment_status = 'paid';

create trigger trg_orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- 3.5 Order Line Items (immutable purchase-time snapshots)
-- Per-row quantity must be positive; the combined >= 6 unit dispatch minimum is validated
-- across all selected items by the order submission path before inserting the order.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null check (length(btrim(product_name)) > 0),
  size_label text not null check (length(btrim(size_label)) > 0),
  quantity integer not null check (quantity > 0),
  unit_price_kobo integer not null check (unit_price_kobo > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  line_total_kobo integer generated always as (quantity * unit_price_kobo) stored,
  created_at timestamptz not null default now()
);

create index idx_order_items_order_id
  on public.order_items (order_id);

-- -----------------------------------------------------------------------------
-- 4. Auth, Role & Mutation Guard Functions / Triggers
-- -----------------------------------------------------------------------------

-- Non-recursive helper used in RLS policies to verify authorized staff status.
create or replace function public.is_staff_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'staff_admin'
  );
$$;

-- Automatically creates a customer profile on Supabase Auth signup.
-- Always hard-codes role = 'customer' regardless of any user-supplied metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    case
      when new.email is not null then pg_catalog.lower(pg_catalog.btrim(new.email))
      else null
    end,
    nullif(pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    'customer'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Defense in depth: only service_role or DB admin may change profiles.role.
-- Prevents public signup or authenticated self-updates from escalating privileges.
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if coalesce(auth.role(), '') <> 'service_role'
       and current_user not in ('postgres', 'supabase_admin') then
      raise exception 'Only privileged server administration may change profile roles.';
    end if;
  end if;

  if new.id is distinct from old.id then
    raise exception 'Profile id cannot be changed.';
  end if;

  return new;
end;
$$;

create trigger trg_profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

-- Defense in depth: non-service_role updates on orders (i.e. staff admin UI)
-- may only change delivery_status on already-paid orders.
create or replace function public.enforce_order_update_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Email normalization consistency
  new.customer_email := pg_catalog.lower(pg_catalog.btrim(new.customer_email));

  if coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    if old.payment_status <> 'paid' then
      raise exception 'Only paid orders may be updated by staff.';
    end if;

    if new.id is distinct from old.id
       or new.public_order_id is distinct from old.public_order_id
       or new.customer_id is distinct from old.customer_id
       or new.customer_first_name is distinct from old.customer_first_name
       or new.customer_last_name is distinct from old.customer_last_name
       or new.customer_phone is distinct from old.customer_phone
       or new.customer_email is distinct from old.customer_email
       or new.shipping_address is distinct from old.shipping_address
       or new.shipping_city is distinct from old.shipping_city
       or new.shipping_state is distinct from old.shipping_state
       or new.shipping_postal_code is distinct from old.shipping_postal_code
       or new.shipping_country_code is distinct from old.shipping_country_code
       or new.custom_order_details is distinct from old.custom_order_details
       or new.payment_status is distinct from old.payment_status
       or new.currency is distinct from old.currency
       or new.subtotal_kobo is distinct from old.subtotal_kobo
       or new.shipping_fee_kobo is distinct from old.shipping_fee_kobo
       or new.total_kobo is distinct from old.total_kobo
       or new.paystack_reference is distinct from old.paystack_reference
       or new.paid_at is distinct from old.paid_at
       or new.created_at is distinct from old.created_at then
      raise exception 'Staff updates are limited to delivery_status.';
    end if;
  end if;

  -- Prevent silently moving a paid order back to unpaid via application logic.
  if old.payment_status = 'paid' and new.payment_status <> 'paid' then
    raise exception 'Paid orders cannot revert to pending or failed payment_status.';
  end if;

  return new;
end;
$$;

create trigger trg_orders_enforce_update_rules
  before update on public.orders
  for each row execute function public.enforce_order_update_rules();

-- Restrict function execution privileges
revoke all on function public.is_staff_admin() from public;
grant execute on function public.is_staff_admin() to authenticated, service_role;

revoke all on function public.handle_new_user() from public;
revoke all on function public.prevent_profile_role_escalation() from public;
revoke all on function public.enforce_order_update_rules() from public;

-- -----------------------------------------------------------------------------
-- 5. Least-Privilege Grants & Row Level Security (RLS)
-- -----------------------------------------------------------------------------

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Revoke default grants from public API roles first
revoke all on table public.products from anon, authenticated;
revoke all on table public.product_variants from anon, authenticated;
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.order_items from anon, authenticated;

-- 5.1 Products: public shopping read only (active rows, shopping columns)
grant select (
  id,
  slug,
  display_name,
  order_name,
  availability_label,
  price_range_label,
  image_path,
  image_alt,
  sort_order,
  is_active
) on table public.products to anon, authenticated;

create policy "Public can read active products"
  on public.products
  for select
  to anon, authenticated
  using (is_active = true);

create policy "Staff admins can read all products"
  on public.products
  for select
  to authenticated
  using (public.is_staff_admin());

-- 5.2 Product Variants: public shopping read only (active variants of active products)
grant select (
  id,
  product_id,
  size_label,
  price_kobo,
  currency,
  sort_order,
  is_active
) on table public.product_variants to anon, authenticated;

create policy "Public can read active product variants"
  on public.product_variants
  for select
  to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.products p
      where p.id = product_variants.product_id
        and p.is_active = true
    )
  );

create policy "Staff admins can read all product variants"
  on public.product_variants
  for select
  to authenticated
  using (public.is_staff_admin());

-- 5.3 Profiles: users read/edit own name & phone only; role is immutable to clients.
-- Staff admins must not read customer profiles; fulfillment uses contact details stored on paid orders.
grant select (
  id,
  email,
  full_name,
  phone,
  role,
  created_at,
  updated_at
) on table public.profiles to authenticated;

grant update (
  full_name,
  phone
) on table public.profiles to authenticated;

create policy "Customers can read own profile"
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Customers can update own profile details"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 5.4 Orders: NO anon access. Signed-in customers see only their own orders.
-- Staff admins see only paid orders and may update only delivery_status.
-- All order creation & Paystack payment verification run server-side via service_role.
grant select on table public.orders to authenticated;
grant update (delivery_status) on table public.orders to authenticated;

create policy "Customers can read own orders"
  on public.orders
  for select
  to authenticated
  using (
    customer_id is not null
    and customer_id = (select auth.uid())
  );

create policy "Staff admins can read paid orders"
  on public.orders
  for select
  to authenticated
  using (
    public.is_staff_admin()
    and payment_status = 'paid'
  );

create policy "Staff admins can update delivery status on paid orders"
  on public.orders
  for update
  to authenticated
  using (
    public.is_staff_admin()
    and payment_status = 'paid'
  )
  with check (
    public.is_staff_admin()
    and payment_status = 'paid'
    and delivery_status is not null
  );

-- 5.5 Order Items: NO anon access. Mirrors parent order visibility strictly.
grant select on table public.order_items to authenticated;

create policy "Customers can read own order items"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.customer_id is not null
        and o.customer_id = (select auth.uid())
    )
  );

create policy "Staff admins can read paid order items"
  on public.order_items
  for select
  to authenticated
  using (
    public.is_staff_admin()
    and exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.payment_status = 'paid'
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Initial Catalogue Seed (exact data from index.html & lib/site-data.ts)
-- Prices stored in kobo (1 NGN = 100 kobo) to match Paystack API minor units.
-- -----------------------------------------------------------------------------

insert into public.products (
  slug,
  display_name,
  order_name,
  availability_label,
  price_range_label,
  image_path,
  image_alt,
  sort_order,
  is_active
)
values
  (
    'royal-super-combact',
    'Royal (Super) Combact',
    'Royal Super Combact',
    'Available In - [200ml - 5L]',
    'Prices range from ₦1,000 - ₦7,500',
    '/Royal Combact.png',
    'Royal Super Combact product',
    0,
    true
  ),
  (
    'solution-c',
    'Solution-C',
    'Solution-C',
    'Available In - [500ml & 5L only]',
    'Prices range from ₦1,000 - ₦9,000',
    '/Solution-C.png',
    'Solution-C product',
    1,
    true
  ),
  (
    'solution-e',
    'Solution-E',
    'Solution-E',
    'Available In - [500ml & 5L only]',
    'Prices range from ₦1,000 - ₦9,000',
    '/Solution-E.png',
    'Solution-E product',
    2,
    true
  ),
  (
    'royal-cure-solution',
    'Royal (Cure) Solution',
    'Royal Cure Solution',
    'Available In - [200ml - 5L]',
    'Prices range from ₦800 - ₦5,000',
    '/Royal Solution.png',
    'Royal Cure Solution product',
    3,
    true
  )
on conflict (slug) do update set
  display_name = excluded.display_name,
  order_name = excluded.order_name,
  availability_label = excluded.availability_label,
  price_range_label = excluded.price_range_label,
  image_path = excluded.image_path,
  image_alt = excluded.image_alt,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

insert into public.product_variants (
  product_id,
  size_label,
  price_kobo,
  currency,
  sort_order,
  is_active
)
select
  p.id,
  v.size_label,
  v.price_kobo,
  'NGN',
  v.sort_order,
  true
from (
  values
    -- Royal (Super) Combact
    ('royal-super-combact', '200ml', 100000, 0),
    ('royal-super-combact', '500ml', 180000, 1),
    ('royal-super-combact', '1L',    300000, 2),
    ('royal-super-combact', '2L',    480000, 3),
    ('royal-super-combact', '5L',    750000, 4),
    -- Solution-C
    ('solution-c',          '500ml', 100000, 0),
    ('solution-c',          '5L',    900000, 1),
    -- Solution-E
    ('solution-e',          '500ml', 100000, 0),
    ('solution-e',          '5L',    900000, 1),
    -- Royal (Cure) Solution
    ('royal-cure-solution', '200ml',  80000, 0),
    ('royal-cure-solution', '500ml', 140000, 1),
    ('royal-cure-solution', '1L',    220000, 2),
    ('royal-cure-solution', '2L',    340000, 3),
    ('royal-cure-solution', '5L',    500000, 4)
) as v(slug, size_label, price_kobo, sort_order)
join public.products p on p.slug = v.slug
on conflict (product_id, size_label) do update set
  price_kobo = excluded.price_kobo,
  currency = excluded.currency,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

commit;

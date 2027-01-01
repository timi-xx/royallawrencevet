-- =============================================================================
-- Royal Lawrence Veterinary Clinic — 200ml & 500ml Purchase Options Catalogue
-- Migration: 20261230134116_package_options_catalogue.sql
-- Purpose:   Updates catalogue and order-item snapshots for 4 products x 2 sizes
--            (200ml and 500ml) x 3 purchase options (single=1, half_box=6,
--            full_box=12). Deactivates legacy 1L, 2L, and 5L variants without
--            deleting referenced records. Leaves prior migrations and existing
--            order snapshots intact.
-- =============================================================================

begin;

-- 1. Purchase-option enum (single=1 unit, half_box=6 units, full_box=12 units)
create type public.package_type as enum (
  'single',
  'half_box',
  'full_box'
);

-- 2. Extend public.product_variants with package_type and units_per_package
alter table public.product_variants
  add column package_type public.package_type not null default 'single',
  add column units_per_package integer not null default 1;

alter table public.product_variants
  add constraint product_variants_package_units_check check (
    (package_type = 'single' and units_per_package = 1)
    or (package_type = 'half_box' and units_per_package = 6)
    or (package_type = 'full_box' and units_per_package = 12)
  );

-- Replace (product_id, size_label) uniqueness with (product_id, size_label, package_type)
alter table public.product_variants
  drop constraint product_variants_product_id_size_label_key;

alter table public.product_variants
  add constraint product_variants_product_size_package_key
    unique (product_id, size_label, package_type);

-- Expose the new shopping columns to anon and authenticated (column-level grant table)
grant select (package_type, units_per_package)
  on table public.product_variants to anon, authenticated;

-- 3. Extend public.order_items snapshots to preserve package_type and units_per_package
-- Existing historical rows default safely to ('single', 1).
alter table public.order_items
  add column package_type public.package_type not null default 'single',
  add column units_per_package integer not null default 1;

alter table public.order_items
  add constraint order_items_package_units_check check (
    (package_type = 'single' and units_per_package = 1)
    or (package_type = 'half_box' and units_per_package = 6)
    or (package_type = 'full_box' and units_per_package = 12)
  );

-- 4. Update public.products summary copy for approved 200ml & 500ml options
update public.products
set
  availability_label = case slug
    when 'royal-super-combact' then 'Available In - [200ml & 500ml]'
    when 'solution-c'          then 'Available In - [200ml & 500ml]'
    when 'solution-e'          then 'Available In - [200ml & 500ml]'
    when 'royal-cure-solution' then 'Available In - [200ml & 500ml]'
    else availability_label
  end,
  price_range_label = case slug
    when 'royal-super-combact' then 'Prices range from ₦1,000 - ₦16,500'
    when 'solution-c'          then 'Prices range from ₦1,000 - ₦16,500'
    when 'solution-e'          then 'Prices range from ₦1,000 - ₦16,500'
    when 'royal-cure-solution' then 'Prices range from ₦800 - ₦13,200'
    else price_range_label
  end
where slug in ('royal-super-combact', 'solution-c', 'solution-e', 'royal-cure-solution');

-- 5. Deactivate legacy 1L, 2L, and 5L variants without deleting referenced records
-- Shift sort_order into 100+ range first so active 0..5 slots never collide.
update public.product_variants
set
  is_active = false,
  sort_order = case size_label
    when '1L' then 100
    when '2L' then 101
    when '5L' then 102
    else sort_order + 100
  end
where size_label in ('1L', '2L', '5L');

-- Shift existing active 200ml/500ml rows out of 0..5 temporarily to avoid unique (product_id, sort_order) collision
update public.product_variants
set sort_order = sort_order + 200
where size_label in ('200ml', '500ml');

-- 6. Upsert all 24 approved sellable variants (4 products x 2 sizes x 3 purchase options)
-- Prices stored in exact integer kobo (1 NGN = 100 kobo); 500ml = exact +50% of 200ml.
insert into public.product_variants (
  product_id,
  size_label,
  package_type,
  units_per_package,
  price_kobo,
  currency,
  sort_order,
  is_active
)
select
  p.id,
  v.size_label,
  v.package_type::public.package_type,
  v.units_per_package,
  v.price_kobo,
  'NGN',
  v.sort_order,
  true
from (
  values
    -- Royal (Super) Combact
    ('royal-super-combact', '200ml', 'single',   1,   100000, 0),
    ('royal-super-combact', '200ml', 'half_box', 6,   550000, 1),
    ('royal-super-combact', '200ml', 'full_box', 12, 1100000, 2),
    ('royal-super-combact', '500ml', 'single',   1,   150000, 3),
    ('royal-super-combact', '500ml', 'half_box', 6,   825000, 4),
    ('royal-super-combact', '500ml', 'full_box', 12, 1650000, 5),
    -- Solution-C
    ('solution-c',          '200ml', 'single',   1,   100000, 0),
    ('solution-c',          '200ml', 'half_box', 6,   550000, 1),
    ('solution-c',          '200ml', 'full_box', 12, 1100000, 2),
    ('solution-c',          '500ml', 'single',   1,   150000, 3),
    ('solution-c',          '500ml', 'half_box', 6,   825000, 4),
    ('solution-c',          '500ml', 'full_box', 12, 1650000, 5),
    -- Solution-E
    ('solution-e',          '200ml', 'single',   1,   100000, 0),
    ('solution-e',          '200ml', 'half_box', 6,   550000, 1),
    ('solution-e',          '200ml', 'full_box', 12, 1100000, 2),
    ('solution-e',          '500ml', 'single',   1,   150000, 3),
    ('solution-e',          '500ml', 'half_box', 6,   825000, 4),
    ('solution-e',          '500ml', 'full_box', 12, 1650000, 5),
    -- Royal (Cure) Solution
    ('royal-cure-solution', '200ml', 'single',   1,    80000, 0),
    ('royal-cure-solution', '200ml', 'half_box', 6,   440000, 1),
    ('royal-cure-solution', '200ml', 'full_box', 12,  880000, 2),
    ('royal-cure-solution', '500ml', 'single',   1,   120000, 3),
    ('royal-cure-solution', '500ml', 'half_box', 6,   660000, 4),
    ('royal-cure-solution', '500ml', 'full_box', 12, 1320000, 5)
) as v(slug, size_label, package_type, units_per_package, price_kobo, sort_order)
join public.products p on p.slug = v.slug
on conflict (product_id, size_label, package_type) do update set
  units_per_package = excluded.units_per_package,
  price_kobo = excluded.price_kobo,
  currency = excluded.currency,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

commit;

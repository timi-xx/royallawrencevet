-- =============================================================================
-- Royal Lawrence Veterinary Clinic — New sizes, prices, and products
-- Migration: 20270102090000_sizes_prices_new_products.sql
-- Purpose:   Replaces the 200ml/500ml catalogue with the approved 250ml-5L sizes
--            and prices, and adds Kappasol 300 and RoyalVite Super. Variants no
--            longer sold (200ml) are deactivated, never deleted, so existing
--            order snapshots and references stay intact.
-- Deploy:    Release the matching application code BEFORE applying this. Older
--            builds reject any active size other than 200ml/500ml.
-- =============================================================================

begin;

-- 1. Products: refresh summary copy and add the two new products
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
  ('kappasol-300', 'Kappasol 300', 'Kappasol 300',
   'Available In - [250ml - 4L]', 'Prices range from ₦500 - ₦88,000',
   '/product-kappasol-300.webp', 'Kappasol 300 product', 4, true),
  ('royalvite-super', 'RoyalVite Super', 'RoyalVite Super',
   'Available In - [250ml - 4L]', 'Prices range from ₦500 - ₦88,000',
   '/product-royalvite-super.webp', 'RoyalVite Super product', 5, true);

update public.products
set
  availability_label = case slug
    when 'solution-c' then 'Available In - [250ml - 4L]'
    when 'solution-e' then 'Available In - [250ml - 4L]'
    else 'Available In - [500ml - 5L]'
  end,
  price_range_label = case slug
    when 'royal-super-combact' then 'Prices range from ₦1,500 - ₦88,000'
    when 'royal-cure-solution' then 'Prices range from ₦1,000 - ₦55,000'
    else 'Prices range from ₦500 - ₦88,000'
  end
where slug in ('royal-super-combact', 'solution-c', 'solution-e', 'royal-cure-solution');

-- 2. Retire every existing variant and free its sort_order slot; step 3
--    reactivates the ones still sold.
update public.product_variants
set
  is_active = false,
  sort_order = sort_order + 1000;

-- 3. Upsert the 90 sellable variants (6 products x 5 sizes x 3 purchase options).
--    Prices are integer kobo. Boxes keep the existing discount:
--    half_box (6 units) = 5.5x single, full_box (12 units) = 11x single.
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
  s.size_label,
  k.package_type::public.package_type,
  k.units_per_package,
  s.single_kobo * k.half_multiplier / 2,
  'NGN',
  s.size_sort * 3 + k.package_sort,
  true
from (
  values
    ('royal-super-combact', '500ml', 150000, 0),
    ('royal-super-combact', '1L',    250000, 1),
    ('royal-super-combact', '2L',    400000, 2),
    ('royal-super-combact', '4L',    720000, 3),
    ('royal-super-combact', '5L',    800000, 4),
    ('royal-cure-solution', '500ml', 100000, 0),
    ('royal-cure-solution', '1L',    150000, 1),
    ('royal-cure-solution', '2L',    250000, 2),
    ('royal-cure-solution', '4L',    420000, 3),
    ('royal-cure-solution', '5L',    500000, 4),
    ('solution-c',          '250ml',  50000, 0),
    ('solution-c',          '500ml', 100000, 1),
    ('solution-c',          '1L',    200000, 2),
    ('solution-c',          '2L',    400000, 3),
    ('solution-c',          '4L',    800000, 4),
    ('solution-e',          '250ml',  50000, 0),
    ('solution-e',          '500ml', 100000, 1),
    ('solution-e',          '1L',    200000, 2),
    ('solution-e',          '2L',    400000, 3),
    ('solution-e',          '4L',    800000, 4),
    ('kappasol-300',        '250ml',  50000, 0),
    ('kappasol-300',        '500ml', 100000, 1),
    ('kappasol-300',        '1L',    200000, 2),
    ('kappasol-300',        '2L',    400000, 3),
    ('kappasol-300',        '4L',    800000, 4),
    ('royalvite-super',     '250ml',  50000, 0),
    ('royalvite-super',     '500ml', 100000, 1),
    ('royalvite-super',     '1L',    200000, 2),
    ('royalvite-super',     '2L',    400000, 3),
    ('royalvite-super',     '4L',    800000, 4)
) as s(slug, size_label, single_kobo, size_sort)
cross join (
  values
    ('single',   1,   2, 0),
    ('half_box', 6,  11, 1),
    ('full_box', 12, 22, 2)
) as k(package_type, units_per_package, half_multiplier, package_sort)
join public.products p on p.slug = s.slug
on conflict (product_id, size_label, package_type) do update set
  units_per_package = excluded.units_per_package,
  price_kobo = excluded.price_kobo,
  currency = excluded.currency,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

commit;

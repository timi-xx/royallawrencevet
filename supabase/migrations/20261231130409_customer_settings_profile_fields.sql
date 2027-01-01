-- =============================================================================
-- Royal Lawrence Veterinary Clinic — Customer Settings Profile Fields
-- Migration: 20261231130409_customer_settings_profile_fields.sql
-- Status:    Applied to royallawrenceofficial_dev only (do not apply to prod without review).
-- Scope:     Forward-only migration adding saved contact and Nigeria shipping
--            fields to public.profiles for the protected customer Settings page
--            and checkout "Use saved details" prefill.
--
-- Notes:
--   - Email is NOT duplicated for Settings; the app displays and prefills the
--     current email directly from Supabase Auth.
--   - Country is fixed to Nigeria (NG) in the application and not stored per row.
--   - Existing RLS policies remain unchanged: customers read/update only their
--     own row, anon has zero privileges, and staff admins cannot read customer profiles.
-- =============================================================================

alter table public.profiles
  add column first_name text check (first_name is null or length(btrim(first_name)) > 0),
  add column last_name text check (last_name is null or length(btrim(last_name)) > 0),
  add column shipping_address text check (shipping_address is null or length(btrim(shipping_address)) > 0),
  add column shipping_city text check (shipping_city is null or length(btrim(shipping_city)) > 0),
  add column shipping_state text check (shipping_state is null or length(btrim(shipping_state)) > 0),
  add column shipping_postal_code text check (shipping_postal_code is null or length(btrim(shipping_postal_code)) > 0);

grant select (
  first_name,
  last_name,
  shipping_address,
  shipping_city,
  shipping_state,
  shipping_postal_code
) on table public.profiles to authenticated;

grant update (
  first_name,
  last_name,
  shipping_address,
  shipping_city,
  shipping_state,
  shipping_postal_code
) on table public.profiles to authenticated;

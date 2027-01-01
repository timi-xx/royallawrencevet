-- =============================================================================
-- Royal Lawrence Veterinary Clinic — Confirmation Email for Signed-In Orders
-- Migration: 20270101092604_order_confirmation_email_signed_in.sql
-- Status:    Applied to royallawrenceofficial_dev (version 20270101092604).
--            Do NOT apply to production (royallawren-prod) until approved.
-- Purpose:   Extends existing persistent confirmation email tracking on
--            public.orders so both guest AND signed-in paid orders receive a
--            single retry-safe Resend confirmation email sent to
--            orders.customer_email after server-side Paystack verification.
--
-- Design notes:
--   - Preserves all three existing guest_confirmation_email_* columns and
--     existing guest tracking data without renaming or breaking compatibility.
--   - Replaces orders_guest_email_only_paid_guest with
--     orders_confirmation_email_only_paid so unpaid orders remain blocked while
--     both guest (customer_id IS NULL) and signed-in (customer_id IS NOT NULL)
--     paid orders can claim/record confirmation email delivery.
--   - Adds partial index idx_orders_confirmation_email_unsent covering all
--     unsent paid orders (guest and signed-in).
--   - Keeps existing idx_orders_guest_email_unsent, column grants, and
--     public.enforce_order_update_rules() immutability guards unchanged.
-- =============================================================================

begin;

alter table public.orders
  drop constraint orders_guest_email_only_paid_guest,
  add constraint orders_confirmation_email_only_paid check (
    (
      guest_confirmation_email_sent_at is null
      and guest_confirmation_email_claimed_at is null
      and guest_confirmation_email_id is null
    )
    or payment_status = 'paid'
  );

create index if not exists idx_orders_confirmation_email_unsent
  on public.orders (id)
  where payment_status = 'paid'
    and guest_confirmation_email_sent_at is null;

commit;

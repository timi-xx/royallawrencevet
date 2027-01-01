-- =============================================================================
-- Royal Lawrence Veterinary Clinic — Guest Confirmation Email Tracking
-- Migration: 20261230163500_guest_confirmation_email_tracking.sql
-- Status:    PREPARED ONLY — DO NOT APPLY TO ANY SUPABASE PROJECT YET.
-- Purpose:   Adds persistent idempotency and retry-safe lease tracking columns
--            on public.orders for guest confirmation emails sent via Resend
--            after verified Paystack payment.
--
-- Design notes:
--   - guest_confirmation_email_sent_at: permanent marker once Resend accepts
--     the email; prevents duplicate sends across callback/webhook retries even
--     beyond Resend's 24-hour Idempotency-Key window.
--   - guest_confirmation_email_claimed_at: short-lived atomic lease timestamp
--     preventing concurrent webhook/callback executions from both calling
--     Resend at the same time. If Resend fails or times out, releasing the
--     claim (or letting the 5-minute lease expire) makes the next delivery
--     safely retry.
--   - guest_confirmation_email_id: optional Resend message ID for auditability.
--   - Constraint ensures unpaid or signed-in customer orders can never claim
--     or record a guest confirmation email.
--   - Staff admins cannot modify these columns (guarded in
--     public.enforce_order_update_rules()).
-- =============================================================================

begin;

alter table public.orders
  add column guest_confirmation_email_sent_at timestamptz,
  add column guest_confirmation_email_claimed_at timestamptz,
  add column guest_confirmation_email_id text
    check (
      guest_confirmation_email_id is null
      or length(btrim(guest_confirmation_email_id)) > 0
    );

alter table public.orders
  add constraint orders_guest_email_only_paid_guest check (
    (
      guest_confirmation_email_sent_at is null
      and guest_confirmation_email_claimed_at is null
      and guest_confirmation_email_id is null
    )
    or (
      payment_status = 'paid'
      and customer_id is null
    )
  );

create index idx_orders_guest_email_unsent
  on public.orders (id)
  where customer_id is null
    and payment_status = 'paid'
    and guest_confirmation_email_sent_at is null;

-- Keep all three new email tracking columns immutable to non-service_role updates
-- (staff updates remain strictly limited to delivery_status on paid orders).
-- CREATE OR REPLACE FUNCTION preserves existing function EXECUTE privileges.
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
       or new.created_at is distinct from old.created_at
       or new.guest_confirmation_email_sent_at is distinct from old.guest_confirmation_email_sent_at
       or new.guest_confirmation_email_claimed_at is distinct from old.guest_confirmation_email_claimed_at
       or new.guest_confirmation_email_id is distinct from old.guest_confirmation_email_id then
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

commit;

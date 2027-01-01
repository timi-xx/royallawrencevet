-- =============================================================================
-- Royal Lawrence Veterinary Clinic — Hardening: Revoke Default Function EXECUTE
-- Migration: 20261230124100_revoke_function_execute.sql
-- Purpose:   Supabase default privileges explicitly grant EXECUTE on new public
--            functions to anon and authenticated, in addition to PUBLIC.
--            This forward migration revokes EXECUTE from public, anon, and
--            authenticated on internal trigger/helper functions, and revokes
--            EXECUTE from public and anon on public.is_staff_admin() while
--            preserving authenticated and service_role access for RLS.
-- Scope:     Function EXECUTE privileges only. Does not alter tables, columns,
--            policies, triggers, product data, payment behavior, or delivery
--            behavior. Leaves platform-installed public.rls_auto_enable()
--            untouched.
-- =============================================================================

begin;

-- Internal trigger and server-only helper functions: revoke from PUBLIC, anon, authenticated.
-- (service_role and database owner privileges remain intact.)
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.generate_public_order_id() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prevent_profile_role_escalation() from public, anon, authenticated;
revoke execute on function public.enforce_order_update_rules() from public, anon, authenticated;

-- RLS helper function: revoke from PUBLIC and anon; preserve authenticated and service_role.
revoke execute on function public.is_staff_admin() from public, anon;
grant execute on function public.is_staff_admin() to authenticated, service_role;

commit;

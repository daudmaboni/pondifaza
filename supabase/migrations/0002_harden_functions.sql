-- Fix Supabase security advisor warnings: pin search_path on functions and
-- make sure only the server (service role) can call the data functions.
alter function public.guard_pick_update() set search_path = public, pg_temp;
alter function public.forbid_delete() set search_path = public, pg_temp;
alter function public.forbid_update() set search_path = public, pg_temp;
alter function public.recompute_slip(uuid) set search_path = public, pg_temp;
alter function public.confirm_payment(uuid, uuid, integer) set search_path = public, pg_temp;

revoke execute on function public.recompute_slip(uuid) from public, anon, authenticated;
revoke execute on function public.confirm_payment(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.recompute_slip(uuid) to service_role;
grant execute on function public.confirm_payment(uuid, uuid, integer) to service_role;

do $$ begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

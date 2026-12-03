begin;
create or replace function public.nanumi_current_profile() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('id',p.id,'nickname',p.nickname,'photo_url',p.photo_url,'role',p.role,'marketing',p.marketing) from public.nanumi_profiles p where p.id=(select auth.uid()) and (select auth.role())='authenticated' limit 1 $$;
revoke all on function public.nanumi_current_profile() from public, anon;
grant execute on function public.nanumi_current_profile() to authenticated;
notify pgrst, 'reload schema';
commit;

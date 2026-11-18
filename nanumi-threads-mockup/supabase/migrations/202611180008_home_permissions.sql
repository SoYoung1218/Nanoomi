begin;
-- Do not inherit project-wide automatic grants for newly created public tables.
revoke all on public.nanumi_events,public.nanumi_giveaways,public.nanumi_giveaway_feed,public.nanumi_wishes from anon,authenticated;
grant select on public.nanumi_events,public.nanumi_giveaways,public.nanumi_giveaway_feed to anon,authenticated;
grant insert,update,delete on public.nanumi_giveaways to authenticated;
grant select,insert,update,delete on public.nanumi_wishes to authenticated;
revoke all on sequence public.nanumi_giveaways_id_seq from anon;
grant usage,select on sequence public.nanumi_giveaways_id_seq to authenticated;
create index if not exists nanumi_wishes_giveaway on public.nanumi_wishes(giveaway_id);
commit;
select
  has_table_privilege('anon','public.nanumi_giveaways','SELECT') as public_read,
  has_table_privilege('anon','public.nanumi_giveaways','INSERT') as guest_create,
  has_table_privilege('anon','public.nanumi_giveaways','UPDATE') as guest_edit,
  has_table_privilege('anon','public.nanumi_wishes','SELECT') as guest_read_private_wishes,
  (select relrowsecurity from pg_class where oid='public.nanumi_giveaways'::regclass) as ownership_rls;

begin;

-- Keep Storage cleanup durable if the object service is temporarily unavailable.
create table if not exists public.nanumi_deleted_giveaway_photos (
  giveaway_id bigint primary key,
  owner_id uuid,
  urls jsonb not null,
  queued_at timestamptz not null default now()
);
alter table public.nanumi_deleted_giveaway_photos enable row level security;
revoke all on public.nanumi_deleted_giveaway_photos from anon, authenticated;
grant all on public.nanumi_deleted_giveaway_photos to service_role;

create or replace function public.nanumi_purge_ended_giveaways(batch_size integer default 100)
returns integer language plpgsql security definer set search_path = '' as $$
declare affected integer;
begin
  with candidates as (
    select id from public.nanumi_giveaways
    where ended or remaining = 0 or ends_at <= now()
    order by id limit least(greatest(batch_size, 1), 500)
    for update skip locked
  ), removed as (
    delete from public.nanumi_giveaways g using candidates c
    where g.id = c.id
    returning g.id,g.owner_id,g.photo,g.outfit_photo,g.location_photo,g.photo_gallery
  )
  insert into public.nanumi_deleted_giveaway_photos(giveaway_id,owner_id,urls)
  select id,owner_id,
    jsonb_build_array(photo,outfit_photo,location_photo) ||
    coalesce((select jsonb_agg(case when jsonb_typeof(item)='string' then item
      else item->'url' end) from jsonb_array_elements(photo_gallery) item),'[]'::jsonb)
  from removed;
  get diagnostics affected = row_count;
  return affected;
end $$;
revoke all on function public.nanumi_purge_ended_giveaways(integer) from public,anon,authenticated;
grant execute on function public.nanumi_purge_ended_giveaways(integer) to service_role;
commit;

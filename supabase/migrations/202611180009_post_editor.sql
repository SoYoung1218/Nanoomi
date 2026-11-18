begin;
alter table public.nanumi_giveaways alter column event_id drop not null;
alter table public.nanumi_giveaways add column if not exists artist_name text not null default '';
alter table public.nanumi_giveaways add column if not exists map_venue_id text references public.nanumi_events(id);
alter table public.nanumi_giveaways add column if not exists photo_gallery jsonb not null default '[]'::jsonb;
alter table public.nanumi_giveaways add column if not exists quantity_updated_at timestamptz not null default now();
update public.nanumi_giveaways g set artist_name=e.artist_name,map_venue_id=e.id,quantity_updated_at=g.updated_at
from public.nanumi_events e where g.event_id=e.id and g.artist_name='';
alter table public.nanumi_giveaways add constraint nanumi_gallery_array check(jsonb_typeof(photo_gallery)='array' and jsonb_array_length(photo_gallery)<=10);
create or replace function public.nanumi_giveaway_timestamp() returns trigger
language plpgsql set search_path='' as $$begin
  if tg_op='INSERT' then
    new.quantity_updated_at=clock_timestamp();new.created_at=clock_timestamp();new.updated_at=new.created_at;
  else
    new.owner_id=old.owner_id;new.created_at=old.created_at;new.updated_at=clock_timestamp();
    new.quantity_updated_at=case when new.remaining is distinct from old.remaining then clock_timestamp() else old.quantity_updated_at end;
  end if;
  if new.owner_id is not null then
    new.nickname=coalesce((select p.nickname from public.nanumi_profiles p where p.id=new.owner_id),new.nickname);
  end if;
  if new.artist_name='' then
    select e.artist_name into new.artist_name from public.nanumi_events e where e.id=new.event_id;
  end if;
  if coalesce(new.artist_name,'')='' then raise exception '아티스트를 선택해 주세요.';end if;
  if new.event_id is not null and not exists(select 1 from public.nanumi_events e where e.id=new.event_id and e.artist_name=new.artist_name) then
    raise exception '선택한 아티스트의 공연 회차를 확인해 주세요.';
  end if;
  if new.map_venue_id is null then new.map_venue_id=new.event_id;end if;
  return new;
end$$;
drop trigger if exists nanumi_giveaway_updated on public.nanumi_giveaways;
create trigger nanumi_giveaway_updated before insert or update on public.nanumi_giveaways for each row execute function public.nanumi_giveaway_timestamp();
-- Keep the existing view column order so existing clients continue to work.
create or replace view public.nanumi_giveaway_feed with(security_invoker=true) as
select g.id,g.event_id,g.owner_id,g.nickname,g.name,g.description,g.place,g.starts_at,g.ends_at,g.total,g.remaining,
g.photo,g.outfit_photo,g.location_photo,g.x,g.y,g.paused,g.ended,g.source,g.created_at,g.updated_at,
case when g.ended or g.remaining=0 or now()>=g.ends_at then 'ended' when now()<g.starts_at then 'upcoming' when g.paused then 'away' else 'live' end as state,
(g.starts_at at time zone 'Asia/Seoul')::date as start_day,
extract(hour from g.starts_at at time zone 'Asia/Seoul')+extract(minute from g.starts_at at time zone 'Asia/Seoul')/60 as start_hour,
extract(hour from g.ends_at at time zone 'Asia/Seoul')+extract(minute from g.ends_at at time zone 'Asia/Seoul')/60 as end_hour,
g.artist_name,g.map_venue_id,g.photo_gallery,g.quantity_updated_at
from public.nanumi_giveaways g;
grant select on public.nanumi_giveaway_feed to anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('nanumi-giveaways','nanumi-giveaways',true,2097152,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do nothing;
create policy "Public giveaway photos" on storage.objects for select to anon,authenticated using(bucket_id='nanumi-giveaways');
create policy "Own giveaway photo uploads" on storage.objects for insert to authenticated
with check(bucket_id='nanumi-giveaways' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Own giveaway photo deletion" on storage.objects for delete to authenticated
using(bucket_id='nanumi-giveaways' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;

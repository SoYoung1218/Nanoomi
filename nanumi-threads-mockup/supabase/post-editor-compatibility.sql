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

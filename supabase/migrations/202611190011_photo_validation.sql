begin;
create or replace function public.nanumi_validate_giveaway_photos() returns trigger language plpgsql set search_path='' as $$begin
  -- Existing records and seed data stay intact. New member posts need a cover.
  if tg_op='INSERT' and new.owner_id is not null and btrim(new.photo)='' then
    raise exception '물품 사진을 한 장 이상 등록해 주세요.' using errcode='23514';
  end if;
  if jsonb_array_length(new.photo_gallery)>0 then
    if exists(select 1 from jsonb_array_elements(new.photo_gallery) p where jsonb_typeof(p)<>'object' or coalesce(p->>'kind','') not in ('물품','착장','장소') or coalesce(btrim(p->>'url'),'')='')
      or new.photo_gallery->0->>'kind'<>'물품' or new.photo_gallery->0->>'url' is distinct from new.photo then
      raise exception '대표 물품 사진과 사진 유형을 확인해 주세요.' using errcode='23514';
    end if;
  end if;
  return new;
end$$;
create trigger nanumi_validate_photos before insert or update of photo,photo_gallery on public.nanumi_giveaways for each row execute function public.nanumi_validate_giveaway_photos();
commit;

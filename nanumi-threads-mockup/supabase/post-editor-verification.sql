begin;
create temporary table post_editor_checks(check_name text,passed boolean) on commit drop;
do $$
declare test_id bigint;before_time timestamptz;after_time timestamptz;blocked boolean:=false;affected integer;
begin
  insert into public.nanumi_giveaways(event_id,map_venue_id,artist_name,nickname,name,description,place,starts_at,ends_at,total,remaining,x,y,photo_gallery)
  values(null,'d1','DAY6','테스트요정','등록 기능 검증','트랜잭션 내 검증 후 롤백','KSPO DOME',date_trunc('day',now())+interval '1 hour',date_trunc('day',now())+interval '2 hour',10,8,500,450,'[{"url":"https://example.com/a.png","kind":"물품"},{"url":"https://example.com/b.png","kind":"장소"}]') returning id,quantity_updated_at into test_id,before_time;
  update public.nanumi_giveaways set description='설명만 변경' where id=test_id returning quantity_updated_at into after_time;
  insert into post_editor_checks values('metadata_keeps_quantity_time',before_time=after_time);
  update public.nanumi_giveaways set remaining=7 where id=test_id returning quantity_updated_at into after_time;
  insert into post_editor_checks values('stock_changes_quantity_time',after_time>before_time);
  update public.nanumi_giveaways set remaining=7,quantity_updated_at=now()-interval '1 year' where id=test_id returning quantity_updated_at into before_time;
  insert into post_editor_checks values('client_cannot_overwrite_quantity_time',before_time=after_time);
  begin update public.nanumi_giveaways set remaining=11 where id=test_id;exception when check_violation then blocked:=true;end;
  insert into post_editor_checks values('rejects_excess_quantity',blocked);
  blocked:=false;
  begin update public.nanumi_giveaways set remaining=-1 where id=test_id;exception when check_violation then blocked:=true;end;
  insert into post_editor_checks values('rejects_negative_quantity',blocked);
  update public.nanumi_giveaways set remaining=0 where id=test_id;
  insert into post_editor_checks select 'zero_is_ended',state='ended' from public.nanumi_giveaway_feed where id=test_id;
  insert into post_editor_checks select 'optional_concert_and_photo_order',event_id is null and photo_gallery->0->>'kind'='물품' and photo_gallery->1->>'kind'='장소' from public.nanumi_giveaways where id=test_id;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
  execute 'set local role authenticated';
  update public.nanumi_giveaways set remaining=1 where id=test_id;
  get diagnostics affected=row_count;
  execute 'reset role';
  insert into post_editor_checks values('non_owner_update_blocked',affected=0);
end$$;
do $$declare artist text;begin
  insert into public.nanumi_giveaways(event_id,nickname,name,description,place,starts_at,ends_at,total,remaining,x,y)
  values('d1','누미','이전 클라이언트 검증','롤백 검증','동문',date_trunc('day',now())+interval '1 hour',date_trunc('day',now())+interval '2 hour',5,5,500,450) returning artist_name into artist;
  insert into post_editor_checks values('legacy_client_compatible',artist='DAY6');
end$$;
insert into post_editor_checks select 'guest_write_blocked',not has_table_privilege('anon','public.nanumi_giveaways','INSERT') and not has_table_privilege('anon','public.nanumi_giveaways','UPDATE');
insert into post_editor_checks select 'rls_enabled',relrowsecurity from pg_class where oid='public.nanumi_giveaways'::regclass;
select * from post_editor_checks;
rollback;

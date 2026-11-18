begin;
do $sync$
declare entry record;
begin
  for entry in select * from (values
    ('MINO','송민호',array['송민호','민호','마이노'],'https://www.ygfamily.com/en/artists/mino/profile',97),
    ('JINU','김진우',array['김진우','진우'],'https://www.ygfamily.com/en/artists/jinu/discography/471',98),
    ('HOONY','이승훈',array['이승훈','승훈'],'https://ygex.jp/winner/profile/',99),
    ('SEAN','션',array['션'],'https://ygfamily.com/contents/attachments/2025/08/YG%2BEntertainment%2B2025%2BSustainability%2BReport%2B%28ENG%29_1.pdf',100)
  ) as rows(english_name,korean_name,aliases,source_url,sort_order) loop
    update public.nanumi_artists a set agency_id=4,korean_name=entry.korean_name,aliases=entry.aliases,artist_type='solo',active=true,source_url=entry.source_url,verified_at='2026-11-18',sort_order=entry.sort_order where a.english_name=entry.english_name;
    if not found then
      insert into public.nanumi_artists(agency_id,english_name,korean_name,aliases,photo_url,artist_type,active,source_url,verified_at,sort_order)
      values(4,entry.english_name,entry.korean_name,entry.aliases,'','solo',true,entry.source_url,'2026-11-18',entry.sort_order);
    end if;
  end loop;
end $sync$;
commit;
select english_name,korean_name,artist_type from public.nanumi_artists where agency_id=4 and active order by sort_order;

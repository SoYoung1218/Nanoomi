-- Official schedules checked 2026-12-07; no giveaway rows are created.
begin;
insert into public.nanumi_events(id,artist_name,name,venue,round,date,lat,lng) values
('d1','DAY6','2026 DAY6 Special Concert ‘The Present’','KSPO DOME','1회차','2026.12.18 (금) · 19:00',37.51916,127.127514),
('d2','DAY6','2026 DAY6 Special Concert ‘The Present’','KSPO DOME','2회차','2026.12.19 (토) · 18:00',37.51916,127.127514),
('official-20261207-0-3','DAY6','2026 DAY6 Special Concert ‘The Present’','KSPO DOME','3회차','2026.12.20 (일) · 17:00',37.51916,127.127514),
('official-20261207-1-1','NEXZ','NEXZ 2ND FAN MEETING 〈MERRY MERRY NEX2Y！〉','일산 킨텍스 제2전시장 8B홀','1회차','2026.12.19 (토) · 18:00',37.6687,126.7457),
('official-20261207-1-2','NEXZ','NEXZ 2ND FAN MEETING 〈MERRY MERRY NEX2Y！〉','일산 킨텍스 제2전시장 8B홀','2회차','2026.12.20 (일) · 16:00',37.6687,126.7457),
('official-20261207-2-1','J.Y. Park','2026 박진영 콘서트 〈WET〉','올림픽공원 올림픽홀','1회차','2026.12.24 (목) · 20:00',37.5152,127.1342),
('official-20261207-2-2','J.Y. Park','2026 박진영 콘서트 〈WET〉','올림픽공원 올림픽홀','2회차','2026.12.25 (금) · 17:00',37.5152,127.1342),
('official-20261207-2-3','J.Y. Park','2026 박진영 콘서트 〈WET〉','올림픽공원 올림픽홀','3회차','2026.12.26 (토) · 17:00',37.5152,127.1342),
('s1','Stray Kids','Stray Kids World Tour 〈RUN IT SEOUL SPECIAL〉','고척스카이돔','1회차','2027.01.01 (금) · 시간 확인 중',37.4982,126.8671),
('official-20261207-3-2','Stray Kids','Stray Kids World Tour 〈RUN IT SEOUL SPECIAL〉','고척스카이돔','2회차','2027.01.02 (토) · 시간 확인 중',37.4982,126.8671),
('official-20261207-4-1','SUPER JUNIOR-D&E','2027 SUPER JUNIOR-D＆E LIVE TOUR D＆ESTIVAL: The 15/15','네이버 아레나 앳 인스파이어','1회차','2027.01.09 (토) · 18:00',37.466692,126.390678),
('official-20261207-4-2','SUPER JUNIOR-D&E','2027 SUPER JUNIOR-D＆E LIVE TOUR D＆ESTIVAL: The 15/15','네이버 아레나 앳 인스파이어','2회차','2027.01.10 (일) · 16:00',37.466692,126.390678),
('official-20261207-5-1','NCT WISH','NCT WISH 2nd CONCERT TOUR ‘INTO THE WISH : Face Our WISH’ IN SEOUL','고척스카이돔','1회차','2027.01.14 (목) · 19:00',37.4982,126.8671),
('official-20261207-5-2','NCT WISH','NCT WISH 2nd CONCERT TOUR ‘INTO THE WISH : Face Our WISH’ IN SEOUL','고척스카이돔','2회차','2027.01.15 (금) · 18:00',37.4982,126.8671),
('official-20261207-5-3','NCT WISH','NCT WISH 2nd CONCERT TOUR ‘INTO THE WISH : Face Our WISH’ IN SEOUL','고척스카이돔','3회차','2027.01.16 (토) · 17:00',37.4982,126.8671),
('official-20261207-6-1','TAEYEON','TAEYEON CONCERT - F.L.Y. in Seoul','KSPO DOME','1회차','2027.01.15 (금) · 19:00',37.51916,127.127514),
('official-20261207-6-2','TAEYEON','TAEYEON CONCERT - F.L.Y. in Seoul','KSPO DOME','2회차','2027.01.16 (토) · 17:00',37.51916,127.127514),
('official-20261207-6-3','TAEYEON','TAEYEON CONCERT - F.L.Y. in Seoul','KSPO DOME','3회차','2027.01.17 (일) · 17:00',37.51916,127.127514),
('i1','IVE','IVE WORLD TOUR 〈SHOW WHAT I AM〉 ENCORE','KSPO DOME','1회차','2027.01.29 (금) · 19:30',37.51916,127.127514),
('official-20261207-7-2','IVE','IVE WORLD TOUR 〈SHOW WHAT I AM〉 ENCORE','KSPO DOME','2회차','2027.01.30 (토) · 18:00',37.51916,127.127514),
('official-20261207-7-3','IVE','IVE WORLD TOUR 〈SHOW WHAT I AM〉 ENCORE','KSPO DOME','3회차','2027.01.31 (일) · 16:00',37.51916,127.127514),
('official-20261207-8-1','JEONGHAN X JOSHUA','JEONGHAN X JOSHUA JOURNEY INTO［DREAMING］- BUSAN','벡스코 제1전시장','1회차','2027.01.30 (토) · 18:00',35.1691,129.1363),
('official-20261207-8-2','JEONGHAN X JOSHUA','JEONGHAN X JOSHUA JOURNEY INTO［DREAMING］- BUSAN','벡스코 제1전시장','2회차','2027.01.31 (일) · 17:00',35.1691,129.1363),
('official-20261207-9-1','KATSEYE','캣츠아이 첫 단독 내한공연 · THE WILDWORLD TOUR','KSPO DOME','1회차','2027.02.04 (목) · 20:00',37.51916,127.127514)
on conflict(id) do update set artist_name=excluded.artist_name,name=excluded.name,venue=excluded.venue,round=excluded.round,date=excluded.date,lat=excluded.lat,lng=excluded.lng;
commit;

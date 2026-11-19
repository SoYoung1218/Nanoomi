const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const oldGroups=app.match(/const agencyGroups = (\[[\s\S]*?\n\]);/);
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'artist-logos.js'),'utf8'),context);
const logos=context.window.artistLogos;
const oldAliases=new Map(JSON.parse(fs.readFileSync(path.join(root,'tools','sm-roster.json'),'utf8')).map(row=>[row.name,row.aliases]));
const sources={
  '하이브':'https://hybecorp.com/en/company/artist',
  SM:'https://www.smentertainment.com/artist/',
  JYP:'https://www.jype.com/Artist',
  YG:'https://ygfamily.com/en/artists/list',
};
const groups=[
  ['하이브',['BTS','SEVENTEEN','TOMORROW X TOGETHER','ENHYPEN','LE SSERAFIM','NewJeans','&TEAM','BOYNEXTDOOR','TWS','ILLIT','KATSEYE','aoen','CORTIS']],
  ['SM',['TVXQ!','SUPER JUNIOR','GIRLS’ GENERATION','SHINee','EXO','Red Velvet','NCT 127','NCT DREAM','WayV','aespa','RIIZE','NCT WISH','Hearts2Hearts','XngHan&Xoul']],
  ['JYP',['DAY6','Stray Kids','NMIXX','2PM','TWICE','BOY STORY','ITZY','NiziU','Xdinary Heroes','GIRLSET','NEXZ','KickFlip','CIIU','oftheblue']],
  ['YG',['BIGBANG','BLACKPINK','TREASURE','BABYMONSTER','WINNER']],
];
const solos=[
  ['하이브',[
    ['LEE HYUN / MIDNATT','이현','미드낫'],['ZICO','지코'],['BUMZU','범주'],['HWANG MIN HYUN','황민현'],
    ['RM','알엠','김남준'],['Jin','진','김석진'],['SUGA','슈가','Agust D'],['j-hope','제이홉'],['Jimin','지민'],['V','뷔'],['Jung Kook','정국'],
    ['JUN','준','문준휘'],['HOSHI','호시'],['WOOZI','우지'],['THE 8','디에잇','THE8'],['DINO','디노'],
  ]],
  ['SM',[
    ['KANGTA','강타'],['nævis','나이비스','naevis'],['TAEYEON','태연'],['HYOYEON','효연','HYO'],['YOONA','윤아'],
    ['KEY','키'],['MINHO','민호'],['SUHO','수호'],['CHANYEOL','찬열'],['KAI','카이'],['IRENE','아이린'],['SEULGI','슬기'],['JOY','조이'],
    ['TAEYONG','태용'],['DOYOUNG','도영'],['JAEHYUN','재현'],['YUTA','유타'],['HAECHAN','해찬'],['U-Know','유노윤호'],['MAX CHANGMIN','최강창민'],['YESUNG','예성'],['RYEOWOOK','려욱'],['ZHOUMI','조미'],
  ]],
  ['JYP',[
    ['J.Y. Park','박진영','JYP'],['YAOCHEN','야오천','姚琛'],['NAYEON','나연'],['YEJI','예지'],
    ['Young K','영케이','강영현'],['SUNGJIN','성진'],['WONPIL','원필'],['JUN. K','준케이','준케이'],['WOOYOUNG','우영','장우영'],['NICHKHUN','닉쿤'],
  ]],
  ['YG',[['EUN JIWON','은지원'],['KANG SEUNG YOON','강승윤'],['MINO','송민호','민호','마이노'],['JINU','김진우','진우'],['HOONY','이승훈','승훈'],['SEAN','션']]],
];
const xml=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
// Keep release/roster evidence with each addition; a group contract does not
// establish that every former member still has a solo-management contract.
const additions=[
  ['하이브','group','TUIDE',['튀드'],'https://hybecorp.com/en/newsroom/press/?id=33930'],
  ['하이브','group','SANTOS BRAVOS',['산토스 브라보스'],'https://santosbravos.com/about'],
  ['하이브','solo','EVAN',['에반'],'https://beliftlab.com/artist/profile/EVAN'],
  ['하이브','solo','YEONJUN',['연준','최연준'],'https://ibighit.com/ko/txt/discography/yeonjun/detail/no_labels_part_01'],
  ['하이브','solo','BEOMGYU',['범규','최범규'],'https://weverse.io/txt/notice/25881'],
  ['하이브','solo','VERNON',['버논','최한솔'],'https://www.youtube.com/watch?v=vPQasPdd6fI'],
  ['하이브','unit','BSS',['부석순'],'https://weverse.io/seventeen/notice/24502'],
  ['하이브','unit','V8',['브이에잇','버논 디에잇','VERNON THE 8'],'https://weverse.io/seventeen/notice/36512'],
  ['하이브','unit','JEONGHAN X WONWOO',['정한 원우','정한X원우','JxW'],'https://www.pledis.co.kr/artist/detail/seventeen/'],
  ['하이브','unit','HOSHI X WOOZI',['호시 우지','호시X우지','HxW'],'https://www.pledis.co.kr/artist/detail/seventeen/'],
  ['하이브','unit','S.COUPS X MINGYU',['에스쿱스 민규','에스쿱스X민규','CxM'],'https://weverse.io/seventeen/notice/30321'],
  ['하이브','unit','DK X SEUNGKWAN',['도겸 승관','도겸X승관','DxS'],'https://weverse.io/seventeen/notice/32974'],
  ['하이브','unit','JEONGHAN X JOSHUA',['정한 조슈아','정한X조슈아','JxJ'],'https://www.pledis.co.kr/artist/detail/seventeen/notice/'],
  ['SM','solo','Min Jiwoon',['민지운'],sources.SM],
  ['SM','solo','HEECHUL',['희철','김희철'],sources.SM],
  ['SM','solo','SIWON',['시원','최시원'],sources.SM],
  ['SM','solo','SEHUN',['세훈','오세훈'],sources.SM],
  ['SM','solo','KARINA',['카리나'],'https://aespa-official.jp/discography/synkparallelline/'],
  ['SM','solo','GISELLE',['지젤'],'https://aespa-official.jp/discography/synkparallelline/'],
  ['SM','solo','WINTER',['윈터'],'https://aespa-official.jp/discography/synkparallelline/'],
  ['SM','solo','NINGNING',['닝닝'],'https://aespa-official.jp/discography/synkparallelline/'],
  ['SM','group','NCT',['엔시티'],sources.SM],
  ['SM','group','dearALICE',['디어앨리스','디어 앨리스'],'https://newsroom.kakaoent.com/news/kakao-entertainment-sm-entertainment-and-us-label-gamma-form-strategic-global-alliance-to-gear-up-for-british-boy-band-dearalices-debut/'],
  ['SM','unit','NCT U',['엔시티 유'],sources.SM],
  ['SM','unit','NCT DOJAEJUNG',['엔시티 도재정','도재정'],sources.SM],
  ['SM','unit','NCT JNJM',['엔시티 제노 재민','제노 재민','제노재민'],sources.SM],
  ['SM','unit','Red Velvet – IRENE & SEULGI',['레드벨벳 아이린 슬기','아이린 슬기','아슬'],sources.SM],
  ['SM','unit','SUPER JUNIOR-K.R.Y.',['슈퍼주니어 케이알와이','슈주 KRY'],sources.SM],
  ['SM','unit','SUPER JUNIOR-L.S.S.',['슈퍼주니어 엘에스에스','슈주 LSS'],sources.SM],
  ['SM','unit','SUPER JUNIOR-83z',['슈퍼주니어 83즈','슈주 83즈','이특 희철'],'https://www.superjunior-jp.net/en/news/detail.php?id=1133094'],
  ['SM','unit','GIRLS’ GENERATION-HRS',['소녀시대 효리수','효리수','HyoRiSoo'],'https://girls-generation.jp/news/4343'],
  ['SM','unit','EXO-SC',['엑소 세찬','세훈 찬열'],sources.SM],
  ['SM','unit','GIRLS’ GENERATION-Oh!GG',['소녀시대 오지지','오지지'],sources.SM],
  ['JYP','solo','TZUYU',['쯔위'],'https://twice.jype.com/discography/oikypz9f'],
  ['JYP','solo','YUNA',['유나','신유나'],'https://itzy.jype.com/discography/g6o15aea'],
  ['JYP','solo','CHAERYEONG',['채령','이채령'],'https://itzy.jype.com/discography/wz34ew4c?AmSeq=undefined&PgIndex=undefined'],
  ['JYP','group','dodree',['도드리'],'https://en.innitent.com/artist'],
  ['JYP','group','OURBIRTHDAY',['아워버스데이'],'https://en.innitent.com/47'],
  ['JYP','group','MODYSSEY',['모디세이'],'https://world.kbs.co.kr/service/contents_view.htm?board_seq=465698&lang=v'],
  ['JYP','unit','MISAMO',['미사모'],'https://www.twicejapan.com/discography/detail/89/'],
  ['JYP','unit','3RACHA',['쓰리라차','삼라차'],'https://straykids.jype.com/discography/by25793y?AmSeq=undefined&PgIndex=undefined'],
  ['JYP','unit','DAY6 (Even of Day)',['데이식스 이븐 오브 데이','이븐오브데이','데이식스 이오데','이오데'],'https://day6.jype.com/'],
];
const entries=[];
for(const [agency,names] of groups)for(const name of names)entries.push({name,agency,type:'group',aliases:oldAliases.get(name)||[],source:sources[agency],active:true});
for(const [agency,rows] of solos)for(const [name,...aliases] of rows)entries.push({name,agency,type:'solo',aliases:[...new Set([...aliases,...(oldAliases.get(name)||[])])],source:sources[agency],active:true});
for(const [agency,type,name,aliases,source] of additions)entries.push({name,agency,type,aliases:[...new Set([...aliases,...(oldAliases.get(name)||[])])],source,active:true});
if(new Set(entries.map(e=>e.name)).size!==entries.length)throw new Error('Duplicate artist names in catalog');
const sourceOverrides={MINO:'https://www.ygfamily.com/en/artists/mino/profile',JINU:'https://www.ygfamily.com/en/artists/jinu/discography/471',HOONY:'https://ygex.jp/winner/profile/',SEAN:'https://ygfamily.com/contents/attachments/2025/08/YG%2BEntertainment%2B2025%2BSustainability%2BReport%2B%28ENG%29_1.pdf'};
for(const entry of entries)if(sourceOverrides[entry.name])entry.source=sourceOverrides[entry.name];
const catalog={verifiedAt:'2026-11-18',agencies:[{id:'하이브',name:'하이브'},{id:'SM',name:'SM'},{id:'JYP',name:'JYP'},{id:'YG',name:'YG'}],artists:entries,excludedSoloArtists:['BoA','MARK','TEN','YURI','BAEKHYUN','CHEN','XIUMIN','ONEW','TAEMIN','WENDY','YERI','JIHYO','CHAEYOUNG','JUNHO','TAECYEON','CHANSUNG'],note:'Group representation and solo management are separate. Historical artist pages do not establish current solo management. Company text tabs and artist name chips are rendered without logo or photo assets.'};
fs.writeFileSync(path.join(root,'artist-catalog.js'),'window.nanumiArtistCatalog = '+JSON.stringify(catalog,null,2)+';\n');
const seed=JSON.stringify(entries.map((e,index)=>({agency_id:{'하이브':1,SM:2,JYP:3,YG:4}[e.agency],name:e.name,korean_name:e.aliases.find(a=>/[가-힣]/.test(a))||e.name,aliases:e.aliases,type:e.type,source:e.source,sort:index})));
const sql=`begin;
alter table public.nanumi_agencies add column if not exists display_name text;
update public.nanumi_agencies set display_name=case id when 1 then '하이브' when 2 then 'SM엔터테인먼트' when 3 then 'JYP엔터테인먼트' when 4 then 'YG엔터테인먼트' else name end;
alter table public.nanumi_artists add column if not exists artist_type text default 'group';
alter table public.nanumi_artists add column if not exists source_url text;
alter table public.nanumi_artists add column if not exists verified_at date;
do $sync$
declare entry jsonb;
begin
  for entry in select value from jsonb_array_elements($catalog$${seed}$catalog$::jsonb) loop
    update public.nanumi_artists set agency_id=(entry->>'agency_id')::bigint,
      korean_name=case when korean_name is null or korean_name=english_name then entry->>'korean_name' else korean_name end,
      aliases=array(select distinct unnest(coalesce(aliases,'{}'::text[])||array(select jsonb_array_elements_text(entry->'aliases')))),
      artist_type=entry->>'type',source_url=entry->>'source',verified_at='2026-11-18',sort_order=(entry->>'sort')::int,active=true
    where english_name=entry->>'name';
    if not found then
      insert into public.nanumi_artists(agency_id,korean_name,english_name,aliases,photo_url,active,sort_order,artist_type,source_url,verified_at)
      values((entry->>'agency_id')::bigint,entry->>'korean_name',entry->>'name',array(select jsonb_array_elements_text(entry->'aliases')),'',true,(entry->>'sort')::int,entry->>'type',entry->>'source','2026-11-18');
    end if;
  end loop;
  update public.nanumi_artists set active=false where agency_id in (1,2,3,4) and english_name not in(select value->>'name' from jsonb_array_elements($catalog$${seed}$catalog$::jsonb));
end $sync$;
commit;
select a.name,count(*) from public.nanumi_artists r join public.nanumi_agencies a on a.id=r.agency_id where r.active group by a.id,a.name order by a.id;
`;
fs.writeFileSync(path.join(root,'supabase','migrations','202611180005_complete_artist_roster.sql'),sql);
console.log(JSON.stringify({total:entries.length,byAgency:Object.fromEntries(catalog.agencies.map(a=>[a.name,entries.filter(e=>e.agency===a.id).length]))}));

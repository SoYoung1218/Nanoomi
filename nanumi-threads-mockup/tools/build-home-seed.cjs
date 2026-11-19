const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const events=vm.runInNewContext(app.match(/const defaultEvents = (\[[\s\S]*?\n\]);/)[1]);
const scope={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'fans.js'),'utf8'),scope);
const places=['동문 2번 게이트 앞','KSPO DOME 정문 오른쪽','서문 1번 게이트 옆','동문 2번 게이트 앞','만남의 광장 안내판 앞','북문 계단 아래','남문 안내 부스 옆'];
const extra=['데니멀즈 투명 포토카드','DAY6 응원 스티커','데니멀즈 미니 포스터','DAY6 포토 프레임','데니멀즈 원형 배지'];
const points=[[646,484],[402,541],[276,353],[646,484],[675,258],[359,225],[507,675],[646,484],[646,484],[402,541],[276,353],[675,258],[507,675]];
const remain=[24,18,8,12,20,0,0,16,15,12,8,18,9],totals=[50,30,25,20,20,30,20,30,30,20,15,25,20];
const seed=Array.from({length:13},(_,i)=>({id:i+1,event_id:i===7?'d2':'d1',nickname:i%2?'나눔요정':'마이데이',name:scope.window.fansGoods[i]?.name||extra[i-8],photo:scope.window.fansGoods[i]?.file||'denimalz-'+(i%7+1)+'.png',place:places[i%7],remaining:remain[i],total:totals[i],x:points[i][0],y:points[i][1],paused:i===2,ended:i===6,upcoming:i===4}));
const sql=`begin;
insert into public.nanumi_events(id,artist_name,name,venue,round,date,lat,lng)
select value->>'id',value->>'artist',value->>'name',value->>'venue',value->>'round',value->>'date',(value->>'lat')::float8,(value->>'lng')::float8
from jsonb_array_elements($events$${JSON.stringify(events)}$events$::jsonb) on conflict(id) do nothing;
insert into public.nanumi_giveaways(id,event_id,nickname,name,description,place,starts_at,ends_at,total,remaining,photo,x,y,paused,ended,created_at)
select (s->>'id')::bigint,s->>'event_id',s->>'nickname',s->>'name','현장에서 한 분당 하나씩 나눠드려요. 편하게 찾아와 주세요!',s->>'place',
case when (s->>'upcoming')::boolean then (((now() at time zone 'Asia/Seoul')::date+1)::timestamp+interval '10 hours') at time zone 'Asia/Seoul' else now()-interval '30 minutes' end,
case when (s->>'upcoming')::boolean then (((now() at time zone 'Asia/Seoul')::date+1)::timestamp+interval '18 hours') at time zone 'Asia/Seoul' else (((now() at time zone 'Asia/Seoul')::date)::timestamp+interval '23 hours 59 minutes') at time zone 'Asia/Seoul' end,
(s->>'total')::int,(s->>'remaining')::int,s->>'photo',(s->>'x')::float8,(s->>'y')::float8,(s->>'paused')::boolean,(s->>'ended')::boolean,now()-(14-(s->>'id')::int)*interval '1 minute'
from jsonb_array_elements($seed$${JSON.stringify(seed)}$seed$::jsonb) as j(s) on conflict(id) do nothing;
commit;
select event_id,state,count(*) from public.nanumi_giveaway_feed group by event_id,state order by event_id,state;
`;
fs.writeFileSync(path.join(root,'supabase/migrations/202611180007_home_seed.sql'),sql);
console.log('Prepared 5 concerts and 13 existing mockup giveaways');

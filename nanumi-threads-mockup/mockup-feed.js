'use strict';
// Local preview fixtures only. Nothing in this adapter writes fixtures to Supabase.
if (location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
  window.NanumiLocalFeed = class {
    constructor(real, artists, fallbackEvents) {
      this.real=real;this.artists=artists;this.fallbackEvents=fallbackEvents;this.rows=[];
    }
    async events(){
      let original=[];
      if(this.real){try{original=await this.real.events();}catch{/* Keep local previews readable when the server is unavailable. */}}
      const events=[...(original.length?original:this.fallbackEvents.map(e=>({...e,artist_name:e.artist})))];
      const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
      this.artists.forEach(([artist],i)=>{
        if(!events.some(e=>e.artist_name===artist))events.push({id:'local-artist-'+i,artist_name:artist,name:artist+' FAN LIVE',venue:'KSPO DOME',round:'1회차',date:day+' · 18:00',lat:37.51916,lng:127.127514});
      });
      const goods=['포토카드 세트','응원 스티커','미니 키링','기념 티켓','포토 엽서','원형 배지','투명 포토카드','응원 슬로건','북마크','메모지','포토 프레임','미니 포스터'];
      const places=['동문 2번 게이트 앞','정문 오른쪽 안내판 옆','서문 1번 게이트 옆','만남의 광장','북문 계단 아래','남문 안내 부스 옆'];
      const positions=[[646,484],[402,541],[276,353],[675,258],[359,225],[507,675]];
      this.rows=events.flatMap((e,ei)=>Array.from({length:12},(_,j)=>{
        const state=['live','live','away','upcoming','ended','live'][j%6];
        const now=Date.now(),start=state==='upcoming'?now+3600000:now-3600000,end=now+7200000;
        const [x,y]=positions[j%6],name=e.artist_name+' '+goods[j],id=-(100000+ei*12+j);
        return {id,event_id:e.id,map_venue_id:e.id,artist_name:e.artist_name,owner_id:null,nickname:['클로버팬','누미친구','초록리본','선물요정'][j%4],name,description:e.artist_name+' 팬들과 함께 나누려고 준비했어요. 한 분당 하나씩 가져가 주세요. 현장에서 물품을 확인하고 받아 주세요.',place:places[j%6],starts_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString(),total:40,remaining:state==='ended'?0:8+j*2,paused:state==='away',ended:state==='ended',state,x:x+(j>=6?10:0),y:y+(j>=6?8:0),photo:this.picture(e.artist_name,goods[j],j),photo_gallery:[],outfit_photo:'',location_photo:'',created_at:new Date(now-j*60000).toISOString(),updated_at:new Date(now-30000).toISOString(),quantity_updated_at:new Date(now-30000).toISOString(),start_day:day,mock:true};
      }));
      return events;
    }
    picture(artist,goods,index){
      const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
      const colors=['#E7F2E7','#FFE8E2','#E9E5F6','#F9EECF'];
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><rect width="320" height="320" fill="'+colors[index%4]+'"/><rect x="52" y="44" width="216" height="232" rx="18" fill="#fff" stroke="#d8ded6" stroke-width="2"/><path d="M138 100c-30-28-45 10-20 24 25 15 42-24 42-24s17 39 42 24c25-14 10-52-20-24" fill="#B4D9B9"/><path d="M138 119c-30 28-45-10-20-24m42 5v52" stroke="#305c42" stroke-width="5" fill="none"/><text x="160" y="183" font-family="sans-serif" font-size="18" font-weight="700" fill="#305c42" text-anchor="middle" textLength="180" lengthAdjust="spacingAndGlyphs">'+escape(artist)+'</text><text x="160" y="218" font-family="sans-serif" font-size="17" fill="#65776b" text-anchor="middle">'+escape(goods)+'</text><text x="160" y="251" font-family="sans-serif" font-size="12" fill="#94ac97" text-anchor="middle">FOR YOU</text></svg>';
      return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    }
    matching(query){return this.rows.filter(r=>(query.event?r.event_id===query.event:query.artist?r.artist_name===query.artist:query.artistNames?query.artistNames.includes(r.artist_name):!query.eventIds||query.eventIds.includes(r.event_id))&&(!query.state||query.state==='all'||query.state===r.state)&&(!query.today||r.start_day===new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())));}
    async combined(query){
      const real=[];
      const isLocal=query.event?.startsWith('local-artist-');
      if(this.real&&!isLocal){
        try{
        for(let page=1;;page++){
          const batch=await this.real.page({...query,page,size:500});
          real.push(...batch.rows);
          if(real.length>=batch.total||!batch.rows.length)break;
        }
        }catch{/* Only the local preview adapter falls back to its bundled fixtures. */}
      }
      return [...new Map([...real,...this.matching(query)].map(r=>[r.id,r])).values()].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id);
    }
    async page(query){const rows=await this.combined(query),size=query.size||5,page=Math.max(1,Math.min(query.page||1,Math.ceil(rows.length/size)||1));return {rows:rows.slice((page-1)*size,page*size),total:rows.length,page};}
    async window(query){const rows=await this.combined(query);return {rows:rows.slice(0,query.size||10),total:rows.length};}
    async todayCount(ids){return (await this.combined({eventIds:ids,today:true})).filter(r=>r.state!=='ended'&&r.state!=='sold').length;}
    async forEvent(event){return this.combined({event});}
    async get(id){return this.rows.find(r=>r.id===id)||(this.real?this.real.get(id):null);}
    async byIds(ids){return [...this.rows.filter(r=>ids.includes(r.id)),...(this.real&&ids.some(id=>id>0)?await this.real.byIds(ids.filter(id=>id>0)):[])];}
    wishes(uid){return this.real?this.real.wishes(uid):Promise.resolve([]);}
    own(uid){return this.real?this.real.own(uid):Promise.resolve([]);}
    wish(uid,id,on){if(id<0)throw new Error('목업은 로컬에서만 찜할 수 있어요.');if(!this.real)throw new Error('로그인 서버에 연결한 뒤 다시 시도해 주세요.');return this.real.wish(uid,id,on);}
    save(row,existing){if(existing?.mock)throw new Error('목업 게시물은 수정할 수 없어요.');if(!this.real)throw new Error('로그인 서버에 연결한 뒤 다시 시도해 주세요.');return this.real.save(row,existing);}
    remove(id){if(id<0)throw new Error('목업 게시물은 삭제할 수 없어요.');if(!this.real)throw new Error('로그인 서버에 연결한 뒤 다시 시도해 주세요.');return this.real.remove(id);}
  };
}

'use strict';
// Local preview fixtures only. Nothing in this adapter writes fixtures to Supabase.
if (location.protocol==='file:'||(['localhost','127.0.0.1','[::1]'].includes(location.hostname)||/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname))) {
  window.NanumiLocalFeed = class {
    constructor(real, artists, fallbackEvents) {
      this.real=real;this.artists=artists;this.fallbackEvents=fallbackEvents;this.rows=[];
    }
    async events(){
      let original=[];
      if(this.real){try{original=await this.real.events();}catch{/* Keep local previews readable when the server is unavailable. */}}
      const events=[...(original.length?original:this.fallbackEvents.map(e=>({...e,artist_name:e.artist})))];
      // Explicitly requested preview giveaways; never saved to the server.
      const names=new Set(this.artists.map(([name])=>name));
      const shows=(window.NanumiConcertSchedule?.merge(events)||events).filter(e=>!e.archived&&names.has(e.artist||e.artist_name));
      // Artists without a confirmed concert still have artist-only sample listings.
      const covered=new Set(shows.map(e=>e.artist||e.artist_name));
      for(const [artist] of this.artists)if(!covered.has(artist))shows.push({id:null,artist,artist_name:artist,map_venue_id:events[0]?.id||'d1'});
      const now=Date.now(),hour=3600000,day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(now));
      const catalog=[['포토카드','photocard'],['띠부실 스티커','stickers'],['아크릴 키링','keychain'],['기념 티켓','ticket'],['일러스트 엽서','postcard'],['원형 배지','badge'],['투명 포토카드','transparent-card'],['응원 슬로건','slogan'],['북마크','bookmark'],['메모지','memo'],['포토 프레임','frame'],['미니 포스터','poster']];
      this.rows=shows.flatMap((e,index)=>{
        let seed=2166136261;
        for(const char of (e.artist||e.artist_name)+'|'+(e.id||''))seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
        const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
        const shuffled=[...catalog];
        for(let j=shuffled.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[shuffled[j],shuffled[k]]=[shuffled[k],shuffled[j]];}
        const goods=shuffled.slice(0,8);
        return goods.map(([name,photo],i)=>{
        const state=['live','away','upcoming','ended'][i%4],ended=state==='ended';
        // Stable scattered sample coordinates with uneven density and no ring or path.
        // Only local fixtures use these offsets; real registered positions stay unchanged.
        const patches=[[-340,-235,210,155],[95,-320,180,110],[310,-80,160,230],[-100,60,245,185],[-295,285,135,115],[180,270,230,160]];
        const [cx,cy,sx,sy]=patches[Math.floor(random()*patches.length)];
        const x=500+cx+(random()+random()+random()-1.5)*sx;
        const y=450+cy+(random()+random()+random()-1.5)*sy;
        const places=['정문 앞 벤치','동문 안내판 옆','남쪽 산책로','서문 앞 쉼터','북쪽 광장','매표소 옆 벤치','입구 오른쪽 공터','공연장 뒤편 쉼터'];
        return {id:-(index*goods.length+i+1),mock:true,event_id:e.id,map_venue_id:e.map_venue_id||e.id,artist_name:e.artist||e.artist_name,
          owner_id:'mock-giveaway',nickname:'나눔하는 팬',name:name+' 나눔',description:'준비한 굿즈를 함께 나눠요. 한 분당 한 개씩 가져가 주세요.',
          place:places[i],starts_at:new Date(now+(state==='upcoming'?hour:-hour)).toISOString(),ends_at:new Date(now+(ended?-60000:8*hour)).toISOString(),start_day:day,
          remaining:ended?0:15-i,total:20,photo:'mock-goods/'+photo+'.png',photo_gallery:[],x,y,
          paused:state==='away',ended,state,source:'mock',created_at:new Date(now-i*1000).toISOString(),updated_at:new Date(now).toISOString()};
      });});
      return events;
    }
    picture(artist,goods,index){
      const photos=['photocard','stickers','keychain','ticket','postcard','badge','transparent-card','slogan','bookmark','memo','frame','poster'];
      return 'mock-goods/'+photos[index%photos.length]+'.png';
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
    async mapAll(){return this.combined({});}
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

'use strict';
// Local preview fixtures only. Nothing in this adapter writes fixtures to Supabase.
if (location.protocol==='file:'||['localhost','127.0.0.1','[::1]','172.20.10.2'].includes(location.hostname)) {
  window.NanumiLocalFeed = class {
    constructor(real, artists, fallbackEvents) {
      this.real=real;this.artists=artists;this.fallbackEvents=fallbackEvents;this.rows=[];
    }
    async events(){
      let original=[];
      if(this.real){try{original=await this.real.events();}catch{/* Keep local previews readable when the server is unavailable. */}}
      const events=[...(original.length?original:this.fallbackEvents.map(e=>({...e,artist_name:e.artist})))];
      const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
      const venues=[
        {venue:'잠실실내체육관',lat:37.5146,lng:127.0732},
        {venue:'KSPO DOME',lat:37.51916,lng:127.127514},
        {venue:'고척스카이돔',lat:37.4982,lng:126.8671},
        {venue:'블루스퀘어',lat:37.54087,lng:127.00249},
        {venue:'킨텍스',lat:37.6687,lng:126.7457},
        {venue:'인스파이어 아레나',lat:37.466692,lng:126.390678},
        {venue:'부산 벡스코',lat:35.1691,lng:129.1363},
        {venue:'부산 사직실내체육관',lat:35.19234,lng:129.06071},
        {venue:'대구 엑스코',lat:35.90713,lng:128.61306},
        {venue:'광주 김대중컨벤션센터',lat:35.146777,lng:126.840481},
        {venue:'대전 월드컵경기장',lat:36.365147,lng:127.325004},
      ];
      this.artists.forEach(([artist],i)=>{
        if(!events.some(e=>e.artist_name===artist))events.push({id:'local-artist-'+i,artist_name:artist,name:artist+' FAN LIVE',...venues[i%venues.length],round:'1회차',date:day+' · 18:00',mock:true});
      });
      const goods=['포토카드 세트','응원 스티커','미니 키링','기념 티켓','포토 엽서','원형 배지','투명 포토카드','응원 슬로건','북마크','메모지','포토 프레임','미니 포스터'];
      const places=['입구 주변','건물 앞 만남 장소','공연장 주변','입구 옆 안내 공간','공연장 앞','안내 부스 주변'];
      // Preview offsets are metres from each venue, kept close to the building
      // instead of scattering the same 200m pattern across coastlines and lakes.
      const nearBuilding=[[485,470],[520,475],[545,460],[540,425],[505,415],[475,430]];
      const venuePositions={
        'KSPO DOME':[[545,470],[565,505],[535,525],[495,530],[470,500],[560,440]],
        '인스파이어 아레나':[[490,480],[525,485],[550,465],[540,430],[505,420],[480,450]],
      };
      this.rows=events.flatMap((e,ei)=>Array.from({length:12},(_,j)=>{
        const state=['live','live','away','upcoming','ended','live'][j%6];
        const now=Date.now(),start=state==='upcoming'?now+3600000:now-3600000,end=now+7200000;
        // Preview posts have their own geographic locations, never a display grid.
        // Different artists at the same venue also use different points.
        const seed=ei*12+j+1,angle=seed*2.399963229728653;
        const reach=e.venue==='인스파이어 아레나'?65:260;
        const distance=35+((seed*73)%reach);
        const [baseX,baseY]=(venuePositions[e.venue]||nearBuilding)[j%6];
        const x=baseX+Math.cos(angle)*distance,y=baseY+Math.sin(angle)*distance;
        const name=e.artist_name+' '+goods[j],id=-(100000+ei*12+j);
        return {id,event_id:e.id,map_venue_id:e.id,artist_name:e.artist_name,owner_id:null,nickname:['클로버팬','누미친구','초록리본','선물요정'][j%4],name,description:e.artist_name+' 팬들과 함께 나누려고 준비했어요. 한 분당 하나씩 가져가 주세요. 현장에서 물품을 확인하고 받아 주세요.',place:e.venue+' · '+places[j%6],starts_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString(),total:40,remaining:state==='ended'?0:8+j*2,paused:state==='away',ended:state==='ended',state,x:x+(j>=6?10:0),y:y+(j>=6?8:0),photo:this.picture(e.artist_name,goods[j],j),photo_gallery:[],outfit_photo:'',location_photo:'',created_at:new Date(now-j*60000).toISOString(),updated_at:new Date(now-30000).toISOString(),quantity_updated_at:new Date(now-30000).toISOString(),start_day:day,mock:true};
      }));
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

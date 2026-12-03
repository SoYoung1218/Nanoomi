'use strict';
// Authenticated writes use the current Supabase session; no privileged key is used.
window.NanumiFeed = class {
  constructor(client){this.client=client;}
  async page({event,eventIds,artist,artistNames,state='all',today=false,page=1,size=5}){
    let query=this.client.from('nanumi_giveaway_feed').select('*',{count:'exact'})
      .order('created_at',{ascending:false}).order('id',{ascending:false}).range((page-1)*size,page*size-1);
    if(event)query=query.eq('event_id',event);else if(artist)query=query.eq('artist_name',artist);else if(artistNames)query=query.in('artist_name',artistNames);else if(eventIds)query=query.in('event_id',eventIds);
    if(state==='ended')query=query.in('state',['sold','ended']);else if(state!=='all')query=query.eq('state',state);
    if(today)query=query.eq('start_day',new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date()));
    const {data,count,error}=await query;if(error)throw error;
    const total=count||0,last=Math.max(1,Math.ceil(total/size));
    if(page>last)return this.page({event,eventIds,artist,artistNames,state,today,page:last,size});
    return {rows:data,total,page};
  }
  async list({event,eventIds,state='all',today=false,cursor=null}){
    let query=this.client.from('nanumi_giveaway_feed').select('*',{count:'exact'})
      .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(10);
    if(event)query=query.eq('event_id',event);
    else if(eventIds)query=query.in('event_id',eventIds);
    if(state==='ended')query=query.in('state',['sold','ended']);else if(state!=='all')query=query.eq('state',state);
    if(today)query=query.eq('start_day',new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date()));
    if(cursor)query=query.or('created_at.lt.'+cursor.created_at+',and(created_at.eq.'+cursor.created_at+',id.lt.'+cursor.id+')');
    const {data,count,error}=await query;if(error)throw error;return {rows:data,total:count||0};
  }
  async window({event,eventIds,artist,artistNames,state='all',today=false,size=10}){
    const rows=[];let total=0;
    for(let offset=0;offset<size;offset+=500){
      let query=this.client.from('nanumi_giveaway_feed').select('*',{count:'exact'})
        .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,Math.min(size,offset+500)-1);
      if(event)query=query.eq('event_id',event);else if(eventIds)query=query.in('event_id',eventIds);
      if(state==='ended')query=query.in('state',['sold','ended']);else if(state!=='all')query=query.eq('state',state);
      if(today)query=query.eq('start_day',new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date()));
      const {data,count,error}=await query;if(error)throw error;
      total=count||0;rows.push(...data);if(data.length<500||rows.length>=total)break;
    }
    return {rows:[...new Map(rows.map(row=>[row.id,row])).values()],total};
  }
  async events(){const {data,error}=await this.client.from('nanumi_events').select('*').order('id');if(error)throw error;return data;}
  async todayCount(eventIds){
    if(!eventIds.length)return 0;
    const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
    const {count,error}=await this.client.from('nanumi_giveaway_feed').select('id',{count:'exact',head:true}).in('event_id',eventIds).eq('start_day',day).in('state',['live','away','upcoming']);
    if(error)throw error;return count||0;
  }
  async get(id){const {data,error}=await this.client.from('nanumi_giveaway_feed').select('*').eq('id',id).maybeSingle();if(error)throw error;return data;}
  async mapAll(){
    const rows=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await this.client.from('nanumi_giveaway_feed').select('*')
        .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+499);
      if(error)throw error;rows.push(...data);if(data.length<500)return rows;
    }
  }
  async forEvent(event){
    const rows=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await this.client.from('nanumi_giveaway_feed').select('*').or('event_id.eq.'+event+',and(event_id.is.null,map_venue_id.eq.'+event+')')
        .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+499);
      if(error)throw error;rows.push(...data);if(data.length<500)return rows;
    }
  }
  async own(uid){
    const rows=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await this.client.from('nanumi_giveaway_feed').select('*').eq('owner_id',uid).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+499);
      if(error)throw error;rows.push(...data);if(data.length<500)return rows;
    }
  }
  async wishes(uid){const {data,error}=await this.client.from('nanumi_wishes').select('giveaway_id').eq('user_id',uid);if(error)throw error;return data.map(row=>row.giveaway_id);}
  async byIds(ids){
    const unique=[...new Set(ids)],rows=[];
    for(let offset=0;offset<unique.length;offset+=500){
      const {data,error}=await this.client.from('nanumi_giveaway_feed').select('*').in('id',unique.slice(offset,offset+500));
      if(error)throw error;rows.push(...data);
    }
    return rows;
  }
  async wish(uid,id,on){
    const result=on?await this.client.from('nanumi_wishes').upsert({user_id:uid,giveaway_id:id},{onConflict:'user_id,giveaway_id'}):await this.client.from('nanumi_wishes').delete().eq('user_id',uid).eq('giveaway_id',id);
    if(result.error)throw result.error;
  }
  async save(row,existing){
    let query=existing?this.client.from('nanumi_giveaways').update(row).eq('id',existing.id).eq('updated_at',existing.updatedAt):this.client.from('nanumi_giveaways').insert(row);
    const {data,error}=await query.select('*').maybeSingle();
    if(error)throw error;if(!data)throw new Error('다른 곳에서 먼저 수정했어요. 새로고침 후 다시 시도해주세요.');return data;
  }
  async remove(id){const {data,error}=await this.client.from('nanumi_giveaways').delete().eq('id',id).select('id');if(error)throw error;if(!data.length)throw new Error('작성자만 삭제할 수 있어요.');}
};

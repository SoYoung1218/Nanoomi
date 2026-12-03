'use strict';
window.NanumiRequests = class {
  constructor(client){this.client=client;}
  async list(uid){
    const rows=[];
    for(let offset=0;;offset+=200){
      const {data,error}=await this.client.from('nanumi_requests').select('*').eq('owner_id',uid).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+199);
      if(error)throw error;rows.push(...data);if(data.length<200)return rows;
    }
  }
  async create(draft){
    const {data,error}=await this.client.from('nanumi_requests').insert({type:draft.type,title:draft.title.trim(),body:draft.body.trim(),link:draft.link||''}).select('*').single();
    if(error)throw error;return data;
  }
};

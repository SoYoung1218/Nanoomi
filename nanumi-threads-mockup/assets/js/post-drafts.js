'use strict';
// Account-scoped local drafts. Photos and coordinates stay in IndexedDB.
window.NanumiPostDrafts=(()=>{
  const limit=5;
  function open(){return new Promise((resolve,reject)=>{
    const request=indexedDB.open('nanumi-post-drafts',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });}
  function key(owner,id){if(!owner)throw Error('로그인 후 임시저장할 수 있어요.');return JSON.stringify([owner,id||'new']);}
  async function transaction(owner,mode,action){
    key(owner);const db=await open();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts',mode);let result;
      action(tx.objectStore('drafts'),value=>{result=value;});
      tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('임시저장을 완료하지 못했어요.'));
    });}finally{db.close();}
  }
  function scan(store,owner,done){
    const rows=[],request=store.openCursor();
    request.onsuccess=()=>{const cursor=request.result;if(!cursor){done(rows.sort((a,b)=>b.savedAt-a.savedAt));return;}
      let parts;try{parts=JSON.parse(cursor.key);}catch{}
      if(parts?.[0]===owner&&cursor.value?.draft)rows.push({...cursor.value,key:parts[1]});cursor.continue();
    };
  }
  return {
    limit,
    list:owner=>transaction(owner,'readonly',(store,done)=>scan(store,owner,done)),
    save:(owner,draft)=>transaction(owner,'readwrite',(store,done)=>{
      const id='draft-'+window.nanumiRandomId();
      scan(store,owner,rows=>{
        const savedAt=Math.max(Date.now(),...rows.map(row=>row.savedAt+1));
        const saved={draft:{...draft,_draftKey:id},savedAt};store.put(saved,key(owner,id));
        const others=rows.filter(row=>row.key!==id);others.slice(limit-1).forEach(row=>store.delete(key(owner,row.key)));
        done({...saved,key:id});
      });
    }),
    load:(owner,id)=>transaction(owner,'readonly',(store,done)=>{
      if(!id){scan(store,owner,rows=>done(rows[0]));return;}
      const request=store.get(key(owner,id));request.onsuccess=()=>done(request.result?{...request.result,key:id}:undefined);
    }),
    remove:(owner,id)=>transaction(owner,'readwrite',(store,done)=>{store.delete(key(owner,id));done();})
  };
})();

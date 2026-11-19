'use strict';
// Keep unsubmitted images and coordinates on this device, scoped to the account.
window.NanumiPostDrafts=(()=>{
  function open(){return new Promise((resolve,reject)=>{
    const request=indexedDB.open('nanumi-post-drafts',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });}
  const key=(owner,id)=>{if(!owner)throw Error('로그인 후 임시저장할 수 있어요.');return JSON.stringify([owner,id||'new']);};
  async function run(owner,id,mode,action){
    const draftKey=key(owner,id),db=await open();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts',mode),request=action(tx.objectStore('drafts'),draftKey);
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error||Error('임시저장을 완료하지 못했어요.'));
    });}finally{db.close();}
  }
  return {
    save:(owner,draft)=>run(owner,draft.id,'readwrite',(store,key)=>store.put({draft,savedAt:Date.now()},key)),
    load:(owner,id)=>run(owner,id,'readonly',(store,key)=>store.get(key)),
    remove:(owner,id)=>run(owner,id,'readwrite',(store,key)=>store.delete(key))
  };
})();

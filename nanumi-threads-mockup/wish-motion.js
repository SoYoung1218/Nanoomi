'use strict';
// Presentation state is per giveaway; no authentication or data writes live here.
window.NanumiWishMotion=class {
  constructor({now=()=>Date.now(),reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches,onEnd=()=>{}}={}){
    this.now=now;this.reduced=reduced;this.onEnd=onEnd;this.items=new Map();
  }
  start(id,on,{balloon=false}={}){
    const old=this.items.get(id);if(old){clearTimeout(old.timer);old.resolve();}
    const state={on,started:this.now(),reduced:this.reduced()};
    state.duration=state.reduced?120:on?(balloon?1600:800):400;
    state.finished=new Promise(resolve=>{state.resolve=resolve;});
    this.items.set(id,state);
    state.timer=setTimeout(()=>{
      if(this.items.get(id)!==state)return;
      this.items.delete(id);this.onEnd(id);state.resolve();
    },state.duration);
  }
  state(id){return this.items.get(id)||null;}
  cancel(id){const state=this.items.get(id);if(!state)return;clearTimeout(state.timer);this.items.delete(id);state.resolve();this.onEnd(id);}
  locked(id){return this.items.has(id);}
  finished(id){return this.items.get(id)?.finished||Promise.resolve();}
  attributes(id){
    const state=this.state(id);if(!state)return {className:'',style:''};
    const elapsed=Math.min(state.duration,this.now()-state.started);
    return {className:' wish-'+(state.on?'add':'remove')+(state.reduced?' wish-reduced':''),style:' style="--wish-elapsed:-'+elapsed+'ms"'};
  }
  particles(id,insideCard=false){
    const state=this.state(id);if(!state||state.reduced)return '';
    const across=insideCard&&state.on;
    const offsets=state.on?(across?[[-12,-12],[-22,6],[-34,23],[-48,40],[-60,59],[-28,-5],[-42,32],[-54,53],[-64,14],[-16,70]]:[[-9,-16],[-25,-10],[-42,3],[-37,25],[-18,38],[-3,24],[-46,32],[-32,-18],[-10,43],[-49,15]]):[[-8,15],[-20,27],[-3,34],[-30,12],[7,22]];
    const heart='<path d="M6 10.5C4.5 9.3 1 6.8 1 3.8a2.7 2.7 0 0 1 5-1.5 2.7 2.7 0 0 1 5 1.5c0 3-3.5 5.5-5 6.7Z"/>';
    const star='<path d="m6 0 1.7 4.3L12 6l-4.3 1.7L6 12 4.3 7.7 0 6l4.3-1.7Z"/>';
    return '<span class="wish-particles'+(across?' wish-card-particles':'')+'"'+this.attributes(id).style+' aria-hidden="true">'+offsets.map(([x,y],i)=>'<span class="wish-particle'+(!state.on?' wish-spark':'')+'" style="--dx:'+x+(across?'cqw':'px')+';--dy:'+y+'px;--turn:'+(i%2?18+i:-16-i)+'deg;--particle-color:'+(state.on?(i%2?'#D6C2EE':'#F4B8CD'):(i%2?'#CBB5E7':'#E995B2'))+'"><svg viewBox="0 0 12 12">'+(!state.on?star:heart)+'</svg></span>').join('')+'</span>';
  }
};

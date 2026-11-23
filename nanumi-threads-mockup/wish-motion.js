'use strict';
// Presentation state is per giveaway; no authentication or data writes live here.
window.NanumiWishMotion=class {
  constructor({now=()=>Date.now(),reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches,onEnd=()=>{}}={}){
    this.now=now;this.reduced=reduced;this.onEnd=onEnd;this.items=new Map();
  }
  start(id,on){
    const old=this.items.get(id);if(old){clearTimeout(old.timer);old.resolve();}
    const state={on,started:this.now(),reduced:this.reduced()};
    state.duration=state.reduced?120:on?420:300;
    state.finished=new Promise(resolve=>{state.resolve=resolve;});
    this.items.set(id,state);
    state.timer=setTimeout(()=>{
      if(this.items.get(id)!==state)return;
      this.items.delete(id);this.onEnd(id);state.resolve();
    },state.duration);
  }
  state(id){return this.items.get(id)||null;}
  locked(id){return this.items.has(id);}
  finished(id){return this.items.get(id)?.finished||Promise.resolve();}
  attributes(id){
    const state=this.state(id);if(!state)return {className:'',style:''};
    const elapsed=Math.min(state.duration,this.now()-state.started);
    return {className:' wish-'+(state.on?'add':'remove')+(state.reduced?' wish-reduced':''),style:' style="--wish-elapsed:-'+elapsed+'ms"'};
  }
  particles(id,insideCard=false){
    const state=this.state(id);if(!state||state.reduced)return '';
    const rising=insideCard&&state.on;
    const offsets=state.on?(rising?[[-10,-62],[8,-88],[-6,-70],[12,-92],[-8,-76],[-4,-58],[5,-68]]:[[-9,-16],[-25,-10],[-42,3],[-37,25],[-18,38],[-3,24],[-46,32]]):[[-8,15],[-20,27],[-3,34]];
    const origins=[42,54,66,79,90,70,88];
    const heart='<path d="M6 10.5C4.5 9.3 1 6.8 1 3.8a2.7 2.7 0 0 1 5-1.5 2.7 2.7 0 0 1 5 1.5c0 3-3.5 5.5-5 6.7Z"/>';
    const star='<path d="m6 0 1.7 4.3L12 6l-4.3 1.7L6 12 4.3 7.7 0 6l4.3-1.7Z"/>';
    return '<span class="wish-particles'+(rising?' wish-card-particles':'')+'"'+this.attributes(id).style+' aria-hidden="true">'+offsets.map(([x,y],i)=>'<span class="wish-particle'+(!state.on||i===6?' wish-spark':'')+'" style="--x:'+origins[i]+'%;--dx:'+x+'px;--dy:'+y+'px;--turn:'+(i%2?18:-16)+'deg"><svg viewBox="0 0 12 12">'+(!state.on||i===6?star:heart)+'</svg></span>').join('')+'</span>';
  }
};

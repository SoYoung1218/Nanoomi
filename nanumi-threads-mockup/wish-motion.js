'use strict';
// Presentation state is per giveaway; no authentication or data writes live here.
window.NanumiWishMotion=class {
  constructor({now=()=>Date.now(),reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches,onEnd=()=>{}}={}){
    this.now=now;this.reduced=reduced;this.onEnd=onEnd;this.items=new Map();this.overlays=new Map();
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
  clearOverlay(id){const item=this.overlays.get(id);if(!item)return;clearTimeout(item.timer);item.node.remove();this.overlays.delete(id);}
  winterRemove(){this.clearOverlay('winter-detail-hearts');}
  winterHearts(){
    const id='winter-detail-hearts';this.clearOverlay(id);if(this.reduced())return;
    const app=document.querySelector('#app'),bounds=app.getBoundingClientRect();
    const layer=document.createElement('div');layer.className='winter-detail-heart-overlay';layer.setAttribute('aria-hidden','true');
    Object.assign(layer.style,{position:'fixed',left:bounds.left+'px',top:Math.max(0,bounds.top)+'px',width:bounds.width+'px',bottom:'0',overflow:'hidden',pointerEvents:'none',zIndex:'1000'});document.body.append(layer);
    for(let i=0;i<44;i++){
      const heart=document.createElement('span');
      heart.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" stroke="#01422B" stroke-opacity=".45" stroke-width=".6"><path d="M12 21C8 18 2 13 2 7.5a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3C22 13 16 18 12 21Z"/></svg>';
      Object.assign(heart.style,{position:'absolute',left:(5+(i*37)%91)+'%',top:(-60-Math.floor(i/11)*38)+'px',width:(38+i%3*6)+'px',height:(38+i%3*6)+'px',color:['#A3161A','#A3161A','#FBFBF9','#C4D2CC'][i%4],opacity:'0'});layer.append(heart);
      const startY=-60-Math.floor(i/11)*38,floor=layer.getBoundingClientRect().height-100;
      const frames=Array.from({length:81},(_,j)=>{const t=j/80;
        const bounce=Math.max(0,(t-.60)/.40);
        const y=t<.60?startY+(floor-startY)*Math.pow(t/.60,2):floor-Math.abs(Math.sin(bounce*Math.PI*3))*(1-bounce)*(70+(i*73%181));
        return {transform:'translate('+Math.sin(t*Math.PI*2+i)*18+'px,'+(y-startY)+'px) rotate('+Math.sin(t*Math.PI*3+i)*10+'deg)',opacity:t<.08?t/.08*.8:t>.60?(1-t)/.40*.8:.8,offset:t};});
      heart.animate(frames,{duration:2700,delay:(i%8)*45,easing:'linear',fill:'both'});
    }
    const timer=setTimeout(()=>this.clearOverlay(id),3100);this.overlays.set(id,{node:layer,timer});
  }
  springRain(){
    const id='spring-detail-rain';this.clearOverlay(id);if(this.reduced())return;
    const layer=document.createElement('div');layer.className='spring-wish-overlay spring-detail-rain';layer.setAttribute('aria-hidden','true');
    Object.assign(layer.style,{position:'fixed',top:'0',bottom:'0',left:'50%',width:'min(100vw, var(--app-width, 480px))',transform:'translateX(-50%)',overflow:'hidden',pointerEvents:'none',zIndex:'1000'});document.body.append(layer);
    for(let i=0;i<36;i++){
      const blossom=document.createElement('img');blossom.src='concert-spring-blossom.svg';blossom.alt='';
      const size=14+(i*7)%17,drift=(i%2?-1:1)*(20+(i*13)%75);
      Object.assign(blossom.style,{position:'absolute',left:((i*37+3)%100)+'%',top:'-36px',width:size+'px',height:size+'px',opacity:'0',pointerEvents:'none'});
      layer.append(blossom);
      blossom.animate([{transform:'translate3d(0,-3vh,0) rotate(-15deg)',opacity:0},{transform:'translate3d('+drift*.3+'px,20vh,0) rotate(30deg)',opacity:.65,offset:.25},{transform:'translate3d('+drift+'px,105vh,0) rotate('+(i%2?-160:160)+'deg)',opacity:0}],{duration:1450+(i%4)*140,delay:(i%8)*35,easing:'linear',fill:'both'});
    }
    const timer=setTimeout(()=>this.clearOverlay(id),2300);this.overlays.set(id,{node:layer,timer});
  }
  springOverlay(id,anchor){
    this.clearOverlay(id);if(!anchor||this.reduced())return;
    const bounds=anchor.getBoundingClientRect(),layer=document.createElement('div');
    layer.className='spring-wish-overlay';layer.setAttribute('aria-hidden','true');
    Object.assign(layer.style,{position:'fixed',inset:'0',pointerEvents:'none',overflow:'hidden',zIndex:'1000'});
    document.body.append(layer);
    for(let i=0;i<10;i++){
      const blossom=document.createElement('img');blossom.src='concert-spring-blossom.svg';blossom.alt='';
      const size=17+(i*7)%13,x=bounds.left+bounds.width/2,y=bounds.top+bounds.height/2;
      Object.assign(blossom.style,{position:'absolute',left:x+'px',top:y+'px',width:size+'px',height:size+'px',pointerEvents:'none',opacity:'0'});
      layer.append(blossom);
      const drift=(i%2?-1:1)*(30+(i*23)%145),rise=45+(i*19)%90,fall=45+(i*17)%100;
      blossom.animate([{transform:'translate(-50%,-50%) scale(.5) rotate(0deg)',opacity:0},
        {transform:'translate(calc(-50% + '+drift*.55+'px),calc(-50% - '+rise+'px)) scale(1) rotate('+(i%2?-30:30)+'deg)',opacity:.9,offset:.32},
        {transform:'translate(calc(-50% + '+drift+'px),calc(-50% + '+fall+'px)) scale(.8) rotate('+(i%2?-110:110)+'deg)',opacity:0}],
        {duration:1050+(i%3)*100,delay:i*22,easing:'cubic-bezier(.2,.6,.4,1)',fill:'both'});
    }
    const timer=setTimeout(()=>this.clearOverlay(id),1500);this.overlays.set(id,{node:layer,timer});
  }
  state(id){return this.items.get(id)||null;}
  cancel(id){this.clearOverlay(id);const state=this.items.get(id);if(!state)return;clearTimeout(state.timer);this.items.delete(id);state.resolve();this.onEnd(id);}
  locked(id){return this.items.has(id);}
  finished(id){return this.items.get(id)?.finished||Promise.resolve();}
  attributes(id){
    const state=this.state(id);if(!state)return {className:'',style:''};
    const elapsed=Math.min(state.duration,this.now()-state.started);
    return {className:' wish-'+(state.on?'add':'remove')+(state.reduced?' wish-reduced':''),style:' style="--wish-elapsed:-'+elapsed+'ms"'};
  }
  particles(id,insideCard=false,seasonOverride=null){
    const state=this.state(id);if(!state||state.reduced)return '';
    const across=insideCard&&state.on;
    let offsets=state.on?(across?[[-12,-12],[-22,6],[-34,23],[-48,40],[-60,59],[-28,-5],[-42,32],[-54,53],[-64,14],[-16,70]]:[[-9,-16],[-25,-10],[-42,3],[-37,25],[-18,38],[-3,24],[-46,32],[-32,-18],[-10,43],[-49,15]]):[[-8,15],[-20,27],[-3,34],[-30,12],[7,22]];
    const heart='<path d="M6 10.5C4.5 9.3 1 6.8 1 3.8a2.7 2.7 0 0 1 5-1.5 2.7 2.7 0 0 1 5 1.5c0 3-3.5 5.5-5 6.7Z"/>';
    const star='<path d="m6 0 1.7 4.3L12 6l-4.3 1.7L6 12 4.3 7.7 0 6l4.3-1.7Z"/>';
    const season=seasonOverride||document.documentElement.dataset.season||'winter';

    const seasonalShapes={spring:'<g transform="translate(6 6)">'+"<ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(0)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(72)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(144)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(216)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(288)\"/>"+'</g>',summer:'<path d="M6 0C5 3 1 6 1 8a5 5 0 0 0 10 0C11 6 7 3 6 0Z"/>',autumn:'<path d="M2 10C-1 2 5 0 11 1c1 7-1 11-9 9Z"/>'};
    if(seasonalShapes[season]&&!(season==='spring'&&across))offsets=offsets.slice(0,season==='spring'?3:season==='summer'?2:1);
    const particleShape=seasonalShapes[season]||(!state.on?star:heart);
    return '<span class="wish-particles'+(across?' wish-card-particles':'')+'"'+this.attributes(id).style+' aria-hidden="true">'+offsets.map(([x,y],i)=>'<span class="wish-particle'+(!state.on?' wish-spark':'')+'" style="--dx:'+x+(across?'cqw':'px')+';--dy:'+y+'px;--turn:'+(i%2?18+i:-16-i)+'deg;--particle-color:'+(state.on?(i%2?'#D6C2EE':'#F4B8CD'):(i%2?'#CBB5E7':'#E995B2'))+'"><svg viewBox="0 0 12 12">'+particleShape+'</svg></span>').join('')+'</span>';
  }
};

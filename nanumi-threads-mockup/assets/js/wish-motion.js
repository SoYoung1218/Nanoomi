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
    Object.assign(layer.style,{position:'fixed',left:bounds.left+'px',top:Math.max(0,bounds.top)+'px',width:bounds.width+'px',bottom:'0',overflow:'hidden',pointerEvents:'none',contain:'layout paint style',zIndex:'1000'});document.body.append(layer);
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
  autumnMapLeaves(){
    const id='spring-detail-rain';this.clearOverlay(id);if(this.reduced())return;
    const app=document.querySelector('#app'),bounds=app.getBoundingClientRect();
    const height=Math.min(bounds.height,innerHeight),layer=document.createElement('div');
    layer.className='autumn-random-leaf-overlay';layer.setAttribute('aria-hidden','true');
    Object.assign(layer.style,{position:'fixed',left:bounds.left+'px',top:Math.max(0,bounds.top)+'px',width:bounds.width+'px',height:height+'px',overflow:'hidden',pointerEvents:'none',contain:'layout paint style',zIndex:'1000'});document.body.append(layer);
    const shapes=['<path d="m12 2 2 5 4-2-1 5 5-1-3 5 1 3-7 1-1 4-1-4-7-1 1-3-3-5 5 1-1-5 4 2Z"/>','<path d="M5 19C0 8 8 2 20 3c1 12-4 19-15 16Z"/><path d="m5 20 10-11" fill="none" stroke="#8B603E" stroke-width="1"/>'];
    const nav=app.querySelector('.nav')?.getBoundingClientRect();
    const floor=Math.max(0,Math.min(height,(nav?nav.top:innerHeight)-Math.max(0,bounds.top)));
    let finish=0;
    for(let i=0;i<32;i++){
      const leaf=document.createElement('span'),size=20+Math.random()*17;
      const color=['#E4B58F','#D5AE94','#E8CD97','#DDB6A0'][Math.floor(Math.random()*4)];
      leaf.innerHTML='<svg viewBox="0 0 24 24" fill="'+color+'" width="100%" height="100%">'+shapes[Math.floor(Math.random()*shapes.length)]+'</svg>';
      const delay=Math.random()*1100,duration=3000+Math.random()*1700,phase=Math.random()*Math.PI*2,sway=12+Math.random()*30,drift=Math.random()*100-50,turn=Math.random()*160-80;
      Object.assign(leaf.style,{position:'absolute',left:(3+Math.random()*94)+'%',top:(-size-6)+'px',width:size+'px',height:size+'px',opacity:'0',pointerEvents:'none'});layer.append(leaf);
      const settles=i%3===0,landingY=floor+6-(i%4)*4;
      const frames=Array.from({length:25},(_,j)=>{const t=j/24;return {offset:t,transform:'translate3d('+(drift*t+(Math.sin(phase+t*Math.PI*3)-Math.sin(phase))*sway)+'px,'+((settles?landingY:height+size*2)*t)+'px,0) rotate('+(turn+t*150)+'deg)',opacity:t<.12?t/.12*.78:(!settles&&t>.82)?(1-t)/.18*.78:.78};});
      const fall=leaf.animate(frames,{duration,delay,easing:'linear',fill:'both'});
      fall.onfinish=()=>{
        if(!settles){leaf.remove();return;}
        const fade=leaf.animate([{opacity:.78},{opacity:0}],{delay:1000,duration:700,easing:'ease-out',fill:'forwards'});
        fade.onfinish=()=>leaf.remove();
      };
      finish=Math.max(finish,delay+duration+(settles?1700:0));
    }
    const timer=setTimeout(()=>this.clearOverlay(id),finish+80);this.overlays.set(id,{node:layer,timer});
  }
  springRain(){this.seasonRain('spring');}
  seasonRain(season='spring'){
    const id='spring-detail-rain';this.clearOverlay(id);if(this.reduced())return;
    const layer=document.createElement('div');layer.className='spring-wish-overlay spring-detail-rain';layer.setAttribute('aria-hidden','true');
    const bounds=document.querySelector('#app').getBoundingClientRect();
    Object.assign(layer.style,{position:'fixed',top:Math.max(0,bounds.top)+'px',height:Math.min(bounds.height,innerHeight)+'px',left:bounds.left+'px',width:bounds.width+'px',overflow:'hidden',pointerEvents:'none',contain:'layout paint style',zIndex:'1000'});document.body.append(layer);
    const height=Math.min(bounds.height,innerHeight), summer=season==='summer', autumn=season==='autumn', winter=season==='winter';

    if(summer){
      const bubbleFill=summer?'#D9EDF1':'#F4DFE5',bubbleEdge=summer?'#70B6C9':'#C67F98',bubbleInner=summer?'#FBFDFC':'#FFFAFC';
      let delay=0,index=0,finish=0;
      while(delay<2000&&index<40){
        const bubble=document.createElement('span');
        const size=15+Math.pow(Math.random(),1.3)*20;
        const side=index%2,central=index%7===6;
        const x=index%3===0?8+Math.random()*84:side?72+Math.random()*24:4+Math.random()*24;
        const duration=2500+Math.random()*600, sway=6+Math.random()*9;
        bubble.innerHTML='<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="9.5" fill="'+bubbleFill+'" fill-opacity=".4" stroke="'+bubbleEdge+'" stroke-width="1.5"/><circle cx="12" cy="12" r="7.7" fill="'+bubbleInner+'" fill-opacity=".2"/><path d="M5.5 10A7 7 0 0 1 10 5.5" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/><path d="M14 19a7 7 0 0 0 5-5" fill="none" stroke="'+bubbleEdge+'" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/><circle cx="7" cy="7.5" r="1.3" fill="#FFFFFF"/></svg>';
        Object.assign(bubble.style,{position:'absolute',left:x+'%',top:(height*(.35+Math.random()*.65)+12)+'px',width:size+'px',height:size+'px',opacity:'0',pointerEvents:'none'});layer.append(bubble);
        const phase=Math.random()*Math.PI*2;
        const frames=Array.from({length:33},(_,j)=>{const t=j/32;return {offset:t,transform:'translate3d('+((Math.sin(t*Math.PI*3+phase)-Math.sin(phase))*sway)+'px,'+(-(height+40)*t)+'px,0)',opacity:t<.12?t/.12:t>.75?(1-t)/.25:1};});
        const animation=bubble.animate(frames,{duration,delay,easing:'linear',fill:'both'});animation.onfinish=()=>bubble.remove();
        finish=Math.max(finish,delay+duration);index++;
        delay+=45+Math.random()*20;
      }
      const timer=setTimeout(()=>this.clearOverlay(id),finish+80);this.overlays.set(id,{node:layer,timer});return;
    }
    const count=autumn?32:winter?48:40;
    const shapes={
      drop:'<path d="M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0C19 11 14 6 12 2Z" fill="currentColor" fill-opacity=".65" stroke="currentColor" stroke-width="1.2"/><path d="M8 14q-1 4 2 5" fill="none" stroke="#EFF6F7" stroke-width="1.2" stroke-linecap="round"/>',
      maple:'<path d="m12 2 2 5 4-3-1 6 5-1-3 5 2 2-8 2v4h-2v-4l-8-2 2-2-3-5 5 1-1-6 4 3Z" fill="currentColor"/>',
      ginkgo:'<path d="M12 18C-3 15 1 2 7 3l5 4 5-4c6-1 10 12-5 15Z" fill="currentColor"/><path d="m12 17 1 5" stroke="currentColor" stroke-width="1.4"/>',
      snow:'<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/></g>',
      grain:'<circle cx="12" cy="12" r="7" fill="currentColor"/>'
    };
    const windDirection=Math.random()<.5?-1:1;
    let latestFinish=0;
    for(let i=0;i<count;i++){
      const randomize=season==='spring'||autumn||winter;
      const particle=document.createElement('span'), size=summer?16+i%4*4:autumn?19+Math.random()*12:winter?16+Math.random()*22:12+Math.random()*21;
      const x=randomize?3+(i+Math.random())/count*94:(i*37+3)%98, drift=summer?(i%2?6:-6):windDirection*(25+Math.random()*95)+(Math.random()-.5)*35;
      const duration=summer?1050+i%4*110:autumn?3400+Math.random()*1500:winter?3300+Math.random()*1500:3400+Math.random()*1600;
      const delay=randomize?Math.random()*1000:(i%12)*40, color=summer?['#164F59','#70B6C9','#70B6C9'][i%3]:autumn?['#C9A227','#7A4A24'][Math.floor(Math.random()*2)]:(winter?['#FFFFFF','#DCEFF8']:['#FBFBF9','#C4D2CC'])[Math.floor(Math.random()*2)];
      particle.innerHTML=season==='spring'?'<svg width="100%" height="100%" viewBox="0 0 24 24"><path d="M5 3C14 0 24 9 18 18c-3 5-8 4-11 1C2 15 0 8 5 3Z" fill="'+['#E7A6B5','#F4DFE5','#E7C9D2'][Math.floor(Math.random()*3)]+'"/><path d="m7 6 8 11" fill="none" stroke="#FFFCFA" stroke-opacity=".45" stroke-width=".8"/></svg>':'<svg width="100%" height="100%" viewBox="0 0 24 24">'+(summer?shapes.drop:autumn?(Math.random()<.5?shapes.maple:shapes.ginkgo):Math.random()<.35?shapes.grain.replace('r="7"','r="'+(3+Math.random()*4).toFixed(2)+'"'):shapes.snow.replace('stroke-width="1.5"','stroke-width="'+(1.7+Math.random()*.7).toFixed(2)+'"'))+'</svg>';
      if(randomize){const turn=Math.random()*40-20,sx=.88+Math.random()*.2,sy=.9+Math.random()*.18;particle.innerHTML=particle.innerHTML.replace('viewBox="0 0 24 24">','viewBox="0 0 24 24"><g transform="translate(12 12) rotate('+turn.toFixed(1)+') scale('+sx.toFixed(2)+' '+sy.toFixed(2)+') translate(-12 -12)">').replace('</svg>','</g></svg>');}
      latestFinish=Math.max(latestFinish,delay+duration);
      const spring=season==='spring',startY=randomize?-28-Math.random()*height*.4:-36;
      const particleWidth=size,particleHeight=size;
      Object.assign(particle.style,{position:'absolute',left:x+'%',top:startY+'px',width:particleWidth+'px',height:particleHeight+'px',color,opacity:'0',pointerEvents:'none'});layer.append(particle);
      if(winter)particle.style.filter='drop-shadow(0 1px 1px #8CBBD480)';
      const initialTurn=randomize?Math.random()*120-60:0;
      const turn=summer?0:initialTurn+(Math.random()<.5?-1:1)*(autumn?140+Math.random()*160:45+Math.random()*80), endY=height-startY+48;
      if(randomize){
        const sway=12+Math.random()*(autumn?42:30),phase=Math.random()*Math.PI*2,cycles=.8+Math.random()*1.5;
        const tumble=(Math.random()<.5?-1:1)*(autumn?100+Math.random()*130:35+Math.random()*100);
        const tilt=(winter?8:22)+Math.random()*24,depth=winter?.85+Math.random()*.15:.6+Math.random()*.4,fallPower=.9+Math.random()*.22;
        const frames=Array.from({length:25},(_,j)=>{
          const t=j/24,wind=Math.sin(t*Math.PI*2*cycles+phase)-Math.sin(phase);
          const flutter=Math.sin(t*Math.PI*2*(cycles+.7)+phase);
          const x=drift*t+wind*sway,y=endY*Math.pow(t,fallPower);
          const turn=initialTurn+t*tumble+flutter*14,fold=Math.sin(t*Math.PI*2*cycles+phase)*tilt;
          const peak=(winter?.95:.86)*depth,opacity=t<.1?t/.1*peak:t>.84?(1-t)/.16*peak:peak;
          return {offset:t,transform:'translate3d('+x+'px,'+y+'px,0) rotate('+turn+'deg) rotateY('+fold+'deg)',opacity};
        });
        const animation=particle.animate(frames,{duration,delay,easing:'linear',fill:'both'});animation.onfinish=()=>particle.remove();
      }else
      particle.animate([{transform:'translate3d(0,0,0) rotate('+initialTurn+'deg)',opacity:0},{transform:'translate3d('+drift*.3+'px,'+endY*.25+'px,0) rotate('+turn*.25+'deg)',opacity:summer?.95:winter?1:.85,offset:.25},{transform:'translate3d('+drift+'px,'+endY+'px,0) rotate('+turn+'deg)',opacity:0}],{duration,delay,easing:'linear',fill:'both'});
      if(summer){
        const ripple=document.createElement('span');Object.assign(ripple.style,{position:'absolute',left:x+'%',bottom:'12px',width:'18px',height:'5px',border:'1px solid #70B6C9',borderRadius:'50%',opacity:'0',pointerEvents:'none'});layer.append(ripple);
        ripple.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1)',opacity:.6,offset:.2},{transform:'scale(2)',opacity:0}],{duration:380,delay:delay+duration-180,fill:'both'});
      }
    }
    const timer=setTimeout(()=>this.clearOverlay(id),summer?2100:Math.ceil(latestFinish)+80);this.overlays.set(id,{node:layer,timer});
  }

  springOverlay(id,anchor){
    this.clearOverlay(id);if(!anchor||this.reduced())return;
    const bounds=anchor.getBoundingClientRect(),layer=document.createElement('div');
    layer.className='spring-wish-overlay';layer.setAttribute('aria-hidden','true');
    Object.assign(layer.style,{position:'fixed',inset:'0',pointerEvents:'none',overflow:'hidden',zIndex:'1000'});
    document.body.append(layer);
    for(let i=0;i<10;i++){
      const blossom=document.createElement('img');blossom.src='assets/svg/concert-spring-blossom.svg';blossom.alt='';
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

    const seasonalShapes={spring:'<g transform="translate(6 6)">'+"<ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(0)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(72)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(144)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(216)\"/><ellipse cy=\"-2.55\" rx=\"1.7\" ry=\"2.55\" transform=\"rotate(288)\"/>"+'</g>',summer:'<path d="M6 0.8C5 3 1.5 5.8 1.5 7.2a4.5 4.5 0 0 0 9 0C10.5 5.8 7 3 6 0.8Z"/>',autumn:'<path d="M2 10C-1 2 5 0 11 1c1 7-1 11-9 9Z"/>'};
    if(seasonalShapes[season]&&!(['spring','summer','autumn'].includes(season)&&across))offsets=offsets.slice(0,season==='spring'?3:season==='summer'?2:1);
    const particleShape=seasonalShapes[season]||(!state.on?star:heart);
    return '<span class="wish-particles'+(across?' wish-card-particles':'')+'"'+this.attributes(id).style+' aria-hidden="true">'+offsets.map(([x,y],i)=>'<span class="wish-particle'+(!state.on?' wish-spark':'')+'" style="--dx:'+x+(across?'cqw':'px')+';--dy:'+y+'px;--turn:'+(i%2?18+i:-16-i)+'deg;--particle-color:'+(state.on?(i%2?'#D6C2EE':'#F4B8CD'):(i%2?'#CBB5E7':'#E995B2'))+'"><svg viewBox="0 0 12 12">'+particleShape+'</svg></span>').join('')+'</span>';
  }
};

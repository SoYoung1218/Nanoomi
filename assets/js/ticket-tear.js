'use strict';
window.NanumiTicketTear=(()=>{
 let torn=false,start=0,currentTicket=null,motion=null;
 const duration=1800;
 function reset(){document.querySelectorAll('.concert-ticket>.ticket-stub:not(.ticket-tear-piece)').forEach(el=>{el.style.removeProperty('background');el.style.removeProperty('background-image');});torn=false;start=0;motion?.cancel();motion=null;document.querySelectorAll('.ticket-tear-piece,.ticket-attached-piece').forEach(el=>el.remove());document.querySelectorAll('.concert-ticket').forEach(el=>el.classList.remove('ticket-is-torn','ticket-tear-complete'));}
 function play(ticket){
  const stub=ticket.querySelector('.ticket-stub:not(.ticket-tear-piece)');if(!stub)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionDuration=reduced?180:duration;
  ticket.classList.toggle('ticket-is-torn',torn);
  if(torn){
    stub.style.setProperty('background','transparent','important');
    stub.style.setProperty('background-image','none','important');
  }else{stub.style.removeProperty('background');stub.style.removeProperty('background-image');}
  ticket.classList.toggle('ticket-tear-complete',torn&&Date.now()-start>=motionDuration);
  if(!torn||Date.now()-start>=motionDuration||ticket.querySelector('.ticket-tear-piece'))return;
  const ghost=stub.cloneNode(true);ghost.classList.add('ticket-tear-piece');ghost.setAttribute('aria-hidden','true');ghost.removeAttribute('data-action');
  const stubStyle=getComputedStyle(stub);
  ghost.style.removeProperty('background');ghost.style.removeProperty('background-image');
  ghost.style.width=(stub.getBoundingClientRect().width+4)+'px';
  ghost.style.paddingLeft=(parseFloat(stubStyle.paddingLeft)+4)+'px';
  ghost.style.setProperty('clip-path','polygon(4px 0,100% 0,100% 100%,4px 100%,1px 96%,4px 91%,2px 86%,4px 81%,1px 76%,4px 71%,2px 66%,4px 62%,0px 57%,4px 52%,2px 47%,4px 43%,1px 38%,4px 33%,2px 29%,4px 24%,0px 19%,4px 15%,2px 11%,4px 7%,1px 3%,4px 0%)','important');
  ticket.append(ghost);
  const outline=ghost.style.clipPath;
  // Keep the original tooth silhouette; reveal the tear progressively with masks.
  ghost.style.removeProperty('clip-path');
  const paper=document.createElement('div');
  paper.className='ticket-paper-silhouette';
  while(ghost.firstChild)paper.appendChild(ghost.firstChild);
  const computed=getComputedStyle(ghost);
  Object.assign(paper.style,{width:'100%',height:'100%',boxSizing:'border-box',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:computed.gap,padding:computed.padding,background:computed.backgroundColor,clipPath:outline,borderRadius:computed.borderRadius});
  ghost.append(paper);ghost.style.setProperty('background','transparent','important');ghost.style.setProperty('padding','0','important');
  ghost.style.removeProperty('transform');
  ghost.style.setProperty('filter','none','important');
  if(reduced){
    motion=ghost.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
    motion.currentTime=Math.max(0,Date.now()-start);
    motion.onfinish=()=>{ghost.remove();ticket.classList.add('ticket-tear-complete');};
    return;
  }
  const height=stub.getBoundingClientRect().height,width=stub.getBoundingClientRect().width+4;
  paper.remove();
  const count=36,bandHeight=height/count;
  const motions=[];
  // Adjacent bands share the same displacement curve, so the paper stays continuous.
  for(let band=0;band<count;band++){
    const y=band*bandHeight;
    const slice=document.createElement('div');
    Object.assign(slice.style,{position:'absolute',left:'0',top:y+'px',width:width+'px',height:(bandHeight+2)+'px',overflow:'hidden',border:'0',outline:'0',boxShadow:'none',backfaceVisibility:'hidden',transformOrigin:'0 0',willChange:'transform'});
    const content=paper.cloneNode(true);
    Object.assign(content.style,{position:'absolute',left:'0',top:-y+'px',width:width+'px',height:height+'px'});
    slice.append(content);ghost.append(slice);
    const frames=Array.from({length:121},(_,i)=>{
      const t=i/120,release=Math.min(1,t/.68),front=height*release;
      const detached=Math.max(0,(t-.68)/.32),fall=detached*detached;
      const bend=Math.max(0,front-y)/height;
      const pull=32*bend*bend;
      const nextBend=Math.max(0,front-(y+bandHeight))/height;
      const shear=(32*nextBend*nextBend-pull)/bandHeight;
      const jitter=Math.sin(t*Math.PI*72)*.35*Math.sin(release*Math.PI)*bend;
      return {offset:t,transform:'matrix(1,0,'+shear+',1,'+(pull+jitter)+',0)',opacity:1};
    });
    const anim=slice.animate(frames,{duration:motionDuration,easing:'linear',fill:'forwards'});
    anim.currentTime=Math.max(0,Date.now()-start);motions.push(anim);
  }
  // The full paper (edge, background and lettering) falls as one connected piece.
  const wholeFrames=Array.from({length:145},(_,i)=>{
    const t=i/144,peel=Math.min(1,t/.55),smoothPeel=peel*peel*(3-2*peel);
    const fall=Math.max(0,(t-.40)/.60),smoothFall=fall*fall*(3-2*fall);
    return {offset:t,transform:'translate3d('+(24*smoothFall)+'px,'+(150*smoothFall)+'px,0) rotate('+(17*smoothPeel+13*smoothFall)+'deg)',opacity:1-Math.pow(smoothFall,1.1)};
  });
  const wholeMotion=ghost.animate(wholeFrames,{duration:motionDuration,easing:'linear',fill:'forwards'});
  wholeMotion.currentTime=Math.max(0,Date.now()-start);motions.push(wholeMotion);
  motion={get playState(){return motions[0].playState;},cancel(){motions.forEach(item=>item.cancel());}};
  motions[0].onfinish=()=>{ghost.remove();ticket.classList.add('ticket-tear-complete');};

 }
 function trigger(ticket){if(motion&&motion.playState==='running')return;reset();torn=true;start=Date.now();play(ticket);}
 function bind(ticket){
  if(ticket.dataset.tearBound)return;ticket.dataset.tearBound='true';
  const stub=ticket.querySelector('.ticket-stub');let pointer=null,suppressClick=false;
  stub.style.touchAction='none';
  stub.addEventListener('pointerdown',event=>{if(event.button!==0)return;pointer={id:event.pointerId,x:event.clientX,y:event.clientY};stub.setPointerCapture(event.pointerId);event.stopPropagation();});
  stub.addEventListener('pointermove',event=>{if(!pointer||event.pointerId!==pointer.id)return;if(event.clientX-pointer.x>24||event.clientY-pointer.y>24){suppressClick=true;trigger(ticket);}});
  stub.addEventListener('pointerup',event=>{pointer=null;if(stub.hasPointerCapture(event.pointerId))stub.releasePointerCapture(event.pointerId);});
  stub.addEventListener('pointercancel',()=>{pointer=null;suppressClick=false;});
  ticket.addEventListener('click',event=>{if(!event.target.closest('.ticket-stub'))return;event.preventDefault();event.stopPropagation();if(!suppressClick)trigger(ticket);suppressClick=false;},true);
  ticket.parentElement.querySelector('.ticket-reset')?.remove();
 }
 return {mount(root){const ticket=root.querySelector('.concert-ticket');if(!ticket)return;currentTicket=ticket;bind(ticket);play(ticket);},reset,chosen(){torn=true;start=Date.now();}};
})();

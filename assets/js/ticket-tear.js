'use strict';
window.NanumiTicketTear=(()=>{
 let torn=false;
 let start=0;
 let effect=null;
 return {mount(root){
  const ticket=root.querySelector('.concert-ticket');
  if(!ticket)return;
  const stub=ticket.querySelector('.ticket-stub');
  ticket.classList.toggle('ticket-is-torn',torn);
  if(!torn){ticket.classList.remove('ticket-tear-complete');return;}
  const age=Date.now()-start;
  const duration=1800;
  ticket.classList.toggle('ticket-tear-complete',age>=duration);
  if(age>=duration||ticket.querySelector('.ticket-tear-piece'))return;
  const ghost=stub.cloneNode(true);
  ghost.classList.add('ticket-tear-piece');
  ghost.setAttribute('aria-hidden','true');
  // The duplicate carries the text away; the original stub keeps it visible afterwards.
  ghost.style.width=stub.getBoundingClientRect().width+'px';
  ticket.appendChild(ghost);
  if(document.documentElement.dataset.season==='summer'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(let i=0;i<6;i++){
    const bubble=document.createElement('span');bubble.setAttribute('aria-hidden','true');
    Object.assign(bubble.style,{position:'absolute',right:(8+i*11)+'px',bottom:'15px',width:(4+i%3*2)+'px',height:(4+i%3*2)+'px',border:'1px solid #D9EDF1',borderRadius:'50%',pointerEvents:'none',zIndex:'6'});ticket.appendChild(bubble);
    const lift=bubble.animate([{transform:'translateY(0) scale(.6)',opacity:0},{opacity:.85,offset:.2},{transform:'translateY(-65px) scale(1.15)',opacity:0}],{duration:750+i*65,delay:i*55,fill:'both'});lift.currentTime=age;lift.onfinish=()=>bubble.remove();
   }
  }

  const exitX=stub.getBoundingClientRect().width+40;
  const exitY=ticket.getBoundingClientRect().height+40;
  const motion=ghost.animate([
    {opacity:1,transform:'translate(0,0) rotate(0deg)'},
    {opacity:1,transform:'translate(5px,7px) rotate(4deg)',offset:.22},
    {opacity:1,transform:'translate('+exitX*.32+'px,'+exitY*.3+'px) rotate(12deg)',offset:.56},
    {opacity:1,transform:'translate('+exitX+'px,'+exitY+'px) rotate(20deg)'}
  ],{duration,easing:'cubic-bezier(.35,0,.55,1)',fill:'forwards'});
  motion.currentTime=age;
  motion.onfinish=()=>{ghost.remove();ticket.classList.add('ticket-tear-complete');};
 },reset(){torn=false;start=0;},chosen(){torn=true;start=Date.now();}};
})();
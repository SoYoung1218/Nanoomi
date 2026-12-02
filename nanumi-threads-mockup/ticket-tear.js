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
  if(!torn)return;
  const age=Date.now()-start;
  if(age>=2000)return;
  const ghost=stub.cloneNode(true);
  ghost.classList.add('ticket-tear-piece');
  ghost.setAttribute('aria-hidden','true');
  ticket.appendChild(ghost);
  if(document.documentElement.dataset.season==='summer'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(let i=0;i<6;i++){
    const bubble=document.createElement('span');bubble.setAttribute('aria-hidden','true');
    Object.assign(bubble.style,{position:'absolute',right:(8+i*11)+'px',bottom:'15px',width:(4+i%3*2)+'px',height:(4+i%3*2)+'px',border:'1px solid #D9EDF1',borderRadius:'50%',pointerEvents:'none',zIndex:'6'});ticket.appendChild(bubble);
    const lift=bubble.animate([{transform:'translateY(0) scale(.6)',opacity:0},{opacity:.85,offset:.2},{transform:'translateY(-65px) scale(1.15)',opacity:0}],{duration:750+i*65,delay:i*55,fill:'both'});lift.currentTime=age;lift.onfinish=()=>bubble.remove();
   }
  }

  const motion=ghost.animate([{opacity:1,transform:'translate(0,0) rotate(0)'},{opacity:0,transform:'translate(36px,26px) rotate(17deg)'}],{duration:2000,fill:'forwards'});
  motion.currentTime=age;
  motion.onfinish=()=>ghost.remove();
 },reset(){torn=false;start=0;},chosen(){torn=true;start=Date.now();}};
})();
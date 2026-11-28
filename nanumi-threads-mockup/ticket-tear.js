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
  const motion=ghost.animate([{opacity:1,transform:'translate(0,0) rotate(0)'},{opacity:0,transform:'translate(36px,26px) rotate(17deg)'}],{duration:2000,fill:'forwards'});
  motion.currentTime=age;
  motion.onfinish=()=>ghost.remove();
 },reset(){torn=false;start=0;},chosen(){torn=true;start=Date.now();}};
})();
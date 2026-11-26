'use strict';
// Paint-only ticket motion; choosing a concert and loading its data stay in app.js.
window.NanumiTicketTear=(()=>{
  const duration=2000;
  let signature='',currentHtml='',previousHtml='',started=-Infinity,requested=false;
  let effects=[],ghost=null;
  function clear(){effects.forEach(effect=>effect.cancel());effects=[];ghost?.remove();ghost=null;}
  function mount(root){
    clear();
    const ticket=root.querySelector('.concert-ticket');
    const stub=ticket?.querySelector('.ticket-stub');
    if(!stub)return;
    const next=ticket.dataset.ticketSignature||ticket.textContent;
    if(next!==signature||requested){
      if(requested){previousHtml=currentHtml||stub.innerHTML;started=Date.now();}else{started=-Infinity;}
      signature=next;currentHtml=stub.innerHTML;requested=false;
    }
    const elapsed=Date.now()-started;
    if(elapsed>=duration||!previousHtml||matchMedia('(prefers-reduced-motion: reduce)').matches||!stub.animate)return;
    ghost=document.createElement('span');
    ghost.className='ticket-stub ticket-tear-piece';ghost.innerHTML=previousHtml;
    ghost.setAttribute('aria-hidden','true');ghost.inert=true;
    ghost.style.width=stub.getBoundingClientRect().width+'px';
    ticket.append(ghost);
    const outgoing=ghost.animate([
      {opacity:1,transform:'translate(0,0) rotate(0deg)'},
      {opacity:1,transform:'translate(3px,1px) rotate(3deg)',offset:.145},
      {opacity:1,transform:'translate(15px,8px) rotate(10deg)',offset:.362},
      {opacity:0,transform:'translate(30px,24px) rotate(17deg)',offset:.5},
      {opacity:0,transform:'translate(30px,24px) rotate(17deg)'}
    ],{duration,easing:'ease-in-out',fill:'both'});
    const incoming=stub.animate([
      {opacity:0,transform:'translate(30px,24px) rotate(17deg)'},
      {opacity:0,transform:'translate(30px,24px) rotate(17deg)',offset:.5},
      {opacity:1,transform:'translate(15px,8px) rotate(10deg)',offset:.638},
      {opacity:1,transform:'translate(3px,1px) rotate(3deg)',offset:.855},
      {opacity:1,transform:'translate(0,0) rotate(0deg)'}
    ],{duration,easing:'ease-in-out',fill:'both'});
    effects=[outgoing,incoming];
    for(const effect of effects)effect.currentTime=elapsed;
    const piece=ghost;
    outgoing.onfinish=()=>piece.remove();
    incoming.onfinish=()=>incoming.cancel();
  }
  return {mount,chosen(){requested=true;}};
})();

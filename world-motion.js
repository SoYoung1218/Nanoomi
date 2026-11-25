'use strict';
// Presentation only. Route, authentication and data actions remain in app.js.
window.NanumiWorldMotion=(()=>{
  let observer,ticket='',ticketStarted=0,navIndex=-1;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/></svg>';
  const clover='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11C2-4-3 12 10 12-4 22 12 28 12 15c0 13 16 7 2-3 13 0 8-16-2-1Z" fill="currentColor"/></svg>';
  function mascot(){return '<button type="button" class="living-numi" aria-label="나누미 마스코트와 인사하기"><span class="numi-float"><img class="home-mascot" src="nanumi-welcome.png" alt="" width="84" height="92"></span>'+[0,1,2].map(i=>'<span class="world-spark spark-'+i+'">'+spark+'</span>').join('')+'</button>';}
  function mount(root){
    observer?.disconnect();
    if(window.IntersectionObserver){observer=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('motion-visible',e.isIntersecting)),{threshold:.1});root.querySelectorAll('.living-numi').forEach(el=>observer.observe(el));}
    else root.querySelectorAll('.living-numi').forEach(el=>el.classList.add('motion-visible'));
    const nextTicket=root.querySelector('.concert-ticket');
    if(nextTicket){
      const signature=nextTicket.dataset?.ticketSignature||nextTicket.textContent;
      if(ticket&&ticket!==signature)ticketStarted=Date.now();
      ticket=signature;
      const elapsed=Date.now()-ticketStarted;
      if(elapsed<320&&!reduced())nextTicket.querySelectorAll('.ticket-title,.ticket-date,.ticket-venue,.ticket-round').forEach(el=>{
        const a=el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});a.currentTime=elapsed;
      });
    }
    window.NanumiTicketTear?.mount(root);
    const buttons=[...root.querySelectorAll('.nav button')],index=buttons.findIndex(el=>el.classList.contains('active'));
    const indicator=root.querySelector('.nav-moving-capsule');
    if(indicator&&index>=0){indicator.style.transform='translateX('+(index*100)+'%)';if(navIndex>=0&&navIndex!==index&&!reduced())indicator.animate([{transform:'translateX('+(navIndex*100)+'%)'},{transform:'translateX('+(index*100)+'%)'}],{duration:250,easing:'ease-out'});navIndex=index;}

  }
  function install(){
    const visibility=()=>document.documentElement.classList.toggle('motion-paused',document.hidden);
    document.addEventListener('visibilitychange',visibility);visibility();
    document.addEventListener('click',e=>{
      const mascot=e.target.closest('.living-numi');if(!mascot||reduced()||mascot.dataset.playing)return;
      mascot.dataset.playing='true';
      const image=mascot.querySelector('.home-mascot');
      image.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-9px) scale(1.05)',offset:.45},{transform:'translateY(0) scale(1)'}],{duration:360,easing:'ease-out'});
      for(let i=0;i<6;i++){
        const p=document.createElement('span');p.className='numi-clover-particle';p.innerHTML=clover;mascot.append(p);
        const angle=Math.PI*2*i/6,a=p.animate([{opacity:0,transform:'translate(0,0) scale(.5)'},{opacity:.7,offset:.25},{opacity:0,transform:'translate('+Math.cos(angle)*38+'px,'+(Math.sin(angle)*32-12)+'px) rotate(25deg) scale(.85)'}],{duration:500,easing:'ease-out'});
        a.onfinish=()=>p.remove();
      }
      setTimeout(()=>delete mascot.dataset.playing,500);
    });
    document.addEventListener('pointerdown',e=>{
      const target=e.target.closest('.home-goods-image,.home-giveaway .card-body,.write-giveaway');
      if(!target||reduced()||e.button>0)return;
      target.animate([{transform:'scale(1)'},{transform:'scale(.96)',offset:.35},{transform:'scale(1)'}],{duration:190,easing:'ease-out'});
      if(target.matches('.write-giveaway'))target.querySelector('svg,.brand-ui-icon')?.animate([{transform:'rotate(0)'},{transform:'rotate(-8deg)',offset:.5},{transform:'rotate(0)'}],{duration:200});
    },{passive:true});
  }
  return {mascot,mount,install};
})();

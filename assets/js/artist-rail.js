'use strict';
window.NanumiArtistRail={install(){
  let drag=null,suppressed=null;
  function finish(){
    if(!drag)return;
    if(drag.moved)suppressed={rail:drag.rail,until:Date.now()+450};
    drag.rail.classList.remove('is-dragging');
    if(drag.rail.hasPointerCapture?.(drag.id))drag.rail.releasePointerCapture(drag.id);
    drag=null;
  }
  document.addEventListener('pointerdown',e=>{
    const rail=e.target.closest('[data-drag-rail]');
    if(!rail||e.button!==0||!e.isPrimary)return;
    finish();suppressed=null;drag={rail,id:e.pointerId,x:e.clientX,scroll:rail.scrollLeft,moved:false,mouse:e.pointerType==='mouse'};
  });
  document.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.rail.isConnected){finish();return;}
    const dx=e.clientX-drag.x;
    if(!drag.moved&&Math.abs(dx)<=6)return;
    if(!drag.moved){drag.moved=true;if(drag.mouse){drag.rail.classList.add('is-dragging');drag.rail.setPointerCapture?.(drag.id);}}
    if(drag.mouse){if(e.cancelable)e.preventDefault();drag.rail.scrollLeft=drag.scroll-dx;}
  },{passive:false});
  document.addEventListener('pointerup',e=>{if(e.pointerId===drag?.id)finish();});
  document.addEventListener('pointercancel',finish);window.addEventListener('blur',finish);
  document.addEventListener('click',e=>{
    if(suppressed&&Date.now()<suppressed.until&&e.detail!==0&&suppressed.rail.contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation();suppressed=null;
    }
  },true);
  document.addEventListener('dragstart',e=>{if(e.target.closest('[data-drag-rail]'))e.preventDefault();});
}};

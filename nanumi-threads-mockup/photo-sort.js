'use strict';
window.NanumiPhotoSort=(()=>{
  function reorder(photos,from,to){
    if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=photos.length||to>=photos.length||from===to)return false;
    photos.splice(to,0,photos.splice(from,1)[0]);return true;
  }
  function install({getPhotos,onChange}){
    let gesture=null;
    const clear=()=>{
      if(!gesture)return;
      clearTimeout(gesture.timer);gesture.source.classList.remove('sorting');gesture.target?.classList.remove('sort-target');gesture.ghost?.remove();gesture=null;
    };
    document.addEventListener('pointerdown',e=>{
      const source=e.target.closest('.photo-sort-handle');
      if(!source||e.button!==0||!e.isPrimary)return;
      clear();const area=source.closest('.post-photo-slides');
      const g=gesture={source,area,id:e.pointerId,x:e.clientX,y:e.clientY,from:Number(source.dataset.photoIndex),to:Number(source.dataset.photoIndex),active:false};
      g.timer=setTimeout(()=>{
        if(gesture!==g||!source.isConnected){clear();return;}
        g.active=true;source.classList.add('sorting');
        g.ghost=source.querySelector('img').cloneNode();g.ghost.className='photo-sort-ghost';g.ghost.setAttribute('aria-hidden','true');document.body.append(g.ghost);
        g.ghost.style.left=g.x+'px';g.ghost.style.top=g.y+'px';
      },350);
    });
    document.addEventListener('pointermove',e=>{
      const g=gesture;if(!g||e.pointerId!==g.id)return;
      if(!g.source.isConnected){clear();return;}
      if(!g.active){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>8)clear();return;}
      if(e.cancelable)e.preventDefault();
      g.ghost.style.left=e.clientX+'px';g.ghost.style.top=e.clientY+'px';
      const bounds=g.area.getBoundingClientRect();
      if(e.clientX<bounds.left+28)g.area.scrollLeft-=20;
      else if(e.clientX>bounds.right-28)g.area.scrollLeft+=20;
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-photo-index]');
      if(target&&g.area.contains(target)){g.target?.classList.remove('sort-target');g.target=target;g.to=Number(target.dataset.photoIndex);target.classList.add('sort-target');}
    },{passive:false});
    document.addEventListener('pointerup',e=>{
      const g=gesture;if(!g||e.pointerId!==g.id)return;
      const {active,from,to}=g;clear();
      if(active&&reorder(getPhotos(),from,to))onChange(to);
    });
    document.addEventListener('pointercancel',clear);window.addEventListener('blur',clear);
    document.addEventListener('dragstart',e=>{if(e.target.closest('.photo-sort-handle'))e.preventDefault();});
    document.addEventListener('contextmenu',e=>{if(e.target.closest('.photo-sort-handle'))e.preventDefault();});
    document.addEventListener('keydown',e=>{
      const source=e.target.closest('.photo-sort-handle');if(!source)return;
      if(e.key==='Escape'){clear();return;}
      if(!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();const from=Number(source.dataset.photoIndex),to=from+(e.key==='ArrowLeft'?-1:1);
      if(reorder(getPhotos(),from,to)){onChange(to);document.querySelector('.photo-sort-handle[data-photo-index="'+to+'"]')?.focus();}
    });
  }
  return {reorder,install};
})();

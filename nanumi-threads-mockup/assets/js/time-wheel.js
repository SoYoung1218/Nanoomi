'use strict';
window.NanumiTimeWheel=(()=>{
 const row=40;let controller;
 const pad=n=>String(n).padStart(2,'0');
 function parts(value){const [h,m]=String(value).split(':').map(Number);const total=(Math.round(((h||0)*60+(m||0))/5)*5)%1440;const hour=Math.floor(total/60);return [hour>=12?1:0,(hour%12||12)-1,total%60/5];}
 const value=indices=>pad((indices[1]+1)%12+indices[0]*12)+':'+pad(indices[2]*5);
 const columns=[['오전','오후'],Array.from({length:12},(_,i)=>(i+1)+'시'),Array.from({length:12},(_,i)=>pad(i*5)+'분')];
 function render(){return '<div class="time-wheel"><div class="time-wheel-highlight" aria-hidden="true"></div>'+columns.map((options,c)=>'<div class="time-wheel-column" role="listbox" tabindex="0" aria-label="'+['오전·오후','시','분'][c]+'" data-time-column="'+c+'">'+options.map((label,i)=>'<div role="option" id="time-wheel-'+c+'-'+i+'" data-time-index="'+i+'" aria-selected="false">'+label+'</div>').join('')+'</div>').join('')+'</div><button type="button" class="btn primary time-wheel-confirm" data-time-confirm>확인</button>';}
 function mount(dialog,initial,confirm){
  controller?.abort();controller=new AbortController();const signal=controller.signal,indices=parts(initial),elements=[...dialog.querySelectorAll('[data-time-column]')];
  const selected=(el,c)=>{indices[c]=Math.max(0,Math.min(columns[c].length-1,Math.round(el.scrollTop/row)));el.setAttribute('aria-activedescendant','time-wheel-'+c+'-'+indices[c]);[...el.children].forEach((option,i)=>{option.setAttribute('aria-selected',String(i===indices[c]));option.style.opacity=String(Math.max(.18,1-Math.abs(i-indices[c])*.32));});};
  elements.forEach((el,c)=>{el.scrollTop=indices[c]*row;selected(el,c);el.addEventListener('scroll',()=>selected(el,c),{passive:true,signal});el.addEventListener('click',event=>{const option=event.target.closest('[data-time-index]');if(option)el.scrollTo({top:Number(option.dataset.timeIndex)*row,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});},{signal});el.addEventListener('keydown',event=>{let next=indices[c];if(event.key==='ArrowDown')next++;else if(event.key==='ArrowUp')next--;else if(event.key==='Home')next=0;else if(event.key==='End')next=columns[c].length-1;else return;event.preventDefault();el.scrollTo({top:Math.max(0,Math.min(columns[c].length-1,next))*row,behavior:'instant'});selected(el,c);},{signal});});
  dialog.querySelector('[data-time-confirm]').addEventListener('click',()=>{elements.forEach(selected);confirm(value(indices));},{signal});
  dialog.addEventListener('close',()=>controller?.abort(),{once:true,signal});
 }
 function format(time){const [hour,minute]=String(time).split(':').map(Number);return (hour>=12?'오후':'오전')+' '+(hour%12||12)+':'+pad(minute||0);}
 return {render,mount,parts,value,format};
})();

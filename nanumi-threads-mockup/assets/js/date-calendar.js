'use strict';
window.NanumiDateCalendar=(()=>{
 let controller;const pad=n=>String(n).padStart(2,'0');
 const key=(y,m,d)=>y+'-'+pad(m+1)+'-'+pad(d);
 function monthDays(y,m){return {offset:new Date(Date.UTC(y,m,1)).getUTCDay(),count:new Date(Date.UTC(y,m+1,0)).getUTCDate()};}
 function mount(root,initial,onSelect){
  controller?.abort();controller=new AbortController();const signal=controller.signal;
  const now=new Date(),today=key(now.getFullYear(),now.getMonth(),now.getDate());
  const parsed=/^(\d{4})-(\d{2})-(\d{2})$/.exec(initial||today);let year=Number(parsed?.[1]||now.getFullYear()),month=Number(parsed?.[2]||now.getMonth()+1)-1;
  function draw(focus){
   const {offset,count}=monthDays(year,month);
   root.innerHTML='<div class="date-calendar-toolbar"><button type="button" data-calendar-shift="-1" aria-label="이전 달">‹</button><strong aria-live="polite">'+year+'년 '+(month+1)+'월</strong><button type="button" data-calendar-shift="1" aria-label="다음 달">›</button></div><div class="date-calendar-weekdays" aria-hidden="true">'+['일','월','화','수','목','금','토'].map(day=>'<span>'+day+'</span>').join('')+'</div><div class="date-calendar-grid" role="group" aria-label="'+year+'년 '+(month+1)+'월 날짜 선택">'+Array.from({length:offset},()=>'<span aria-hidden="true"></span>').join('')+Array.from({length:count},(_,i)=>{const day=i+1,date=key(year,month,day),selected=date===initial,isToday=date===today;return '<button type="button" data-calendar-date="'+date+'" aria-label="'+year+'년 '+(month+1)+'월 '+day+'일" aria-pressed="'+selected+'"'+(isToday?' aria-current="date"':'')+' class="'+(selected?'is-selected ':'')+(isToday?'is-today ':'')+((offset+i)%7===0?'is-sunday':(offset+i)%7===6?'is-saturday':'')+'">'+day+'</button>';}).join('')+'</div><button type="button" class="date-calendar-today" data-calendar-today>오늘 날짜 선택</button>';
   if(focus)root.querySelector('[data-calendar-shift="'+focus+'"]')?.focus();
  }
  root.addEventListener('click',event=>{const date=event.target.closest('[data-calendar-date]'),shift=event.target.closest('[data-calendar-shift]');if(date){onSelect(date.dataset.calendarDate);return;}if(event.target.closest('[data-calendar-today]')){onSelect(today);return;}if(shift){const next=new Date(Date.UTC(year,month+Number(shift.dataset.calendarShift),1));year=next.getUTCFullYear();month=next.getUTCMonth();draw(shift.dataset.calendarShift);}},{signal});
  draw();return ()=>controller?.abort();
 }
 return {mount,monthDays};
})();

'use strict';
window.NanumiCollections={
  dayGroups(rows){
    const milliseconds=value=>typeof value==='number'?value:Date.parse(value);
    const sorted=[...rows].sort((a,b)=>{const x=milliseconds(a.start),y=milliseconds(b.start);return (Number.isFinite(x)?x:Infinity)-(Number.isFinite(y)?y:Infinity)||a.id-b.id;});
    const groups=new Map();
    for(const row of sorted){
      const time=milliseconds(row.start),day=Number.isFinite(time)?new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(time)):'unknown';
      if(!groups.has(day))groups.set(day,{day,label:day==='unknown'?'날짜 미정':day.replaceAll('-','.'),items:[]});
      groups.get(day).items.push(row);
    }
    return [...groups.values()];
  },
  counts(rows,state){const counts={all:rows.length,live:0,away:0,upcoming:0,ended:0};for(const row of rows){const key=state(row);if(key in counts&&key!=='all')counts[key]++;}return counts;},
  isInquiry(type){return type==='앱 이용 의견';},
};

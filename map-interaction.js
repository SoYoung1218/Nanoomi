'use strict';
window.NanumiMapInteraction=(()=>{
  // Cluster in real metres, independent of zoom or screen pixels. Every member
  // lies within 30 m of its registered anchor (no transitive, unbounded chains).
  function groups(posts,coordinate,distance,expanded=new Set(),metres=30){
    const result=[];
    for(const post of [...posts].sort((a,b)=>a.id-b.id)){
      const point=coordinate(post);
      if(!point.every(Number.isFinite))continue;
      const group=!expanded.has(post.id)&&result.find(g=>!g.expanded&&distance(g.point,point)<=metres+1e-6);
      if(group)group.posts.push(post);
      else result.push({point,posts:[post],expanded:expanded.has(post.id)});
    }
    return result;
  }
  class Selection{
    constructor(){this.activeId=null;this.expanded=new Set();this.families=[];this.pulse=0;this.spreadPulse=0;this.recentExpanded=new Set();}
    expand(ids){
      ids=[...new Set(ids)];if(!ids.length)return [];
      // Only the latest opened family stays expanded.
      this.expanded.clear();this.families=[];
      this.recentExpanded=new Set(ids.length<=5?ids:[]);
      ids.forEach(id=>{if(ids.length<=5)this.expanded.add(id);else this.expanded.delete(id);});
      this.families=this.families.filter(group=>!group.some(id=>ids.includes(id)));
      this.families.push(ids);this.activeId=ids[0];this.pulse++;this.spreadPulse++;return ids;
    }
    choose(id){this.activeId=id;this.pulse++;return this.families.find(group=>group.includes(id))||[id];}
    collapse(){const changed=this.expanded.size>0;this.expanded.clear();return changed;}
    clear(){this.activeId=null;}
    reset(){this.clear();this.expanded.clear();this.families=[];this.recentExpanded.clear();}
    snapshot(){return {activeId:this.activeId,expanded:[...this.expanded],families:this.families};}
    restore(saved,valid){
      this.reset();if(!saved)return;
      this.expanded=new Set((saved.expanded||[]).filter(id=>valid.has(id)));
      this.families=(saved.families||[]).map(ids=>ids.filter(id=>valid.has(id))).filter(ids=>ids.length);
      this.families.filter(ids=>ids.length>5).forEach(ids=>ids.forEach(id=>this.expanded.delete(id)));
      this.activeId=valid.has(saved.activeId)?saved.activeId:null;
    }
  }
  // Separate hit rectangles in screen pixels without changing registered coordinates.
  // Only expanded families participate; geographic clustering above stays at 30 m.
  function spreadOffsets(pins,coordinate,project,selection,viewport=null){
    const offsets=new Map();
    if(!selection.expanded.size)return offsets;
    const visible=new Map(pins.filter(pin=>pin.posts?.length===1).map(pin=>[pin.posts[0].id,pin]));
    const families=selection.families.map(ids=>ids.filter(id=>selection.expanded.has(id)&&visible.has(id))).filter(ids=>ids.length>1&&ids.length<=5);
    if(!families.length)return offsets;
    const projected=new Map();
    for(const pin of pins){
      if(!pin.posts)continue;
      const p=project(coordinate(pin));
      if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))projected.set(pin.posts[0].id,p);
    }
    const occupied=[...projected].filter(([id])=>!families.some(ids=>ids.includes(id))).map(([,p])=>p);
    const collides=(a,b)=>Math.abs(a.x-b.x)<60&&Math.abs(a.y-b.y)<60;
    for(const ids of families){
      const points=ids.map(id=>projected.get(id));
      if(points.some(p=>!p))continue;
      const overlap=points.some((p,i)=>points.some((q,j)=>i!==j&&collides(p,q))||occupied.some(q=>collides(p,q)));
      if(!overlap){occupied.push(...points);continue;}
      const radius=ids.length===2?36:ids.length===5?72:64;
      const compact=viewport&&viewport.height<2*(radius+24);
      const grids={2:[[-32,0],[32,0]],3:[[-64,0],[0,0],[64,0]],4:[[-32,-32],[32,-32],[-32,32],[32,32]],5:[[-64,-32],[0,-32],[64,-32],[-32,32],[32,32]]};
      const ring=compact?grids[ids.length].map(([x,y])=>({x,y})):ids.map((id,i)=>{const angle=(ids.length===2?Math.PI:-Math.PI/2)+i*2*Math.PI/ids.length;return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius};});
      let center={x:points.reduce((sum,p)=>sum+p.x,0)/points.length,y:points.reduce((sum,p)=>sum+p.y,0)/points.length};
      if(viewport){
        const mx=Math.max(...ring.map(p=>Math.abs(p.x)))+24,my=Math.max(...ring.map(p=>Math.abs(p.y)))+24;
        center={x:viewport.width>=2*mx?Math.max(mx,Math.min(viewport.width-mx,center.x)):center.x,y:viewport.height>=2*my?Math.max(my,Math.min(viewport.height-my,center.y)):center.y};
      }
      let best=null;
      for(const [dx,dy] of [[0,0],[0,-72],[-72,0],[72,0],[0,72],[-72,-72],[72,-72]]){
        const candidates=ring.map(p=>({x:center.x+p.x+dx,y:center.y+p.y+dy}));
        const collisions=candidates.reduce((n,p)=>n+occupied.filter(q=>collides(p,q)).length,0);
        const outside=viewport?candidates.filter(p=>p.x<23.9||p.x>viewport.width-23.9||p.y<23.9||p.y>viewport.height-23.9).length:0;
        const score=collisions*10000+outside*20000+Math.hypot(dx,dy);
        if(!best||score<best.score)best={score,candidates};
      }
      best.candidates.forEach((p,i)=>offsets.set(ids[i],[Math.round((p.x-points[i].x)*100)/100,Math.round((p.y-points[i].y)*100)/100]));
      occupied.push(...best.candidates);
    }
    return offsets;
  }
  function bindZoomOut(map,selection,onChange){
    let previous=map.getZoom(),userGesture=false;
    const regroup=()=>{if(selection.collapse())onChange();};
    map.on('wheel',event=>{if(event?.originalEvent?.deltaY>0)regroup();});
    map.on('zoomstart',event=>{previous=map.getZoom();userGesture=Boolean(event?.originalEvent);});
    map.on('zoom',event=>{
      const next=map.getZoom();
      if((userGesture||event?.originalEvent)&&next<previous-1e-8)regroup();
      previous=next;
    });
    map.on('zoomend',event=>{
      if((userGesture||event?.originalEvent)&&map.getZoom()<previous-1e-8)regroup();
      previous=map.getZoom();userGesture=false;
    });
  }
  return {groups,Selection,bindZoomOut,spreadOffsets};
})();

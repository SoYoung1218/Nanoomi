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
    constructor(){this.activeId=null;this.expanded=new Set();this.families=[];this.pulse=0;}
    expand(ids){
      ids=[...new Set(ids)];if(!ids.length)return [];
      ids.forEach(id=>{if(ids.length<=5)this.expanded.add(id);else this.expanded.delete(id);});
      this.families=this.families.filter(group=>!group.some(id=>ids.includes(id)));
      this.families.push(ids);this.activeId=ids[0];this.pulse++;return ids;
    }
    choose(id){this.activeId=id;this.pulse++;return this.families.find(group=>group.includes(id))||[id];}
    collapse(){const changed=this.expanded.size>0;this.expanded.clear();return changed;}
    clear(){this.activeId=null;}
    reset(){this.clear();this.expanded.clear();this.families=[];}
    snapshot(){return {activeId:this.activeId,expanded:[...this.expanded],families:this.families};}
    restore(saved,valid){
      this.reset();if(!saved)return;
      this.expanded=new Set((saved.expanded||[]).filter(id=>valid.has(id)));
      this.families=(saved.families||[]).map(ids=>ids.filter(id=>valid.has(id))).filter(ids=>ids.length);
      this.families.filter(ids=>ids.length>5).forEach(ids=>ids.forEach(id=>this.expanded.delete(id)));
      this.activeId=valid.has(saved.activeId)?saved.activeId:null;
    }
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
  return {groups,Selection,bindZoomOut};
})();

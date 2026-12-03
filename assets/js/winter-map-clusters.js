'use strict';
// Native GeoJSON clustering; custom marker artwork stays in app.js.
window.NanumiWinterClusters=class {
  static options={cluster:true,clusterMaxZoom:13,clusterRadius:24,clusterMinPoints:3};
  constructor(map,onChange){
    this.map=map;this.id='nanumi-winter-giveaways';this.signature=null;
    map.on('sourcedata',event=>{
      if(event.sourceId===this.id&&event.isSourceLoaded&&!this.queued){
        this.queued=true;requestAnimationFrame(()=>{this.queued=false;onChange();});
      }
    });
  }
  pins(posts,coordinate,status,expanded){
    const map=this.map,byId=new Map(posts.map(post=>[post.id,post]));
    const singles=items=>items.map(post=>({lngLat:coordinate(post),kind:status(post),posts:[post],symbol:'gift'}));
    if(map.getZoom()>=14||expanded.size)return singles(posts);
    if(!map.isStyleLoaded())return null;
    const data={type:'FeatureCollection',features:posts.map(post=>({type:'Feature',id:post.id,properties:{nanumi_id:post.id,nanumi_ids:String(post.id)+'|'},geometry:{type:'Point',coordinates:coordinate(post)}}))};
    const signature=JSON.stringify(data);
    if(!map.getSource(this.id)){
      map.addSource(this.id,{type:'geojson',data,...window.NanumiWinterClusters.options,clusterProperties:{nanumi_ids:['concat',['get','nanumi_ids']]}});
      map.addLayer({id:this.id+'-index',type:'circle',source:this.id,paint:{'circle-radius':1,'circle-opacity':0}});
      this.signature=signature;return null;
    }
    if(signature!==this.signature){this.signature=signature;map.getSource(this.id).setData(data);return null;}
    if(!map.isSourceLoaded(this.id))return null;
    const seen=new Set(),pins=[];
    for(const feature of map.querySourceFeatures(this.id)){
      const properties=feature.properties||{},cluster=Boolean(properties.cluster);
      const key=cluster?'c'+properties.cluster_id:'p'+properties.nanumi_id;
      if(seen.has(key))continue;seen.add(key);
      const members=cluster?String(properties.nanumi_ids||'').split('|').filter(Boolean).map(Number):[Number(properties.nanumi_id)];
      const items=[...new Set(members)].map(id=>byId.get(id)).filter(Boolean);
      if(!items.length)continue;
      pins.push({lngLat:feature.geometry.coordinates,kind:items.length>=3?'multiple':status(items[0]),posts:items,symbol:'gift'});
    }
    return pins;
  }
};

'use strict';
// Native GeoJSON clustering; custom marker artwork stays in app.js.
window.NanumiWinterClusters=class {
  static options={cluster:true,clusterMaxZoom:12,clusterRadius:64,clusterMinPoints:2};
  constructor(map,onChange,id='nanumi-winter-giveaways'){
    this.map=map;this.id=id;this.signature=null;this.onChange=onChange;this.venues=new Map();this.lastPins=[];this.regionMembers=null;this.regionSnapshot=[];
    map.on('sourcedata',event=>{
      if(event.sourceId===this.id&&event.isSourceLoaded&&!this.queued){
        this.queued=true;requestAnimationFrame(()=>{this.queued=false;onChange();});
      }
    });
  }
  pins(posts,coordinate,status,expanded,venueKey=null,aggregate=false){
    if(venueKey){
      if(expanded.size&&this.lastPins.length){
        const current=new Map(posts.map(post=>[post.id,post]));
        const retained=this.lastPins.flatMap(pin=>{
          const members=pin.posts.map(post=>current.get(post.id)).filter(post=>post&&!expanded.has(post.id));
          if(!members.length)return [];
          return [{...pin,posts:members,kind:members.length>1?'multiple':status(members[0])}];
        });
        const opened=posts.filter(post=>expanded.has(post.id)).map(post=>({lngLat:coordinate(post),kind:status(post),posts:[post],symbol:'gift'}));
        return [...retained,...opened];
      }
      if(this.regionMembers){
        const current=new Map(posts.map(post=>[post.id,post]));
        const retained=this.regionSnapshot.flatMap(pin=>{
          const members=pin.posts.map(post=>current.get(post.id)).filter(post=>post&&!this.regionMembers.has(post.id));
          return members.length?[{...pin,posts:members,kind:members.length>1?'multiple':status(members[0])}]:[];
        });
        const venues=new Map();
        for(const post of posts.filter(post=>this.regionMembers.has(post.id))){const key=venueKey(post);if(!venues.has(key))venues.set(key,[]);venues.get(key).push(post);}
        const groups=[...venues.values()].map(items=>{const points=items.map(coordinate);return {lngLat:[points.reduce((n,p)=>n+p[0],0)/points.length,points.reduce((n,p)=>n+p[1],0)/points.length],kind:items.length>1?'multiple':status(items[0]),posts:items,symbol:'gift',winterRegion:false};});
        this.lastPins=[...retained,...groups];return this.lastPins;
      }
      const groups=new Map();
      for(const post of posts){const key=venueKey(post);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(post);}
      if(aggregate){
        const pins=[...groups].map(([key,items])=>{
          const points=items.map(coordinate),lngLat=[points.reduce((sum,p)=>sum+p[0],0)/points.length,points.reduce((sum,p)=>sum+p[1],0)/points.length];
          return {lngLat,kind:items.length>1?'multiple':status(items[0]),posts:items,symbol:'gift',winterRegion:String(key).startsWith('region:')};
        });
        this.lastPins=pins;return pins;
      }
      const pins=[];let pending=false;
      for(const [key,items] of groups){
        if(!this.venues.has(key))this.venues.set(key,new window.NanumiWinterClusters(this.map,this.onChange,this.id+'-venue-'+this.venues.size));
        const result=this.venues.get(key).pins(items,coordinate,status,expanded);
        if(result===null)pending=true;else pins.push(...result);
      }
      if(pending)return null;
      this.lastPins=pins;
      return pins;
    }
    const map=this.map,byId=new Map(posts.map(post=>[post.id,post]));
    const singles=items=>items.map(post=>({lngLat:coordinate(post),kind:status(post),posts:[post],symbol:'gift'}));
    // A clicked cluster opens only its own members, including across venue partitions.
    if(expanded.size)return singles(posts.filter(post=>expanded.has(post.id)));
    if(map.getZoom()>=13)return singles(posts);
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
    for(const feature of map.queryRenderedFeatures({layers:[this.id+'-index']})){
      const properties=feature.properties||{},cluster=Boolean(properties.cluster);
      const key=cluster?'c'+properties.cluster_id:'p'+properties.nanumi_id;
      if(seen.has(key))continue;seen.add(key);
      const members=cluster?String(properties.nanumi_ids||'').split('|').filter(Boolean).map(Number):[Number(properties.nanumi_id)];
      const items=[...new Set(members)].map(id=>byId.get(id)).filter(Boolean);
      if(!items.length)continue;
      pins.push({lngLat:feature.geometry.coordinates,kind:items.length>1?'multiple':status(items[0]),posts:items,symbol:'gift'});
    }
    return pins;
  }
};

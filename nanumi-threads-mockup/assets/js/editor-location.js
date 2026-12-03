'use strict';
window.NanumiEditorLocation={attach({map,lib,node,hasSelection,consented=false}){
  let watch=null,marker=null,disposed=false,follow=false,permission=null,epoch=0,userMoved=false;
  const message=text=>{const el=node.querySelector('.editor-location-message');if(el)el.textContent=text;};
  function clear(){epoch++;if(watch!==null)navigator.geolocation?.clearWatch(watch);watch=null;marker?.remove();marker=null;}
  function request(center=true){
    if(disposed)return;
    if(!navigator.geolocation){message('이 기기에서는 현재 위치를 확인할 수 없어요. 지도에서 직접 선택해 주세요.');return;}
    follow=center;
    if(watch!==null){clear();}
    const generation=++epoch;
    message('현재 위치를 확인하고 있어요…');
    watch=navigator.geolocation.watchPosition(({coords})=>{
      if(disposed||generation!==epoch)return;
      const position=[coords.longitude,coords.latitude];
      if(!marker){const element=document.createElement('span');element.className='editor-user-location';element.setAttribute('aria-label','내 위치');element.title='내 위치';marker=new lib.Marker({element}).setLngLat(position).addTo(map);}
      else marker.setLngLat(position);
      message('파란 점은 내 위치예요. 나눔할 곳을 지도에서 눌러 주세요.');
      if(follow){follow=false;map.easeTo({center:position,zoom:Math.max(map.getZoom(),16)});}
    },error=>{
      if(disposed||generation!==epoch)return;
      clear();
      message(error.code===1?'위치 권한이 꺼져 있어요. 지도에서 직접 만날 장소를 선택할 수 있어요.':'현재 위치를 확인하지 못했어요. 내 위치 버튼으로 다시 시도해 주세요.');
    },{enableHighAccuracy:true,maximumAge:15000,timeout:10000});
  }
  const stopFollowing=()=>{follow=false;userMoved=true;};
  const onPermission=()=>{if(permission?.state==='granted')request(!hasSelection()&&!userMoved);else if(permission?.state==='denied'){clear();message('위치 권한이 꺼져 있어요. 지도에서 직접 선택해 주세요.');}};
  const dispose=()=>{disposed=true;clear();permission?.removeEventListener?.('change',onPermission);};
  map.on('dragstart',stopFollowing);map.on('remove',dispose);
  if(navigator.permissions?.query)navigator.permissions.query({name:'geolocation'}).then(p=>{
    if(disposed)return;permission=p;p.addEventListener?.('change',onPermission);
    if(p.state==='granted'||consented&&p.state!=='denied')request(!hasSelection()&&!userMoved);
  }).catch(()=>{if(consented&&!disposed)request(!hasSelection()&&!userMoved);});
  else if(consented)request(!hasSelection()&&!userMoved);
  return {request,dispose};
}};

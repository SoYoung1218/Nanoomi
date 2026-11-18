'use strict';
window.NanumiPostEditor=(()=>{
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const day=value=>{const d=new Date(value);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
  const time=value=>{const d=new Date(value);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
  const rawGallery=p=>Array.isArray(p.photos)&&p.photos.length?p.photos.map(photo=>typeof photo==='string'?{url:photo,kind:'물품'}:{...photo}):[
    {url:p.photo,kind:'물품'},...(p.extraPhotos||[]).map(url=>({url,kind:'물품'})),{url:p.outfitPhoto,kind:'착장'},{url:p.locationPhoto,kind:'장소'}
  ].filter(photo=>photo.url);
  const gallery=p=>rawGallery(p).sort((a,b)=>['물품','착장','장소'].indexOf(a.kind)-['물품','착장','장소'].indexOf(b.kind));
  function validate(d){
    const errors={};
    if(!d.name?.trim())errors.name='어떤 물품을 나누나요? 물품 이름을 입력해 주세요.';
    if(!d.description?.trim())errors.description='나눔받을 팬에게 알려줄 내용을 적어 주세요.';
    if(!d.artist)errors.artist='관련 아티스트를 선택해 주세요.';
    if(!d.photos?.some(photo=>photo.kind==='물품'))errors.gallery='나눔 물품을 볼 수 있는 사진을 한 장 이상 추가해 주세요.';
    if(!d.place?.trim())errors.place='만날 장소를 입력해 주세요.';
    if(!Number.isFinite(d.x)||!Number.isFinite(d.y))errors.location='지도에서 나눔 위치를 콕 찍어 주세요.';
    if(!Number.isFinite(d.start)||!Number.isFinite(d.end))errors.date='나눔 날짜와 시작·종료 시간을 선택해 주세요.';
    else if(day(d.start)!==day(d.end)||d.end<=d.start)errors.endTime='종료 시간을 시작 시간보다 늦게 선택해 주세요.';
    if(!Number.isInteger(d.total)||d.total<1)errors.total='전체 수량은 1개 이상으로 입력해 주세요.';
    if(!Number.isInteger(d.remaining)||d.remaining<0||d.remaining>d.total)errors.remaining='남은 수량은 0개부터 전체 수량까지 입력할 수 있어요.';
    return errors;
  }
  const hint=name=>'<span class="post-field-error" id="post-error-'+name+'" role="alert"></span>';
  function photos(d){
    return '<div class="post-photo-slides" aria-label="등록한 사진을 좌우로 넘겨 확인" tabindex="0">'+(d.photos.length?d.photos.map((photo,i)=>'<article class="post-photo-slide"><span class="post-photo-badge">'+(i===0?'대표 사진':(i+1)+' / '+d.photos.length)+'</span><img src="'+esc(photo.url)+'" alt="'+esc(photo.kind)+' 사진 '+(i+1)+'"><div class="post-photo-tools"><label>사진 종류<select data-photo-kind="'+i+'">'+['물품','착장','장소'].map(kind=>'<option '+(kind===photo.kind?'selected':'')+'>'+kind+'</option>').join('')+'</select></label><div class="row"><button type="button" class="icon-btn" data-action="post-photo-left:'+i+'" aria-label="'+(i+1)+'번 사진 앞으로" '+(i===0?'disabled':'')+'>←</button><button type="button" class="icon-btn" data-action="post-photo-right:'+i+'" aria-label="'+(i+1)+'번 사진 뒤로" '+(i===d.photos.length-1?'disabled':'')+'>→</button><button type="button" class="btn" data-action="post-photo-delete:'+i+'" aria-label="'+(i+1)+'번 사진 삭제">삭제</button></div></div></article>').join(''):'<div class="post-photo-empty"><strong>🎁 나눔의 설렘을 사진으로 담아 주세요</strong><span>물품·착장·장소 사진을 한곳에 모아요.</span></div>')+'</div>';
  }
  function render(d,{artists,events,nickname,back,heading,button,icon}){
    const choices=events.filter(e=>e.artist===d.artist);
    return '<div class="narrow post-editor">'+back('form-back')+heading(d.id?'나눔 수정':'새 나눔 작성')+'<form class="form form-panel" data-form="post" novalidate>'
      +'<fieldset class="post-section"><legend>기본 정보</legend><label>나눔자 이름<input name="nickname" value="'+esc(nickname)+'" readonly aria-readonly="true"></label><label>나눔 물품 이름<input name="name" maxlength="70" required value="'+esc(d.name)+'" placeholder="어떤 물품을 나누나요?" aria-describedby="post-error-name">'+hint('name')+'</label><label>나눔 설명<textarea name="description" maxlength="5000" rows="4" required placeholder="나눔 조건과 팬에게 전할 내용을 적어 주세요." aria-describedby="post-error-description">'+esc(d.description)+'</textarea>'+hint('description')+'</label><label>관련 아티스트<select name="artist" required aria-describedby="post-error-artist"><option value="">아티스트 선택</option>'+artists.map(([name])=>'<option value="'+esc(name)+'" '+(name===d.artist?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>'+hint('artist')+'</label></fieldset>'
      +'<fieldset class="post-section"><legend>사진 등록 <small id="post-photo-count">'+d.photos.length+' / 10</small></legend><div id="post-photo-area">'+photos(d)+'</div><label class="post-gallery-add"><span aria-hidden="true">＋</span> 사진 추가<input class="post-gallery-input" aria-label="사진 추가" type="file" name="gallery" accept="image/jpeg,image/png,image/webp,image/gif" multiple aria-describedby="post-photo-help post-error-gallery"></label><small id="post-photo-help">최대 10장 · 사진당 2MB. 첫 번째 사진이 목록에 표시돼요.</small>'+hint('gallery')+'</fieldset>'
      +'<fieldset class="post-section"><legend>장소와 일정</legend><label>나눔 날짜<input type="date" name="date" value="'+day(d.start)+'" required aria-describedby="post-error-date">'+hint('date')+'</label><label>공연 회차 (선택)<select name="event"><option value="">공연 회차 선택 안 함</option>'+choices.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===d.event?'selected':'')+'>'+esc(e.round+' · '+e.date+' · '+e.venue)+'</option>').join('')+'</select></label><label>나눔 장소<input name="place" maxlength="150" required value="'+esc(d.place)+'" placeholder="만날 장소를 알려 주세요." aria-describedby="post-error-place">'+hint('place')+'</label><div class="field">'+button(icon('pin')+' 지도에서 위치 선택','pick','soft')+'<span class="place-picked">'+(Number.isFinite(d.x)?'지도 위치를 지정했어요.':'지도를 눌러 만날 위치를 선택해 주세요.')+'</span>'+hint('location')+'</div><div class="post-time-fields"><label>시작 시간<input type="time" name="startTime" value="'+time(d.start)+'" required></label><label>종료 시간<input type="time" name="endTime" value="'+time(d.end)+'" required>'+hint('endTime')+'</label></div></fieldset>'
      +'<fieldset class="post-section"><legend>수량과 진행 상태</legend><div class="post-time-fields"><label>전체 수량<input name="total" type="number" min="1" step="1" required value="'+d.total+'">'+hint('total')+'</label><label>남은 수량<input name="remaining" type="number" min="0" max="'+d.total+'" step="1" required value="'+d.remaining+'">'+hint('remaining')+'</label></div><label>진행 상태<select name="progress"><option value="auto" '+(!d.ended&&!d.paused?'selected':'')+'>시간에 맞춰 자동 표시</option><option value="away" '+(d.paused&&!d.ended?'selected':'')+'>자리 비움</option><option value="ended" '+(d.ended?'selected':'')+'>종료</option></select></label><small>시작 전에는 예정, 시작 후에는 진행 중으로 표시돼요. 남은 수량이 0개면 자동으로 종료돼요.</small></fieldset><p class="error" role="alert"></p><div class="post-submit-actions">'+button('미리보기','post-preview','soft')+'<button type="submit" class="btn primary">'+(d.id?'수정 저장':'등록하기')+'</button></div></form></div>';
  }
  return {gallery,validate,render,photos,day,time};
})();

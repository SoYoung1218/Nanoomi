'use strict';
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const locationConsent = document.querySelector('#location-consent');
const notificationConsent = document.querySelector('#notification-consent');
const glyph = {
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12m0-12H8a2.5 2.5 0 1 1 2.4-3.1L12 8Zm0 0h4a2.5 2.5 0 1 0-2.4-3.1L12 8Z"/>',
  home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
  map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  heart:'<path d="M20.8 4.8a5.2 5.2 0 0 0-7.4 0L12 6.2l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z"/>',
  saved:'<path fill="currentColor" d="M20.8 4.8a5.2 5.2 0 0 0-7.4 0L12 6.2l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z"/>',
  my:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
  right:'<path d="m9 6 6 6-6 6"/>', back:'<path d="m15 6-6 6 6 6"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5m-4-3a8 8 0 0 1 13-4l2 3M4 16l2 3a8 8 0 0 0 13-4"/>',
  location:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
};
const icon = (name) => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+glyph[name]+'</svg>';
const esc = (value='') => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storagePrefix = 'nanumi-threads-demo-';
const read = (key,fallback) => {try{return JSON.parse(localStorage.getItem(storagePrefix+key)) ?? fallback;}catch{return fallback;}};
const write = (key,value) => localStorage.setItem(storagePrefix+key,JSON.stringify(value));
const seedTime = read('seedTime',Date.now());
write('seedTime',seedTime);
const hour = 3600000;
const minute = 60000;
function dayEnd(time) {
  const end = new Date(time);
  end.setHours(23,59,0,0);
  return end.getTime();
}
function sameDay(start,end) {
  return Number.isFinite(start) && Number.isFinite(end)
    && new Date(start).toDateString() === new Date(end).toDateString();
}
const sampleEnd = dayEnd(seedTime);
const sampleStart = Math.max(new Date(seedTime).setHours(0,0,0,0),Math.min(seedTime-hour,sampleEnd-minute));
const defaultEvents = [
  {id:'d1',artist:'DAY6',name:'DAY6 CONCERT 〈My Day〉',venue:'KSPO DOME',round:'1회차',date:'11.14 (토) · 18:00',lat:37.51916,lng:127.127514},
  {id:'d2',artist:'DAY6',name:'DAY6 CONCERT 〈My Day〉',venue:'KSPO DOME',round:'2회차',date:'11.15 (일) · 17:00',lat:37.51916,lng:127.127514},
  {id:'s1',artist:'Stray Kids',name:'Stray Kids LIVE',venue:'고척스카이돔',round:'1회차',date:'11.21 (토) · 18:00',lat:37.4982,lng:126.8671},
  {id:'n1',artist:'NMIXX',name:'NMIXX LIVE',venue:'올림픽홀',round:'1회차',date:'11.28 (토) · 18:00',lat:37.5152,lng:127.1342},
  {id:'i1',artist:'IVE',name:'IVE LIVE',venue:'잠실실내체육관',round:'1회차',date:'11.29 (일) · 17:00',lat:37.513,lng:127.075},
];
const agencyGroups = [
  ['하이브', ['BTS', 'SEVENTEEN', 'TOMORROW X TOGETHER', 'ENHYPEN', 'LE SSERAFIM', 'NewJeans', '&TEAM', 'BOYNEXTDOOR', 'TWS', 'ILLIT', 'KATSEYE', 'aoen', 'CORTIS']],
  ['SM', ['TVXQ!', 'SUPER JUNIOR', 'GIRLS’ GENERATION', 'SHINee', 'EXO', 'Red Velvet', 'NCT 127', 'NCT DREAM', 'WayV', 'aespa', 'RIIZE', 'NCT WISH', 'Hearts2Hearts', 'XngHan&Xoul']],
  ['JYP', ['DAY6', 'Stray Kids', 'NMIXX', '2PM', 'TWICE', 'BOY STORY', 'ITZY', 'NiziU', 'Xdinary Heroes', 'GIRLSET', 'NEXZ', 'KickFlip', 'CIIU', 'oftheblue']],
  ['YG', ['BIGBANG', 'BLACKPINK', 'TREASURE', 'BABYMONSTER', 'WINNER']],
];
const defaultArtists = agencyGroups.flatMap(([company, groups])=>groups.map(name=>[name,company]));
const artistSearchAliases = new Map(Object.entries({
  BTS:['방탄소년단','비티에스'], SEVENTEEN:['세븐틴'], 'TOMORROW X TOGETHER':['투모로우바이투게더','투바투','TXT'],
  ENHYPEN:['엔하이픈'], 'LE SSERAFIM':['르세라핌'], NewJeans:['뉴진스'], '&TEAM':['앤팀'],
  BOYNEXTDOOR:['보이넥스트도어','보넥도'], TWS:['투어스'], ILLIT:['아일릿'], KATSEYE:['캣츠아이'], aoen:['아오엔'], CORTIS:['코르티스'],
  'TVXQ!':['동방신기'], 'SUPER JUNIOR':['슈퍼주니어','슈주'], 'GIRLS’ GENERATION':['소녀시대','SNSD'],
  SHINee:['샤이니'], EXO:['엑소'], 'Red Velvet':['레드벨벳'], 'NCT 127':['엔시티 127','엔시티 일이칠'],
  'NCT DREAM':['엔시티 드림'], WayV:['웨이션브이'], aespa:['에스파'], RIIZE:['라이즈'],
  'NCT WISH':['엔시티 위시'], Hearts2Hearts:['하츠투하츠'], 'XngHan&Xoul':['승한 앤 소울','승한앤소울'],
  DAY6:['데이식스'], 'Stray Kids':['스트레이 키즈','스키즈','SKZ'], NMIXX:['엔믹스'], '2PM':['투피엠'], TWICE:['트와이스'],
  'BOY STORY':['보이스토리'], ITZY:['있지'], NiziU:['니쥬'], 'Xdinary Heroes':['엑스디너리 히어로즈','엑디즈'],
  GIRLSET:['걸셋'], NEXZ:['넥스지'], KickFlip:['킥플립'], CIIU:['씨유','시유'], oftheblue:['오브더블루'],
  BIGBANG:['빅뱅'], BLACKPINK:['블랙핑크','블핑'], TREASURE:['트레저'], BABYMONSTER:['베이비몬스터','베몬'],
  WINNER:['위너'], IVE:['아이브'],
}));
const normalizeArtistSearch = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function matchesArtistSearch(name,query) {
  return [name,...(artistSearchAliases.get(name)??[])].some(label=>normalizeArtistSearch(label).includes(query));
}
const agencyName = name => name==='하이브(HYBE)' ? '하이브' : name.replace(/^(SM|JYP|YG)엔터테인먼트$/, '$1');
let events=read('catalog-events',defaultEvents);
const artistCatalog = new Map(defaultArtists.map(([name,company])=>[name.toLowerCase(),[name,company]]));
for (const [name,company] of read('catalog-artists',[])) {
  const key=name.toLowerCase();
  if (!artistCatalog.has(key)) artistCatalog.set(key,[name,agencyName(company)]);
}
let artists=[...artistCatalog.values()];
const selectableAgencies = agencyGroups.map(([company])=>company);
let agencies=[...new Set([...selectableAgencies,
  ...read('catalog-agencies',[]).map(agencyName), ...artists.map(([,company])=>company)])];
let threadsPosts=read('threads-posts',[]);
let threadsError=false;
const threadsSearch=new Map();
const typeNames = ['아티스트 추가','소속사 정보 수정','공연 추가·수정','앱 이용 의견','기타'];
const statusText = {live:'진행 중',away:'자리 비움',upcoming:'예정',sold:'품절',ended:'종료'};
const statusOrder = ['live','away','upcoming','sold','ended'];
const sample = (id,name,place,remaining,total,art,x,y,options={}) => ({
  id,event:'d1',owner:id===1?'demo@nanugil.test':'myday@nanugil.test',name:window.fansGoods[id-1]?.name||name,place,remaining,total,art,x,y,photo:window.fansGoods[id-1]?.file,
  start:sampleStart,end:sampleEnd,version:seedTime,
  description:'마이데이와 함께하고 싶어 준비했어요. 현장에서 한 분당 하나씩 무료로 나눠드려요!',
  ...options,
});
let posts = read('posts',[
  sample(1,'데니멀즈 포토카드 세트','동문 2번 게이트 앞',24,50,0,646,484),
  sample(2,'데니멀즈 스티커 팩','KSPO DOME 정문 오른쪽',18,30,1,402,541),
  sample(3,'데니멀즈 미니 키링','서문 1번 게이트 옆',8,25,2,276,353,{paused:true}),
  sample(4,'데니멀즈 기념 티켓','동문 2번 게이트 앞',12,20,3,646,484),
  sample(5,'데니멀즈 미니 엽서','만남의 광장 안내판 앞',20,20,0,675,258,{start:sampleEnd+minute+hour*10,end:sampleEnd+minute+hour*12}),
  sample(6,'데니멀즈 떡메모지','북문 계단 아래',0,30,1,359,225),
  sample(7,'데니멀즈 북마크','남문 안내 부스 옆',0,20,3,507,675,{ended:true}),
  sample(8,'데니멀즈 미니 포토카드','동문 2번 게이트 앞',16,30,2,646,484,{event:'d2'}),
]);
if(!read('pagination-samples-added',false)){
  const extraPosts = [
    sample(9,'데니멀즈 투명 포토카드','동문 2번 게이트 앞',15,30,0,646,484),
    sample(10,'DAY6 응원 스티커','KSPO DOME 정문 오른쪽',12,20,1,402,541),
    sample(11,'데니멀즈 미니 포스터','서문 1번 게이트 옆',8,15,2,276,353),
    sample(12,'DAY6 포토 프레임','만남의 광장 안내판 앞',18,25,3,675,258),
    sample(13,'데니멀즈 원형 배지','남문 안내 부스 옆',9,20,0,507,675),
  ];
  posts = [...posts,...extraPosts.filter(example=>!posts.some(post=>post.id===example.id))];
  write('posts',posts);
  write('pagination-samples-added',true);
}
for (const p of posts) {
  if (p.id >= 1 && p.id <= 8 && p.end === seedTime+hour*96) {
    p.start = p.id===5 ? sampleEnd+minute+hour*10 : sampleStart;
    p.end = p.id===5 ? sampleEnd+minute+hour*12 : sampleEnd;
  }
}
// Keep the untouched demo giveaways usable when reopening the mockup on a later day.
const today = Date.now();
const todayEnd = dayEnd(today);
if (todayEnd > sampleEnd) {
  for (const p of posts) {
    if (p.id < 1 || p.id > 13 || p.version !== seedTime) continue;
    const originalEnd = p.id === 5 ? sampleEnd+minute+hour*12 : sampleEnd;
    if (p.end !== originalEnd) continue;
    p.start = p.id === 5 ? todayEnd+minute+hour*10 : Math.max(new Date(today).setHours(0,0,0,0),today-hour);
    p.end = p.id === 5 ? todayEnd+minute+hour*12 : todayEnd;
  }
}
let requests = read('requests',[
  {id:3,user:'demo@nanugil.test',type:typeNames[0],title:'아티스트 정보 추가',body:'새로운 아티스트를 선택할 수 있게 추가해주세요.',status:'접수',date:seedTime},
  {id:2,user:'demo@nanugil.test',type:typeNames[2],title:'공연 2회차 추가',body:'추가 공연 일정을 확인해주세요.',status:'검토 중',date:seedTime-hour*24},
  {id:1,user:'demo@nanugil.test',type:typeNames[1],title:'소속사 정보 수정',body:'공식 공지를 확인해주세요.',status:'미반영',result:'공식 정보를 확인할 수 없습니다. 확인할 수 있는 정보를 요청 내용에 보완해주세요.',date:seedTime-hour*48},
  {id:0,user:'demo@nanugil.test',type:typeNames[2],title:'공연장 표기 수정',body:'공연장 이름을 공식 공지와 동일하게 맞춰주세요.',status:'반영',result:'공식 공지를 확인하고 공연장 표기를 수정했습니다.',date:seedTime-hour*72},
]);
const localMapPreview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const interestDemo = localMapPreview && new URLSearchParams(location.search).get('demo')==='interests';
const authConfig = interestDemo ? null : window.nanumiAuthConfig;
const oauthReturnKey = 'nanumi-oauth-return';
const demoAuth = !authConfig;
let authClient = null;
const demoEmail = 'demo@nanugil.test';
const localAccount = email => read('test-account:'+email,null);
const localSession = demoAuth ? read('user','') : '';
let user = localSession && (localSession===demoEmail || localAccount(localSession)) ? localSession : '';
let favorites = read('favorites',{});
let favoriteAgencies = read('favorite-agencies',{});
let wishes = read('wishes',{});
let screen = location.hash==='#login' ? 'login' : 'home', concert = 'd1', artist = events.find(e=>e.id===concert)?.artist, filter = 'all', current = 0;
let previous = {screen:'home',current:0}, authReturn = previous, signupFlow = false, interestDraft = [];
let agencyDraft=[];
let radius = 500, includeClosed = false, selected = [];
const mapRadii = [150,300,500,1000];
let formDraft = null, requestDraft = null, mapMode, nearby = null;
let pickedPoint;
let locationRequest=0;
let offline = !navigator.onLine, simulatedOffline = false, failNext = false, conflictNext = false, loadError = false;
let checkedAt = Date.now(), toastTimer;
const event = () => events.find(e=>e.id===concert);
const post = () => posts.find(p=>p.id===current);
const own = p => Boolean(user && p?.owner===user);
const status = (p,now=Date.now()) => p.ended||now>=p.end?'ended':now<p.start?'upcoming':p.remaining===0?'sold':p.paused?'away':'live';
const badge = p => '<span class="badge '+status(p)+'">'+statusText[status(p)]+'</span>';
const date = time => new Date(time).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
const clock = time => new Date(time).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
const inputDate = time => new Date(time-new Date(time).getTimezoneOffset()*60000).toISOString().slice(0,16);
const button = (label,action,style='',extra='') => '<button type="button" class="btn '+style+'" data-action="'+action+'" '+extra+'>'+label+'</button>';
const iconButton = (symbol,label,action) => '<button type="button" class="icon-btn" data-action="'+action+'" aria-label="'+label+'" title="'+label+'">'+icon(symbol)+'</button>';
const pill = (label,action,on,pinned=false) => '<button type="button" class="pill '+(on?'on':'')+(pinned?' pinned-pill':'')+'" aria-pressed="'+Boolean(on)+'" data-action="'+esc(action)+'">'+(pinned?'<span class="pin-star" aria-label="관심 고정">★</span> ':'')+esc(label)+'</button>';
function artistLogo(name){
  const asset=window.artistLogos?.[name];
  return asset
    ? '<img class="home-brand-logo'+(asset.white?' home-brand-logo-light':'')+'" src="'+esc(asset.file)+'" alt="" draggable="false">'
    : '<span class="home-wordmark" aria-hidden="true">'+esc(name)+'</span>';
}
function homeLogoPill(name,action,active,pinned){
  const pin=pinned?'<span class="pin-star" aria-hidden="true">★</span>':'';
  return '<button type="button" class="pill home-logo-pill'+(active?' on':'')+(pinned?' pinned-pill':'')+'"'
    +' aria-label="'+esc(name+(pinned?' · 관심 고정':''))+'" title="'+esc(name)+'" aria-pressed="'+active+'" data-action="'+esc(action)+'">'
    +pin+artistLogo(name)+'</button>';
}
const heading = (title,subtitle='') => '<div class="heading"><h1>'+title+'</h1>'+(subtitle?'<p class="muted">'+subtitle+'</p>':'')+'</div>';
const back = (action='back') => '<div class="back">'+button(icon('back')+' 뒤로',action)+'</div>';
const empty = (label,action='') => '<div class="empty">'+label+action+'</div>';
const art = p => p.photo ? '<img class="art" src="'+esc(p.photo)+'" alt="'+esc(p.name)+'">' : '<div class="art a'+p.art+'" role="img" aria-label="DAY6 데니멀즈 굿즈"></div>';
const qty = p => '<span class="qty">'+p.remaining+'개</span>';
const hasWish = p => (wishes[user]||[]).includes(p.id);
const wishBtn = p => iconButton(hasWish(p)?'saved':'heart',hasWish(p)?'찜 해제':'찜하기','wish:'+p.id);
function card(p,showEvent=false,pinned=false) {
  const show = events.find(e=>e.id===p.event);
  return '<article class="card'+(pinned?' wish-pinned':'')+'">'+art(p)+'<button type="button" class="card-body" data-action="detail:'+p.id+'">'+badge(p)+(pinned?' <span class="wish-pin-label">찜한 나눔</span>':'')+'<h3>'+esc(p.name)+'</h3><small>남은 수량 '+qty(p)+' · '+esc(showEvent?show.name+' '+show.round:p.place)+'</small></button>'+wishBtn(p)+'</article>';
}
function flash(message) {
  const box = document.querySelector('#toast');
  box.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{box.textContent='';},3200);
}
function move(next,reset=true) {
  if(next!=='login'&&location.hash==='#login')history.replaceState(history.state,'',location.href.split('#')[0]);
  screen = next;
  render();
  if(reset) window.scrollTo(0,0);
}
function requireUser(next) {
  if(user) return false;
  authReturn = next;
  move('login');
  return true;
}
function openDetail(id) {
  previous = {screen,current};
  current = id;
  move('detail');
}
function restore(target) {
  current = target.current;
  move(target.screen);
}
function returnAfterAuth() {
  if(!read('notification-permission',null)){
    notificationConsent.showModal();
    return;
  }
  restoreAfterAuth();
}
function restoreAfterAuth() {
  if(authReturn.screen==='form'&&!formDraft){startForm();return;}
  if(authReturn.screen==='request'&&!requestDraft)requestDraft=newRequest();
  restore(authReturn);
}
function mapReset() {
  resetMapCamera(); selected=[]; nearby=null;
  locationRequest++;
}
function changeEvent(id,updateScreen=true) {
  concert=id; listPages.delete('home'); mapReset(); loadError=false;
  if(updateScreen)render();
}
const listPageSize = 10;
const listPages = new Map();
function paginate(items, key) {
  const total = Math.max(1, Math.ceil(items.length / listPageSize));
  const page = Math.min(listPages.get(key) ?? 1, total);
  listPages.set(key, page);
  const start = (page - 1) * listPageSize;
  const controls = total > 1 ? '<nav class="list-pagination" aria-label="나눔 목록 페이지">'
    +button('이전','list-page:'+(page-1),'soft',page===1?'disabled':'')
    +'<span role="status">'+page+' / '+total+' 페이지</span>'
    +button('다음','list-page:'+(page+1),'soft',page===total?'disabled':'')+'</nav>' : '';
  return {items:items.slice(start, start + listPageSize), controls};
}
function nav() {
  const tabs = [['home','홈','home'],['map','지도','map'],['wishes','찜','heart'],['my','마이','my']];
  const active = ['community','requests','request','requestDetail','communityThreads','mine','interests','admin','catalog'].includes(screen)?'my':screen==='detail'?previous.screen:screen;
  return '<nav class="nav" aria-label="하단 메뉴"><div class="wrap">'+tabs.map(([id,label,symbol])=>'<button data-action="tab:'+id+'" class="'+(active===id?'active':'')+'" '+(active===id?'aria-current="page"':'')+'><span>'+icon(symbol)+'</span>'+label+'</button>').join('')+'</div></nav>';
}
function banner() {
  return offline||simulatedOffline?'<div class="notice">연결 끊김 · 마지막 확인 '+clock(checkedAt)+' '+button('다시 연결','reconnect','soft')+'</div>':'';
}
function home() {
  const selectedArtist = artist;
  const selectedAgency = artists.find(([name])=>name===selectedArtist)?.[1];
  const pinnedAgencies=(user?favoriteAgencies[user]||[]:[]).filter(name=>selectableAgencies.includes(name));
  const companies=[...new Set([...pinnedAgencies,...selectableAgencies])];
  const pinned = [...new Set(user ? favorites[user]||[] : [])].filter(name=>artists.some(([artistName])=>artistName===name));
  const groups = artists.filter(([,company])=>company===selectedAgency).map(([name])=>name);
  const orderedGroups = [...pinned.filter(name=>groups.includes(name)), ...groups.filter(name=>!pinned.includes(name))];
  const list = posts.filter(p=>p.event===concert&&(filter==='all'||status(p)===filter)).sort((a,b)=>Number(hasWish(b))-Number(hasWish(a))||statusOrder.indexOf(status(a))-statusOrder.indexOf(status(b)));
  const page = paginate(list, 'home');
  const e = event();
  return '<div class="heading home-heading"><h1>나눔 둘러보기</h1><img class="home-mascot" src="nanumi-mascot.png" alt="" width="40" height="44"></div>'
    +'<div class="artist-filters"><div class="filter-rail" role="group" aria-label="소속사" data-filter-rail="agency"'+(pinnedAgencies.length?' data-pinned-artists':'')+'>'
    +companies.map(company=>homeLogoPill(company,'home-agency:'+company,selectedAgency===company,pinnedAgencies.includes(company))).join('')+'</div>'
    +'<div class="artist-controls"><div class="filter-rail" role="group" aria-label="아이돌" data-filter-rail="artist">'
    +orderedGroups.map(name=>homeLogoPill(name,'artist:'+name,selectedArtist===name,pinned.includes(name))).join('')+'</div>'
    +iconButton('search','아티스트 검색 및 소속사 필터','artists')+'</div></div>'
    +(e?'<section class="concert"><div><small>'+icon('calendar')+' 선택한 공연</small><h2>'+esc(e.name)+'</h2><p>'+e.date+' · '+e.round+' &nbsp; '+icon('pin')+' '+esc(e.venue)+'</p></div>'+button('공연 회차 변경 '+icon('right'),'concert')+'</section>'
    +'<section><div class="section-heading"><h2 id="giveaway-list-heading" tabindex="-1">나눔 목록</h2></div>'
    +'<div class="chips">'+[['all','전체'],...statusOrder.map(k=>[k,statusText[k]])].map(([k,label])=>pill(label,'filter:'+k,k===filter)).join('')+'</div>'
    +'<div class="cards">'+(loadError?empty('나눔 목록을 불러오지 못했습니다.',button('다시 시도','retry','soft')):list.length?page.items.map(p=>card(p,false,hasWish(p))).join(''):empty(filter==='all'?'이 공연에 등록된 나눔이 없습니다':'선택한 상태의 나눔이 없습니다'))+'</div>'+(loadError?'':page.controls)+'</section>'
    :'<div class="section-heading"></div>'+empty('선택한 아티스트의 공연 회차가 없습니다.'));
}
const venueMapStyle='https://tiles.openfreemap.org/styles/liberty';
const initialMapZoom=15;
const liveMaps=new Map();
let mapCamera=null;
function mapView(mode) {
  const full=mode==='full';
  return '<div class="map venue-map-map '+(mode==='preview'?'':'large')+'" data-map="'+mode+'" data-venue="'+esc(event().id)+'">'
    +'<div class="venue-map-surface" aria-label="공연장 주변 나눔 지도"></div>'
    +(full?'<span class="venue-fixed-label">'+esc(event().venue)+'</span>':'')
    +'<p class="venue-map-error" role="status" hidden>공연장 지도를 불러오지 못했어요.</p>'
    +(mode==='preview'?'':'<div class="controls">'+iconButton('plus','확대','zoom-in')+iconButton('minus','축소','zoom-out')+(full?iconButton('location','내 위치','location'):'')+'</div>')+'</div>';
}
function mapGiveawayCard(p) {
  return '<article class="map-result" tabindex="-1"><div class="map-dock-info">'+art(p)
    +'<div>'+badge(p)+'<h3>'+esc(p.name)+'</h3><p>'+esc(p.place)+'</p></div></div>'
    +'<p class="map-dock-quantity">남은 수량 <strong>'+esc(String(p.remaining))+'개</strong></p>'
    +button('상세 보기 →','detail:'+p.id,'primary','aria-label="'+esc(p.name+' 상세 보기')+'"')+'</article>';
}
function mapScreen() {
  const e=event();
  if(!e)return heading('나눔 지도')+empty('먼저 홈에서 공연 회차를 선택해주세요.',button('홈으로','tab:home','soft'));
  const visible = mapPosts('full');
  const items = visible.filter(p=>selected.includes(p.id))
    .sort((a,b)=>statusOrder.indexOf(status(a))-statusOrder.indexOf(status(b)));
  return '<div class="giveaway-map-screen"><div class="map-event-row">'+button('<i class="dot"></i>'+esc(e.venue+' · '+e.round)+' <span aria-hidden="true">⌄</span>','concert','map-event-button','aria-label="공연 회차 변경"')+button(icon('refresh')+' 새로고침','map-refresh','map-refresh-button')+'</div>'
    +'<div class="map-toolbar"><label><input class="switch" type="checkbox" data-change="closed" '+(includeClosed?'checked':'')+'>품절·종료 포함</label>'
    +'<div class="map-radius-controls filter-rail" role="group" aria-label="공연장 중심 직선거리 반경">'
    +mapRadii.map(n=>pill(n===1000?'1 km':n+' m','map-radius:'+n,radius===n)).join('')
    +'</div></div>'
    +'<p class="map-count" role="status">'+(items.length?'선택한 나눔 '+items.length+'건':'공연장 주변 나눔 '+visible.length+'건')+'</p>'
    +'<section class="map-panel venue-map-panel" aria-label="'+esc(e.venue)+' 나눔 지도">'+mapView('full')
    +(items.length?'<div class="map-dock" role="region" aria-label="선택한 나눔 '+items.length+'건" tabindex="0">'+items.map(mapGiveawayCard).join('')+'</div>':'')
    +'</section>'
    +(!visible.length?empty('이 반경에 나눔이 없어요. 반경을 넓히거나 공연 회차를 바꿔보세요.'):'')
    +'<div class="legend venue-map-legend" aria-label="나눔 상태 범례"><span><i class="dot"></i>진행 중</span><span><i class="dot away"></i>자리 비움</span><span><i class="dot upcoming"></i>예정</span><span><i class="dot closed"></i>품절·종료</span></div>'
    +'</div>';
}
function threadsShare(p,e) {
  const text = [
    '[나누미 · 현장 나눔]',
    p.name,
    e.name+' · '+e.round,
    date(p.start)+' ~ '+clock(p.end),
    e.venue+' · '+p.place,
    statusText[status(p)]+' · 남은 수량 '+p.remaining+'개',
  ].join('\n');
  return threadsPostUrl(text);
}
function threadsPostUrl(text) {
  const characters = Array.from(text);
  const draft = characters.length > 500 ? characters.slice(0,499).join('')+'…' : text;
  return 'https://www.threads.com/intent/post?text='+encodeURIComponent(draft);
}
function detail() {
  const p=post();
  if(!p)return back()+empty('나눔 게시글을 찾을 수 없습니다.');
  const e=events.find(e=>e.id===p.event);
  const info = (key,value)=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>';
  const hasLocation = e && Number.isFinite(p.x) && Number.isFinite(p.y);
  const gallery = hasLocation
    ? '<section class="detail-gallery" aria-label="나눔 사진과 위치"><div class="detail-slides" tabindex="0" aria-label="옆으로 넘겨 위치 보기">'
      +'<div class="detail-slide" aria-label="물품 사진">'+art(p)+'</div>'
      +'<div class="detail-slide" aria-label="나눔 위치"><div class="map detail-location-map" data-map="detail" data-venue="'+esc(e.id)+'" data-post="'+p.id+'">'
      +'<div class="venue-map-surface" aria-label="나눔 장소 지도"></div><p class="venue-map-error" role="status" hidden>지도를 불러오지 못했어요.</p>'
      +'<span class="detail-location-label">'+esc(p.place)+'</span></div>'+'</div></div>'
      +'<div class="detail-gallery-actions">'+button('물품 사진','detail-slide:0','soft')+button('나눔 위치','detail-slide:1','soft')+'</div></section>'
    : art(p);
  return back()+'<div class="detail-grid">'+gallery+'<section class="detail-copy"><div class="row between"><div>'+badge(p)+' <small>'+esc(e.artist)+' · '+e.round+'</small></div>'+wishBtn(p)+'</div><h1>'+esc(p.name)+'</h1><p>'+esc(p.description)+'</p>'
    +'<div class="panel"><dl>'+info('공연 회차',esc(e.name)+' · '+e.round)+info('나눔 시간',date(p.start)+' ~ '+date(p.end))+info('전체 수량',p.total+'개')
    +info('남은 수량','<span class="stock-tools">'+qty(p)+iconButton('refresh','이 나눔의 남은 수량 새로고침','detail-refresh')+'</span>')+info('마지막 수정',date(p.version))+info('나눔 장소',esc(p.place))+'</dl></div>'
    +button(icon('map')+' 지도에서 보기','locate:'+p.id,'primary')
    +'<a class="btn threads-share" href="'+threadsShare(p,e)+'">Threads에 공유</a>'
    +(own(p)?'<section class="panel stack"><h3>내 나눔 관리</h3><div class="chips">'+button('수량 수정','quantity','soft')
      +(status(p)==='live'||status(p)==='away'?button(p.paused?'나눔 재개':'자리 비움','pause'):'')
      +(status(p)!=='ended'?button('나눔 종료','confirm:end','danger'):'')+button('게시글 수정','edit')+button('삭제','confirm:delete','danger')+'</div></section>':'')+'</section></div>';
}
const socialProviders = [
  {id:'kakao',name:'카카오톡',symbol:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4C6.8 4 3 7 3 10.7c0 2.3 1.4 4.2 3.7 5.4l-.8 3.1a.4.4 0 0 0 .6.4l3.5-2.4c.6.1 1.3.2 2 .2 5 0 9-3 9-6.7S17 4 12 4Z"/></svg>'},
  {id:'apple',name:'Apple',symbol:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.2 5.1c.7-.9 1.1-1.9 1-2.9-1 .1-2.2.7-2.9 1.5-.7.7-1.2 1.8-1 2.8 1.1.1 2.2-.6 2.9-1.4ZM19.8 17.7c-.5 1.1-1.2 2.5-2.1 3.3-.8.7-1.5.6-2.6.1-.9-.4-1.7-.5-2.6-.1-1.1.5-2 .7-2.8-.1-1.5-1.4-3-4.1-3.3-6.7-.4-3.2 1.3-5.4 3.5-5.8 1.3-.2 2.3.7 3.3.7s2.1-1 3.5-.8c1.3.1 2.4.8 3.1 1.8-2.8 1.7-2.6 5.7 0 7.1Z"/></svg>'},
  {id:'google',name:'Google',symbol:'<span aria-hidden="true">G</span>'},
  {id:'threads',provider:'custom:threads',name:'Threads',symbol:'<span aria-hidden="true">@</span>'},
];
function socialLogin() {
  return '<section class="social-login" aria-labelledby="social-title"><h2 id="social-title">SNS 계정으로 간편 로그인</h2><div class="social-options">'
    +socialProviders.map(({id,name,symbol})=>'<button type="button" class="social-button" data-action="social-login:'+id+'"><span class="social-gift '+id+'"><i></i>'+symbol+'</span><span>'+name+'</span></button>').join('')
    +'</div><p id="social-login-status" class="social-status" role="status"></p></section>';
}
function auth() {
  const signup = screen==='signup';
  const numiWalk='<div class="numi-walk" role="img" aria-label="선물 요정 누미가 발자국을 따라 걸어가 보따리 안으로 들어가는 모습">'
    +'<span class="numi-trail" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>'
    +'<span class="numi-sack-opening" aria-hidden="true"></span>'
    +'<span class="numi-character"><img class="auth-mascot" src="nanumi-mascot.png" alt="" width="120" height="131"></span>'
    +'<span class="numi-sack" aria-hidden="true"><i></i></span></div>';
  return '<div class="auth">'+numiWalk+heading('나누미',signup?'이메일로 가입하고 관심 아티스트를 골라보세요.':'누미랑 같이 나누미')
    +'<form class="form form-panel" data-form="'+screen+'"><label>이메일<input type="email" name="email" autocomplete="email" placeholder="myday@example.com" required></label>'
    +'<label>비밀번호<input type="password" name="password" autocomplete="'+(signup?'new-password':'current-password')+'" placeholder="비밀번호 입력" aria-describedby="auth-error" required></label><p id="auth-error" class="error" role="alert"></p>'
    +'<button class="btn primary">'+(signup?'회원가입':'로그인')+'</button></form>'
    +(signup?'<div class="auth-links">'+button('로그인','login')+button('둘러보기','tab:home')+'</div>':socialLogin()+'<div class="auth-links">'+button('회원가입','signup','auth-signup')+button('둘러보기','tab:home')+'</div>')
    +(demoAuth&&!signup?'<div class="demo auth-demo">'
      +(localMapPreview&&new URLSearchParams(location.search).get('demo')==='interests'?button('관심 아티스트 설정 체험','demo-interests','primary'):'')
      +button('관리자 모드','demo-admin-login','soft')+'</div>':'')+'</div>';
}
function menu(label,action,caption='') {
  return '<button class="menu-row" data-action="'+action+'"><span><strong>'+label+'</strong>'+(caption?'<br><small>'+caption+'</small>':'')+'</span>'+icon('right')+'</button>';
}
function my() {
  const unread=requests.filter(r=>r.unreadByAdmin).length;
  return '<div class="narrow">'+heading('마이')+'<div class="stack">'+(user?'<section class="panel"><h3>'+esc(user)+'</h3><p class="muted">관심 아티스트 '+(favorites[user]||[]).length+'팀</p></section>'+menu('관심 아티스트 설정','interests')+menu('내 나눔 관리','mine'):menu('로그인','login')+menu('회원가입','signup'))
    +menu('커뮤니티 게시판','community','정보 추가·수정 요청 및 앱 이용 의견')+(user==='demo@nanugil.test'?menu('관리자 요청 알림','admin',unread?'새 요청 '+unread+'건':'새 요청 없음'):'')+(user?menu('로그아웃','logout'):'')
    +'</div></div>';
}
function artistFields() {
  const choosing=screen==='interests';
  const listAttributes=choosing?' tabindex="0" role="region" aria-label="아티스트 목록"':'';
  const search='<label>그룹명 검색<input type="search" id="artist-search" placeholder="한글 또는 영문 그룹명"></label>';
  const filters=choosing
    ? '<div id="interest-agencies" class="filter-rail" role="group" aria-label="소속사"></div>'
    : '<label>소속사<select id="agency"><option value="">소속사 선택</option>'+selectableAgencies.map(a=>'<option>'+esc(a)+'</option>').join('')+'</select></label>';
  return '<div class="form">'+(choosing?filters+search:search+filters)
    +'<div class="stack" id="artist-list"'+listAttributes+'></div></div>';
}
function artistCardImage(name) {
  const photo=window.artistPhotos?.[name];
  return '<span class="interest-artist-logo" aria-hidden="true">'+artistLogo(name)+'</span>'
    +(photo?'<img class="interest-artist-photo" src="'+esc(photo)+'" alt="" loading="lazy" draggable="false">':'');
}
function interestArtistCard(name) {
  const selected=interestDraft.includes(name);
  return '<button type="button" class="interest-artist-option" aria-pressed="'+selected+'" data-action="'+esc('interest:'+name)+'">'
    +artistCardImage(name)
    +'<span class="interest-artist-name">'+esc(name)+'</span>'
    +'<span class="interest-artist-check" aria-hidden="true">✓</span></button>';
}
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement&&e.target.classList.contains('interest-artist-photo'))e.target.remove();
},true);
function artistResults() {
  const target=document.querySelector('#artist-list');
  if(!target)return;
  const query=normalizeArtistSearch(document.querySelector('#artist-search').value);
  const choosing=screen==='interests';
  const agency=document.querySelector('#agency')?.value;
  const list=artists.filter(([name,company])=>selectableAgencies.includes(company)
    &&(!agency||company===agency)
    &&(!choosing||!agencyDraft.length||agencyDraft.includes(company))
    &&matchesArtistSearch(name,query));
  if(choosing){
    const agencies=document.querySelector('#interest-agencies');
    const activeAction=agencies.contains(document.activeElement)?document.activeElement.dataset.action:null;
    const scrollLeft=agencies.scrollLeft;
    agencies.innerHTML=selectableAgencies.map(name=>pill(name,'interest-agency:'+name,agencyDraft.includes(name))).join('');
    agencies.scrollLeft=scrollLeft;
    if(activeAction)Array.from(agencies.children).find(item=>item.dataset.action===activeAction)?.focus({preventScroll:true});
  }
  const focusedAction=target.contains(document.activeElement)?document.activeElement.dataset.action:null;
  target.classList.toggle('interest-artist-grid',choosing&&list.length>0);
  target.innerHTML=list.length?list.map(([name,company])=>choosing
    ? interestArtistCard(name)
    : menu(esc(name),'artist:'+name,company)).join(''):empty('일치하는 아티스트가 없습니다.');
  if(focusedAction)Array.from(target.querySelectorAll('[data-action]')).find(item=>item.dataset.action===focusedAction)?.focus({preventScroll:true});
  const count=document.querySelector('#interest-count');
  if(count)count.textContent=interestDraft.length
    ? interestDraft.length+'팀 선택 저장' : '저장';
}
function interests() {
  return '<section class="narrow interest-screen" aria-label="관심 소속사·아티스트">'
    +'<div class="interest-actions">'+button(signupFlow?'건너뛰기':'마이로 돌아가기','interests-finish')+'</div>'
    +'<h1 class="interest-title">관심있는 아티스트를 골라보세요</h1>'
    +artistFields()+'<div class="interest-footer">'
    +button('<span id="interest-count" aria-live="polite">저장</span>','interests-finish:save','primary')
    +'</div></section>';
}
function eventOptions(value,choices=events,compact=false) {
  return choices.map(e=>'<option value="'+e.id+'" '+(e.id===value?'selected':'')+'>'+esc(compact?e.artist+' · '+e.round+' · '+e.date:e.artist+' · '+e.name+' · '+e.date+' · '+e.round+' · '+e.venue)+'</option>').join('');
}
const postEventSummary = id => {
  const item=events.find(e=>e.id===id);
  return item ? item.name+' · '+item.venue : '';
};
function startForm(p) {
  const now = Date.now();
  const endOfDay = dayEnd(now);
  const start = Math.min(Math.floor(now/minute)*minute,endOfDay-minute);
  formDraft=p?{...p}:{event:concert||events[0]?.id,name:'',photo:'',description:'',start,end:Math.min(start+2*hour,endOfDay),total:1,place:'',x:null,y:null,art:0};
  move('form');
}
function editForm() {
  const d=formDraft;
  return '<div class="narrow">'+back('form-back')+heading(d.id?'나눔 수정':'나눔 등록','현장 나눔은 당일에만 진행할 수 있어요.')
    +'<form class="form form-panel" data-form="post"><fieldset class="post-section"><legend>공연과 굿즈</legend><label>공연 회차<select name="event" aria-describedby="post-event-summary" required>'+eventOptions(d.event,events,true)+'</select><small id="post-event-summary" class="post-event-summary">'+esc(postEventSummary(d.event))+'</small></label>'
    +'<label>굿즈명<input name="name" maxlength="70" required value="'+esc(d.name)+'"></label>'
    +'<label>굿즈 사진<input name="photo" type="file" accept="image/*" '+(!d.id&&!d.photo?'required':'')+'></label>'+(d.photo?'<small>첨부된 사진이 있습니다.</small>':'')
    +'<label>설명<textarea name="description" rows="4" required>'+esc(d.description)+'</textarea></label></fieldset>'
    +'<fieldset class="post-section"><legend>나눔 시간과 수량</legend><div class="post-time-fields"><label>시작 시각<input name="start" type="datetime-local" required value="'+inputDate(d.start)+'"></label><label>종료 시각<input name="end" type="datetime-local" required value="'+inputDate(d.end)+'"></label></div>'
    +'<label>전체 수량<input name="total" type="number" min="1" step="1" required value="'+d.total+'"></label></fieldset>'
    +'<fieldset class="post-section"><legend>나눔 위치</legend><div class="field">'+button(icon('pin')+' 지도에서 위치 지정','pick','soft')+'<span class="place-picked">'+(d.x!==null?'지도 위치를 지정했습니다.':'지도를 눌러 나눔 위치를 선택하세요.')+'</span></div>'
    +'<label>장소 설명<input name="place" required value="'+esc(d.place)+'" placeholder="예시 · 동문 2번 게이트 앞"></label></fieldset><p class="error" role="alert"></p><button class="btn primary">'+(d.id?'수정 저장':'나눔 등록')+'</button></form></div>';
}
function community() {
  return '<div class="narrow">'+back('tab:my')+heading('커뮤니티 게시판','공연·아티스트 정보 추가나 수정, 앱 이용 의견을 보낼 수 있어요.')
    +'<div class="stack">'+menu('요청 작성','request','아티스트 추가 · 소속사 정보 수정 · 공연 추가·수정 · 앱 이용 의견')+menu('내 요청','requests','처리 상태와 결과 확인')+menu('Threads 나눔글','community-threads','아티스트와 공연 회차로 찾아보기')
    +'</div></div>';
}
let requestId = null;
let communityArtist='전체', communityConcert='';
const demoThreadsPosts = [
  {event:'d1',author:'myday_demo',published:seedTime-35*minute,summary:'DAY6 1회차 데니멀즈 포토카드 나눔해요! 16:30부터 KSPO DOME 동문 2번 게이트 앞에서 만나요. 준비 수량은 30장이에요.'},
  {event:'d1',author:'numi_demo',published:seedTime-hour,summary:'DAY6 1회차 공연 전에 스티커 나눔합니다. 17:00부터 정문 오른쪽에서 한 분당 한 장씩 드려요.'},
  {event:'d2',author:'myday_demo',published:seedTime-20*minute,summary:'DAY6 2회차 미니 엽서 나눔해요. 15:30부터 KSPO DOME 만남의 광장 안내판 앞에서 20장 나눕니다.'},
  ...[
    ['day6_fan_demo','투명 포토카드 15장','16:30','동문 2번 게이트 앞'],
    ['numi_goods_demo','응원 스티커 12장','16:40','정문 오른쪽'],
    ['myday_paper_demo','미니 포스터 8장','17:00','서문 1번 게이트 옆'],
    ['day6_photo_demo','포토 프레임 18개','16:50','만남의 광장 안내판 앞'],
    ['day6_badge_demo','원형 배지 9개','17:10','남문 안내 부스 옆'],
    ['myday_letter_demo','엽서 세트 20장','16:20','북문 계단 아래'],
    ['numi_card_demo','응원 메시지 카드 16장','16:30','동문 2번 게이트 앞'],
    ['day6_ribbon_demo','리본 키링 10개','17:00','정문 오른쪽'],
    ['myday_ticket_demo','기념 티켓 14장','16:45','서문 1번 게이트 옆'],
    ['numi_bookmark_demo','책갈피 11개','17:15','남문 안내 부스 옆'],
  ].map(([author,goods,time,place],index)=>({
    event:'d1',author,published:seedTime-hour-(index+1)*minute,
    summary:'DAY6 1회차 '+goods+' 나눔해요. '+time+'부터 KSPO DOME '+place+'에서 만나요!',
  })),
];
const isInfoRequest=type=>typeNames.slice(0,3).includes(type);

function communityThreads() {
  const matching=events.filter(e=>communityArtist==='전체'||e.artist===communityArtist);
  const selectedEvent=matching.find(e=>e.id===communityConcert);
  const search=threadsSearch.get(communityConcert);
  const names=['전체',...artists.map(a=>a[0])];
  return '<div class="narrow">'+back('community')+heading('Threads 나눔글')
    +'<div class="form"><label>아티스트<select data-change="community-artist">'+names.map(name=>'<option value="'+esc(name)+'" '+(name===communityArtist?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>'
    +'<label>공연 회차<select data-change="community-concert" '+(matching.length?'':'disabled')+'><option value="">공연 회차를 선택해주세요</option>'+eventOptions(communityConcert,matching)+'</select></label>'
    +button(search?.loading?'불러오는 중…':search?'다시 불러오기':'Threads 나눔글 불러오기','load-threads','primary',selectedEvent&&!search?.loading?'':'disabled')+'</div>'
    +(selectedEvent&&search?threadsFeed(selectedEvent,false):empty(matching.length?'공연 회차를 선택하고 나눔글을 불러와 보세요.':'선택한 아티스트의 공연 회차가 없습니다.'))+'</div>';
}

function officialNoticeUrl(value) {
  try {
    const link=new URL(value);
    if(!['http:','https:'].includes(link.protocol)||link.username||link.password)return '';
    return link.href;
  } catch { return ''; }
}
function officialNoticeLink(request) {
  const url=officialNoticeUrl(request.link);
  return url?'<a href="'+esc(url)+'">공식 공지 보기</a>':'';
}
function reviewStatuses(status) {
  if(status==='접수')return ['접수','검토 중'];
  if(status==='검토 중')return ['검토 중','반영','미반영'];
  return [status];
}
function requestForm() {
  const d=requestDraft;
  const feedback=!isInfoRequest(d.type);
  return '<div class="narrow">'+back('community')+heading('요청 작성')+'<form class="form form-panel" data-form="request">'
    +'<label>요청 유형<select name="type" data-change="request-type">'+typeNames.map(t=>'<option '+(t===d.type?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
    +'<label>'+(feedback?'제목':'대상 이름')+'<input name="title" required value="'+esc(d.title)+'"></label>'
    +'<label>'+(feedback?'내용':'요청 내용')+'<textarea name="body" required>'+esc(d.body)+'</textarea></label>'
    +(feedback?'':'<label>공식 공지 링크<input name="link" type="url" placeholder="https://" value="'+esc(d.link)+'" required></label>')

    +'<p class="error" role="alert"></p><button class="btn primary">요청 제출</button></form></div>';
}
function requestList() {
  const mine=requests.filter(r=>r.user===user).sort((a,b)=>b.date-a.date);
  return '<div class="narrow">'+back('community')+heading('내 요청')+'<div class="stack">'+(mine.length?mine.map(r=>menu(esc(r.title),'request-detail:'+r.id,esc(r.type+' · '+date(r.date)+' · '+r.status))).join(''):empty('제출한 요청이 없습니다.'))+'</div></div>';
}
function requestThreadsLink(request) {
  const text = ['[나누미 요청]',request.type+' · '+request.title].join('\n');
  return '<a class="btn threads-share" href="'+threadsPostUrl(text)+'">Threads에 공유</a>';
}
function requestDetail() {
  const r=requests.find(r=>r.id===requestId&&r.user===user);
  return '<div class="narrow">'+back('requests')+(r?heading(esc(r.title),esc(r.type+' · 접수일 '+date(r.date)))+'<div class="panel stack"><div><span class="badge">'+r.status+'</span></div><p>'+esc(r.body)+'</p>'+officialNoticeLink(r)+requestThreadsLink(r)+(r.result?'<h3>처리 결과</h3><p>'+esc(r.result)+'</p>':'')+(r.status==='미반영'?button('근거 보완 후 재요청','resubmit','soft'):'')+'</div>':empty('요청을 찾을 수 없습니다.'))+'</div>';
}
function listPage(title,items,none,backAction='') {
  return '<div class="narrow">'+(backAction?back(backAction):'')+heading(title)+'<div class="cards">'+(items.length?items.map(p=>card(p,true)).join(''):empty(none))+'</div></div>';
}
function threadsPermalink(value) {
  try {
    const url=new URL(value);
    const hosts=['threads.com','www.threads.com','threads.net','www.threads.net'];
    if(url.protocol!=='https:'||!hosts.includes(url.host)||url.username||url.password)return '';
    if(!/^\/@[A-Za-z0-9._]+\/post\/[A-Za-z0-9_-]+\/?$/.test(url.pathname))return '';
    return 'https://www.threads.com'+url.pathname.replace(/\/$/,'');
  } catch { return ''; }
}
async function loadThreads(eventId) {
  const item=events.find(e=>e.id===eventId);
  if(!item)return;
  const state={loading:true,posts:[]};
  threadsSearch.set(eventId,state);
  render();
  try{
    await new Promise(resolve=>setTimeout(resolve,650));
    state.posts=demoThreadsPosts.filter(post=>post.event===eventId);
  }catch{state.error=true;}
  finally{
    state.loading=false;
    if(screen==='communityThreads'&&communityConcert===eventId&&threadsSearch.get(eventId)===state)render();
  }
}
function threadsFeed(e,showHeading=true) {
  const state=threadsSearch.get(e.id);
  const posts=[...threadsPosts.filter(p=>p.event===e.id),...(state?.posts||[])];
  const matches=posts.sort((a,b)=>b.published-a.published);
  const page=paginate(matches, 'threads:'+e.id);
  const entries=page.items.map(p=>'<article class="panel stack"><div class="row between"><strong>Threads · @'+esc(p.author)+'</strong><small>'+date(p.published)+'</small></div><p>'+esc(p.summary)+'</p>'
    +(p.url?'<a class="btn" href="'+esc(threadsPermalink(p.url))+'">Threads에서 보기</a>':button('Threads에서 보기','demo-threads-post:'+demoThreadsPosts.indexOf(p),'soft'))+'</article>').join('');
  return '<section class="stack" style="margin-top:24px" '+(showHeading?'aria-labelledby="threads-heading"><h2 id="threads-heading">Threads 나눔글</h2>':'aria-label="공연 회차의 Threads 나눔글">')
    +(state?.loading?'<div role="status">'+empty('Threads 공개 나눔글을 불러오고 있어요.')+'</div>'
    :threadsError||state?.error?empty('Threads 나눔글을 불러오지 못했습니다.',button('다시 시도','retry-threads','soft'))+entries
    :entries?'<p id="giveaway-list-heading" class="muted" tabindex="-1" role="status">나눔글 '+matches.length+'건</p>'+entries+page.controls:empty('이 공연 회차에 등록된 Threads 나눔글이 없습니다.'))+'</section>';
}
function adminCatalog() {
  if(user!=='demo@nanugil.test')return empty('관리자 계정으로 로그인해주세요.');
  const fields=(label,name,attributes='')=>'<label>'+label+'<input name="'+name+'" '+attributes+' required></label>';
  const options=items=>items.map(item=>'<option value="'+esc(item)+'">'+esc(item)+'</option>').join('');
  const form=(type,title,body)=>'<form class="form form-panel" data-form="'+type+'"><h3>'+title+'</h3>'+body+'<p class="error" role="alert"></p><button class="btn primary">등록</button></form>';
  return '<div class="narrow">'+back('admin')+heading('공연·Threads 정보 등록')+'<div class="stack">'
    +form('catalog-agency','소속사 등록',fields('소속사 이름','name','maxlength="60"'))
    +form('catalog-artist','아티스트 등록',fields('아티스트 이름','name','maxlength="60"')+'<label>소속사<select name="agency" required>'+options(agencies)+'</select></label>')
    +form('catalog-event','공연 회차 등록','<label>아티스트<select name="artist" required>'+options(artists.map(a=>a[0]))+'</select></label>'
      +fields('공연명','name','maxlength="100"')+fields('공연 날짜와 시작 시각','date','type="datetime-local"')+fields('회차','round','type="number" min="1" max="999"')
      +fields('공연장','venue','maxlength="100"')+fields('공연장 위도','lat','type="number" step="any" min="-90" max="90"')+fields('공연장 경도','lng','type="number" step="any" min="-180" max="180"'))
    +form('catalog-threads','Threads 나눔글 등록','<label>공연 회차<select name="event" required>'+eventOptions(concert)+'</select></label>'
      +fields('공개 Threads 게시글 주소','url','type="url"')+fields('작성자','author','placeholder="@username" maxlength="31"')
      +fields('작성 시각','published','type="datetime-local"')+'<label>게시글 요약<textarea name="summary" maxlength="280" required></textarea></label>')+'</div></div>';
}
function saveCatalog(mode,data) {
  const value=name=>String(data.get(name)??'').trim();
  const name=value('name');
  const equal=(a,b)=>a.toLowerCase()===b.toLowerCase();
  if(mode==='catalog-agency'){
    if(!name||agencies.some(a=>equal(a,name)))return '새 소속사 이름을 입력해주세요.';
    const next=[...agencies,name];
    write('catalog-agencies',next);
    agencies=next;
  }
  if(mode==='catalog-artist'){
    const agency=value('agency');
    if(!name||artists.some(([a])=>equal(a,name))||!agencies.includes(agency))return '새 아티스트 이름과 등록된 소속사를 선택해주세요.';
    const next=[...artists,[name,agency]];
    write('catalog-artists',next);
    artists=next;
  }
  if(mode==='catalog-event'){
    const artist=value('artist'), venue=value('venue'), time=new Date(value('date')).getTime();
    const roundNumber=Number(value('round')), lat=Number(value('lat')), lng=Number(value('lng'));
    if(!name||!venue||!artists.some(a=>a[0]===artist)||!Number.isFinite(time)||!Number.isInteger(roundNumber)||roundNumber<1||roundNumber>999
      ||!value('lat')||!value('lng')||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return '공연 정보와 좌표를 확인해주세요.';
    const round=roundNumber+'회차', eventDate=date(time);
    if(events.some(e=>e.artist===artist&&e.name===name&&e.date===eventDate&&e.round===round))return '같은 공연 회차가 이미 등록되어 있습니다.';
    const next=[...events,{id:'event-'+(globalThis.crypto?.randomUUID?.()||String(Date.now())),artist,name,venue,round,date:eventDate,lat,lng}];
    write('catalog-events',next);
    events=next;
  }
  if(mode==='catalog-threads'){
    const event=value('event'), url=threadsPermalink(value('url')), author=value('author').replace(/^@/,'');
    const published=new Date(value('published')).getTime(), summary=value('summary');
    if(!events.some(e=>e.id===event)||!url||!/^[A-Za-z0-9._]{1,30}$/.test(author)||!Number.isFinite(published)||!summary||summary.length>280)return '공연 회차와 Threads 원문 주소, 작성 정보를 확인해주세요.';
    if(threadsPosts.some(p=>p.event===event&&p.url===url))return '이 회차에 이미 등록한 게시글입니다.';
    const next=[...threadsPosts,{event,url,author,published,summary}];
    write('threads-posts',next);
    threadsPosts=next;
    threadsError=false;
  }
  return '';
}
function adminReview() {
  if(user!=='demo@nanugil.test')return empty('관리자 계정으로 로그인해주세요.');
  const queue=[...requests].sort((a,b)=>b.date-a.date);
  const unread=queue.filter(r=>r.unreadByAdmin).length;
  return '<div class="narrow">'+back('tab:my')+heading('관리자 검토')
    +'<div class="stack"><section class="panel stack"><h3>기초 정보</h3><p class="helper">소속사 '+agencies.length+'곳 · 아티스트 '+artists.length+'팀 · 공연 회차 '+events.length+'건</p>'+button('공연·Threads 정보 등록','admin-catalog','soft')+'</section>'
    +(unread?'<div class="panel row between"><strong role="status">새 요청 '+unread+'건</strong>'+button('모두 읽음','read-request-alerts','soft')+'</div>':'')
    +queue.map(r=>'<form class="form form-panel" data-form="review" data-id="'+r.id+'">'+(r.unreadByAdmin?'<span class="badge live">새 요청</span>':'')+'<h3>'+esc(r.title)+'</h3><small>'+esc(r.type)+' · '+date(r.date)+'</small><p>'+esc(r.body)+'</p>'+officialNoticeLink(r)
      +'<label>처리 상태<select name="status">'+reviewStatuses(r.status).map(t=>'<option '+(t===r.status?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
      +'<label>처리 결과<textarea name="result" placeholder="예시 · 중복 등록, 공식 정보 확인 불가">'+esc(r.result||'')+'</textarea></label><p class="error" role="alert"></p><button class="btn primary">처리 결과 저장</button></form>').join('')+'</div></div>';
}
const screens={
  home,map:mapScreen,detail,login:auth,signup:auth,my,interests,form:editForm,community,communityThreads,request:requestForm,requests:requestList,requestDetail,admin:adminReview,catalog:adminCatalog,
  mine:()=>listPage('내 나눔',posts.filter(own).sort((a,b)=>b.id-a.id),'등록한 나눔이 없습니다.','tab:my'),
  wishes:()=>user?listPage('찜',posts.filter(hasWish),'찜한 나눔이 없습니다.'):'<div class="narrow">'+heading('찜')+empty('로그인하면 저장한 나눔을 모아볼 수 있어요.',button('로그인','login','primary'))+'</div>',
};
function render() {
  const previousRails = new Map([...app.querySelectorAll('[data-filter-rail]')].map(rail=>[
    rail.dataset.filterRail, {left:rail.scrollLeft, active:rail.querySelector('.on')?.dataset.action}
  ]));
  const choosingInterests=screen==='interests';
  const header=choosingInterests?'':'<header class="top"><div class="wrap"><button class="brand" data-action="tab:home"><span class="brand-mark">'+icon('gift')+'</span>나누미</button>'
    +'<div class="top-actions">'+(!['login','signup','form'].includes(screen)?button(icon('plus'),'register','primary icon-btn','aria-label="나눔 등록"'):'')+'</div></div></header>';
  app.innerHTML=header+'<main class="wrap main'+(choosingInterests?' interest-main':'')+'">'+banner()+screens[screen]()+'</main>'+(['login','signup'].includes(screen)?'':nav());
  reuseMaps();
  if(screen==='interests')artistResults();
  app.querySelectorAll('[data-filter-rail]').forEach(rail=>{
    const active=rail.querySelector('.on');
    const previousRail=previousRails.get(rail.dataset.filterRail);
    if(previousRail)rail.scrollLeft=previousRail.left;
    if(active&&active.dataset.action!==previousRail?.active&&!rail.hasAttribute('data-pinned-artists')){
      const bounds=rail.getBoundingClientRect();
      const chip=active.getBoundingClientRect();
      if(chip.left<bounds.left)rail.scrollLeft+=chip.left-bounds.left;
      if(chip.right>bounds.right)rail.scrollLeft+=chip.right-bounds.right;
    }
  });
  drawMaps();
}
function mapPosts(mode) {
  return posts.filter(p=>p.event===concert&&Math.hypot(p.x-500,p.y-450)<=radius
    &&(['live','away','upcoming'].includes(status(p))||(mode==='full'&&includeClosed&&['ended','sold'].includes(status(p)))));
}
const venueCenter = venue => [venue.lng,venue.lat];
const longitudeMeters = venue => 111320*Math.cos(venue.lat*Math.PI/180);
const pinCoordinates = (point,venue) => [venue.lng+(point.x-500)/longitudeMeters(venue),venue.lat-(point.y-450)/111320];
function resetMapCamera() {
  mapCamera=null;
  removeMap('full');
}
function removeMap(mode) {
  const entry=liveMaps.get(mode);
  if(!entry)return;
  liveMaps.delete(mode);
  entry.map.remove();
}
function reuseMaps() {
  for(const [mode,entry] of liveMaps){
    if(entry.node.isConnected)continue;
    const replacement=app.querySelector('[data-map="'+mode+'"]');
    if(replacement?.dataset.venue===entry.venue.id&&replacement.dataset.post===entry.node.dataset.post)replacement.replaceWith(entry.node);
    else removeMap(mode);
  }
}
function mapPins(entry) {
  const {map,mode,venue}=entry;
  const pins=[];
  if(mode==='pick'&&pickedPoint)pins.push({...pickedPoint,kind:'pick-pin',label:'지정 위치',symbol:'pin'});
  if(mode==='full'&&nearby)pins.push({...nearby,kind:'user-pin',label:'내 위치',symbol:'location'});
  if(mode==='detail'){
    const item=posts.find(post=>post.id===Number(entry.node.dataset.post));
    if(item)pins.push({...item,kind:'pick-pin',label:item.place,symbol:'pin'});
  }
  if(mode==='full'||mode==='preview'){
    for(const post of mapPosts(mode)){
      const state=status(post);
      const kind=['sold','ended'].includes(state)?'closed':state;
      const point=map.project(pinCoordinates(post,venue));
      const existing=pins.find(pin=>pin.posts&&pin.pixel.dist(point)<32);
      if(existing){
        existing.posts.push(post);
        if(existing.kind!==kind)existing.kind='mixed';
      }
      else pins.push({x:post.x,y:post.y,kind,posts:[post],pixel:point,symbol:'gift'});
    }
  }
  const signature=JSON.stringify(pins.map(pin=>[pin.x,pin.y,pin.kind,pin.posts?.map(post=>[post.id,post.name,selected.includes(post.id)])]));
  if(entry.signature===signature)return;
  entry.signature=signature;
  entry.markers.forEach(marker=>marker.remove());
  entry.markers=pins.map(pin=>{
    const wrapper=document.createElement('div');
    wrapper.className='venue-map-pin';
    const label=pin.label||(pin.posts.length===1?pin.posts[0].name:pin.posts.length+'건의 나눔');
    const badge=document.createElement(pin.posts?'button':'span');
    badge.className='marker '+pin.kind+(pin.posts?' giveaway-pin':'')+(pin.posts?.length>1?' cluster':'');
    badge.title=label;
    badge.setAttribute('aria-label',label);
    if(pin.posts){
      const active=pin.posts.some(post=>selected.includes(post.id));
      badge.type='button';
      badge.classList.toggle('selected',active);
      badge.setAttribute('aria-pressed',String(active));
      badge.dataset.action=mode==='preview'?'locate:'+pin.posts[0].id:(pin.posts.length>1?'cluster:':'marker:')+pin.posts.map(post=>post.id).join(',');
    }
    badge.innerHTML=pin.posts
      ?'<span class="social-gift map-gift" aria-hidden="true"><i></i></span>'
      :icon(pin.symbol);
    if(pin.posts?.length>1){
      const count=document.createElement('span');
      count.className='pin-count';
      count.setAttribute('aria-hidden','true');
      count.textContent=pin.posts.length;
      badge.append(count);
    }
    wrapper.append(badge);
    return new window.maplibregl.Marker({element:wrapper}).setLngLat(pinCoordinates(pin,venue)).addTo(map);
  });
}
function styleVenueMap(_previousStyle,style) {
  for(const layer of style.layers){
    if(layer.source!=='openmaptiles')continue;
    const text=layer.layout?.['text-field'];
    if(text&&JSON.stringify(text).includes('"name"')){
      layer.layout['text-field']=['coalesce',['get','name:ko'],['get','name_ko'],text];
    }
    if(layer.id==='building'){
      delete layer.maxzoom;
      layer.paint['fill-color']='#e9eee2';
      layer.paint['fill-outline-color']='#798975';
    }else if(layer.id==='building-3d'){
      layer.layout={...layer.layout,visibility:'none'};
    }else if(layer.id==='road_path_pedestrian'||layer.id==='bridge_path_pedestrian'){
      layer.paint['line-color']='#6b826f';
      layer.paint['line-width']=['interpolate',['linear'],['zoom'],14,1,18,2,22,4];
    }
  }
  return style;
}
function addDomeDiagram({map,mode,venue}) {
  if(mode!=='full'||venue.venue!=='KSPO DOME')return;
  const center=[127.127514,37.51916];
  const longitudeScale=111320*Math.cos(center[1]*Math.PI/180);
  const point=(east,north)=>[center[0]+east/longitudeScale,center[1]+north/111320];
  const outline=Array.from({length:16},(_,index)=>{
    const angle=index*Math.PI/8;
    return point(Math.cos(angle)*62,Math.sin(angle)*62);
  });
  const ring=[...outline,outline[0]];
  const source='kspo-dome-reference';
  const minzoom=17.5;
  map.addSource(source,{type:'geojson',data:{type:'FeatureCollection',features:[
    {type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}},
    {type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:outline.map(edge=>[center,edge])}},
  ]}});
  map.addLayer({id:source+'-fill',source,type:'fill',minzoom,
    paint:{'fill-color':'#eef4e8','fill-opacity':0.7}});
  map.addLayer({id:source+'-lines',source,type:'line',minzoom,
    paint:{'line-color':'#7d9377','line-opacity':0.65,'line-width':1.15}});
  // Approximate positions based on the supplied screenshot, for the prototype.
  const labels=[
    ['A섹터',25,5],['B섹터',7,-24],['C섹터',-24,-5],['D섹터',-2,22],
    ['K1-3문',15,49],['1-1문',39,12],['1-2문',37,-37],['2-2문',-39,-15],['2-3문',-30,36],
  ];
  const elements=labels.map(([name,east,north])=>{
    const element=document.createElement('span');
    element.className='venue-diagram-label';
    element.textContent=name;
    new window.maplibregl.Marker({element}).setLngLat(point(east,north)).addTo(map);
    return element;
  });
  const updateVisibility=()=>{
    const zoomed=map.getZoom()>=minzoom;
    for(const element of elements)element.hidden=!zoomed;
  };
  map.on('move',updateVisibility);
  updateVisibility();
}
function drawMaps() {
  document.querySelectorAll('[data-map]').forEach(node=>{
    if(!node.clientWidth||!node.clientHeight)return;
    const mode=node.dataset.map;
    const venue=events.find(item=>item.id===node.dataset.venue);
    const error=node.querySelector('.venue-map-error');
    let entry=liveMaps.get(mode);
    if(entry?.node!==node){
      removeMap(mode);
      if(!window.maplibregl?.Map){error.hidden=false;return;}
      const camera=mode==='full'&&mapCamera?.venue===venue.id?mapCamera:null;
      try {
        const map=new window.maplibregl.Map({container:node.querySelector('.venue-map-surface'),
          style:venueMapStyle,transformStyle:styleVenueMap,
          localIdeographFontFamily:'sans-serif',attributionControl:false,
          center:mode==='detail'?pinCoordinates(post(),venue):camera?.center||venueCenter(venue),
          zoom:mode==='detail'?16:camera?.zoom||initialMapZoom,interactive:mode!=='detail',
          minZoom:11,maxZoom:22,dragRotate:false,pitchWithRotate:false,touchPitch:false});
        map.touchZoomRotate.disableRotation();
        entry={node,mode,venue,map,markers:[]};
        liveMaps.set(mode,entry);
        let ready=false;
        map.on('load',()=>{
          ready=true;
          error.hidden=true;
          addDomeDiagram(entry);
        });
        map.on('error',()=>{
          if(!ready)error.hidden=false;
        });
        map.on('moveend',()=>{
          if(mode==='full'&&liveMaps.get(mode)===entry)mapCamera={venue:venue.id,center:map.getCenter(),zoom:map.getZoom()};
          mapPins(entry);
        });
        if(mode==='full'){
          map.on('dragstart',hideMapGiveaways);
          map.on('zoomstart',event=>{if(event.originalEvent)hideMapGiveaways();});
          map.getCanvasContainer().addEventListener('wheel',hideMapGiveaways,{passive:true});
        }
        if(mode==='pick')map.on('click',({lngLat})=>{
          pickedPoint={x:Math.round(500+(lngLat.lng-venue.lng)*longitudeMeters(venue)),y:Math.round(450-(lngLat.lat-venue.lat)*111320)};
          mapPins(entry);
          modal.querySelector('[data-action="confirm-pick"]').disabled=false;
        });
      } catch {error.hidden=false;return;}
    }
    entry.map.resize();
    mapPins(entry);
  });
}
function hideMapGiveaways(){
  if(screen!=='map'||!selected.length)return;
  selected=[];
  app.querySelector('.map-dock')?.remove();
  const count=app.querySelector('.map-count');
  if(count)count.textContent='공연장 주변 나눔 '+mapPosts('full').length+'건';
  const entry=liveMaps.get('full');
  if(entry)mapPins(entry);
}
function setZoom(target,delta){
  const mode=target.closest('[data-map]')?.dataset.map;
  const map=liveMaps.get(mode)?.map;
  if(!map)return;
  if(mode==='full')hideMapGiveaways();
  map.easeTo({zoom:map.getZoom()+delta});
}
function focusMap(point,zoom) {
  const entry=liveMaps.get('full');
  if(entry)entry.map.easeTo({center:pinCoordinates(point,entry.venue),zoom:zoom??entry.map.getZoom()});
}
function showModal(title,body) {
  modal.innerHTML='<div class="row between section-heading"><h2>'+title+'</h2>'+button('닫기','close')+'</div>'+body;
  modal.showModal();
  drawMaps();
}
function closeModal(){if(modal.open)modal.close();}
function savePost(p,patch,source=posts) {
  const saved={...p,...patch,version:Math.max(Date.now(),p.version+1)};
  const next=source.map(item=>item.id===p.id?saved:item);
  write('posts',next);
  posts=next;
  return saved;
}
function saveDraft(form) {
  const data=new FormData(form);
  for(const name of ['event','name','description','place'])formDraft[name]=data.get(name);
  formDraft.start=new Date(data.get('start')).getTime()||Date.now();
  formDraft.end=new Date(data.get('end')).getTime()||Date.now()+hour;
  formDraft.total=Number(data.get('total'));
}
const fileData = file => new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=reject;
  reader.readAsDataURL(file);
});
function storeRequestDraft(form) {
  const data=new FormData(form);
  requestDraft={type:data.get('type'),title:data.get('title'),body:data.get('body'),link:String(data.get('link')??requestDraft?.link??'').trim()};
}
const newRequest = () => ({type:typeNames[0],title:'',body:'',link:''});
function openInterests(onboarding) {
  signupFlow=onboarding;
  interestDraft=[...(favorites[user]||[])];
  agencyDraft=[...(favoriteAgencies[user]||[])];
  move('interests');
}
function completeLogin(email,signup=false) {
  user=email;
  if(demoAuth)write('user',user);
  if(signup||!read('onboarded:'+email,false)){openInterests(true);return;}
  returnAfterAuth();
  flash('로그인했습니다.');
}
async function localPasswordVerifier(password,salt) {
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,256);
  return Array.from(new Uint8Array(bits),byte=>byte.toString(16).padStart(2,'0')).join('');
}
async function submitLocalAuth(email,password,signup) {
  const account=localAccount(email);
  if(signup){
    if(account||email===demoEmail)return '이미 가입한 이메일이에요. 로그인해주세요.';
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const verifier=await localPasswordVerifier(password,salt);
    if(localAccount(email))return '이미 가입한 이메일이에요. 로그인해주세요.';
    write('test-account:'+email,{salt:Array.from(salt),verifier});
  }else if(!account||await localPasswordVerifier(password,new Uint8Array(account.salt))!==account.verifier){
    return '이메일 또는 비밀번호를 확인해주세요.';
  }
  completeLogin(email,signup||!read('onboarded:'+email,false));
}
const authReady = authConfig ? initializeAuth() : Promise.resolve();
async function startSocialLogin(id,button) {
  const provider=socialProviders.find(item=>item.id===id);
  const message=document.querySelector('#social-login-status');
  if(!provider||!message||button.disabled)return;
  if(id==='threads'){
    showModal('Threads로 계속하기','<div class="stack"><strong>@myday_fan</strong>'+demoThreadsLoginButton()+'</div>');
    return;
  }
  if(!authConfig){message.textContent='소셜 로그인 설정이 아직 연결되지 않았어요.';return;}
  button.disabled=true;
  message.textContent=provider.name+' 로그인으로 이동하고 있어요.';
  try {
    await authReady;
    if(!authClient)throw new Error('Authentication unavailable');
    const {data,error}=await authClient.auth.signInWithOAuth({
      provider:provider.provider||provider.id,
      options:{redirectTo:location.origin+location.pathname,skipBrowserRedirect:true},
    });
    if(error||!data?.url)throw error||new Error('OAuth URL unavailable');
    sessionStorage.setItem(oauthReturnKey,JSON.stringify({target:authReturn,previous,started:Date.now()}));
    location.assign(data.url);
  }catch{
    sessionStorage.removeItem(oauthReturnKey);
    message.textContent=provider.name+' 로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.';
    button.disabled=false;
  }
}
const demoThreadsLoginButton = () => button('계속하기','demo-threads-login','primary');
async function initializeAuth() {
  const params=new URLSearchParams(location.search);
  const callback=params.has('code')||params.has('error')||params.has('error_code');
  let oauthReturn;
  try {
    if(callback){
      oauthReturn=JSON.parse(sessionStorage.getItem(oauthReturnKey)||'null');
      sessionStorage.removeItem(oauthReturnKey);
    }
    const {createClient} = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    authClient = createClient(authConfig.url, authConfig.publishableKey, {auth:{flowType:'pkce'}});
    authClient.auth.onAuthStateChange((event)=>{
      if(event==='SIGNED_OUT'&&user){
        user='';signupFlow=false;move('home');
      }
    });
    const {data, error} = await authClient.auth.getSession();
    if(error) throw error;
    const account=data.session?.user;
    const email=account?.email;
    const accountKey=email||(account?.id?'account:'+account.id:'');
    if(oauthReturn && (!params.has('code')||params.has('error')||params.has('error_code')||!accountKey))throw new Error('OAuth callback failed');
    if(accountKey) {
      user=accountKey;
      if(oauthReturn&&Date.now()-oauthReturn.started<15*60*1000){
        if(Object.hasOwn(screens,oauthReturn.target?.screen))authReturn=oauthReturn.target;
        if(Object.hasOwn(screens,oauthReturn.previous?.screen))previous=oauthReturn.previous;
        completeLogin(accountKey,!read('onboarded:'+accountKey,false));
        return;
      }
      const pending=JSON.parse(sessionStorage.getItem('nanumi-signup-return') || 'null');
      if(pending?.email===email && pending.target && Object.hasOwn(screens,pending.target.screen)){
        authReturn=pending.target;
        previous=pending.previous;
        sessionStorage.removeItem('nanumi-signup-return');
      }
      if(account.user_metadata?.nanumi_onboarding && !read('onboarded:'+accountKey,false)){
        completeLogin(accountKey,true);
      }else if(!['login','signup'].includes(screen))render();
    }else if(callback){
      move('login');
      document.querySelector('#auth-error').textContent='인증 링크가 만료되었거나 유효하지 않습니다. 다시 로그인해주세요.';
    }
  }catch{
    if(callback){
      if(Object.hasOwn(screens,oauthReturn?.target?.screen))authReturn=oauthReturn.target;
      move('login');
      document.querySelector('#auth-error').textContent='로그인을 완료하지 못했어요. 다시 시도해 주세요.';
    }else authClient=null;
  }
}
function refresh(scope) {
  if(offline||simulatedOffline){flash('연결 끊김 · 마지막 확인 '+clock(checkedAt));return;}
  const latest=read('posts',posts);
  if(scope==='detail'){
    const item=latest.find(p=>p.id===current);
    posts=item?posts.map(p=>p.id===current?{
      ...p,remaining:item.remaining,start:item.start,end:item.end,paused:item.paused,ended:item.ended,version:item.version,
    }:p):posts.filter(p=>p.id!==current);
  } else if(scope==='map') {
    posts=[...posts.filter(p=>p.event!==concert),...latest.filter(p=>p.event===concert)];
  } else posts=latest;
  checkedAt=Date.now();loadError=false;render();
  flash(scope==='detail'?'이 나눔의 수량과 상태를 확인했습니다.':scope==='home'?'나눔 목록을 새로고침했습니다.':'선택한 회차의 지도 정보를 새로고침했습니다.');
}
const pullStatus = document.querySelector('#pull-refresh-status');
const pullThreshold = 72;
let pullStart = null;
let pullDistance = 0;
function startPull(x,y,target) {
  if(screen!=='home'||window.scrollY>0||document.querySelector('dialog[open]')||
     !target.closest('#app')||target.closest('button,a,input,select,textarea,[data-map],.filter-rail'))return;
  pullStart={x,y};
}
function movePull(x,y) {
  if(!pullStart)return false;
  const dy=y-pullStart.y;
  if(screen!=='home'||window.scrollY>0||dy<0||Math.abs(x-pullStart.x)>dy){
    endPull(false);
    return false;
  }
  pullDistance=dy;
  if(dy>12){
    pullStatus.hidden=false;
    const label=dy>=pullThreshold?'놓으면 새로고침':'당겨서 새로고침';
    if(pullStatus.textContent!==label)pullStatus.textContent=label;
  }
  return dy>12;
}
function endPull(released) {
  const shouldRefresh=released&&pullStart&&pullDistance>=pullThreshold&&screen==='home'&&window.scrollY===0;
  pullStart=null;
  pullDistance=0;
  pullStatus.hidden=true;
  if(shouldRefresh)refresh('home');
}
document.addEventListener('touchstart',e=>{
  if(e.touches.length!==1){endPull(false);return;}
  const point=e.touches[0];
  startPull(point.clientX,point.clientY,e.target);
},{passive:true});
document.addEventListener('touchmove',e=>{
  if(e.touches.length!==1){endPull(false);return;}
  const point=e.touches[0];
  if(movePull(point.clientX,point.clientY)&&e.cancelable)e.preventDefault();
},{passive:false});
document.addEventListener('touchend',()=>endPull(true));
document.addEventListener('touchcancel',()=>endPull(false));
document.addEventListener('mousedown',e=>{
  if(e.button===0)startPull(e.clientX,e.clientY,e.target);
});
document.addEventListener('mousemove',e=>{
  if(e.buttons===1&&movePull(e.clientX,e.clientY))e.preventDefault();
});
document.addEventListener('mouseup',()=>endPull(true));
window.addEventListener('blur',()=>endPull(false));
document.addEventListener('click',async e=>{
  const target=e.target.closest('[data-action]');
  if(!target)return;
  const [action,...parameters]=target.dataset.action.split(':');
  const arg=parameters.join(':');
  const p=post();
  switch(action){
    case 'tab': if(arg==='wishes'&&requireUser({screen:'wishes',current}))break;if(arg==='map'&&screen!=='detail')selected=[];move(arg);break;
    case 'back': restore(previous);break;
    case 'close': closeModal();break;
    case 'detail':
      if(modal.contains(target))closeModal();
      openDetail(Number(arg));
      break;
    case 'login': case 'signup':
      if(screen!=='login'&&screen!=='signup')authReturn={screen,current};
      move(action);break;
    case 'social-login': await startSocialLogin(arg,target);break;
    case 'demo-threads-login':
      closeModal();
      completeLogin('myday_demo@threads.test');
      break;
    case 'demo-threads-post': {
      const entry=demoThreadsPosts[Number(arg)];
      if(entry)showModal('Threads 게시글','<div class="stack"><strong>@'+esc(entry.author)+'</strong><p>'+esc(entry.summary)+'</p></div>');
      break;
    }
    case 'demo-login': if(demoAuth)completeLogin(demoEmail);break;
    case 'demo-interests':
      if(demoAuth&&localMapPreview&&new URLSearchParams(location.search).get('demo')==='interests')completeLogin(demoEmail,true);
      break;
    case 'demo-admin-login':
      if(demoAuth&&screen==='login'){
        user=demoEmail;
        write('user',user);
        move('admin');
      }
      break;
    case 'logout':
      if(authClient && (await authClient.auth.signOut({scope:'local'})).error){flash('로그아웃하지 못했습니다. 다시 시도해주세요.');break;}
      user='';if(demoAuth)write('user',user);move('my');flash('로그아웃했습니다.');break;
    case 'wish': {
      if(requireUser({screen,current}))break;
      const id=Number(arg), ids=wishes[user]||[];
      wishes[user]=ids.includes(id)?ids.filter(n=>n!==id):[...ids,id];
      write('wishes',wishes);render();flash(ids.includes(id)?'찜을 해제했습니다.':'찜에 저장했습니다.');break;
    }
    case 'artists': showModal('아티스트 찾기',artistFields());artistResults();break;
    case 'home-agency': {
      if(artists.some(([name,company])=>name===artist&&company===arg))break;
      const groups=artists.filter(([,company])=>company===arg).map(([name])=>name);
      const first=(favorites[user]||[]).find(name=>groups.includes(name))??groups[0];
      if(!first)break;
      artist=first;filter='all';changeEvent(events.find(e=>e.artist===artist)?.id||null);break;
    }
    case 'artist':
      artist=arg;filter='all';closeModal();changeEvent(events.find(e=>e.artist===arg)?.id||null);break;
    case 'filter':filter=arg;listPages.delete('home');render();break;
    case 'list-page': {
      const key=screen==='home'?'home':'threads:'+communityConcert;
      const page=Number(arg);
      if(!Number.isInteger(page)||page<1)break;
      listPages.set(key,page);
      render();
      const heading=document.querySelector('#giveaway-list-heading');
      heading?.focus({preventScroll:true});
      heading?.scrollIntoView({block:'start'});
      break;
    }
    case 'concert': {
      const list=events.filter(e=>e.artist===artist||screen==='map');
      showModal('공연 회차 선택','<div class="stack">'+list.map(e=>menu(esc(e.name)+' · '+e.round,'event:'+e.id,e.date+' · '+esc(e.venue)+(e.id===concert?' · 선택됨':''))).join('')+'</div>');break;
    }
    case 'event':closeModal();filter='all';artist=events.find(e=>e.id===arg).artist;changeEvent(arg);break;
    case 'interests':if(user)openInterests(false);break;
    case 'interest-agency':
      agencyDraft=agencyDraft.includes(arg)?agencyDraft.filter(name=>name!==arg):[...agencyDraft,arg];
      artistResults();break;
    case 'interest':{
      interestDraft=interestDraft.includes(arg)?interestDraft.filter(a=>a!==arg):[...interestDraft,arg];
      artistResults();break;
    }
    case 'interests-finish': {
      const saving=arg==='save';
      if(saving){
        favorites[user]=interestDraft;
        favoriteAgencies[user]=agencyDraft;
        write('favorites',favorites);
        write('favorite-agencies',favoriteAgencies);
        if(interestDraft.length&&(!signupFlow||authReturn.screen==='home')){
          artist=interestDraft[0];
          filter='all';
          changeEvent(events.find(e=>e.artist===artist)?.id||null,false);
        }
      }
      if(signupFlow){write('onboarded:'+user,true);signupFlow=false;returnAfterAuth();}else move(saving?'home':'my');
      break;
    }
    case 'register':formDraft=null;if(!requireUser({screen:'form',current:0}))startForm();break;
    case 'form-back':move(formDraft.id?'detail':'home');break;
    case 'edit':if(own(p))startForm(p);break;
    case 'pick':{
      const form=document.querySelector('[data-form="post"]');
      saveDraft(form);
      const file=form.elements.photo.files[0];
      if(file){
        if(!file.type.startsWith('image/')||file.size>2*1024*1024){flash('2 MB 이하의 이미지 파일을 첨부해주세요.');break;}
        try{formDraft.photo=await fileData(file);}catch{flash('사진을 읽을 수 없습니다.');break;}
      }
      mapMode=concert;concert=formDraft.event;
      pickedPoint=formDraft.x==null?null:{x:formDraft.x,y:formDraft.y};
      showModal('나눔 위치 지정','<p class="helper pick-help">지도에서 나눔 장소를 선택하고 확인을 눌러주세요.</p>'+mapView('pick')+button('이 위치로 지정','confirm-pick','primary pick-confirm',pickedPoint?'':'disabled'));
      break;
    }
    case 'confirm-pick':if(pickedPoint){Object.assign(formDraft,pickedPoint);closeModal();}break;
    case 'mine':if(!requireUser({screen:'mine',current}))move('mine');break;
    case 'community':move('community');break;
    case 'community-threads':move('communityThreads');break;
    case 'load-threads':threadsError=false;await loadThreads(communityConcert);break;
    case 'requests':if(!requireUser({screen:'requests',current}))move('requests');break;
    case 'request':
      requestDraft=newRequest();
      if(!requireUser({screen:'request',current}))move('request');break;
    case 'request-detail':requestId=Number(arg);move('requestDetail');break;
    case 'resubmit':{
      const r=requests.find(r=>r.id===requestId&&r.user===user);
      if(r){requestDraft={type:r.type,title:r.title,body:r.body,link:r.link||''};move('request');}break;
    }
    case 'admin':if(user==='demo@nanugil.test')move('admin');break;
    case 'admin-catalog':if(user==='demo@nanugil.test')move('catalog');break;
    case 'fail-threads':if(user==='demo@nanugil.test'){threadsError=true;move('home');}break;
    case 'retry-threads':threadsPosts=read('threads-posts',threadsPosts);threadsError=false;await loadThreads(communityConcert);break;
    case 'read-request-alerts':
      if(user==='demo@nanugil.test'){
        const next=requests.map(r=>r.unreadByAdmin?{...r,unreadByAdmin:false}:r);
        write('requests',next);
        requests=next;
        render();
      }
      break;
    case 'offline':simulatedOffline=!simulatedOffline;if(!simulatedOffline)refresh(screen);else render();break;
    case 'reconnect':simulatedOffline=false;offline=!navigator.onLine;refresh(screen);if(offline)render();break;
    case 'fail-list':loadError=true;move('home');break;
    case 'retry':if(offline||simulatedOffline){flash('연결을 확인하고 다시 시도해주세요.');break;}loadError=false;checkedAt=Date.now();render();break;
    case 'fail-next':failNext=true;flash('다음 수량 저장에서 오류를 체험할 수 있습니다.');break;
    case 'conflict-next':conflictNext=true;flash('다음 수량 저장에서 동시 수정을 체험할 수 있습니다.');break;
    case 'quantity':
      if(own(p))showModal('남은 수량 수정','<form class="form" data-form="quantity" data-version="'+p.version+'"><label>남은 수량<input type="number" name="remaining" min="0" max="'+p.total+'" step="1" value="'+p.remaining+'" required></label><small>0개부터 전체 수량 '+p.total+'개까지 입력할 수 있습니다.</small><p class="error" role="alert"></p><button class="btn primary" type="submit">저장</button><button class="btn soft" type="button" data-action="quantity-latest" hidden>최신 수량 다시 확인</button></form>');
      break;
    case 'quantity-latest':
      if(offline||simulatedOffline){flash('연결을 확인한 뒤 다시 시도해주세요.');break;}
      closeModal();refresh('detail');break;
    case 'pause':
      if(own(p)&&['live','away'].includes(status(p))){
        if(offline||simulatedOffline){flash('저장하지 못했습니다. 연결을 확인해주세요.');break;}
        try {
          const saved=savePost(p,{paused:!p.paused});
          render();
          flash(statusText[status(saved)]+' 상태로 변경했습니다.');
        } catch { flash('상태를 저장하지 못했습니다. 다시 시도해주세요.'); }
      }break;
    case 'confirm':if(own(p))showModal(arg==='end'?'나눔을 종료할까요?':'게시글을 삭제할까요?','<div class="stack"><p class="muted">'+(arg==='end'?'종료된 나눔은 종료 상태로 표시됩니다.':'삭제한 게시글은 목록과 지도에서 사라집니다.')+'</p>'+button(arg==='end'?'나눔 종료':'게시글 삭제',arg,'danger')+'</div>');break;
    case 'end':case 'delete':
      if(own(p)){
        if(offline||simulatedOffline){flash('저장하지 못했습니다. 연결을 확인해주세요.');break;}
        try {
          if(action==='end'){savePost(p,{ended:true});closeModal();render();flash('나눔을 종료했습니다.');}
          else{
            const next=posts.filter(item=>item.id!==p.id);
            write('posts',next);
            posts=next;closeModal();restore(previous);flash('게시글을 삭제했습니다.');
          }
        } catch { flash('변경사항을 저장하지 못했습니다. 다시 시도해주세요.'); }
      }break;
    case 'detail-refresh':refresh('detail');break;
    case 'detail-slide':{
      const slides=target.closest('.detail-gallery').querySelector('.detail-slides');
      const slide=slides.children[Number(arg)];
      if(slide)slides.scrollTo({left:slide.offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      break;
    }
    case 'map-refresh':refresh('map');break;
    case 'locate':{
      const item=posts.find(p=>p.id===Number(arg));
      if(!item)break;
      concert=item.event;mapReset();
      radius=[150,300,500,1000].find(n=>Math.hypot(item.x-500,item.y-450)<=n&&n>=radius)||1000;
      if(['ended','sold'].includes(status(item)))includeClosed=true;
      selected=[item.id];move('map');focusMap(item,16);
      if(status(item)==='upcoming')flash('예정된 나눔의 위치입니다.');
      break;
    }
    case 'marker':
    case 'cluster':{
      selected=arg.split(',').map(Number);
      render();
      const firstCard=app.querySelector('.map-dock .map-result');
      if(e.detail===0)firstCard?.focus({preventScroll:true});
      break;
    }
    case 'map-radius': {
      const next=Number(arg);
      if(!mapRadii.includes(next)||next===radius)break;
      radius=next;
      selected=[];
      render();
      const entry=liveMaps.get('full');
      if(entry){
        const {map,venue}=entry;
        map.fitBounds([
          pinCoordinates({x:500-radius,y:450+radius},venue),
          pinCoordinates({x:500+radius,y:450-radius},venue),
        ],{padding:36,duration:0});
      }
      app.querySelector('[data-action="map-radius:'+next+'"]')?.focus({preventScroll:true});
      break;
    }
    case 'zoom-in':setZoom(target,1);break;
    case 'zoom-out':setZoom(target,-1);break;
    case 'notification-consent':
      if(!notificationConsent.open)break;
      write('notification-permission',arg);
      notificationConsent.close();
      break;
    case 'location':
      if(screen==='map' && event() && !locationConsent.open)locationConsent.showModal();
      break;
    case 'location-deny':
      locationConsent.close();
      locationRequest++;
      nearby=null;
      resetMapCamera();
      render();
      document.querySelector('[data-action="location"]')?.focus();
      break;
    case 'location-allow':{
      if(!locationConsent.open)break;
      locationConsent.close();
      const venue=event();
      if(!venue||!navigator.geolocation){flash('현재 위치를 확인할 수 없습니다. 공연장 기준으로 지도를 이용할 수 있어요.');break;}
      const request=++locationRequest;
      const isCurrent=()=>screen==='map'&&concert===venue.id&&request===locationRequest;
      navigator.geolocation.getCurrentPosition(({coords})=>{
        if(!isCurrent())return;
        nearby={
          x:500+(coords.longitude-venue.lng)*111320*Math.cos(venue.lat*Math.PI/180),
          y:450-(coords.latitude-venue.lat)*111320,
        };
        const withinRadius=Math.hypot(nearby.x-500,nearby.y-450)<=radius;
        render();
        if(withinRadius)focusMap(nearby);
        flash(withinRadius?'현재 위치를 확인했습니다.':'현재 위치가 선택한 공연장 반경 밖에 있어요.');
      },error=>{
        if(!isCurrent())return;
        nearby=null;
        resetMapCamera();
        render();
        flash(error.code===1?'위치 권한이 꺼져 있어 공연장을 중심으로 표시합니다.':'현재 위치를 확인할 수 없어 공연장을 중심으로 표시합니다.');
      },{timeout:7000});
      break;
    }
  }
});
notificationConsent.addEventListener('close',restoreAfterAuth);
modal.addEventListener('close',()=>{
  if(mapMode!==undefined){
    concert=mapMode;mapMode=undefined;
    removeMap('pick');pickedPoint=null;
    render();
  }
});
document.addEventListener('input',e=>{if(e.target.id==='artist-search')artistResults();});
document.addEventListener('change',e=>{
  if(e.target.id==='agency')artistResults();
  switch(e.target.dataset.change){
    case 'closed':
      includeClosed=e.target.checked;
      render();
      app.querySelector('[data-change="closed"]')?.focus({preventScroll:true});
      break;
    case 'request-type':storeRequestDraft(e.target.form);render();break;
    case 'community-artist':communityArtist=e.target.value;communityConcert='';render();break;
    case 'community-concert':communityConcert=e.target.value;render();break;
  }
  if(e.target.name==='start'&&e.target.form?.dataset.form==='post'&&e.target.value){
    const start = new Date(e.target.value).getTime();
    const end = e.target.form.elements.end;
    if(!sameDay(start,new Date(end.value).getTime()) || end.value <= e.target.value){
      const suggestedEnd = Math.min(start+2*hour,dayEnd(start));
      end.value = suggestedEnd > start ? inputDate(suggestedEnd) : '';
    }
  }
  if(e.target.name==='event'&&e.target.form?.dataset.form==='post'){
    e.target.form.querySelector('#post-event-summary').textContent=postEventSummary(e.target.value);
    if(e.target.value!==formDraft.event){
      formDraft.x=null;formDraft.y=null;
      e.target.form.querySelector('.place-picked').textContent='지도를 눌러 나눔 위치를 선택하세요.';
    }
  }
});
document.addEventListener('submit',async e=>{
  const form=e.target, mode=form.dataset.form;
  if(!mode)return;
  e.preventDefault();
  const data=new FormData(form);
  const error=message=>{form.querySelector('.error').textContent=message;};
  if(mode==='login'||mode==='signup'){
    const email=String(data.get('email')).toLowerCase().trim();
    const password=String(data.get('password'));
    const signup=mode==='signup';
    if(signup&&password.length<8)return error('비밀번호를 8자 이상 입력해주세요.');
    const submit=form.querySelector('button.btn.primary');
    if(submit.disabled)return;
    submit.disabled=true;
    error('');
    try {
      await authReady;
      if(demoAuth){
        const message=await submitLocalAuth(email,password,signup);
        if(message)error(message);
        return;
      }
      if(!authClient)return error('인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.');
      const result=signup
        ? await authClient.auth.signUp({email,password,options:{
          emailRedirectTo:location.origin+location.pathname,data:{nanumi_onboarding:true}
        }})
        : await authClient.auth.signInWithPassword({email,password});
      if(result.error){
        const messages={
          invalid_credentials:'이메일 또는 비밀번호를 확인해주세요.',
          email_not_confirmed:'받은 이메일에서 주소를 확인한 뒤 로그인해주세요.',
          over_email_send_rate_limit:'이메일 요청이 많습니다. 잠시 후 다시 시도해주세요.',
          over_request_rate_limit:'요청이 많습니다. 잠시 후 다시 시도해주세요.',
          weak_password:'다른 비밀번호를 입력해주세요.',
        };
        return error(messages[result.error.code] || '인증 요청을 처리하지 못했습니다. 잠시 후 다시 시도해주세요.');
      }
      if(!result.data.session){
        sessionStorage.setItem('nanumi-signup-return',JSON.stringify({email,target:authReturn,previous}));
        form.reset();
        return error('인증 메일을 확인해주세요. 이메일 확인 후 서비스를 이용할 수 있어요.');
      }
      const account=result.data.session.user;
      const pending=JSON.parse(sessionStorage.getItem('nanumi-signup-return') || 'null');
      if(pending?.email===account.email && pending.target && Object.hasOwn(screens,pending.target.screen)){
        authReturn=pending.target;
        previous=pending.previous;
        sessionStorage.removeItem('nanumi-signup-return');
      }
      completeLogin(account.email,signup||Boolean(account.user_metadata?.nanumi_onboarding&&!read('onboarded:'+account.email,false)));
    }catch{
      error('인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.');
    }finally{
      submit.disabled=false;
    }
    return;
  }
  if(mode==='post'){
    if(!user)return;
    const d=formDraft;
    saveDraft(form);
    const original=posts.find(p=>p.id===d.id);
    if(d.id&&!own(original))return error('작성자만 수정할 수 있습니다.');
    if(!sameDay(d.start,d.end)||d.end-d.start>24*hour)return error('현장 나눔의 시작과 종료는 같은 날짜로 설정해주세요.');
    if(d.end<=d.start)return error('종료 시각은 시작 시각 이후여야 합니다.');
    if(!Number.isInteger(d.total)||d.total<1)return error('전체 수량은 1개 이상이어야 합니다.');
    if(original&&d.total<original.remaining)return error('전체 수량은 현재 남은 수량 이상이어야 합니다.');
    if(!d.name.trim()||!d.description.trim()||!d.place.trim())return error('굿즈명, 설명, 장소를 입력해주세요.');
    if(d.x===null)return error('지도에서 나눔 위치를 지정해주세요.');
    if(offline||simulatedOffline)return error('연결을 확인한 뒤 다시 시도해주세요.');
    const file=data.get('photo');
    if(file?.size){
      if(!file.type.startsWith('image/')||file.size>2*1024*1024)return error('2 MB 이하의 이미지 파일을 첨부해주세요.');
      try{d.photo=await fileData(file);}catch{return error('사진을 읽을 수 없습니다.');}
    }
    const saved={...d,id:d.id||Date.now(),owner:user,remaining:original?original.remaining:d.total,version:Math.max(Date.now(),(original?.version??0)+1)};
    const next=original?posts.map(p=>p.id===saved.id?saved:p):[...posts,saved];
    try{write('posts',next);}catch{return error('브라우저 저장 공간이 부족합니다. 더 작은 사진으로 다시 시도해주세요.');}
    posts=next;concert=saved.event;previous={screen:'home',current:0};current=saved.id;move('detail');flash('나눔을 저장했습니다.');return;
  }
  if(mode==='quantity'){
    const postId=current;
    const remaining=Number(data.get('remaining'));
    const save=()=>{
      if(!form.isConnected||screen!=='detail'||current!==postId)return;
      if(failNext||offline||simulatedOffline){
        failNext=false;
        return error('저장하지 못했습니다. 기존 수량을 유지합니다. 다시 시도해주세요.');
      }
      const latest=read('posts',posts);
      const p=latest.find(item=>item.id===postId);
      if(!own(p))return error('작성자만 수량을 수정할 수 있습니다.');
      try {
        if(conflictNext){
          conflictNext=false;
          const simulated={...p,remaining:Math.max(0,p.remaining-1),version:Math.max(Date.now(),p.version+1)};
          write('posts',latest.map(item=>item.id===p.id?simulated:item));
        }
        if(Number(form.dataset.version)!==p.version||read('posts',latest).find(item=>item.id===p.id)?.version!==p.version){
          form.querySelector('[type="submit"]').disabled=true;
          form.querySelector('[data-action="quantity-latest"]').hidden=false;
          return error('다른 곳에서 먼저 수정했습니다. 최신 수량을 확인한 뒤 다시 수정해주세요.');
        }
        if(!String(data.get('remaining')??'').trim()||!Number.isInteger(remaining)||remaining<0||remaining>p.total){
          return error('0개 이상, 전체 수량 이하로 입력해주세요.');
        }
        savePost(p,{remaining},latest);
      } catch { return error('저장하지 못했습니다. 기존 수량을 유지합니다. 다시 시도해주세요.'); }
      closeModal();render();flash('남은 수량을 수정했습니다.');
    };
    if(navigator.locks?.request)await navigator.locks.request('nanugil-quantity',save);
    else save();
    return;
  }
  if(mode.startsWith('catalog-')){
    if(user!=='demo@nanugil.test')return;
    try {
      const problem=saveCatalog(mode,data);
      if(problem)return error(problem);
    } catch { return error('정보를 저장하지 못했습니다. 다시 시도해주세요.'); }
    render();
    flash('정보를 등록했습니다.');
    return;
  }
  if(mode==='review'&&user==='demo@nanugil.test'){
    const r=requests.find(r=>r.id===Number(form.dataset.id));
    const result=String(data.get('result')).trim();
    const next=data.get('status');
    if(!r||!reviewStatuses(r.status).includes(next))return error('현재 처리 상태에서 선택할 수 없는 단계입니다.');
    if(next==='미반영'&&!result)return error('미반영 사유를 입력해주세요.');
    if(r){Object.assign(r,{status:next,result,unreadByAdmin:false});write('requests',requests);render();flash('처리 결과를 저장했습니다.');}
    return;
  }
  if(mode==='request'&&user){
    storeRequestDraft(form);
    if(!requestDraft.title.trim()||!requestDraft.body.trim())return error('제목과 내용을 입력해주세요.');
    if(!typeNames.includes(requestDraft.type)){
      return error('요청 유형을 선택해주세요.');
    }
    if(offline||simulatedOffline)return error('연결을 확인한 뒤 다시 시도해주세요.');
    const link=isInfoRequest(requestDraft.type)?officialNoticeUrl(requestDraft.link):'';
    if(isInfoRequest(requestDraft.type)&&!link)return error('확인할 수 있는 공식 공지 링크를 입력해주세요.');
    const submittedAt=Date.now();
    const next=[...requests,{...requestDraft,link,id:submittedAt,user,date:submittedAt,status:'접수',unreadByAdmin:true}];
    try{write('requests',next);}catch{return error('요청을 저장하지 못했습니다. 다시 시도해주세요.');}
    requests=next;
    move('requests');
    flash('요청이 접수됐습니다.');
  }
});
window.addEventListener('storage',e=>{
  if(e.key===storagePrefix+'requests'){
    requests=read('requests',requests);
    if(screen==='my'||screen==='requests')render();
    return;
  }
  if(e.key!==storagePrefix+'posts'||offline||simulatedOffline)return;
  posts=read('posts',posts);checkedAt=Date.now();
  if(!modal.open&&['home','detail','map','wishes','mine'].includes(screen))render();
});
window.addEventListener('offline',()=>{offline=true;if(!modal.open&&['home','detail','map','wishes','mine'].includes(screen))render();});
window.addEventListener('online',()=>{offline=false;posts=read('posts',posts);checkedAt=Date.now();if(!modal.open&&['home','detail','map','wishes','mine'].includes(screen))render();});
window.addEventListener('resize',drawMaps);
function updateTime(){
  if(!modal.open&&['home','detail','map','wishes','mine'].includes(screen))render();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTime();});
let lastStatusCheck=Date.now();
setInterval(()=>{
  if(modal.open)return;
  const now=Date.now();
  if(posts.some(p=>[p.start,p.end].some(time=>time>lastStatusCheck&&time<=now)))updateTime();
  lastStatusCheck=now;
},1000);
const restorePage=restore;
restore=function(target){
  if(target.screen==='form'&&!formDraft)startForm();
  else restorePage(target);
};
render();

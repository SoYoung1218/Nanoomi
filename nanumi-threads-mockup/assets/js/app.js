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
  refreshHome:'<g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 9a9 9 0 0 1 16.4-2L22 10M22 5v5h-5M20.6 15a9 9 0 0 1-16.4 2L2 14M2 19v-5h5"/></g>',
  location:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
};
const icon = (name) => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+glyph[name]+(name==='refreshHome'&&activeSeason==='spring'&&!['home','detail','wishes','map','mine'].includes(screen)?'<path d="M18 3c4-2 6 0 5 3-4 1-6 0-5-3Z" fill="#E7A6B5" stroke="#9B435C" stroke-width=".6"/>':'')+'</svg>';
const brandIcon = (name,active=false) => {
  const seasonal=['home','map','my','heart'].includes(name);
  const prefix=seasonal&&activeSeason!=='winter'?activeSeason+'-':'';
  const suffix=seasonal&&active?'-active':'';
  const file='ui-'+prefix+name+suffix+'.svg?v=20261203-static-summer-heart-shine';
  return '<img class="brand-ui-icon" src="assets/svg/'+file+'" alt="" aria-hidden="true" width="24" height="24" draggable="false">';
};
const passwordEye = shown => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+(shown?'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>':'<path d="M3 3l18 18M10.6 5.1 12 5c6.5 0 10 7 10 7a21 21 0 0 1-3.1 3.9M6.1 6.1A22 22 0 0 0 2 12s3.5 7 10 7a11 11 0 0 0 5.3-1.4M10 10a3 3 0 0 0 4 4"/>')+'</svg>';
const passwordToggle = name => '<button type="button" class="password-toggle" data-action="password-visibility:'+name+'" aria-label="'+(name==='passwordConfirm'?'비밀번호 확인':'비밀번호')+' 보기" aria-pressed="false">'+passwordEye(false)+'</button>';
const esc = (value='') => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storagePrefix = 'nanumi-threads-demo-';
const currentViewKey='nanumi-current-view-v1';
const reloadedView=(()=>{
  try{
    const authQuery=new URLSearchParams(location.search),authHash=new URLSearchParams(location.hash.slice(1));
    if(authQuery.has('code')||authQuery.has('error')||authQuery.has('error_code')||authHash.has('access_token')||authHash.has('error'))return null;
    const navigation=performance.getEntriesByType?.('navigation')?.[0];
    const reloading=navigation?navigation.type==='reload':performance.navigation?.type===1;
    const saved=JSON.parse(sessionStorage.getItem(currentViewKey)||'null')||history.state?.nanumiViewState;
    const route=authQuery.get('app-screen');
    if(route&&(!saved||saved.screen!==route))return {...saved,screen:route};
    return (route||reloading||history.state?.nanumiView)?saved:null;
  }catch{return null;}
})();
const signupDraftMemory=new Map();
const read = (key,fallback) => {if(signupDraftMemory.has(key))return signupDraftMemory.get(key);try{return JSON.parse(localStorage.getItem(storagePrefix+key)) ?? fallback;}catch{return fallback;}};
const write = (key,value) => {
  const isSignupDraft=key.startsWith('signup-draft:');
  let stored=key==='posts'&&Array.isArray(value)?value.filter(p=>!p.mock):value;
  if(isSignupDraft){stored={...value};delete stored.sourcePhoto;signupDraftMemory.set(key,stored);}
  try{localStorage.setItem(storagePrefix+key,JSON.stringify(stored));}
  catch(problem){
    if(problem?.name==='QuotaExceededError'||problem?.code===22||problem?.code===1014){signupDraftMemory.set(key,stored);return;}
    throw problem;
  }
};
const seasonNames={spring:'봄',summer:'여름',autumn:'가을',winter:'겨울'};
const requestedSeason=new URLSearchParams(location.search).get('theme');
function calendarSeason(date=new Date()){
 const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',month:'numeric'}).format(date));
 return month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
}
function currentSeasonPeriod(date=new Date()){
 const year=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric'}).format(date));
 const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',month:'numeric'}).format(date));
 return (month<=2?year-1:year)+':'+calendarSeason(date);
}
function resolvedSeasonTheme(){
 if(Object.hasOwn(seasonNames,requestedSeason))return requestedSeason;
 const saved=read('season-theme',null);
 if(read('season-theme-period',null)===currentSeasonPeriod()&&Object.hasOwn(seasonNames,saved))return saved;
 return calendarSeason();
}
let activeSeason=resolvedSeasonTheme();
if(!Object.hasOwn(seasonNames,activeSeason))activeSeason=calendarSeason();
function applySeasonTheme(){
 const root=document.documentElement;
 root.dataset.season=activeSeason;
 root.style.colorScheme='light';
 const paperColor=getComputedStyle(root).getPropertyValue('--app-paper-color').trim();
 const themeColor=document.querySelector('meta[name="theme-color"]');
 if(paperColor&&themeColor)themeColor.content=paperColor;
}
applySeasonTheme();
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
const currentArtistCatalog=window.nanumiArtistCatalog;
if(currentArtistCatalog){
  for(const [company,names] of agencyGroups)names.splice(0,names.length,...currentArtistCatalog.artists.filter(a=>a.active&&a.agency===company).map(a=>a.name));
}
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
const artistShortNames={
  'TOMORROW X TOGETHER':'투바투','Stray Kids':'스키즈','BOYNEXTDOOR':'보넥도',
  BABYMONSTER:'베몬','Xdinary Heroes':'엑디즈','SUPER JUNIOR':'슈주','GIRLS’ GENERATION':'소녀시대',
  'HWANG MIN HYUN':'황민현','LEE HYUN / MIDNATT':'이현','MAX CHANGMIN':'최강창민',
  'KANG SEUNG YOON':'강승윤','EUN JIWON':'은지원','J.Y. Park':'박진영',
  'SANTOS BRAVOS':'산토스 브라보스','JEONGHAN X WONWOO':'정한×원우',
  'HOSHI X WOOZI':'호시×우지','S.COUPS X MINGYU':'에스쿱스×민규',
  'DK X SEUNGKWAN':'도겸×승관','JEONGHAN X JOSHUA':'정한×조슈아',
  'NCT DOJAEJUNG':'도재정','Red Velvet – IRENE & SEULGI':'아이린&슬기',
  'SUPER JUNIOR-K.R.Y.':'슈주-K.R.Y.','SUPER JUNIOR-L.S.S.':'슈주-L.S.S.',
  'GIRLS’ GENERATION-Oh!GG':'소녀시대-Oh!GG','DAY6 (Even of Day)':'이븐 오브 데이',
  'SUPER JUNIOR-83z':'슈주-83z','GIRLS’ GENERATION-HRS':'효리수',
};
const artistLabel=name=>artistShortNames[name]||name;
for(const entry of currentArtistCatalog?.artists||[])artistSearchAliases.set(entry.name,[...(artistSearchAliases.get(entry.name)||[]),...entry.aliases]);
function matchesArtistSearch(name,query) {
  return [name,artistLabel(name),...(artistSearchAliases.get(name)??[])].some(label=>normalizeArtistSearch(label).includes(query));
}
const agencyName = name => /^(HYBE|하이브(?:\(HYBE\))?)$/i.test(name) ? '하이브' : name.replace(/^(SM|JYP|YG)엔터테인먼트$/, '$1');
const allowedAgencies=['JYP','하이브','SM','YG'];
const isAllowedAgency=name=>allowedAgencies.includes(agencyName(name||''));
const isSelectableConcert=e=>artists.some(([name,company])=>name===e.artist&&isAllowedAgency(company));
let events=window.NanumiConcertSchedule?.merge(read('catalog-events',defaultEvents))||read('catalog-events',defaultEvents);
const artistCatalog = new Map(defaultArtists.map(([name,company])=>[name.toLowerCase(),[name,company]]));
for (const [name,company] of read('catalog-artists',[])) {
  const key=name.toLowerCase();
  if (!currentArtistCatalog&&!artistCatalog.has(key)) artistCatalog.set(key,[name,agencyName(company)]);
}
let artists=[...artistCatalog.values()].filter(([,company])=>isAllowedAgency(company));
for(const show of window.NanumiConcertSchedule?.rows||[]){if(isAllowedAgency(show.agency)&&!artists.some(([name])=>name===show.artist))artists.push([show.artist,agencyName(show.agency)]);}
const selectableAgencies = [...allowedAgencies];
let agencies=[...allowedAgencies];
let threadsPosts=read('threads-posts',[]);
let threadsError=false;
const threadsSearch=new Map();
let ownThreadsPosts=[],ownThreadsOwner=null,ownThreadsAfter=null;
let ownThreadsLinkEvent='';
const typeNames = ['아티스트 추가','소속사 정보 수정','공연 추가·수정','앱 이용 의견','기타'];
const statusText = {live:'진행 중',away:'자리 비움',upcoming:'예정',ended:'종료'};
const statusOrder = ['live','away','upcoming','ended'];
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
const localMapPreview = location.protocol==='file:'||['localhost', '127.0.0.1', '[::1]', '172.20.10.2'].includes(location.hostname);
const localPostPreview=localMapPreview&&new URLSearchParams(location.search).get('demo')==='post-editor';
const previewInterestsKey='nanumi-preview-interests-after-login';
if(localMapPreview&&new URLSearchParams(location.search).get('flow')==='interests')sessionStorage.setItem(previewInterestsKey,String(Date.now()));
const interestDemo = localMapPreview && new URLSearchParams(location.search).get('demo')==='interests';
const mapCloverDemo = localMapPreview && new URLSearchParams(location.search).get('demo')==='map-clovers';
const authConfig = interestDemo||mapCloverDemo ? null : window.nanumiAuthConfig;
const hotspotSignup=location.origin==='http://192.168.137.1:18085';
const oauthReturnKey = 'nanumi-oauth-return';
const oauthAttemptKey='nanumi-oauth-attempt';
const pendingOAuthAtOpen=(()=>{try{const pending=JSON.parse(localStorage.getItem(oauthAttemptKey)||'null');return pending?.provider==='google'&&Date.now()-pending.started<15*60*1000?pending:null;}catch{return null;}})();
let socialLoginError='';
function clearOAuthResponseUrl(){
  const clean=new URL(location.href);
  for(const key of ['code','error','error_code','error_description','error_reason','state'])clean.searchParams.delete(key);
  const hash=new URLSearchParams(clean.hash.slice(1));
  if(hash.has('access_token')||hash.has('refresh_token')||hash.has('error')||hash.has('error_description'))clean.hash='';
  history.replaceState(history.state,'',clean.pathname+clean.search+clean.hash);
  localStorage.removeItem(oauthAttemptKey);
  sessionStorage.removeItem(oauthReturnKey);
}
function setSocialLoginError(message){socialLoginError='해당 SNS 로그인을 마무리해주세요 !';const node=app.querySelector('#social-login-status');if(node){node.dataset.authError='true';node.textContent=socialLoginError;}}

const demoAuth = !authConfig;
let authClient = null;
let authInitializationIssue="";
let oauthLoginHandled=false;
let oauthNavigationPending=false;
const authResponseUrlAtOpen=new URL(location.href);
const authResponseHasTokens=new URLSearchParams(authResponseUrlAtOpen.hash.slice(1)).has('access_token');
const socialCallbackAtOpen=(()=>{const query=authResponseUrlAtOpen.searchParams,hash=new URLSearchParams(authResponseUrlAtOpen.hash.slice(1));return !query.has('password-reset')&&(query.has('code')||hash.has('access_token'));})();
const demoEmail = 'demo@nanugil.test';
const localAccount = email => read('test-account:'+email,null);
const localSession = demoAuth ? read('user','') : '';
let user = localSession && (localSession===demoEmail || localAccount(localSession)) ? localSession : '';
let favorites = read('favorites',{});
let favoriteAgencies = read('favorite-agencies',{});
let wishes = read('wishes',{});
let profileDraft=null,profileSaving=false,notificationDraft=null,notificationSaving=false,settingsError='',accountInfo=null,inquiryMode=false;
let mineFilter='all';
let rudolphEarStarted=-Infinity;
let screen = 'boot', concert = 'd1', artist = events.find(e=>e.id===concert)?.artist, filter = 'all', current = 0;
let introPage=0;
let previous = {screen:'home',current:0}, authReturn = previous, signupFlow = false, interestDraft = [];
let agencyDraft=[];
let interestAgency='';
let interestsSaving=false;
let registration=null;
const memberProfile = () => localPostPreview?{nickname:'누미',role:'giver',completed:true}:read('profile:'+user,null);
const sharingFan = () => memberProfile()?.role==='giver';
let radius = 500, includeClosed = true, selected = [], mapWishOnly=false, mapCenterMode='venue', mapAllConcerts=true;
let mapHomeFilter=null;
let mapCardRequested=false;
const mapSelection=new window.NanumiMapInteraction.Selection();
let refreshBusy=false;
const mapRadii = [100,300,500,1000];
let formDraft = null, requestDraft = null, mapMode, nearby = null;
const stockBusy=new Set();
let postSaving=false;
let postPhotoTask=Promise.resolve();
let postReceiptPhoto=null;
let requestLoading=false,requestSaving=false,requestError='',requestLoadEpoch=0;
const remoteRequests=()=>Boolean(authClient&&authUserId&&!isMockSocialUser());
const requestStatus=value=>({'검토 중':'확인 중','확인중':'확인 중','반영':'답변 완료','미반영':'답변 완료','반려':'답변 완료','처리 완료':'답변 완료','답변완료':'답변 완료','완료':'답변 완료'}[value]||value);
function requestRow(row){return {id:Number(row.id),user,ownerId:row.owner_id,type:row.type,title:row.title,body:row.body,link:row.link,status:row.status,result:row.result,date:Date.parse(row.created_at),remote:true};}
async function loadRequests(){
  const epoch=++requestLoadEpoch,account=user;requestLoading=true;requestError='';render();
  try{
    if(remoteRequests()){
      const rows=await new window.NanumiRequests(authClient).list(authUserId);
      if(epoch!==requestLoadEpoch||user!==account)return;
      requests=requests.filter(r=>!r.remote&&r.user!==account).concat(rows.map(requestRow));
    }else if(!demoAuth&&!isMockSocialUser())throw new Error('인증이 필요해요.');
  }catch{requestError='요청을 불러오지 못했어요. 다시 시도해 주세요.';}
  finally{if(epoch===requestLoadEpoch){requestLoading=false;if(['requests','requestDetail'].includes(screen))render();}}
}
let pickedPoint;
let locationRequest=0;
let offline = !navigator.onLine, simulatedOffline = false, failNext = false, conflictNext = false, loadError = false;
let checkedAt = Date.now(), toastTimer, homeRefreshedAt=null;
let authUserId=null,homeAgency=null,homeToday=false,homePage=1;
const homePageSize=5;
let feedInitializationTask=null;
let homeVisibleFeedKey=null;
let feedReady=false,feedLoading=false,feedTotal=0,feedRows=[],feedEpoch=0,feedError='',feedTodayCount=0;
let feedChannel,feedStore=null,feedObserver,feedCursor=null,feedMore=false,feedAppendError='',wishBusy=new Set(),wishPending=new Map(),wishRevision=0;
const wishMotion=new window.NanumiWishMotion({onEnd:updateWishControls});
const event = () => events.find(e=>e.id===concert&&!e.archived);
const post = () => posts.find(p=>p.id===current);
const own = p => Boolean(user && (p?.owner===user||authUserId&&p?.owner===authUserId));
const status = (p,now=Date.now()) => p.ended||p.remaining===0||now>=p.end?'ended':now<p.start?'upcoming':p.paused?'away':'live';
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
const failedHomeLogos=new Set();
let agencyTap=null;
function animateAgencyTap(name){
  agencyTap={name,started:performance.now()};
  resumeAgencyTap();
}
function resumeAgencyTap(){
  if(!agencyTap)return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const elapsed=performance.now()-agencyTap.started;
  if(elapsed>=180)return;
  const card=[...app.querySelectorAll('.home-filter-card--agency')].find(el=>el.dataset.action==='home-agency:'+agencyTap.name);
  if(!card||card.getAttribute('aria-pressed')!=='true'||!card.animate)return;
  const check=card.querySelector('.home-filter-check');
  if(check)check.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'}).currentTime=elapsed;
}
const pendingInterestSnowflakes=new Set();
function compareArtistNames(a,b){
  const left=artistLabel(a),right=artistLabel(b);
  const group=text=>/^[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(text)?0:1;
  return group(left)-group(right)||left.localeCompare(right,'ko',{numeric:true,sensitivity:'base'});
}
function homeLogoPill(name,action,active,pinned){
  const snowPop=pinned&&pendingInterestSnowflakes.delete(action);
  const pin=pinned?'<span class="home-clover artist-interest-snowflake'+(snowPop?' snowflake-pop':'')+'" aria-label="관심 등록"><img src="'+(activeSeason==='winter'?'assets/svg/ui-snowflake.svg':'assets/svg/season-'+activeSeason+'-motif.svg')+'" alt="" width="13" height="13"></span>':'';
  const label=currentArtistCatalog?.agencies.find(a=>a.id===name)?.name||artistLabel(name);
  const agency=action.startsWith('home-agency:');
  {
    const entry=currentArtistCatalog?.artists.find(item=>item.name===name);
    const primary=agency?(name==='하이브'?'HYBE':name):name;
    const secondary=agency?'':[...(entry?.aliases||[]),...(artistSearchAliases.get(name)||[]),artistLabel(name)].find(alias=>/[가-힣]/.test(alias)&&normalizeArtistSearch(alias)!==normalizeArtistSearch(primary))||'';
    return '<button type="button" class="home-filter-card '+(agency?'home-filter-card--agency':'home-filter-card--artist')+' autumn-text-card'+(active?' is-current':'')+(pinned?' is-favorite':'')+'" aria-label="'+esc(primary+(secondary?' · '+secondary:'')+(pinned?' · 관심 등록':''))+'" title="'+esc(primary)+'" aria-pressed="'+active+'" data-action="'+esc(action)+'">'+pin+'<span class="autumn-card-copy"><span class="autumn-card-primary">'+esc(primary)+'</span>'+(secondary?'<span class="autumn-card-secondary">'+esc(secondary)+'</span>':'')+'</span></button>';
  }
}
function homeLogoFailed(image){
  const card=image.closest('.home-filter-card');
  if(!card)return;
  failedHomeLogos.add(image.dataset.homeLogo);
  card.classList.remove('has-logo');
  card.classList.add('is-text-only');
  image.closest('.home-filter-symbol')?.remove();
}
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement&&e.target.classList.contains('home-filter-logo'))homeLogoFailed(e.target);
},true);
function cloverIcon(){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 11C1 13 1 2 7 3c3-3 7 1 5 8Zm1 1c-2-11 9-11 8-5 3 3-1 7-8 5Zm-1 1c11-2 11 9 5 8-3 3-7-1-5-8Zm-1-1c2 11-9 11-8 5-3-3 1-7 8-5Z"/><path d="m12 12 7 9" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';}
const heading = (title,subtitle='') => '<div class="heading"><h1>'+title+'</h1>'+(subtitle?'<p class="muted">'+subtitle+'</p>':'')+'</div>';
const back = (action='back') => '<div class="back">'+button(icon('back')+' 뒤로',action)+'</div>';
const empty = (label,action='') => '<div class="empty"><img src="assets/images/nanumi-mascot-cutout.png" alt="" width="88" height="96" loading="lazy">'+label+action+'</div>';
function postPhotoGallery(p){
  const uploaded=window.NanumiPostEditor.gallery(p).filter(photo=>photo.url);
  if(!p.mock&&uploaded.length)return uploaded;
  const goods=[['투명 포토카드','transparent-card'],['스티커','stickers'],['키링','keychain'],['티켓','ticket'],['엽서','postcard'],['배지','badge'],['슬로건','slogan'],['북마크','bookmark'],['메모','memo'],['프레임','frame'],['포스터','poster']];
  const illustration=goods.find(([name])=>p.name?.includes(name))?.[1]||'photocard';
  return [{url:'mock-goods/'+illustration+'.png',kind:'물품'}];
}
const art = p => {
  const photo=postPhotoGallery(p)[0]?.url;
  return photo?'<img class="art" src="'+esc(photo)+'" alt="'+esc(p.name)+'">':'<div class="art a'+p.art+'" role="img" aria-label="'+esc(p.name)+'"></div>';
};
const qty = p => '<span class="qty">'+p.remaining+'개</span>';
const hasWish = p => (wishes[user]||[]).includes(p.id);
const seasonalWishPaths={
 spring:"<path class=\"spring-heart-body\" d=\"M12 21C8 18 2.7 14 2.7 8.5a5 5 0 0 1 9.3-2.6 5 5 0 0 1 9.3 2.6C21.3 14 16 18 12 21Z\"/><g class=\"spring-heart-petals\" fill=\"#E7A6B5\" stroke=\"#9B435C\" stroke-width=\".5\"><path d=\"M5 2c3-1 5 1 5 4-3 1-5-1-5-4Z\"/><path d=\"M14 2c3-2 6-1 6 2-3 2-6 1-6-2Z\"/></g>",
 summer:'<path d="M12 2.5C10 6.3 4.5 11.3 4.5 15.2a7.5 7.5 0 0 0 15 0C19.5 11.3 14 6.3 12 2.5Z"/>',
 autumn:'<path d="M4 20C-1 8 8 1 21 3 23 16 17 24 4 20Z"/><path d="m5 20 11-11" fill="none"/>'
};
const wishHeart = () => '<svg class="icon wish-heart-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C9 18.4 3 14.1 3 8.9a4.9 4.9 0 0 1 9-2.6 4.9 4.9 0 0 1 9 2.6c0 5.2-6 9.5-9 11.6Z"/></svg>';
const wishBtn = (p,withParticles=true,particleSeason=null) => {
  const motion=wishMotion.attributes(p.id),busy=wishBusy.has(p.id);
  if(screen==='map'||screen==='detail'){withParticles=false;motion.className='';}
  return '<button type="button" class="icon-btn wish-button'+(hasWish(p)?' is-saved':'')+motion.className+'"'+motion.style+' aria-label="'+(hasWish(p)?'찜 해제':'찜하기')+'" aria-pressed="'+hasWish(p)+'" aria-busy="'+busy+'" data-action="wish:'+p.id+'" '+(busy||wishMotion.locked(p.id)?'disabled':'')+'>'+wishHeart()+(withParticles?wishMotion.particles(p.id,false,particleSeason):'')+'</button>';
};
function updateWishControls(id){
  const p=posts.find(item=>item.id===id);if(!p)return;
  const motion=wishMotion.attributes(id),busy=wishBusy.has(id);
  const overlayOnly=screen==='map'||screen==='detail';
  if(overlayOnly)motion.className='';
  app.querySelectorAll('[data-action="wish:'+id+'"]').forEach(el=>{
    el.className='icon-btn wish-button'+(hasWish(p)?' is-saved':'')+motion.className;
    el.disabled=busy||wishMotion.locked(id);
    el.setAttribute('aria-label',hasWish(p)?'찜 해제':'찜하기');el.setAttribute('aria-pressed',String(hasWish(p)));el.setAttribute('aria-busy',String(busy));
    el.style.setProperty('--wish-elapsed','-'+Math.min(wishMotion.state(id)?.duration||0,Date.now()-(wishMotion.state(id)?.started||Date.now()))+'ms');
    const card=el.closest('.home-giveaway,.card,.map-result,.detail-copy'),state=wishMotion.state(id);
    const particleSeason=card?.classList.contains('home-giveaway')?activeSeason:null;
    el.innerHTML=wishHeart()+(overlayOnly||card&&state?.on?'':wishMotion.particles(id,false,particleSeason));
    if(overlayOnly){card?.classList.remove('wish-card-glow');card?.querySelectorAll('.wish-particles,.wish-card-particles').forEach(node=>node.remove());return;}
    if(card){
      card.classList.toggle('wish-card-glow',Boolean(state?.on&&!state.reduced));
      card.style.setProperty('--wish-elapsed','-'+(state?Math.min(state.duration,Date.now()-state.started):0)+'ms');
      card.querySelector(':scope > .wish-card-particles')?.remove();
      if(state?.on)card.insertAdjacentHTML('beforeend',wishMotion.particles(id,true,particleSeason));
    }
  });
}
function homeGiveawayCard(p){
  const motion=wishMotion.state(p.id),glow=motion?.on&&!motion.reduced;
  return '<article class="card home-giveaway'+(glow?' wish-card-glow':'')+'"'+(glow?wishMotion.attributes(p.id).style:'')+' data-post-id="'+p.id+'"><button class="home-goods-image envelope-thumb" data-action="detail:'+p.id+'" aria-label="'+esc(p.name+' 상세 보기')+'">'+'<span class="envelope-photo">'+art(p)+'</span><span class="envelope-pocket" aria-hidden="true"></span>'+'</button>'
    +'<button type="button" class="card-body" data-action="detail:'+p.id+'">'+badge(p)+'<h3>'+esc(p.name)+'</h3>'
    +'<span class="home-stock">남은 수량 <strong>'+p.remaining+'개</strong></span><span class="home-giver">'+esc(postNickname(p))+'</span></button>'+wishBtn(p,!motion?.on,activeSeason)+(motion?.on?wishMotion.particles(p.id,true,activeSeason):'')+'</article>';
}
function card(p,showEvent=false,pinned=false) {
  const show = events.find(e=>e.id===p.event);
  if(screen==='home')return homeGiveawayCard(p);
  return '<article class="card">'+art(p)+'<button type="button" class="card-body" data-action="detail:'+p.id+'">'+badge(p)+'<h3>'+esc(p.name)+'</h3><small>남은 수량 '+qty(p)+'</small><span class="home-giver">'+esc(postNickname(p))+'</span><small>'+esc(showEvent?(p.concertEvent===null?postArtist(p):show?.name+' '+show?.round):p.place)+'</small>'+(screen==='wishes'?'<small class="wish-schedule">'+esc(p.place)+' · '+esc(clock(p.start))+'–'+esc(clock(p.end))+'</small>':'')+'</button>'+wishBtn(p)+'</article>';
}
function postNickname(p){return own(p)?memberProfile()?.nickname||p.nickname||'나눔하는 팬':p.nickname||'마이데이';}
function flash(message, holiday = false) {
  const box = document.querySelector('#toast');
  box.classList.remove('toast-refresh-complete');
  box.classList.toggle('toast-holiday', holiday);
  box.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{box.textContent='';},3200);
}
function showRefreshComplete(time){
  const box=document.querySelector('#toast');
  const label=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(time);
  box.classList.remove('toast-holiday');box.classList.add('toast-refresh-complete');
  box.setAttribute('role','status');box.setAttribute('aria-live','polite');
  const refreshArt=activeSeason==='spring'
    ? '<span class="refresh-spring-art" aria-hidden="true"><img src="assets/svg/ticket-spring-falling-blossom.svg?v=branch-match" alt=""><span></span><img src="assets/svg/ticket-spring-falling-blossom.svg?v=branch-match" alt=""></span>'
    : activeSeason==='summer'?'<span class="refresh-summer-art" aria-hidden="true"><img src="assets/svg/refresh-summer-sea.svg?v=pearl-shell-decor-3" alt=""></span>'
    : activeSeason==='autumn'?'<span class="refresh-autumn-art" aria-hidden="true"><img src="assets/svg/refresh-autumn-leaves.svg" alt=""></span>'
    : '<span class="refresh-holiday-art" aria-hidden="true"><img src="assets/svg/ui-snowflake.svg" alt="">'+icon('gift')+'<img src="assets/svg/ui-snowflake.svg" alt=""></span>';
  box.innerHTML=refreshArt+'<strong>새로고침 되었습니다</strong><time datetime="'+new Date(time).toISOString()+'">'+esc(label)+' 갱신</time>';
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{box.textContent='';box.classList.remove('toast-refresh-complete');},1200);
}
function leaveAuthPreview(){
  const url=new URL(location.href);
  if(!['login','email-login','signup','season-login','email-verification'].includes(url.searchParams.get('ui-preview')))return;
  url.searchParams.delete('ui-preview');
  history.replaceState(history.state,'',url.pathname+url.search+url.hash);
}
let appSplashShown=false;
let resetReentrySelection=false;
let resetLoginHomeSelection=false;
function showAppSplash(){
  if(appSplashShown||!user||!authUserId||performance.getEntriesByType('navigation')[0]?.type==='reload')return;
  appSplashShown=true;
  const layer=document.createElement('div');layer.className='season-app-splash';layer.setAttribute('role','status');layer.setAttribute('aria-label','나누미를 열고 있어요');
  layer.innerHTML='<img src="assets/images/splash-'+activeSeason+'.png" alt="'+seasonNames[activeSeason]+' 누미"><h1>나누미</h1>';
  document.body.append(layer);
  setTimeout(()=>{layer.classList.add('is-leaving');setTimeout(()=>layer.remove(),200);},1400);
}
function move(next,reset=true) {
  wishMotion.clearOverlay('spring-detail-rain');wishMotion.clearOverlay('winter-detail-hearts');
  if(next!=='login'&&location.hash==='#login')history.replaceState(history.state,'',location.href.split('#')[0]);
  if(next==='home'&&(resetLoginHomeSelection||(startupHadSession&&!resetReentrySelection&&performance.getEntriesByType('navigation')[0]?.type!=='reload'))){
    resetReentrySelection=true;resetLoginHomeSelection=false;homeAgency='';artist=null;concert=null;mapAllConcerts=true;filter='all';homeToday=false;mapReset();
    void reloadHomeFeed();
  }
  screen = next;
  render();
  if(next==='home')showAppSplash();
  if(next==='detail')void refreshDetailOnEntry();
  if(reset) window.scrollTo(0,0);
  saveCurrentView();
}
function saveCurrentView(){
  if(oauthNavigationPending||restoringInitialView)return;
  if(mapCloverDemo)return;
  if(!['home','map','detail','wishes','my','mine','form','postComplete','support','community','communityThreads','requests','request','requestDetail','profileSettings','notificationSettings','accountSettings','login','email-login','signup','onboarding','interests','joinTerms','joinProfile','joinRole','joinComplete','loginWelcome'].includes(screen))return;
  if(screen==='form'){const form=app.querySelector('[data-form="post"]');if(form)saveDraft(form);}
  try{const view={
    screen,current,concert,artist,homeAgency,filter,homeToday,homePage,introPage,
    communityArtist,communityConcert,ownThreads:modal.open&&modal.dataset.ownThreads==='true'?{event:ownThreadsLinkEvent}:null,
    interestDraft,agencyDraft,interestAgency,signupFlow,registration,
    owner:user,homeFavoriteArtists:user?[...(favorites[user]||[])]:null,homeFavoriteAgencies:user?[...(favoriteAgencies[user]||[])]:null,mineFilter,requestId,inquiryMode,requestDraft,formDraft:screen==='form'&&formDraft?{...formDraft,photos:formDraft.photos.map(({file,...photo})=>photo)}:null,
    radius,includeClosed,mapWishOnly,mapAllConcerts,mapHomeFilter,mapCenterMode,nearby,mapCamera,selected,mapSelection:mapSelection.snapshot(),
    previous:{screen:['home','map','wishes'].includes(previous.screen)?previous.screen:'home',current:previous.current||0},
    homeFeedHeight:screen==='home'?Math.ceil(app.querySelector('.home-feed')?.getBoundingClientRect().height||0):undefined,
    homeRails:screen==='home'?[...app.querySelectorAll('[data-filter-rail]')].map(rail=>({name:rail.dataset.filterRail,left:rail.scrollLeft,order:[...rail.querySelectorAll('.home-filter-card')].map(card=>card.dataset.action)})):undefined,
    scrollY:window.scrollY,
  };
    // Keep the route in this history entry even when Safari clears session storage.
    try{
      const url=new URL(location.href);url.searchParams.set('app-screen',screen);
      history.replaceState({...history.state,nanumiView:true,nanumiViewState:view},'',url.href);
    }catch{}
    try{sessionStorage.setItem(currentViewKey,JSON.stringify(view));}catch{}
  }catch{/* A blocked store must not interrupt navigation. */}
}
// A document reload must not reveal home first and decode its list photos later.
async function prepareReloadedHome(){
  const rows=Boolean(authConfig||feedReady)&&!isMockSocialUser()?feedRows:localHomePosts().slice(0,homePageSize);
  const urls=[...new Set(rows.map(post=>postPhotoGallery(post)[0]?.url).filter(Boolean))];
  const photos=urls.map(async url=>{
    const image=new Image();image.src=url;
    if(image.decode)await image.decode().catch(()=>{});
    else await new Promise(resolve=>{if(image.complete)resolve();else{image.onload=resolve;image.onerror=resolve;}});
  });
  // Wait for the actual font and photo preparation, with a bound for broken images.
  let timer;
  try{await Promise.race([Promise.all([...photos,document.fonts?.ready||Promise.resolve()]),new Promise(resolve=>{timer=setTimeout(resolve,5000);})]);}
  finally{clearTimeout(timer);}
}
function canRestoreCurrentReload(){
  const saved=reloadedView;
  if(!saved||socialCallbackAtOpen)return false;
  const publicScreens=['home','map','detail','login','email-login','signup','onboarding','loginWelcome'];
  if((user&&saved.owner&&saved.owner!==user)||(!user&&!publicScreens.includes(saved.screen)))return false;
  const stageScreens=['interests','joinTerms','joinProfile','joinRole'];
  const stage=stageScreens.indexOf(saved.screen);
  if(user&&signupProgressStage(accountSignupProgress())<4&&stage<0)return false;
  if(stage>=0&&!memberProfile()?.completed&&stage>signupProgressStage(accountSignupProgress()))return false;
  if(saved.screen==='joinComplete'&&!memberProfile()?.completed)return false;
  return true;
}
async function restoreReloadedView(){
  const saved=reloadedView;
  if(!saved||!['home','map','detail','wishes','my','mine','form','postComplete','support','community','communityThreads','requests','request','requestDetail','profileSettings','notificationSettings','accountSettings','login','email-login','signup','onboarding','interests','joinTerms','joinProfile','joinRole','joinComplete','loginWelcome'].includes(saved.screen))return false;
  interestDraft=Array.isArray(saved.interestDraft)?saved.interestDraft:[];
  agencyDraft=Array.isArray(saved.agencyDraft)?saved.agencyDraft:[];
  interestAgency=saved.interestAgency||'';signupFlow=Boolean(saved.signupFlow);
  if(saved.registration&&saved.owner===user)registration=saved.registration;
  if(concert!==saved.concert)resetMapCamera();
  concert=events.some(e=>e.id===saved.concert)?saved.concert:null;
  if(saved.screen==='map'&&!concert)concert=events.find(e=>!e.archived)?.id||null;
  artist=artists.some(([name])=>name===saved.artist)?saved.artist:null;
  homeAgency=typeof saved.homeAgency==='string'&&(saved.homeAgency===''||selectableAgencies.includes(saved.homeAgency))?saved.homeAgency:'';
  filter=['all','live','away','upcoming','ended'].includes(saved.filter)?saved.filter:'all';
  homeToday=Boolean(saved.homeToday);
  radius=mapRadii.includes(saved.radius)?saved.radius:500;
  includeClosed=saved.includeClosed!==false;
  mapWishOnly=Boolean(user&&saved.mapWishOnly);
  mapAllConcerts=saved.mapAllConcerts!==false;
  mapHomeFilter=saved.mapHomeFilter&&typeof saved.mapHomeFilter==='object'?{artist:typeof saved.mapHomeFilter.artist==='string'?saved.mapHomeFilter.artist:null,agency:selectableAgencies.includes(saved.mapHomeFilter.agency)?saved.mapHomeFilter.agency:''}:null;
  nearby=saved.nearby&&Number.isFinite(saved.nearby.x)&&Number.isFinite(saved.nearby.y)?saved.nearby:null;
  mapCenterMode=saved.mapCenterMode==='nearby'&&nearby?'nearby':'venue';
  const camera=saved.mapCamera;
  mapCamera=camera?.venue===concert&&Number.isFinite(camera.center?.lng)&&Number.isFinite(camera.center?.lat)&&Number.isFinite(camera.zoom)?camera:null;

  current=Number.isSafeInteger(saved.current)?saved.current:0;
  previous={screen:['home','map','wishes'].includes(saved.previous?.screen)?saved.previous.screen:'home',current:0};
  introPage=[0,1,2].includes(saved.introPage)?saved.introPage:0;
  let destination=saved.screen;
  const refreshing=canRestoreCurrentReload();
  // A restored history entry owns its route; session startup must not force home.
  if(!refreshing&&user&&memberProfile()?.completed&&['joinTerms','joinProfile','joinRole','joinComplete'].includes(destination))destination='home';
  if(!refreshing&&user&&authUserId&&memberProfile()?.completed&&['login','email-login','signup','onboarding','loginWelcome'].includes(destination)&&!pendingSignupCode())destination='home';
  const privateScreens=['mine','form','postComplete','support','community','communityThreads','requests','request','requestDetail'];
  if(privateScreens.includes(destination)&&(!user||saved.owner!==user))destination=user?'my':'login';
  if(destination==='communityThreads'){
    const show=events.find(e=>e.id===saved.communityConcert&&!e.archived&&isSelectableConcert(e));
    communityArtist=show?.artist||(artists.some(([name])=>name===saved.communityArtist)?saved.communityArtist:'전체');
    communityConcert=show?.id||'';
  }
  mineFilter=['all','live','away','upcoming','ended'].includes(saved.mineFilter)?saved.mineFilter:'all';
  inquiryMode=Boolean(saved.inquiryMode);requestId=saved.requestId;
  if(destination==='form'){
    if(!sharingFan())destination='my';
    else if(saved.formDraft)formDraft=saved.formDraft;else{startForm();}
  }
  if(destination==='request')requestDraft=saved.requestDraft||newRequest();
  if(destination==='mine'&&feedStore&&authUserId&&!isMockSocialUser()){try{mergeFeed(await feedStore.own(authUserId));}catch{}}
  if(['requests','requestDetail'].includes(destination))await loadRequests();
  if(!user&&['wishes','my','profileSettings','notificationSettings','accountSettings'].includes(destination))destination='home';
  if(['map','detail'].includes(destination)&&concert&&feedStore){
    try{replaceEventFeed(concert,await feedStore.forEvent(concert));}catch{feedError='정보를 불러오지 못했어요. 다시 시도해 주세요.';}
  }
  if(['detail','postComplete'].includes(destination)&&!posts.some(p=>p.id===current)){
    try{const item=await feedStore?.get(current);if(item)mergeFeed([item]);}catch{}
    // Keep the selected detail route even if its data request is temporarily unavailable.
    // The detail screen can display its existing unavailable/retry state.
  }
  selected=Array.isArray(saved.selected)?saved.selected.filter(id=>posts.some(p=>p.id===id)):[];
  mapSelection.restore(saved.mapSelection,new Set(posts.map(p=>p.id)));
  if(!selected.includes(mapSelection.activeId))mapSelection.activeId=selected[0]||null;
  if(destination==='home'){
    if(feedInitializationTask)await feedInitializationTask;
    else if(!feedStore)await initializeFeed();
    await reloadHomeFeed();

    if(Number.isInteger(saved.homePage)&&saved.homePage>1)await changeHomePage(saved.homePage);
    await prepareReloadedHome();
  }
  if(destination==='profileSettings')profileDraft={...memberProfile()};
  if(['notificationSettings','accountSettings'].includes(destination)){await openAccountSettings(destination==='notificationSettings'?'notifications':'account');return true;}
  restoringInitialView=false;
  move(destination,false);
  if(destination==='home'&&Array.isArray(saved.homeRails))requestAnimationFrame(()=>{for(const rail of app.querySelectorAll('[data-filter-rail]')){const stored=saved.homeRails.find(item=>item.name===rail.dataset.filterRail);if(stored)rail.scrollLeft=stored.left||0;}saveCurrentView();});
  if(destination==='communityThreads'&&communityConcert)void loadThreads(communityConcert);
  if(authUserId&&saved.owner===user&&saved.ownThreads){
    ownThreadsLinkEvent=destination==='communityThreads'&&saved.ownThreads.event===communityConcert?communityConcert:'';
    if(ownThreadsLinkEvent||sharingFan())void openOwnThreads(false,{autoConnect:false});
  }
  requestAnimationFrame(()=>{window.scrollTo({top:destination==='map'?0:Number.isFinite(saved.scrollY)?Math.max(0,saved.scrollY):0,behavior:'instant'});if(destination==='map')fitMapToAvailableScreen();});
  return true;
}
window.addEventListener('pagehide',saveCurrentView);
window.addEventListener('beforeunload',saveCurrentView);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveCurrentView();});
window.addEventListener('beforeunload',saveCurrentView);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveCurrentView();});
function requireUser(next) {
  if(user) return false;
  authReturn = next;
  showModal('로그인이 필요한 서비스예요!','<p>로그인하고 나누미의 다양한 기능을 이용해 보세요.</p><div class="stack">'+button('로그인하기','auth-prompt-login','primary')+button('계속 둘러보기','close','soft')+'</div>');
  return true;
}
let detailEntryEpoch=0;
async function refreshDetailOnEntry(){
  const token=++detailEntryEpoch,id=current,store=feedStore,owner=authUserId;
  if(!store||screen!=='detail')return;
  try{
    const row=await store.get(id);
    if(token!==detailEntryEpoch||screen!=='detail'||current!==id||store!==feedStore||owner!==authUserId)return;
    if(row)mergeFeed([row]);else posts=posts.filter(p=>p.id!==id);
    const saved=feedAnchor();render();restoreFeedAnchor(saved);
  }catch{if(token===detailEntryEpoch&&screen==='detail'&&current===id)flash('최신 정보를 불러오지 못했어요. 잠시 후 다시 확인해 주세요.');}
}
function openDetail(id) {
  previous = {screen,current,...(screen==='home'?{scrollY:window.scrollY,focusPost:id,rails:[...app.querySelectorAll('[data-filter-rail]')].map(el=>[el.dataset.filterRail,el.scrollLeft])}:{})};
  current = id;
  move('detail');
}
function restore(target) {
  current = target.current;
  if(target.screen==='home'&&Number.isFinite(target.scrollY)){
    move('home',false);
    for(const [name,left] of target.rails||[]){const rail=app.querySelector('[data-filter-rail="'+name+'"]');if(rail)rail.scrollLeft=left;}
    window.scrollTo({top:target.scrollY,left:0,behavior:'instant'});
    app.querySelector('.home-giveaway[data-post-id="'+target.focusPost+'"] .card-body')?.focus({preventScroll:true});
    return;
  }
  move(target.screen);
}
function returnAfterAuth() {
  if(!read('notification-permission:'+user,null)){
    notificationConsent.showModal();
    return;
  }
  restoreAfterAuth();
}
async function restoreAfterAuth() {
  const pendingAction=authReturn.action;
  if(pendingAction==='map-wishes')mapWishOnly=true;
  authReturn={...authReturn,action:undefined};
  if(pendingAction==='wish'){
    const item=posts.find(p=>p.id===authReturn.current);
    if(item){try{await setWish(item,true);}catch{flash('찜을 저장하지 못했어요. 다시 눌러주세요.');}}
  }
  if(authReturn.screen==='form'&&!sharingFan()){move('my');flash('나눔하는 팬으로 변경하면 나눔을 등록할 수 있어요.');return;}
  if(authReturn.screen==='form'&&!formDraft){startForm();return;}
  if(authReturn.screen==='request'&&!requestDraft)requestDraft=newRequest();
  if(['requests','requestDetail'].includes(authReturn.screen))loadRequests();
  restore(authReturn);
  if(pendingAction==='notifications')notificationConsent.showModal();
}
function mapReset() {
  mapCardRequested=false;
  resetMapCamera(); selected=[];mapSelection.reset(); nearby=null;mapCenterMode='venue';
  locationRequest++;
}
function changeEvent(id,updateScreen=true,feedOptions) {
  mapHomeFilter=null;
  concert=id; mapAllConcerts=!id; listPages.delete('home'); mapReset(); loadError=false;
  reloadHomeFeed(feedOptions);
  if(updateScreen)render();
  if(screen==='home')saveCurrentView();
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
function sharingHub(){return Boolean(user)&&sharingFan();}
function sharingTabs(selected){
  return '<div class="sharing-tabs" role="tablist" aria-label="나눔 목록">'+[['wishes','찜한 나눔'],['mine','내 나눔 관리']].map(([id,label])=>'<button type="button" role="tab" aria-selected="'+(selected===id)+'" class="'+(selected===id?'is-selected':'')+'" data-action="'+(id==='mine'?'mine':'sharing-wishes')+'">'+label+'</button>').join('')+'</div>';
}
function sharingToolbar(selected){return '<div class="sharing-toolbar">'+sharingTabs(selected)+refreshButton(selected==='mine'?'mine':'wishes')+'</div>';}
function nav() {
  const tabs = [['home','홈','home'],['map','지도','map'],['wishes',sharingHub()?'나눔':'찜','heart'],['my','마이','my']];
  const active = ['support','community','requests','request','requestDetail','communityThreads','mine','interests','admin','catalog','profileSettings','notificationSettings','accountSettings'].includes(screen)?'my':screen==='detail'?previous.screen:screen;
  const navActive=sharingHub()&&(screen==='mine'||active==='mine')?'wishes':active;
  const heartPop=nav.lastActive!==navActive;
  nav.lastActive=navActive;
  return '<nav class="nav" aria-label="하단 메뉴"><div class="wrap"><span class="nav-moving-capsule" aria-hidden="true"></span>'+tabs.map(([id,label,symbol])=>'<button type="button" data-action="tab:'+id+'" class="'+(navActive===id?'active':'')+(id===navActive&&heartPop?' nav-menu-pop':'')+'" '+(navActive===id?'aria-current="page"':'')+'><span class="nav-icon-slot">'+brandIcon(symbol,navActive===id)+'</span>'+label+'</button>').join('')+'</div></nav>';
}
function banner() {
  return offline||simulatedOffline?'<div class="notice">연결 끊김 · 마지막 확인 '+clock(checkedAt)+' '+button('다시 연결','reconnect','soft')+'</div>':'';
}
function preserveHomeCardOrder(items,railName,prefix){
  const order=reloadedView?.homeRails?.find(rail=>rail.name===railName)?.order;
  if(!Array.isArray(order))return items;
  const rank=new Map(order.map((action,index)=>[action,index]));
  return [...items].sort((a,b)=>(rank.get(prefix+a)??10000)-(rank.get(prefix+b)??10000));
}
function homeArtistList(pinned,groups,selectedArtist,agency=''){

  const schedule=window.NanumiConcertSchedule;
  const compareShows=(a,b)=>(schedule?.firstDate(a,events)??Infinity)-(schedule?.firstDate(b,events)??Infinity)||compareArtistNames(a,b);
  const fixed=[],others=preserveHomeCardOrder([...groups].sort(compareShows),'artist','artist:').sort((a,b)=>Number(pinned.includes(b)&&b===selectedArtist)-Number(pinned.includes(a)&&a===selectedArtist)||Number(pinned.includes(b))-Number(pinned.includes(a))||(pinned.includes(a)&&pinned.includes(b)?compareArtistNames(a,b):0));
  return '<div class="home-artist-layout'+(!others.length?' only-pinned':'')+'">'+(fixed.length?'<div class="home-fixed-artists filter-rail" role="group" aria-label="'+esc(agency?agency+' 관심 아티스트':'고정한 관심 아티스트')+'" data-filter-rail="pinned-'+esc(agency)+'" data-pinned-artists data-drag-rail>'+fixed.map(name=>homeLogoPill(name,'artist:'+name,selectedArtist===name,true)).join('')+'</div>':'')
    +(others.length?'<div class="home-artist-scroll filter-rail" role="group" aria-label="아티스트" data-filter-rail="artist" data-artist-agency="'+esc(agency||'')+'" data-drag-rail>'+others.map(name=>homeLogoPill(name,'artist:'+name,selectedArtist===name,pinned.includes(name))).join('')+'</div>':'')+'</div>';
}
function homeConcertOptions(){
  const names=new Set(artists.filter(([,company])=>!homeAgency||company===homeAgency).map(([name])=>name));
  return events.filter(e=>!e.archived&&isSelectableConcert(e)&&(!artist||e.artist===artist)&&(!homeAgency||names.has(e.artist)));
}
let ticketCharactersAt=0;
let homeTicketEpoch=0;
function requestHomeTicketTear(){
 const epoch=++homeTicketEpoch;
 window.NanumiTicketTear?.reset();
 if(screen!=='home'||!homeAgency||!artist)return;
 setTimeout(()=>{
   if(epoch!==homeTicketEpoch||screen!=='home'||!homeAgency||!artist)return;
   window.NanumiTicketTear?.chosen();
   render();
 },550);
}
function linkedHomeConcert(){
  if(!homeAgency&&!artist)return null;
  const options=homeConcertOptions();
  return options.find(e=>e.id===concert)?.id||options[0]?.id||null;
}
// Resolve the exact ticket fonts before displaying its text, avoiding fallback swaps.
const ticketFontsReady=Promise.allSettled([
  document.fonts.load('700 18px Heejoy'),
  document.fonts.load('800 22px Heejoy'),
  document.fonts.load('400 13px NanumSquareRound'),
  document.fonts.load('800 15px SUIT'),
]).then(()=>{
  document.documentElement.classList.add('ticket-fonts-ready');
  requestAnimationFrame(fitTicketArtistNames);
});
function ticketTitleText(name){
  const title=String(name||'');
  const tour=title.match(/^(.*?내한공연)\s*[·•ㆍ]\s*([\s\S]+)$/);
  if(tour)return '<span class="ticket-title-main">'+esc(tour[1])+'</span><br><span class="ticket-title-subtitle">'+esc(tour[2])+'</span>';
  const parts=title.match(/^(.*?\S)\s+([‘“「『〈《\[<'"][\s\S]+[’”」』〉》\]>'"])\s*$/);
  if(!parts)return esc(title);
  return '<span class="ticket-title-main">'+esc(parts[1])+'</span> <span class="ticket-title-subtitle">'+esc(parts[2])+'</span>';
}
function fitTicketArtistNames(){
  app.querySelectorAll('.home-filter-card--artist.autumn-text-card :is(.autumn-card-primary,.autumn-card-secondary)').forEach(label=>{
    const base=label.classList.contains('autumn-card-primary')?12:11;
    const ctx=document.createElement('canvas').getContext('2d');if(!ctx)return;
    const style=getComputedStyle(label);ctx.font=style.fontWeight+' '+base+'px '+style.fontFamily;
    const measured=ctx.measureText(label.textContent).width;
    label.style.setProperty('--autumn-name-size',Math.min(base,base*Math.max(1,label.clientWidth-1)/Math.max(1,measured))+'px');
  });
  app.querySelectorAll('.ticket-title').forEach(title=>{
    const base=innerWidth<=480?18:20;title.style.setProperty('--ticket-fit-size',base+'px');
    const lines=[...title.querySelectorAll('.ticket-title-main,.ticket-title-subtitle')];
    if(lines.length){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
      const style=getComputedStyle(title);ctx.font=style.fontWeight+' '+base+'px '+style.fontFamily;
      const width=Math.max(...lines.map(line=>ctx.measureText(line.textContent).width));
      const available=Math.max(1,title.clientWidth-2);
      title.style.setProperty('--ticket-fit-size',Math.min(base,base*available/Math.max(1,width))+'px');
    }
  });
  app.querySelectorAll('.ticket-stub .ticket-artist').forEach(label=>{
    const baseSize=homeAgency&&!artist?14:12;
    label.style.fontSize=baseSize+'px';
    const available=Math.max(1,label.parentElement.clientWidth-12);
    const measured=label.scrollWidth;
    if(measured>available)label.style.fontSize=(baseSize*available/measured)+'px';
  });
}
window.addEventListener('resize',fitTicketArtistNames);
document.fonts?.ready.then(fitTicketArtistNames);
function seasonalMapSymbol(){
 const shapes={
 winter:'<path d="M6 18h24v9q0 6-6 6H12q-6 0-6-6Z"/><path d="M8 13h20q5 0 5 5v1q0 3-4 3H7q-4 0-4-3v-1q0-5 5-5Z"/><path class="gift-bow" d="M17 13C8 15 4 10 8 6c4-4 8 2 10 6 2-4 6-10 10-6 4 4 0 9-10 7Z"/>',
 spring:'<path d="M12.254 10.092A5.800 5.800 0 1 1 23.746 10.092A5.800 5.800 0 1 1 27.297 21.021A5.800 5.800 0 1 1 18.000 27.775A5.800 5.800 0 1 1 8.703 21.021A5.800 5.800 0 1 1 12.254 10.092Z"/><g class="spring-map-pistil"><path d="M18 18V13M18 18l4.75-1.55M18 18l2.94 4.05M18 18l-2.94 4.05M18 18l-4.75-1.55"/><circle cx="18" cy="13" r="1.1"/><circle cx="22.75" cy="16.45" r="1.1"/><circle cx="20.94" cy="22.05" r="1.1"/><circle cx="15.06" cy="22.05" r="1.1"/><circle cx="13.25" cy="16.45" r="1.1"/></g>',
 summer:'<path d="M13 32q-3 2-5-1l1-4C3 24 1 22 2 18q0-3 3-4-1-6 5-7 2-5 7-4 4-5 8 0 6-1 7 6 5 2 3 8 4 4-1 8L23 32q-3 3-5 1-3 2-5-1Z"/><path class="shell-grooves" d="M17 29Q8 19 6 14m11 15Q11 16 11 8m7 21V5m1 24Q26 15 25 5m-5 24q10-10 12-18" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>',
 autumn:'<path d="M19 3C18 7 10 10 6 17c-6 12 1 17 13 17s19-5 13-17C28 10 20 7 19 3Z"/>'
 };
 return '<svg class="season-map-symbol" viewBox="'+(activeSeason==='autumn'?'0 0 40 36':'0 0 36 36')+'" fill="currentColor" stroke="#fff" stroke-width="2" stroke-linejoin="round" aria-hidden="true">'+(shapes[activeSeason]||'')+'</svg>';
}
function concertTicket(e){
  const candidate=homeAgency&&!artist;
  const noSchedule=Boolean(homeAgency&&artist&&!e);
  const choosing=!homeAgency||!artist||noSchedule;
  if(choosing)e={id:'unselected',name:noSchedule?artistLabel(artist)+' 공연 일정':homeAgency?(homeAgency==='하이브'?'HYBE':homeAgency):'소속사를 선택해주세요',date:noSchedule?'등록된 공연 일정이 아직 없어요':artist?artistLabel(artist):'아티스트를 선택해주세요',venue:'',artist:artist||'',round:''};
  e=e||{id:'unselected',name:artist?artistLabel(artist)+' 공연 일정':candidate?'아티스트를 선택해주세요':'아티스트를 선택해주세요',date:artist?'등록된 공연 일정이 아직 없어요':candidate?'선택한 소속사의 아티스트를 골라주세요':'소속사를 선택해주세요',venue:'',artist:artist||'공연 선택',round:artist?'일정 없음':'회차 선택'};
  const stubName=candidate?(homeAgency==='하이브'?'HYBE':homeAgency):artistLabel(e.artist||'공연 선택');
  const stubRound=candidate?'아티스트를\n골라주세요':(e.round||'회차 선택');
  return '<section class="home-concert-group"><button type="button" class="concert-ticket'+(choosing?' ticket-choosing':'')+(candidate||artist?' ticket-has-selection':'')+'" data-ticket-signature="'+esc(e.id+'|'+e.date+'|'+e.round)+'" data-action="concert" aria-label="선택한 공연 '+esc(e.name+' · '+e.date+' · '+e.round)+' · 공연 회차 변경">'
    +'<span class="ticket-main"><span class="ticket-butterfly" aria-hidden="true"><svg viewBox="0 0 30 26"><g class="butterfly-wing-left"><path d="M15 10C-2-9-3 14 12 13-1 27 17 27 15 10Z" fill="#9B435C"/></g><g class="butterfly-wing-right"><path d="M15 10C32-9 33 14 18 13 31 27 13 27 15 10Z" fill="#9B435C"/></g><path d="M15 7v16m0-15-3-4m3 4 3-4" fill="none" stroke="#9B435C" stroke-width="1.2" stroke-linecap="round"/></svg></span><span class="ticket-season-art" aria-hidden="true"><i></i><i></i><i></i><i></i>'+(activeSeason==='summer'?'<span class="ticket-summer-sun"></span><span class="ticket-summer-cloud ticket-summer-cloud-one"></span><span class="ticket-summer-cloud ticket-summer-cloud-two"></span>':'')+'</span><span class="ticket-characters"></span><span class="ticket-beach-dogs" aria-hidden="true"><img src="assets/svg/ticket-summer-dog-one.svg" alt=""><img src="assets/svg/ticket-summer-dog-two.svg" alt=""></span><span class="ticket-snow" aria-hidden="true">'+Array.from({length:11},(_,i)=>'<i style="--snow-i:'+i+'"></i>').join('')+'</span><img class="ticket-village" src="assets/svg/ticket-village.svg" alt="" aria-hidden="true"><span class="ticket-eyebrow">'+icon('calendar')+'</span><strong class="ticket-title">'+ticketTitleText(e.name)+'</strong><span class="ticket-schedule-line"><span class="ticket-date'+(choosing?' ticket-agency-prompt':'')+'" data-ticket-date>'+esc(e.date)+'</span>'+(e.venue?'<span class="ticket-venue">'+esc(e.venue)+'</span>':'')+'</span></span>'
    +'<span class="ticket-stub"><span class="ticket-artist">'+esc(stubName)+'</span><strong class="ticket-round'+(candidate?' ticket-stage-hint':'')+'" data-ticket-round>'+esc(stubRound).replace(/\n/g,'<br>').replace(/\d+/g,number=>'<span class="ticket-round-number">'+number+'</span>')+'</strong>'+(candidate?'':'<span class="ticket-change" data-action="concert">회차 변경 '+icon('right')+'</span>')+'</span></button>'
    +'</section>';
}
// Official company artist-page group roster, checked 2026-12-10.
// Shared seasonal home roster: retain catalog and existing posts for other screens.
const autumnOfficialGroups = {
  '하이브': ['BTS','SEVENTEEN','TOMORROW X TOGETHER','ENHYPEN','LE SSERAFIM','NewJeans','&TEAM','BOYNEXTDOOR','TWS','ILLIT','KATSEYE','aoen','CORTIS'],
  'SM': ['TVXQ!','SUPER JUNIOR','GIRLS’ GENERATION','SHINee','EXO','Red Velvet','NCT','NCT 127','NCT DREAM','WayV','aespa','RIIZE','NCT WISH','Hearts2Hearts','XngHan&Xoul'],
  'JYP': ['2PM','DAY6','TWICE','Stray Kids','BOY STORY','ITZY','NiziU','Xdinary Heroes','NMIXX','GIRLSET','NEXZ','KickFlip','CIIU','oftheblue'],
  'YG': ['BIGBANG','BLACKPINK','TREASURE','BABYMONSTER','WINNER']
};
function autumnHomeArtistAllowed(name, company) {
  return (autumnOfficialGroups[company]||[]).some(official=>normalizeArtistSearch(official)===normalizeArtistSearch(name));
}
function home() {
  const sameSavedHome=reloadedView?.screen==='home'&&reloadedView.homeAgency===homeAgency&&reloadedView.artist===artist&&reloadedView.concert===concert&&reloadedView.filter===filter;
  const retainedFeedHeight=(feedLoading||!feedReady)?Math.max(0,render.homeFeedHeight||0,sameSavedHome?Number(reloadedView.homeFeedHeight)||0:0):0;

  const visualOwner=user||(!logoutRequested?reloadedView?.owner:'');
  const visualArtists=visualOwner?(favorites[visualOwner]||reloadedView?.homeFavoriteArtists||[]):[];
  const visualAgencies=visualOwner?(favoriteAgencies[visualOwner]||reloadedView?.homeFavoriteAgencies||[]):[];
  const selectedArtist = artist;
  const selectedAgency = homeAgency??artists.find(([name])=>name===selectedArtist)?.[1];
  const visibleHomeArtists=artists.filter(([name,company])=>autumnHomeArtistAllowed(name,company));
  const pinned = [...new Set(visualArtists.map(name=>artists.find(([artistName])=>normalizeArtistSearch(artistName)===normalizeArtistSearch(name)||normalizeArtistSearch(artistLabel(artistName))===normalizeArtistSearch(name))?.[0]||name))].filter(name=>visibleHomeArtists.some(([artistName])=>artistName===name));
  const pinnedAgencies=[...new Set([...visualAgencies,...pinned.map(name=>artists.find(([n])=>n===name)?.[1])])].filter(name=>selectableAgencies.includes(name));
  const companies=preserveHomeCardOrder([...new Set([...pinnedAgencies,...selectableAgencies])],'agency','home-agency:');
  const groups = visibleHomeArtists.filter(([,company])=>!selectedAgency||company===selectedAgency).map(([name])=>name);
  const orderedGroups = [...pinned.filter(name=>groups.includes(name)), ...groups.filter(name=>!pinned.includes(name))];
  const list = localHomePosts();
  const cloud=Boolean(authConfig||feedReady)&&!isMockSocialUser();
  homePage=Math.min(homePage,Math.max(1,Math.ceil((cloud?feedTotal:list.length)/homePageSize)));
  const pageRows=cloud?feedRows:list.slice((homePage-1)*homePageSize,homePage*homePageSize);
  const rows=filter!=='all'?pageRows.filter(post=>status(post)===filter):pageRows;
  const todayCount=cloud?feedTodayCount:posts.filter(p=>homeEventIds().includes(p.event)&&sameDay(p.start,Date.now())&&status(p)!=='ended').length;
  const e = event();
  return concertTicket(e)
    +'<div class="artist-filters"><div class="filter-rail" role="group" aria-label="소속사" data-filter-rail="agency"'+(pinnedAgencies.length?' data-pinned-artists':'')+'>'
    +companies.map(company=>homeLogoPill(company,'home-agency:'+company,selectedAgency===company,pinnedAgencies.includes(company))).join('')+'</div>'
    +homeArtistList(pinned,orderedGroups,selectedArtist,selectedAgency)+'</div>'
    +'<section class="home-list-section">'
    +'<div class="home-feed"'+(retainedFeedHeight?' style="min-height:'+retainedFeedHeight+'px;box-sizing:border-box"':'')+'><div class="home-filter-header"><div class="chips">'+[['all','전체'],...statusOrder.map(k=>[k,statusText[k]])].map(([k,label])=>pill(label,'filter:'+k,k===filter)).join('')+'</div><div class="home-filter-refresh">'+refreshButton('home')+'</div></div>'
    +'<div class="home-feed-update" role="status">'+homeRefreshTime()+'</div><div class="cards">'+(loadError?empty('나눔 목록을 불러오지 못했습니다.',button('다시 시도','retry','soft')):rows.length?rows.map(p=>card(p)).join(''):feedLoading?'':homeEmpty(filter==='all'?'이 공연에 등록된 나눔이 없어요':'조건에 맞는 나눔이 없어요'))+'</div>'
    +(feedError?'<p class="error" role="alert">'+esc(feedError)+button('다시 시도','home-retry','soft')+'</p>':'')
    +'<div class="feed-end" id="home-feed-end">'+homeFeedTail()+'</div></div></section>';
}
function homeEmpty(message){return '<div class="empty home-empty"><img src="assets/images/nanumi-mascot-cutout.png" alt="" width="88" height="88"><p>'+message+'</p>'+button('필터 초기화','home-reset','soft')+'</div>';}
function postArtist(p){return p.artist||events.find(e=>e.id===p.event)?.artist||'';}
function homeFeedQuery(){return {event:concert,artist:concert?null:artist,artistNames:!concert&&!artist&&homeAgency?artists.filter(([,agency])=>agency===homeAgency).map(([name])=>name):null,state:filter,today:homeToday};}
function homeEventIds(){const company=homeAgency??artists.find(([n])=>n===artist)?.[1];return concert?[concert]:events.filter(e=>(!artist||e.artist===artist)&&(!company||artists.find(([n])=>n===e.artist)?.[1]===company)).map(e=>e.id);}
function localHomePosts(){return posts.filter(p=>(concert?(p.concertEvent===undefined?p.event:p.concertEvent)===concert:(!artist||postArtist(p)===artist)&&(!homeAgency||artists.find(([name])=>name===postArtist(p))?.[1]===homeAgency))&&(filter==='all'||status(p)===filter)&&(!homeToday||sameDay(p.start,Date.now()))).sort((a,b)=>(b.createdAt||b.id)-(a.createdAt||a.id));}
const detailQuantityCheckedAt=new Map();
function detailRefreshTime(p){
  const value=detailQuantityCheckedAt.get(p.id)||p.version||p.quantityUpdatedAt;
  const at=Number.isFinite(value)&&value>0?value:null;
  const label=at?new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(at):'--:--:--';
  return {at,label};
}
function detailRefreshStamp(p){
  const {at,label}=detailRefreshTime(p);
  return '<time class="detail-refreshed-at" data-detail-refreshed="'+p.id+'"'+(at?' datetime="'+new Date(at).toISOString()+'"':'')+' aria-label="마지막 갱신 '+label+'">마지막 갱신 '+label+'</time>';
}
function updateDetailRefreshStamp(){
  if(screen!=='detail')return;
  const p=post(),node=app.querySelector('[data-detail-refreshed]');
  if(!p||!node||Number(node.dataset.detailRefreshed)!==p.id)return;
  const {at,label}=detailRefreshTime(p);
  node.textContent='마지막 갱신 '+label;
  node.setAttribute('aria-label',node.textContent);
  if(at)node.dateTime=new Date(at).toISOString();else node.removeAttribute('datetime');
}
function fromFeed(row){return {id:Number(row.id),event:row.event_id||row.map_venue_id,concertEvent:row.event_id,mapVenue:row.map_venue_id||row.event_id,artist:row.artist_name||events.find(e=>e.id===row.event_id)?.artist,photos:row.photo_gallery||[],quantityUpdatedAt:Date.parse(row.quantity_updated_at||row.updated_at),owner:row.owner_id,nickname:row.nickname,name:row.name,description:row.description,place:row.place,start:Date.parse(row.starts_at),end:Date.parse(row.ends_at),remaining:row.remaining,total:row.total,photo:row.photo,outfitPhoto:row.outfit_photo,locationPhoto:row.location_photo,x:row.x,y:row.y,art:0,paused:row.paused,ended:row.ended,source:row.source,createdAt:Date.parse(row.created_at),created_at:row.created_at,updatedAt:row.updated_at,version:Date.parse(row.updated_at),remote:!row.mock,mock:Boolean(row.mock)};}
function mergeFeed(items){for(const row of items){detailQuantityCheckedAt.set(Number(row.id),Date.now());const p=fromFeed(row),index=posts.findIndex(item=>item.id===p.id);if(index<0)posts.push(p);else posts[index]=p;const feedIndex=feedRows.findIndex(item=>item.id===p.id);if(feedIndex>=0)feedRows[feedIndex]=p;}}
function replaceEventFeed(eventId,items){
  posts=posts.filter(p=>p.event!==eventId||(!p.remote&&p.id>13));mergeFeed(items);
}
function homeRefreshTime(){
  if(!homeRefreshedAt)return '';
  const label=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(homeRefreshedAt);
  return '<time class="home-refreshed-at" datetime="'+new Date(homeRefreshedAt).toISOString()+'" aria-live="polite" aria-label="나눔 목록 마지막 갱신 '+label+'"><strong>목록 갱신</strong> '+label+'</time>';
}
function refreshButton(scope){
  return '<button type="button" class="icon-btn bulk-refresh '+(scope==='map'?'map-refresh-button':'')+'" data-action="'+scope+'-refresh" aria-label="'+(scope==='map'?'지도':scope==='wishes'?'찜한 나눔':'나눔 목록')+' 전체 새로고침" aria-busy="'+refreshBusy+'" '+(refreshBusy||feedLoading?'disabled':'')+'>'+icon('refreshHome')+'</button>';
}
function updateRefreshButtons(){app.querySelectorAll('.bulk-refresh').forEach(el=>{el.disabled=refreshBusy||feedLoading;el.setAttribute('aria-busy',String(refreshBusy));});}
function feedAnchor(){
  if(screen!=='home')return null;
  const top=app.querySelector('.top')?.getBoundingClientRect().bottom||0;
  return {scroll:window.scrollY,anchors:[...app.querySelectorAll('.home-giveaway')].filter(card=>card.getBoundingClientRect().bottom>top).map(card=>({id:card.dataset.postId,offset:card.getBoundingClientRect().top-top}))};
}
function restoreFeedAnchor(saved){
  if(screen!=='home'||!saved)return;
  const anchor=saved.anchors.find(a=>app.querySelector('.home-giveaway[data-post-id="'+a.id+'"]'));
  const top=saved.scroll===0?0:anchor?window.scrollY+app.querySelector('.home-giveaway[data-post-id="'+anchor.id+'"]').getBoundingClientRect().top-(app.querySelector('.top')?.getBoundingClientRect().bottom||0)-anchor.offset:saved.scroll;
  window.scrollTo({top,behavior:'instant'});
}
function homeVisibleQueryKey(){return JSON.stringify([user||'',homeAgency,artist,homeQueryKey()]);}
function homeQueryKey(){return JSON.stringify([concert,homeEventIds(),filter,homeToday]);}

async function reloadHomeFeed({preserveCards=false}={}){
  const query=homeVisibleQueryKey(),sameQuery=homeVisibleFeedKey===query;
  homePage=1;homeRefreshedAt=null;const epoch=++feedEpoch;
  if(!sameQuery&&!preserveCards){feedRows=[];feedTodayCount=0;feedTotal=0;feedCursor=null;feedMore=false;}
  homeVisibleFeedKey=query;feedError='';feedAppendError='';
  const heading=app.querySelector('.home-list-heading');
  const listTop=heading?window.scrollY+heading.getBoundingClientRect().top-(app.querySelector('.top')?.offsetHeight||0):0;
  const reloadScroll=window.scrollY;
  if(!feedStore||isMockSocialUser()){feedLoading=false;return;}
  const eventIds=homeEventIds();
  feedLoading=true;
  if(screen==='home'&&!restoringInitialView&&!sameQuery&&!preserveCards){render();window.scrollTo({top:reloadScroll,behavior:'instant'});}
  try{
    const [result,todayCount]=await Promise.all([feedStore.page({...homeFeedQuery(),page:1,size:homePageSize}),feedStore.todayCount(eventIds)]);
    if(epoch!==feedEpoch)return;
    mergeFeed(result.rows);feedRows=result.rows.map(fromFeed);feedTotal=result.total;homePage=result.page;feedTodayCount=todayCount;feedReady=true;
    feedCursor=result.rows.at(-1)||null;feedMore=result.total>result.rows.length;
    if(preserveCards)await prepareReloadedHome();
  }catch{if(epoch===feedEpoch){feedError='나눔을 불러오지 못했어요. 연결을 확인하고 다시 시도해주세요.';}}
  finally{if(epoch===feedEpoch){feedLoading=false;if(screen==='home'&&!restoringInitialView){updateRefreshedHome();window.scrollTo({top:reloadScroll,behavior:'instant'});}updateRefreshButtons();}}
}
function homeFeedTail(){
  const total=Boolean(authConfig||feedReady)&&!isMockSocialUser()?feedTotal:localHomePosts().length;
  const pages=Math.max(1,Math.ceil(total/homePageSize));
  if(!total)return '';
  const busy=feedLoading||refreshBusy;
  return '<nav class="list-pagination home-pagination" aria-label="나눔 목록 페이지">'
    +button('이전','home-page:'+(homePage-1),'soft',homePage<=1||busy?'disabled':'')
    +'<span role="status" aria-live="polite">'+homePage+' / '+pages+'</span>'
    +button('다음','home-page:'+(homePage+1),'soft',homePage>=pages||busy?'disabled':'')+'</nav>';
}
function updateHomeTail(){app.querySelector('.home-feed')?.setAttribute('aria-busy',String(feedLoading||refreshBusy));updateRefreshButtons();const tail=app.querySelector('#home-feed-end');if(tail)tail.innerHTML=homeFeedTail();}
function scrollToHomeList(){
  const heading=app.querySelector('#giveaway-list-heading');if(!heading)return;
  window.scrollTo({top:Math.max(0,window.scrollY+heading.getBoundingClientRect().top-(app.querySelector('.top')?.offsetHeight||0)-12),behavior:'instant'});
  heading.focus({preventScroll:true});
}
async function changeHomePage(page){
  const total=feedReady&&!isMockSocialUser()?feedTotal:localHomePosts().length;
  if(refreshBusy||feedLoading||!Number.isInteger(page)||page<1||page>Math.max(1,Math.ceil(total/homePageSize)))return;
  if(!feedStore||isMockSocialUser()){homePage=page;render();scrollToHomeList();return;}
  const epoch=++feedEpoch;feedLoading=true;updateHomeTail();
  try{
    const result=await feedStore.page({...homeFeedQuery(),page,size:homePageSize});
    if(epoch!==feedEpoch)return;
    mergeFeed(result.rows);feedRows=result.rows.map(fromFeed);feedTotal=result.total;homePage=result.page;
    if(screen==='home'){render();scrollToHomeList();}
  }catch{if(epoch===feedEpoch)flash('목록을 불러오지 못했어요. 다시 시도해 주세요.');}
  finally{if(epoch===feedEpoch){feedLoading=false;updateHomeTail();}}
}
async function syncCloudWishes(){
  if(!feedStore||!authUserId||!user||isMockSocialUser())return;
  const account=user,owner=authUserId,revision=wishRevision;
  const remote=await feedStore.wishes(owner);
  const ids=[...new Set([...remote,...(window.NanumiLocalFeed?(wishes[account]||[]).filter(id=>id<0):[])])];
  const rows=await feedStore.byIds(ids);
  if(user!==account||authUserId!==owner||revision!==wishRevision)return;
  mergeFeed(rows);wishes[account]=ids;
  for(const [id,pending] of wishPending)if(pending.account===account){const values=new Set(wishes[account]||[]);pending.on?values.add(id):values.delete(id);wishes[account]=[...values];}
  write('wishes',wishes);
}
async function setWish(item,on){
  if(!user||wishBusy.has(item.id)||wishMotion.locked(item.id))return false;
  const account=user,before=(wishes[account]||[]).includes(item.id);
  const apply=value=>{const ids=new Set(wishes[account]||[]);value?ids.add(item.id):ids.delete(item.id);wishes[account]=[...ids];};
  wishRevision++;wishBusy.add(item.id);wishPending.set(item.id,{account,on});
  apply(on);if(screen!=='map')wishMotion.start(item.id,on);else wishMotion.cancel(item.id);updateWishControls(item.id);
  if(activeSeason==='autumn'&&['map','detail'].includes(screen)){if(on)wishMotion.autumnMapLeaves();else wishMotion.clearOverlay('spring-detail-rain');}
  else if(screen==='detail'){if(on)wishMotion.seasonRain(activeSeason);else wishMotion.clearOverlay('spring-detail-rain');}


  try{
    if(item.remote&&!isMockSocialUser()){
      if(!authUserId)throw Error('로그인 상태를 다시 확인해 주세요.');
      await feedStore.wish(authUserId,item.id,on);
    }
    write('wishes',wishes);
    return true;
  }catch(error){apply(before);write('wishes',wishes);wishMotion.cancel(item.id);if(screen==='detail'||screen==='map'&&activeSeason==='autumn')wishMotion.clearOverlay('spring-detail-rain');throw error;}
  finally{wishRevision++;wishPending.delete(item.id);wishBusy.delete(item.id);updateWishControls(item.id);}
}
function feedRecord(p){return {event_id:p.concertEvent===undefined?p.event:p.concertEvent,artist_name:postArtist(p),map_venue_id:p.mapVenue||p.event,photo_gallery:(p.photos||[]).map(({url,kind})=>({url,kind})),owner_id:authUserId,nickname:memberProfile()?.nickname||'나눔하는 팬',name:p.name.trim(),description:p.description.trim(),place:p.place.trim(),starts_at:new Date(p.start).toISOString(),ends_at:new Date(p.end).toISOString(),remaining:p.remaining,total:p.total,photo:p.photo||'',outfit_photo:p.outfitPhoto||'',location_photo:p.locationPhoto||'',x:p.x,y:p.y,paused:Boolean(p.paused),ended:Boolean(p.ended),source:p.source==='threads'?'threads':'direct'};}
function initializeFeed(){
  if(feedInitializationTask)return feedInitializationTask;
  feedInitializationTask=initializeFeedOnce().finally(()=>{feedInitializationTask=null;});
  return feedInitializationTask;
}
async function initializeFeedOnce(){
  if((!authClient||!window.NanumiFeed)&&!window.NanumiLocalFeed)return;
  const realStore=authClient&&window.NanumiFeed?new window.NanumiFeed(authClient):null;
  const store=window.NanumiLocalFeed?new window.NanumiLocalFeed(realStore,artists,defaultEvents):realStore;
  try{
    const rows=await store.events();
    if(rows.length){
      const normalized=rows.map(e=>({...e,artist:e.artist_name||e.artist}));events=window.NanumiConcertSchedule?.merge(normalized)||normalized;
      if(screen==='home'&&artist&&!event())concert=linkedHomeConcert();
    }
    if(store.rows)mergeFeed(store.rows);
    feedStore=store;
    // Restore the saved home query first, then fetch its list exactly once.
    if(!(reloadedView?.screen==='home'&&restoringInitialView))await reloadHomeFeed();
    if(screen==='detail')void refreshDetailOnEntry();
    if(screen==='map'){await loadMapFeed();render();}
    if(!authClient)return;
    if(authUserId)await syncCloudWishes();
    if(feedChannel)await authClient.removeChannel(feedChannel);
    feedChannel=authClient.channel('nanumi-home').on('postgres_changes',{event:'*',schema:'public',table:'nanumi_giveaways'},()=>{
      scheduleLiveFeed();
    }).on('postgres_changes',{event:'*',schema:'public',table:'nanumi_wishes',filter:'user_id=eq.'+authUserId},()=>{
      if(authUserId)syncCloudWishes().then(()=>{if(screen==='home')updateRefreshedHome();else if(['detail','wishes','map'].includes(screen))render();}).catch(()=>{});
    }).subscribe();
  }catch{feedStore=null;feedReady=false;feedError='실제 나눔 서버에 연결하지 못했어요. 다시 시도해 주세요.';}
}
let liveFeedBusy=false,liveFeedTimer;
function scheduleLiveFeed(){clearTimeout(liveFeedTimer);liveFeedTimer=setTimeout(()=>void syncLiveFeed(),150);}
async function syncLiveFeed(){
  if(liveFeedBusy||document.hidden||offline||simulatedOffline||modal.open||refreshBusy||feedLoading||!feedStore||isMockSocialUser()||!['home','detail','map','wishes','mine'].includes(screen))return;
  const store=feedStore,origin=screen,owner=authUserId,key=homeQueryKey(),id=current;
  liveFeedBusy=true;
  try{
    let rows,replaceIds,result;
    if(origin==='home'){
      result=await store.page({...homeFeedQuery(),page:homePage,size:homePageSize});rows=result.rows;replaceIds=feedRows.map(p=>p.id);
    }else if(origin==='map'){
      rows=mapAllConcerts?await store.mapAll():await store.forEvent(concert);
      replaceIds=posts.filter(p=>p.remote&&(mapAllConcerts||(p.concertEvent===undefined?p.event:p.concertEvent)===concert)).map(p=>p.id);
    }else if(origin==='mine'){
      if(!owner)return;rows=await store.own(owner);replaceIds=posts.filter(p=>p.remote&&p.owner===owner).map(p=>p.id);
    }else{
      replaceIds=origin==='detail'?[id]:(wishes[user]||[]).filter(id=>id>0);rows=await store.byIds(replaceIds);
    }
    if(store!==feedStore||owner!==authUserId||origin!==screen||key!==homeQueryKey()||id!==current||modal.open)return;
    const before=JSON.stringify(posts),oldTotal=feedTotal;
    const found=new Set(rows.map(r=>Number(r.id)));
    posts=posts.filter(p=>!p.remote||!replaceIds.includes(p.id)||found.has(p.id));mergeFeed(rows);
    if(result){feedRows=rows.map(fromFeed);feedTotal=result.total;homePage=result.page;}
    if(before!==JSON.stringify(posts)||oldTotal!==feedTotal){
      const saved=feedAnchor();if(origin==='home')updateRefreshedHome();else render();restoreFeedAnchor(saved);
    }else if(origin==='detail')updateDetailRefreshStamp();
  }catch{/* Retry on reconnect, foreground return, or the next poll. */}
  finally{liveFeedBusy=false;}
}
setInterval(()=>void syncLiveFeed(),15000);
let detailClockStatus=null;
setInterval(()=>{
  if(screen!=='detail'||document.hidden||modal.open)return;
  const item=posts.find(p=>p.id===current);if(!item)return;
  const signature=item.id+':'+status(item);
  if(detailClockStatus!==null&&detailClockStatus!==signature){
    if(detailClockStatus.startsWith(item.id+':'))detailQuantityCheckedAt.set(item.id,Date.now());
    render();
  }
  detailClockStatus=signature;
},1000);
window.addEventListener('online',scheduleLiveFeed);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleLiveFeed();});
const venueMapStyle='./assets/maps/map-detail-style.json?v=20261126-suit-upright';
const initialMapZoom=15.6;
let mapStartGrouped=false;
const liveMaps=new Map();
let mapCamera=null;
function mapView(mode) {
  const full=mode==='full';
  return '<div class="map venue-map-map '+(mode==='preview'?'':'large')+'" data-map="'+mode+'" data-venue="'+esc(event().id)+'">'
    +'<div class="venue-map-surface" aria-label="공연장 주변 나눔 지도"></div>'
    +'<p class="venue-map-error" role="status" hidden>공연장 지도를 불러오지 못했어요.</p>'
    +(mode==='preview'?'':'<div class="controls">'+iconButton('plus','확대','zoom-in')+iconButton('minus','축소','zoom-out')+'</div>')+'</div>';
}
function mapGiveawayPhoto(p){
  const [{url}]=postPhotoGallery(p);
  return '<img class="art map-giveaway-photo" src="'+esc(url)+'" alt="'+esc(p.name)+' 물품 사진" width="72" height="72" loading="eager" decoding="async">';
}
function mapGiveawayCard(p) {
  const active=p.id===mapSelection.activeId;
  return '<article class="map-result'+(active?' is-active':'')+'" data-map-card="'+p.id+'" data-action="map-card-select:'+p.id+'" tabindex="0" role="group" aria-label="'+esc(p.name)+(active?' · 선택됨':'')+'" '+(active?'aria-current="true"':'')+'><div class="map-dock-info">'+mapGiveawayPhoto(p)
    +'<div>'+badge(p)+'<h3>'+esc(p.name)+'</h3><p>'+esc(postNickname(p))+' · '+esc(p.place)+'</p></div>'+wishBtn(p)+'</div>'
    +'<div class="map-dock-meta"><p class="map-dock-time">'+esc(new Date(p.start).toLocaleDateString('ko-KR',{month:'2-digit',day:'2-digit'}).replace(/\.\s*$/,''))+' '+esc(clock(p.start))+'–'+esc(clock(p.end))+'</p><p class="map-dock-quantity">남은 수량 <strong>'+esc(String(p.remaining))+'개</strong></p></div>'
    +button('상세 보기 →','detail:'+p.id,'primary','aria-label="'+esc(p.name+' 상세 보기')+'"')+'</article>';
}
function mapCloverCapacity(){
  const panel=app.querySelector('.venue-map-panel');
  const width=panel?.clientWidth||Math.max(200,Math.min(app.clientWidth||360,480)-60);
  return Math.max(2,Math.floor((width-64)/40));
}
function mapSnowballIcon(){if(activeSeason==='spring')return '<svg class="map-butterfly" viewBox="0 0 28 28" aria-hidden="true"><path class="butterfly-wings" d="M13.5 13C8 1 1 4 4 12c.6 1.7 2 2.5 3.5 2.7C1 19 8 27 13.5 17M14.5 13C20 1 27 4 24 12c-.6 1.7-2 2.5-3.5 2.7C27 19 20 27 14.5 17"/><path d="M14 11v9m0-9-3-3m3 3 3-3" fill="none" stroke="#9B435C" stroke-width="1.5" stroke-linecap="round"/></svg>';return '<svg class="map-snowball" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11.5" fill="#D7E6F3" stroke="none"/><path d="M4.3 13.1a10 10 0 0 1 18.9-3.8c3.1 8.9-8.8 14.1-15.4 8.8-2.2-1.6-3.2-3.1-3.5-5Z" fill="#EEF7F8"/><ellipse cx="11.2" cy="8.2" rx="4.2" ry="2.1" fill="#FFFFFF" opacity=".65" transform="rotate(-30 11.2 8.2)"/></svg>';}
function mapCardNavigation(items){return '';}

function mapPlaceItems(){
  const visible=mapPosts('full');
  return selected.map(id=>visible.find(p=>p.id===id)).filter(Boolean);
}
function updateMapCloverNavigation(){
  if(screen!=='map')return;
  const panel=app.querySelector('.venue-map-panel');if(!panel)return;
  panel.querySelectorAll('.map-group-navigation').forEach(el=>el.remove());
  panel.insertAdjacentHTML('beforeend',mapCardNavigation(mapPlaceItems()));
}
function openMapPlaceList(){
  const items=mapPlaceItems();
  if(!items.length){closeModal();flash('이 위치의 나눔이 변경됐어요. 지도를 다시 확인해 주세요.');return;}
  showModal('이 장소 나눔 전체보기','<p class="map-place-subtitle">'+items.length+'개의 나눔 중 하나를 골라 주세요.</p><div class="map-place-list">'+items.map(p=>{
    const active=p.id===mapSelection.activeId;
    return '<button type="button" class="map-place-row'+(active?' is-active':'')+'" data-action="map-place-pick:'+p.id+'" aria-pressed="'+active+'">'+art(p)+'<span class="map-place-copy">'+badge(p)+'<strong>'+esc(p.name)+'</strong><small>남은 수량 <b>'+p.remaining+'개</b></small></span><span class="map-place-check" aria-hidden="true">'+(active?'✓':icon('right'))+'</span></button>';
  }).join('')+'</div>');
}
function selectMapPlacePost(id){
  if(!mapPlaceItems().some(p=>p.id===id)){openMapPlaceList();return;}
  closeModal();selectMapPost(id);
}
let autumnMapConcertBusy=false,autumnMapConcertError='',autumnMapSelectedArtist='';
function autumnMapConcertOptions(){return events.filter(e=>!e.archived&&isSelectableConcert(e));}
function sameMapShow(a,b){return a&&b&&a.artist===b.artist&&a.name===b.name;}
function autumnMapConcertCard(){
 const e=event(),all=mapAllConcerts;
 const label=all?'공연을 선택해주세요':e?.artist||autumnMapSelectedArtist||'공연을 선택해주세요';
 return '<div class="autumn-map-concert-compact"><button type="button" class="autumn-map-concert-current" data-action="concert" aria-haspopup="dialog" aria-label="'+esc(label+(!all&&e?' · '+e.round:''))+'"><span class="autumn-map-current-name" title="'+esc(label)+'">'+esc(label)+'</span>'+(!all&&e?'<span class="autumn-map-current-round">· '+esc(e.round)+'</span>':'')+'</button>'
 +button('회차 선택','map-round-change','autumn-map-concert-select','aria-haspopup="dialog"'+(all||!e?' disabled':''))+'</div>'
 +(autumnMapConcertBusy?'<p class="autumn-map-compact-status" role="status">나눔 정보를 불러오고 있어요.</p>':'')
 +(autumnMapConcertError?'<p class="error" role="alert">'+esc(autumnMapConcertError)+button('다시 시도','map-concert-retry','soft')+'</p>':'');
}
function renderAutumnMapArtists(){
 const input=modal.querySelector('#autumn-map-artist-search'),results=modal.querySelector('#autumn-map-artist-results');if(!results)return;
 const query=normalizeArtistSearch(input?.value||''),interests=user?(favorites[user]||[]):[];
 const current=mapAllConcerts?'':event()?.artist||autumnMapSelectedArtist;
 const list=artists.filter(([name,company])=>isAllowedAgency(company)&&(!query||matchesArtistSearch(name,query)||normalizeArtistSearch(company).includes(query)||normalizeArtistSearch(company==='하이브'?'HYBE':company).includes(query))).sort((a,b)=>Number(interests.includes(b[0]))-Number(interests.includes(a[0]))||compareArtistNames(a[0],b[0]));
 results.innerHTML=list.map(([name,company])=>button('<span class="concert-artist-line">'+(interests.includes(name)?'<img class="autumn-map-interest-icon" src="assets/svg/season-autumn-motif.svg" alt="관심 아티스트">':'')+'<strong class="concert-artist-name">'+esc(name)+'</strong><span class="concert-artist-agency"> • '+esc(company==='하이브'?'HYBE':company)+'</span></span>','map-artist-pick:'+name,'concert-choice'+(current===name?' is-selected':''),'aria-pressed="'+(current===name)+'"')).join('')||'<p role="status">검색 결과가 없어요.</p>';
}
function openAutumnMapConcertSheet(rounds=false){
 const available=autumnMapConcertOptions(),selectedEvent=event();
 if(!rounds){
  showModal('공연 선택','<label class="autumn-map-artist-search"><input aria-label="아티스트 또는 소속사 검색" id="autumn-map-artist-search" type="search" placeholder="아티스트 또는 소속사 검색" autocomplete="off"></label><div id="autumn-map-artist-results" class="stack"></div>');
  modal.classList.add('autumn-map-artist-dialog');
  renderAutumnMapArtists();
  return;
 }
 const groups=new Map();
 for(const e of available.filter(e=>!rounds||sameMapShow(e,selectedEvent))){const key=e.artist+'|'+e.name;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);}
 const ordered=[...groups.values()].sort((a,b)=>Number(sameMapShow(b[0],selectedEvent))-Number(sameMapShow(a[0],selectedEvent)));
 let body=rounds?'':button('<span><strong>전체 공연</strong><small>모든 공연의 나눔 보기</small></span><span aria-hidden="true">'+(mapAllConcerts?'✓':'')+'</span>','map-concert-all','autumn-map-concert-choice'+(mapAllConcerts?' is-selected':''),'aria-pressed="'+mapAllConcerts+'"');
 body+=ordered.map(rows=>'<section class="autumn-map-sheet-show"><h3>'+esc(rows[0].name)+'</h3>'+rows.map(e=>button('<span><strong>'+esc(e.round)+'</strong><small>'+esc(e.date)+'</small><small>'+esc(e.venue)+'</small></span><span class="autumn-map-choice-check" aria-hidden="true">'+(!mapAllConcerts&&concert===e.id?'✓':'')+'</span>','map-concert-pick:'+e.id,'autumn-map-concert-choice'+(!mapAllConcerts&&concert===e.id?' is-selected':''),'aria-pressed="'+(!mapAllConcerts&&concert===e.id)+'"')).join('')+'</section>').join('');
 if(!ordered.length)body+='<p role="status">'+(feedLoading?'공연을 불러오고 있어요.':feedError?'공연 정보를 불러오지 못했어요.':'등록된 공연 회차가 없어요.')+'</p>'+button('다시 불러오기','map-concert-reload','soft');
 showModal('공연 회차 선택','<div class="autumn-map-concert-options">'+body+'</div>');
 modal.classList.add('autumn-map-concert-sheet');
}
async function applyAutumnMapConcert(id,all=false){
 if(autumnMapConcertBusy)return;
 const next=autumnMapConcertOptions().find(e=>e.id===id);
 if(!all&&!next){flash('선택한 공연 회차를 찾을 수 없어요.');return;}
 if(next)autumnMapSelectedArtist=next.artist;
 closeModal();autumnMapConcertBusy=true;autumnMapConcertError='';
 concert=all?(concert||autumnMapConcertOptions()[0]?.id||null):next.id;mapAllConcerts=all;mapHomeFilter=null;
 selected=[];mapSelection.reset();mapCardRequested=false;resetMapCamera();render();
 try{if(feedStore)await loadMapFeed();}
 catch{autumnMapConcertError='나눔 정보를 불러오지 못했어요.';}
 finally{autumnMapConcertBusy=false;if(screen==='map')render();saveCurrentView();}
}
function fitMapToAvailableScreen(){
  const main=app.querySelector('main[data-screen="map"]');if(!main)return;
  const nav=app.querySelector('.nav'),viewport=window.visualViewport;
  const viewportHeight=viewport?.height||window.innerHeight;
  app.style.setProperty('--map-viewport-height',viewportHeight+'px');
  const bottom=(viewport?.offsetTop||0)+viewportHeight;
  const navTop=nav?.getBoundingClientRect().top;
  const available=Math.max(0,Math.min(bottom,Number.isFinite(navTop)?navTop:bottom)-main.getBoundingClientRect().top);
  main.style.setProperty('--map-available-height',available+'px');
  const entry=liveMaps.get('full');if(entry)entry.map.resize();
}
window.addEventListener('resize',fitMapToAvailableScreen,{passive:true});
window.visualViewport?.addEventListener('resize',fitMapToAvailableScreen,{passive:true});
window.visualViewport?.addEventListener('scroll',fitMapToAvailableScreen,{passive:true});
window.addEventListener('orientationchange',()=>requestAnimationFrame(fitMapToAvailableScreen),{passive:true});
const mapLayoutObserver=new ResizeObserver(()=>{if(screen==='map')requestAnimationFrame(fitMapToAvailableScreen);});
function mapScreen() {
  const e=event();
  if(!e)return heading('나눔 지도')+empty('먼저 홈에서 공연 회차를 선택해주세요.',button('홈으로','tab:home','soft'));
  const visible = mapPosts('full');
  selected=selected.filter(id=>visible.some(p=>p.id===id));
  if(!selected.includes(mapSelection.activeId))mapSelection.activeId=selected[0]||null;
  const items = selected.map(id=>visible.find(p=>p.id===id));
  const activeItem=!mapCardRequested?null:items.find(p=>p.id===mapSelection.activeId);
  return '<div class="giveaway-map-screen"><div class="map-event-row">'+button(('<img class="map-event-season-icon" src="assets/svg/'+({spring:'season-spring-motif.svg',summer:'home-summer-shell.svg',autumn:'season-autumn-motif.svg',winter:'map-winter-cluster-snowflake.svg'}[activeSeason])+'" alt="" width="16" height="16"><span class="map-event-copy">'+esc(mapAllConcerts?'전체 공연 · 공연 선택':e.name+' · '+e.round)+'</span>')+' <svg class="map-venue-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>','concert','map-event-button','aria-label="공연 회차 변경"')+'</div>'
    +'<div class="map-list-filter row" role="group" aria-label="지도 나눔 목록">'+pill('전체 목록','map-list:all',!mapWishOnly)+pill('찜한 목록','map-list:wishes',mapWishOnly)+refreshButton('map')+'</div><div class="map-toolbar"><label class="map-closed-toggle"><input class="switch" type="checkbox" data-change="closed" '+(includeClosed?'checked':'')+'>종료 포함</label>'
    +'<div class="map-center-controls" role="group" aria-label="검색 중심">'+pill('공연장 중심','map-center:venue',mapCenterMode==='venue')+pill('현재 위치 중심','map-center:nearby',mapCenterMode==='nearby')+'</div></div>'
    +'<section class="map-panel venue-map-panel'+(items.length>1&&items.length<=5?' has-map-group':items.length>5?' has-map-many':'')+'" aria-label="'+esc(e.venue)+' 나눔 지도">'+mapView('full')
    +'<p class="map-count" role="status">'+'현재 화면 나눔 확인 중…'+'</p>'
    +(!visible.length?'<div class="map-empty-overlay" role="status"><strong>이 반경에 나눔이 없어요.</strong><span>검색 중심이나 공연 회차를 바꿔보세요.</span></div>':'')
    +mapCardNavigation(items)
    +(activeItem?button('×','map-card-close','map-card-close','aria-label="나눔 정보 닫기"')+'<div class="map-dock" role="region" aria-label="선택한 나눔 '+esc(activeItem.name)+'">'+mapGiveawayCard(activeItem)+'</div>':'')
    +'</section>'

    +'<div class="legend venue-map-legend" aria-label="나눔 상태 범례"><span><i class="dot"></i>진행 중</span><span><i class="dot away"></i>자리 비움</span><span><i class="dot upcoming"></i>예정</span><span><i class="dot closed"></i>종료</span><span><i class="dot multiple"></i>나눔 여러 개</span></div>'
    +'</div>';
}
function concertArtistAgency(event){
  const key=normalizeArtistSearch(event.artist||'');
  const match=artists.find(([name])=>normalizeArtistSearch(name)===key);
  if(match?.[1])return match[1];
  const entry=(currentArtistCatalog?.artists||[]).find(item=>[item.name,...(item.aliases||[]),...(artistSearchAliases.get(item.name)||[])].some(name=>normalizeArtistSearch(name)===key));
  if(entry?.agency)return entry.agency;
  const alias=artists.find(([name])=>[artistLabel(name),...(artistSearchAliases.get(name)||[])].some(label=>normalizeArtistSearch(label)===key));
  return alias?.[1]||event.agency||event.agency_name||event.company||'';
}
function openSummerArtistRoundCards(){
 const interests=user?(favorites[user]||[]):[],groups=new Map();
 const available=events.filter(e=>!e.archived&&(e.artist||e.artist_name));
 for(const e of available){if(!groups.has(e.artist))groups.set(e.artist,new Map());const shows=groups.get(e.artist);if(!shows.has(e.name))shows.set(e.name,[]);shows.get(e.name).push(e);}
 const ordered=[...groups].sort((a,b)=>Number(interests.includes(b[0]))-Number(interests.includes(a[0]))||compareArtistNames(a[0],b[0]));
 const body=ordered.map(([name,shows])=>'<section class="summer-artist-round-card"><h3>'+(interests.includes(name)?'<img src="assets/svg/'+({spring:'concert-spring-blossom.svg',summer:'home-summer-shell.svg',autumn:'season-autumn-motif.svg',winter:'ui-snowflake.svg'}[activeSeason])+'" alt="관심 아티스트" width="16" height="16">':'')+esc(name)+'</h3>'+[...shows].map(([title,rounds])=>'<div class="summer-performance-rounds">'+(shows.size>1?'<h4>'+esc(title)+'</h4>':'')+'<div class="summer-round-buttons">'+rounds.map(e=>{const on=!mapAllConcerts&&concert===e.id;return button(esc(e.round)+(on?'<span aria-hidden="true"> ✓</span>':''),'event:'+e.id,'summer-round-chip'+(on?' is-selected':''),'aria-pressed="'+on+'" title="'+esc(e.name+' · '+e.date+' · '+e.venue)+'" aria-label="'+esc(e.name+' · '+e.round+' · '+e.date)+'"');}).join('')+'</div></div>').join('')+'</section>').join('');
 showModal('공연 회차 선택','<div class="stack summer-artist-round-list">'+(body||'<p role="status">등록된 공연 일정이 아직 없어요.</p>')+'</div>');
 modal.classList.add('summer-artist-round-dialog');
 requestAnimationFrame(()=>modal.querySelector('.summer-round-chip.is-selected')?.scrollIntoView({block:'nearest'}));
}
function concertChoice(e){
  const selected=e.id===concert;
  const favorite=Boolean(user&&(favorites[user]||[]).includes(e.artist));
  const snow=favorite?'<img class="concert-favorite-snow" src="'+('assets/svg/'+({spring:'concert-spring-blossom.svg',summer:'home-summer-shell.svg',autumn:'season-autumn-motif.svg',winter:'ui-snowflake.svg'}[activeSeason]||'ui-snowflake.svg'))+'" alt="관심 아티스트" width="15" height="15">':'';
  const agency=activeSeason==='summer'&&screen==='map'?e.round:concertArtistAgency(e);
  const title=screen==='map'
    ?'<span class="concert-artist-line">'+snow+'<strong class="concert-artist-name">'+esc(e.artist||e.name)+'</strong>'+(agency?'<span class="concert-artist-agency"> • '+esc(agency)+'</span>':'')+'</span>'
    :'<strong>'+snow+esc(e.name)+' · '+esc(e.round)+'</strong>';
  const info=esc(e.date)+' · '+(screen==='map'?esc(e.round)+' · ':'')+esc(e.venue);

  return button('<span class="concert-choice-copy">'+title+(screen==='map'?'':'<small>'+info+'</small>')+'</span>','event:'+e.id,'concert-choice'+(selected?' is-selected':''),'aria-pressed="'+selected+'"');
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
let detailPhotoSelection={id:null,index:0};
function detail() {
  const p=post();
  if(!p)return '<section class="post-not-found">'+back()+empty('나눔 게시글을 찾을 수 없습니다.')+'</section>';
  const e=events.find(e=>e.id===p.event);
  const info = (key,value)=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>';
  const hasLocation = e && Number.isFinite(p.x) && Number.isFinite(p.y);
  const photos=postPhotoGallery(p).map((photo,i)=>['사진 '+(i+1),photo.url]);
  if(detailPhotoSelection.id!==p.id)detailPhotoSelection={id:p.id,index:0};
  const active=Math.min(detailPhotoSelection.index,Math.max(1,photos.length)-1);
  const gallery = hasLocation||photos.length>0
    ? '<section class="detail-gallery" aria-label="나눔 사진과 위치"><div class="detail-slides" aria-label="선택한 나눔 사진">'
      +(photos.length?photos.map(([label,url],i)=>'<div class="detail-slide"'+(active===i?'':' hidden')+' aria-label="'+label+'"><button type="button" class="detail-photo-open" data-action="photo-zoom:'+i+'" aria-label="'+label+' · 두 손가락 또는 마우스 휠로 확대 축소"><img class="art" src="'+esc(url)+'" alt="'+esc(p.name+' '+label)+'"></button></div>').join(''):'<div class="detail-slide"'+(active===0?'':' hidden')+' aria-label="물품 사진">'+art(p)+'</div>')
      +(hasLocation?
      '<div class="detail-slide"'+(active===(photos.length||1)?'':' hidden')+' aria-label="장소 지도"><div class="map detail-location-map" data-map="detail" data-venue="'+esc(e.id)+'" data-post="'+p.id+'">'
      +'<div class="venue-map-surface" aria-label="나눔 장소 지도"></div><p class="venue-map-error" role="status" hidden>지도를 불러오지 못했어요.</p>'
      +'<span class="detail-location-label">'+esc(p.place)+'</span></div></div>':'')+'</div>'
      +'<div class="detail-gallery-actions">'+[...(photos.length?photos.map(([label])=>label):['물품 사진'])].map((label,index)=>'<button type="button" class="detail-photo-tab" data-action="detail-slide:'+index+'" aria-label="'+label+' 선택" aria-pressed="'+(index===active)+'">'+(photos[index]?'<img src="'+esc(photos[index][1])+'" alt="">':icon('pin'))+'</button>').join('')+'</div></section>'
    : art(p);
  return '<div class="detail-sticky-back">'+back()+'</div><div class="detail-grid">'+gallery+'<section class="detail-copy"><div class="row between"><div>'+badge(p)+' <small>'+esc(postArtist(p))+(p.concertEvent===null?'':e?' · '+e.round:'')+'</small></div>'+wishBtn(p)+'</div><h1>'+esc(p.name)+'</h1><p>'+esc(p.description)+'</p>'
    +'<div class="panel"><dl>'+info('나눔자',esc(postNickname(p)))+info('공연 회차',p.concertEvent===null?'선택 안 함':e?esc(e.name)+' · '+e.round:'선택 안 함')+info('나눔 시간',date(p.start)+' ~ '+date(p.end))+info('전체 수량',p.total+'개')
    +info('남은 수량','<span class="stock-tools detail-stock-tools">'+qty(p)+'<span class="detail-refresh-tools">'+iconButton('refreshHome','이 나눔의 남은 수량과 상태 새로고침','detail-refresh')+detailRefreshStamp(p)+'</span></span>')+info('나눔 장소',esc(p.place))+'</dl></div>'
    +button(icon('map')+' 지도에서 보기','locate:'+p.id,'primary')
    +(own(p)?'<section class="panel stack"><h3>내 나눔 관리</h3><div class="quick-stock-actions">'+[1,5].map(amount=>button(amount+'개 나눔','quick-quantity:'+amount,'primary',p.remaining<amount||stockBusy.has(p.id)?'disabled':'')).join('')+button('직접 수정','quantity','soft')+'</div><div class="chips">'
      +(status(p)==='live'||status(p)==='away'?button(p.paused?'나눔 재개':'자리 비움','pause'):'')
      +(status(p)!=='ended'?button('나눔 종료','confirm:end','danger'):'')+button('게시글 수정','edit')+button('삭제','confirm:delete','danger')+'</div></section>':'')+'</section></div>';
}
const socialProviders = [
  {id:'kakao',name:'카카오톡',symbol:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4C6.8 4 3 7 3 10.7c0 2.3 1.4 4.2 3.7 5.4l-.8 3.1a.4.4 0 0 0 .6.4l3.5-2.4c.6.1 1.3.2 2 .2 5 0 9-3 9-6.7S17 4 12 4Z"/></svg>'},
  {id:'google',name:'Google',symbol:'<img src="assets/images/login-google.png" alt="" width="24" height="24">'},
];
function socialLogin() {
  return '<section class="social-login" aria-labelledby="social-title"><h2 id="social-title">SNS 간편 로그인</h2><div class="social-options">'
    +socialProviders.map(({id,name,symbol})=>'<button type="button" class="social-button" data-action="social-login:'+id+'"><span class="social-gift '+id+'"><i></i>'+symbol+'</span><span>'+name+'</span></button>').join('')
    +'</div><p id="social-login-status" class="social-status" role="status"'+(socialLoginError?' data-auth-error="true"':'')+'>'+esc(socialLoginError)+'</p></section>';
}
const introPages=[
  {title:'흩어진 나눔을 한눈에!',description:'여기저기 흩어진 콘서트 나눔 글,\n이제 나누미에서 쉽고 빠르게 찾아보세요!',kind:'discover'},
  {title:'놓치고 싶지 않은 나눔은 찜!',description:'관심 아티스트의 나눔을 찾아보고,\n마음에 드는 나눔을 모아보세요!',kind:'wish'},
  {title:'나눔하는 순간까지 함께!',description:'나눔 글을 간편하게 등록하고,\n남은 수량과 장소를 함께 공유해 보세요!',kind:'share'},
];
function mascotSeasonEffect(){
 const paths={spring:'<path d="M2 1Q16 0 10 12Q0 14 2 1Z"/>',summer:'<path d="M7 1C5 5 1 8 2 12a5 5 0 0 0 10 0C13 8 9 5 7 1Z"/>',autumn:'<path d="M1 1Q15-1 13 10Q10 16 3 13Z"/><path d="m3 3 8 9" fill="none" stroke="currentColor"/>',winter:'<path d="M7 0v14M1 3l12 8M1 11l12-8" fill="none" stroke="currentColor" stroke-width="1.5"/>'};
 return '<span class="mascot-season-effect" aria-hidden="true">'+Array.from({length:activeSeason==='spring'?3:2},(_,i)=>'<svg style="--n:'+i+'" viewBox="0 0 16 16">'+paths[activeSeason]+'</svg>').join('')+'<i></i></span>';
}
function introIllustration(kind){
  const poses={discover:'돋보기로 나눔을 찾는 누미',wish:'하트를 안고 있는 누미',share:'선물상자에서 나온 누미'};
  const mascot='<span class="intro-pose intro-pose--'+kind+'" role="img" aria-label="'+poses[kind]+'"></span>';
  const content={
    discover:'<span class="intro-orbit intro-orbit-one">'+icon('gift')+'</span><span class="intro-orbit intro-orbit-two">'+icon('gift')+'</span><div class="intro-mini-card">'+icon('search')+' 관심 아티스트 나눔</div>',
    wish:'<span class="intro-orbit intro-heart">'+icon('heart')+'</span><div class="intro-mini-card">'+icon('heart')+' 찜한 나눔<span>오늘 · 포토카드</span><span>내일 · 응원 스티커</span></div>',
    share:'<span class="intro-orbit intro-orbit-one">'+icon('gift')+'</span><div class="intro-mini-card">'+icon('plus')+' 나눔 등록<span>Threads 글 불러오기</span><span>남은 수량 24개 · 공연장 앞</span></div>',
  };
  return '<div class="intro-art intro-art--'+kind+'">'+mascot+content[kind]+'</div>';
}
function syncOnboardingViewport(){
  const viewport=window.visualViewport;
  const height=Math.floor(Math.min(window.innerHeight,viewport?.height||window.innerHeight));
  document.documentElement.style.setProperty('--onboarding-viewport-height',height+'px');
  document.documentElement.style.setProperty('--onboarding-viewport-top',(viewport?.offsetTop||0)+'px');
}
window.addEventListener('resize',syncOnboardingViewport,{passive:true});
window.addEventListener('orientationchange',syncOnboardingViewport,{passive:true});
window.visualViewport?.addEventListener('resize',syncOnboardingViewport,{passive:true});
window.visualViewport?.addEventListener('scroll',syncOnboardingViewport,{passive:true});
syncOnboardingViewport();
function onboarding(){
  return '<section class="intro-screen" aria-label="나누미 시작 안내">'
    +'<header class="intro-header"><span class="intro-brand">나누미</span>'+button('건너뛰기','intro-finish','intro-skip')+'</header>'
    +'<div class="intro-slides" tabindex="0" role="region" aria-label="좌우로 넘기는 기능 안내">'
    +introPages.map((page,index)=>'<section class="intro-slide" aria-label="'+(index+1)+' / 3">'+introIllustration(page.kind)
      +'<div class="intro-copy"><h1>'+esc(page.title)+'</h1><p>'+esc(page.description)+'</p></div></section>').join('')
    +'</div><footer class="intro-footer"><div class="intro-dots" aria-label="안내 페이지">'
    +introPages.map((_,index)=>'<button type="button" aria-label="'+(index+1)+'페이지" data-action="intro-page:'+index+'" aria-current="'+(index===introPage?'step':'false')+'"></button>').join('')
    +'</div>'+button(introPage===2?'나누미 시작하기':'다음',introPage===2?'intro-finish':'intro-next','primary intro-next')+'</footer></section>';
}
function setIntroPage(index){
  updateIntroControls(Math.max(0,Math.min(introPages.length-1,index)));
  const slides=app.querySelector('.intro-slides');
  slides.scrollTo({left:slides.clientWidth*introPage,behavior:'instant'});
}
function updateIntroControls(index){
  const changed=index!==introPage;
  introPage=index;
  app.querySelectorAll('.intro-dots button').forEach((dot,i)=>{const value=i===index?'step':'false';if(dot.getAttribute('aria-current')!==value)dot.setAttribute('aria-current',value);});
  const next=app.querySelector('.intro-next');
  const label=index===2?'나누미 시작하기':'다음';
  if(next.textContent!==label)next.textContent=label;

  next.dataset.action=index===2?'intro-finish':'intro-next';
  const skip=app.querySelector('.intro-skip');if(skip)skip.hidden=index===2;
  if(changed)saveCurrentView();
}
const loginDecorationLayouts=new Map();
function loginDecorationLayout(season){
 if(!loginDecorationLayouts.has(season)){
  const random=(min,max)=>min+Math.random()*(max-min);
  loginDecorationLayouts.set(season,Array.from({length:5},(_,i)=>({
   x:8+i*18+random(-3,3),y:random(3,19),size:random(14,25),
   delay:-random(0,9),duration:random(7,11),opacity:random(.45,.9),drift:random(-18,18),turn:random(-45,45),variant:Math.floor(random(0,2))
  })));
 }
 return loginDecorationLayouts.get(season);
}
function loginLandscape(){
 const bloom=(x,y,r=1)=>'<g transform="translate('+x+' '+y+') scale('+r+')"><g fill="#E7A6B5">'+[0,72,144,216,288].map(a=>'<ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate('+a+')"/>').join('')+'</g><circle r="2" fill="#9B435C"/></g>';
 const petal=(x,y,a)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="3" ry="6" transform="rotate('+a+' '+x+' '+y+')" fill="#E7A6B5"/>';
 const leaf=(x,y,a)=>'<path d="M-7 0Q-3-9 8-3Q7 7-7 0Z" transform="translate('+x+' '+y+') rotate('+a+')" fill="#C97642"/>';
 const scenes={
 spring:'',
 summer:'<g fill="none" stroke="#D9EDF1" stroke-width="3" opacity=".75"><path d="M272 26q15-10 29 0t30 0m-48 15q15-10 30 0m-14-29 5 44"/></g><path d="M8 188Q95 174 171 186t169-1v12H8Z" fill="#F3E7CB" opacity=".65"/><path d="M8 181q48-9 96 0t96 0 140 0" fill="none" stroke="#6BB6CC" stroke-width="2" opacity=".45"/><path d="M12 187q48-7 96 0t96 0 136 0" fill="none" stroke="#6BB6CC" stroke-width="2" opacity=".7"/>',
 autumn:'<ellipse cx="299" cy="56" rx="52" ry="37" fill="url(#login-sunset-glow)"/><ellipse cx="162" cy="189" rx="113" ry="5" fill="#8B603E" opacity=".09"/>'+leaf(74,185,25)+leaf(147,190,-25)+leaf(209,184,65),
 winter:'<path d="M252 28q43 26 88 0" fill="none" stroke="#01422B" stroke-width="1.1" opacity=".65"/><g class="login-warm-bulbs" fill="#F4D99B"><circle cx="263" cy="36" r="3.2"/><circle cx="285" cy="43" r="3.2"/><circle cx="309" cy="43" r="3.2"/><circle cx="331" cy="35" r="3.2"/></g>'
 };
 return '<svg class="login-landscape login-landscape-'+activeSeason+'" viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="login-sunset-glow"><stop stop-color="#F2C6A5" stop-opacity=".55"/><stop offset="1" stop-color="#F2C6A5" stop-opacity="0"/></radialGradient></defs>'+scenes[activeSeason]+'</svg>';
}
function loginSeasonTrail(){
 const marks={
 spring:'<svg viewBox="0 0 22 24"><path d="M11 22C3 21 0 13 3 7C5 3 9 3 11 5C14 1 19 4 20 8C23 15 18 21 11 22Z" fill="#E7A6B5"/><path d="m10 19 2-10" stroke="#9B435C" stroke-opacity=".3" fill="none"/></svg>',
 summer:'<svg viewBox="0 0 26 24"><path d="M13 22C6 18-1 13 3 9q2-4 5-2 0-6 5-6t5 6q4-2 5 2c4 5-3 10-10 13Z" fill="#D9EDF1" stroke="#6BB6CC" stroke-width="1.3"/><path d="M13 20V5m-2 15L7 9m8 11 4-11" stroke="#6BB6CC" stroke-width=".9" fill="none"/></svg>',
 autumn:'<svg viewBox="0 0 26 26"><path d="m13 2 3 6 5-3-1 7 5 1-6 5 1 4-7-3-7 3 1-4-6-5 5-1-1-7 5 3Z" fill="#C97642"/><path d="M13 9v16m0-8-5-4m5 2 5-4" stroke="#8B603E" stroke-width="1" fill="none"/></svg>',
 winter:'<svg viewBox="0 0 24 24"><path d="M12 2v20M3 7l18 10M3 17 21 7m-13-4 4 4 4-4m-8 18 4-4 4 4" fill="none" stroke="#FFFCF5" stroke-width="2" stroke-linecap="round"/></svg>'
 };
 return '<span class="numi-trail seasonal-trail" aria-hidden="true">'+[0,11,22,33,44,55,66].map((x,i)=>'<i style="--trail-x:'+x+'%;--trail-turn:'+(-25+i%3*23)+'deg;animation-name:numi-trail-step-'+i+'">'+marks[activeSeason]+'</i>').join('')+'</span>';
}
function loginSeasonScene(){
 const flower='<svg viewBox="0 0 24 24"><g fill="#E7A6B5"><ellipse cx="12" cy="6" rx="4" ry="6"/><ellipse cx="12" cy="6" rx="4" ry="6" transform="rotate(72 12 12)"/><ellipse cx="12" cy="6" rx="4" ry="6" transform="rotate(144 12 12)"/><ellipse cx="12" cy="6" rx="4" ry="6" transform="rotate(216 12 12)"/><ellipse cx="12" cy="6" rx="4" ry="6" transform="rotate(288 12 12)"/></g><circle cx="12" cy="12" r="2" fill="#FFFCFA"/></svg>';
 const butterfly='<svg viewBox="0 0 30 24"><path d="M15 10C-1-6 0 17 13 13 0 27 17 25 15 10ZM15 10C31-6 30 17 17 13 30 27 13 25 15 10Z" fill="#E7A6B5"/><path d="M15 7v14" stroke="#9B435C" stroke-width="2"/></svg>';
 const acorn='<svg viewBox="0 0 24 28"><path d="M5 11q0 12 7 15 7-3 7-15" fill="#C97642"/><path d="M3 12Q2 4 12 5q10-1 9 7Z" fill="#8B603E"/><path d="M12 5V1" stroke="#8B603E" stroke-width="2"/></svg>';
 const leaf='<svg viewBox="0 0 24 28"><path d="M3 24Q-1 4 21 2q4 19-18 22" fill="#C97642"/><path d="M3 26 18 7" stroke="#8B603E" fill="none"/></svg>';
 const snow='<svg viewBox="0 0 24 24"><path d="M12 2v20M3 7l18 10M3 17 21 7m-13-4 4 4 4-4m-8 18 4-4 4 4" stroke="#FFFCF5" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>';
 const shell='<svg viewBox="0 0 26 24"><path d="M13 22C6 18-1 13 3 9q2-4 5-2 0-6 5-6t5 6q4-2 5 2c4 5-3 10-10 13Z" fill="#D9EDF1" stroke="#6BB6CC" stroke-width="1.3"/><path d="M13 20V5m-2 15L7 9m8 11 4-11" stroke="#6BB6CC" stroke-width=".9" fill="none"/></svg>';
 const tree='<svg viewBox="0 0 48 35"><path d="M0 31q12-9 24 0t24 0v4H0" fill="#FFFCF5"/><path d="m34 3-7 10h4l-9 12h24l-9-12h4Z" fill="#01422B"/><path d="M33 25v7h3v-7" fill="#8B603E"/></svg>';
 const props={spring:butterfly,summer:shell+'<span class="login-small-wave"></span>',autumn:acorn+acorn,winter:tree};
 if(activeSeason!=='spring')return {accessory:'',decor:'<span class="login-season-props" aria-hidden="true">'+props[activeSeason]+'</span>'};
 const particle=activeSeason==='spring'?'<svg viewBox="0 0 20 26"><path d="M10 23C2 22 0 14 3 8C5 4 8 4 10 6C13 2 17 4 18 8C22 15 17 22 10 23Z" fill="#E7A6B5"/><path d="m10 21 2-13" stroke="#9B435C" stroke-opacity=".25" fill="none"/></svg>':activeSeason==='summer'?"<svg viewBox=\"0 0 28 28\"><circle cx=\"14\" cy=\"14\" r=\"11\" fill=\"#D9EDF1\" fill-opacity=\".22\" stroke=\"#70B6C9\" stroke-width=\"1.7\"/><path d=\"M7 12a7 7 0 0 1 6-6\" stroke=\"#FBFDFC\" stroke-width=\"2.5\" stroke-linecap=\"round\" fill=\"none\"/></svg>":activeSeason==='autumn'?leaf:snow;
 return {accessory:activeSeason==='spring'?flower+'<span class="login-numi-butterfly">'+butterfly+'</span>':activeSeason==='summer'?'<img src="assets/svg/numi-threads-summer.svg" alt="">':activeSeason==='autumn'?'<svg viewBox="0 0 120 131"><path d="M35 74q24 12 48 0l-2 12q-25 7-45-1Z" fill="#C97642"/><path d="m73 82-3 24 11-2 2-23" fill="#C97642"/></svg><span class="login-held-acorn">'+acorn+'</span>': '<svg viewBox="0 0 120 131"><path d="M28 25Q42-8 71 5l21 20-13 7-12-15-25 14Z" fill="#A3161A"/><path d="M28 27q24-7 48 0" stroke="#FFFCF5" stroke-width="9" stroke-linecap="round"/><circle cx="91" cy="27" r="6" fill="#FFFCF5"/></svg>',decor:loginLandscape()+'<span class="login-season-props" aria-hidden="true">'+props[activeSeason]+'</span><span class="login-season-particles" aria-hidden="true">'+loginDecorationLayout(activeSeason).map((d,i)=>'<i style="--i:'+i+';--decor-x:'+d.x.toFixed(1)+'%;--decor-y:'+d.y.toFixed(1)+'%;--decor-size:'+d.size.toFixed(1)+'px;--decor-delay:'+d.delay.toFixed(2)+'s;--decor-duration:'+d.duration.toFixed(2)+'s;--decor-drift:'+d.drift.toFixed(1)+'px;--decor-turn:'+d.turn.toFixed(1)+'deg">'+(activeSeason==='autumn'&&d.variant?'<svg viewBox="0 0 24 28"><path d="M12 21C-6 15 0 1 5 3l7 4 7-4c5-2 11 12-7 18Z" fill="#C97642"/><path d="M12 9v18" stroke="#8B603E" stroke-width="1.3"/></svg>':particle)+'</i>').join('')+'</span>'};
}
// User-supplied seasonal artwork stays fixed; only the feet articulate.
function loginWalkingNumi(){
 if(activeSeason!=='winter'){
  const original='<image href="assets/images/home-'+activeSeason+'-numi.png?v=uploaded-20261208" width="'+(activeSeason==='autumn'?1202:1201)+'" height="1309"/>';
  return '<svg class="numi-walk-rig seasonal-uploaded-numi winter-clean-feet" viewBox="115 100 955 1120" aria-hidden="true"><defs><mask id="season-upload-body" maskUnits="userSpaceOnUse" x="0" y="0" width="1202" height="1309"><rect width="1202" height="1309" fill="white"/><path d="M300 1132H485V1250H300Z M595 1130H810V1250H595Z M485 1142H595V1250H485Z" fill="black"/></mask><clipPath id="season-upload-left"><rect x="300" y="1088" width="185" height="140"/></clipPath><clipPath id="season-upload-right"><rect x="595" y="1086" width="215" height="142"/></clipPath></defs><g class="winter-clean-foot winter-clean-foot-left"><g clip-path="url(#season-upload-left)">'+original+'</g></g><g mask="url(#season-upload-body)">'+original+'</g><g class="winter-clean-foot winter-clean-foot-right"><g clip-path="url(#season-upload-right)">'+original+'</g></g></svg>';
 }
  const original='<image href="assets/images/home-winter-numi.png?v=feet-clean-v2" width="1120" height="1404"/>';
  const shared='<svg class="numi-walk-rig winter-original-numi winter-clean-feet" viewBox="190 255 710 820" aria-hidden="true"><defs><clipPath id="shared-winter-lower"><rect x="0" y="850" width="1120" height="554"/></clipPath><mask id="winter-body-only" maskUnits="userSpaceOnUse" x="0" y="0" width="1120" height="1404"><rect width="1120" height="1404" fill="white"/><path d="M380 1002H508V1100H380Z M585 994H710V1100H585Z M508 1004H585V1100H508Z" fill="black"/></mask><clipPath id="winter-left-original-foot"><path d="M380 978H508V1065H380Z"/></clipPath><clipPath id="winter-right-original-foot"><path d="M585 970H710V1040H585Z"/></clipPath></defs><g class="winter-clean-foot winter-clean-foot-left"><g clip-path="url(#winter-left-original-foot)">'+original+'</g></g><g mask="url(#winter-body-only)"'+(activeSeason==='winter'?'':' clip-path="url(#shared-winter-lower)"')+'>'+original+'</g><g class="winter-clean-foot winter-clean-foot-right"><g clip-path="url(#winter-right-original-foot)">'+original+'</g></g></svg>';
 return shared;
}

function accountSeasonNumi(){
  // Frame the visible artwork, excluding each PNG's unequal transparent margins.
  const frames={spring:[1201,1309,135,123,906,1073],summer:[1201,1309,130,180,868,1023],autumn:[1202,1309,147,127,820,1076],winter:[1120,1404,208,269,665,786]};
  const [width,height,x,y,w,h]=frames[activeSeason];
  return '<span class="account-numi-jump"><svg class="account-home-numi account-numi-frame" viewBox="'+[x,y,w,h].join(' ')+'" preserveAspectRatio="xMidYMax meet" role="img" aria-label="'+seasonNames[activeSeason]+' 누미"><image href="assets/images/home-'+activeSeason+'-numi.png?v=uploaded-20261208" width="'+width+'" height="'+height+'"/></svg></span>';
}
function auth() {
  const loginScene=loginSeasonScene();
  const loginNumi="assets/images/home-"+activeSeason+"-numi.png?v=uploaded-20261208";
  const signup = screen==='signup';
  if(signup&&(pendingSignupCode()||(localMapPreview&&new URLSearchParams(location.search).get('code-preview')==='1')))return signupCodeScreen();
  const numiWalk='<div class="numi-walk" role="img" aria-label="선물 요정 누미가 걸어간 자리에 계절 장식을 남기며 보따리 안으로 들어가는 모습">'
    +loginSeasonTrail()

    +'<span class="numi-character"><img class="auth-mascot" src="'+loginNumi+'" alt="" width="120" height="131">'+loginWalkingNumi()+'</span>'
    +'<span class="numi-sack" aria-hidden="true"><img src="assets/images/login-gift-sack-reference.png" alt="" width="160" height="148"><span class="numi-sack-peek"><img src="'+loginNumi+'" alt="" width="120" height="131"></span><img class="numi-sack-front" src="assets/images/login-gift-sack-reference.png" alt="" width="160" height="148"></span>'+loginScene.decor+'</div>';
  if(screen==='login'){
    return '<div class="auth auth--social"><h1 class="auth-wordmark">나누미</h1>'+numiWalk+socialLogin()
      +'<div class="auth-links"><div class="auth-entry-pills">'+button('<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></svg><span>회원가입</span>','signup','auth-signup auth-entry-signup')+button('로그인','email-login','auth-signup auth-entry-login')+'</div>'
      +'<button type="button" class="auth-browse" data-action="browse">둘러보기 <span aria-hidden="true">&gt;</span></button></div>'
      +(interestDemo?'<div class="demo auth-demo">'+button('관심 아티스트 설정 체험','demo-interests','primary')+'</div>':'')
      +'</div>';
  }
  return '<form class="auth account-entry" data-form="'+(signup?'signup':'login')+'" id="'+(signup?'nanumi-signup':'nanumi-login')+'" method="post" autocomplete="on"><div class="account-scroll"><header class="account-top">'+button(icon('back'),'login','account-back','aria-label="뒤로가기" title="뒤로가기"')+'<span>나누미</span></header><div class="account-intro"><div class="account-intro-copy"><h1 class="account-wave-title" aria-label="작은 주머니에도 나눔은 가득"><span class="account-wave-line" aria-hidden="true"><span class="account-wave-letter" style="--wave-y:0px;--wave-tilt:0deg;--wave-delay:0ms">작</span><span class="account-wave-letter" style="--wave-y:-2px;--wave-tilt:-4deg;--wave-delay:85ms">은</span><span class="account-wave-letter" style="--wave-y:-3px;--wave-tilt:-2deg;--wave-delay:170ms">&nbsp;</span><span class="account-wave-letter" style="--wave-y:-1px;--wave-tilt:3deg;--wave-delay:255ms">주</span><span class="account-wave-letter" style="--wave-y:2px;--wave-tilt:4deg;--wave-delay:340ms">머</span><span class="account-wave-letter" style="--wave-y:3px;--wave-tilt:1deg;--wave-delay:425ms">니</span><span class="account-wave-letter" style="--wave-y:1px;--wave-tilt:-3deg;--wave-delay:510ms">에</span><span class="account-wave-letter" style="--wave-y:-2px;--wave-tilt:-2deg;--wave-delay:595ms">도</span></span><span class="account-wave-line" aria-hidden="true"><span class="account-wave-letter" style="--wave-y:0px;--wave-tilt:0deg;--wave-delay:680ms">나</span><span class="account-wave-letter" style="--wave-y:-2px;--wave-tilt:-4deg;--wave-delay:765ms">눔</span><span class="account-wave-letter" style="--wave-y:-3px;--wave-tilt:-2deg;--wave-delay:850ms">은</span><span class="account-wave-letter" style="--wave-y:-1px;--wave-tilt:3deg;--wave-delay:935ms">&nbsp;</span><span class="account-wave-letter" style="--wave-y:2px;--wave-tilt:4deg;--wave-delay:1020ms">가</span><span class="account-wave-letter" style="--wave-y:3px;--wave-tilt:1deg;--wave-delay:1105ms">득</span></span></h1><span class="account-title-rays" aria-hidden="true"><i></i><i></i></span></div><span class="account-mascot-group">'+mascotSeasonEffect()+''+accountSeasonNumi()+'<span class="account-clover" aria-hidden="true">'+cloverIcon()+'</span><span class="account-spark account-spark-one" aria-hidden="true">✦</span><span class="account-spark account-spark-two" aria-hidden="true">✦</span></span></div>'
    +'<div class="form form-panel"><label><input aria-label="이메일" type="email" name="email" id="account-email" autocapitalize="none" spellcheck="false" autocomplete="'+(signup?'email':window.NanumiLoginMemory.clearedAfterDeletion()?'off':'username')+'" value="'+esc(signup?'':window.NanumiLoginMemory.email())+'" placeholder="myday@example.com" required></label>'
    +'<label>비밀번호<span class="password-input-wrap"><input type="password" name="password" id="account-password" autocomplete="'+(signup?'new-password':window.NanumiLoginMemory.clearedAfterDeletion()?'off':'current-password')+'" placeholder="비밀번호 입력" aria-describedby="'+(signup?'password-guide ':'')+'auth-error" required>'+passwordToggle('password')+(signup?'':'')+'</span></label>'
    +(signup?'<small id="password-guide" class="password-feedback" aria-live="polite">영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.</small><label>비밀번호 확인<span class="password-input-wrap"><input type="password" name="passwordConfirm" autocomplete="new-password" placeholder="비밀번호를 한 번 더 입력해 주세요" aria-describedby="password-match" required>'+passwordToggle('passwordConfirm')+'</span></label><small id="password-match" class="password-feedback" aria-live="polite"></small>':'')+'<p id="auth-error" class="error" role="alert"></p>'
    +(signup?'':'<button type="button" class="remember-login" data-action="remember-login" aria-pressed="'+window.NanumiLoginMemory.enabled()+'"><span aria-hidden="true">'+(window.NanumiLoginMemory.enabled()?'☑':'☐')+'</span> 이메일 저장</button>')
    +'</div><div class="account-submit"><button type="submit" class="btn primary">'+(signup?'<img class="account-mail-icon" src="assets/svg/ui-mail-spark.svg" alt="" aria-hidden="true">인증 메일 받기':'로그인')+'</button>'
    +(signup?'':'<div class="account-login-links">'+button('이메일·비밀번호 찾기','auth-help','auth-help-link')+button('소셜 로그인','login','account-social-login')+'</div>')+'</div>'
    +(hotspotSignup&&pendingVerificationEmail()?button('받은 인증 링크 확인','hotspot-verify-email','auth-help-link'):'')
    +'</div><div class="account-actions">'
    +'<div class="auth-links account-footer">'+button('둘러보기 <span aria-hidden="true">&gt;</span>','browse','auth-browse')+'</div></div></form>';

}
function menu(label,action,caption='') {
  return '<button class="menu-row" data-action="'+action+'"><span><strong>'+label+'</strong>'+(caption?'<br><small>'+caption+'</small>':'')+'</span>'+icon('right')+'</button>';
}
function myExitNav(){return '<div class="my-subnav">'+button(icon('back')+' 뒤로','my-exit','soft')+(screen==='joinRole'&&registration?.editRole?button('저장','role-save','primary my-exit'):'')+'</div>';}
function updateRoleSaveControl(){
  if(screen!=='joinRole'||!registration?.editRole)return;
  const form=app.querySelector('[data-form="join-role"]'),control=app.querySelector('.my-subnav .my-exit');
  if(!form||!control)return;
  control.textContent='저장';control.dataset.action='role-save';
  control.classList.add('primary');control.classList.remove('soft');
  control.disabled=Boolean(form.querySelector('button.primary')?.disabled);
  if(control.disabled)control.textContent='저장 중…';
}
function exitToMy(){
  closeModal();signupFlow=false;
  if(registration?.editRole)registration=null;
  requestDraft=null;move('my');
}
function requestMyExit(){
  const requestForm=app.querySelector('[data-form="request"]');
  if(requestForm)storeRequestDraft(requestForm);
  const changed=screen==='interests'&&(JSON.stringify(interestDraft)!==JSON.stringify(favorites[user]||[])||JSON.stringify(agencyDraft)!==JSON.stringify(favoriteAgencies[user]||[]))||screen==='request'&&Boolean(requestDraft?.title||requestDraft?.body)||screen==='joinRole'&&registration?.editRole&&app.querySelector('[name="role"]:checked')?.value!==memberProfile()?.role;
  const profileChanged=screen==='profileSettings'&&(profileDraft?.file||app.querySelector('[name="profileNickname"]')?.value.trim()!==memberProfile()?.nickname);
  if(changed||profileChanged){showModal('변경 내용을 저장하지 않고 나갈까요?','<p>저장하지 않은 변경 내용은 반영되지 않아요.</p><div class="stack">'+button('계속 수정','close','primary')+button('변경 취소','my-exit-now','soft')+'</div>');return;}
  exitToMy();
}
function seasonThemeCards(){
 const drawings={
 spring:'<path d="M9.443 7.728A4.600 4.600 0 1 1 18.557 7.728A4.600 4.600 0 1 1 21.373 16.396A4.600 4.600 0 1 1 14.000 21.753A4.600 4.600 0 1 1 6.627 16.396A4.600 4.600 0 1 1 9.443 7.728Z" fill="#E7A6B5"/>',
 summer:'<circle cx="19" cy="8" r="5" fill="#F4C86A"/><path d="M2 19q5-6 10 0t14 0v7H2Z" fill="#70B6C9"/><path d="M2 15q5-5 10 0t14 0" fill="none" stroke="#438EA7" stroke-width="2"/>',
 autumn:'<path d="m14 1 4 6 7-1-2 7 4 4-9 3-4 7-4-7-9-3 5-5-2-6 7 1Z" fill="#C9A227"/><path d="M14 8v18m0-10-6-4m6 7 6-5" stroke="#7A4A24" stroke-width="1.5" fill="none"/>',
 winter:'<path d="M14 2v24M4 8l20 12M4 20 24 8M10 4l4 4 4-4M10 24l4-4 4 4M4 12l5-1-1-5M24 16l-5 1 1 5M4 16l5 1-1 5M24 12l-5-1 1-5" stroke="#FBFBF9" stroke-width="1.6" stroke-linecap="round" fill="none"/>'
 };
 return '<div class="season-theme-list">'+[['봄','spring'],['여름','summer'],['가을','autumn'],['겨울','winter']].map(([name,season])=>{
 const cache=seasonThemeCards.decorations||(seasonThemeCards.decorations={});
 const particles=cache[season]||(cache[season]=Array.from({length:8},(_,i)=>{
 const size=9+Math.random()*8,x=3+(i+Math.random())/8*91,turn=Math.random()*100-50;
 return '<i style="--i:'+i+';--petal-x:'+x+'%;--drift:'+(Math.random()*20-10)+'px;--fall-delay:'+(-Math.random()*11000)+'ms;--fall-time:'+(8000+Math.random()*5000)+'ms;width:'+size+'px;height:'+size+'px"><svg viewBox="0 0 28 28" style="transform:rotate('+turn+'deg)">'+drawings[season]+'</svg></i>';
 }).join(''));

 return '<button type="button" data-action="select-season:'+season+'" aria-pressed="'+(season===activeSeason)+'" class="menu-row season-theme-card season-'+season+'"><span class="season-decoration" aria-hidden="true">'+particles+'</span><span class="season-label"><svg class="season-title-icon" viewBox="0 0 28 28" aria-hidden="true">'+drawings[season]+'</svg><strong>'+name+'</strong></span><small class="season-status">'+(season===activeSeason?'✓ 적용 중':'')+'</small></button>';
 }).join('')+'</div>';
}
function my() {
  const unread=requests.filter(r=>r.unreadByAdmin).length;
  return '<div class="narrow">'+heading('마이')+'<div class="stack">'+(user?menu('프로필 수정','profile-settings')+menu('관심 아티스트 설정','interests')+menu('이용 역할 변경','role-settings'):menu('로그인','login')+menu('회원가입','signup'))
    +menu('고객지원 및 의견','support','커뮤니티 게시판 · 문의사항')+(user==='demo@nanugil.test'?menu('관리자 요청 알림','admin',unread?'새 요청 '+unread+'건':'새 요청 없음'):'')+(user?menu('계절 테마','season-theme')+menu('알림 설정','notification-settings')+menu('계정 관리','account-settings')+menu('로그아웃','logout')+menu('회원 탈퇴','delete-account'):'')
    +'</div></div>';
}
function support(){
  return '<div class="narrow support-page">'+back('tab:my')+heading('고객지원 및 의견')+'<div class="stack">'+menu('커뮤니티 게시판','community','정보 추가·수정 요청 및 앱 이용 의견')+menu('문의사항','my-inquiries','문의 작성 · 내역 및 답변 확인')+'</div></div>';
}
function profileSettings(){
  const profile=profileDraft||memberProfile()||{};
  const hasPhoto=Boolean(profile.photo)&&!/^assets\/images\/(?:nanumi-mascot|login-numi-(?:spring|summer|autumn|winter))\.png(?:[?#]|$)/.test(profile.photo);
  const defaultPhoto='assets/images/profile-numi-face-'+activeSeason+'.png';
  return '<div class="narrow">'+heading('프로필 수정')+'<form class="form form-panel" data-form="profile-settings"><div class="profile-photo-panel"><span class="profile-avatar-frame'+(hasPhoto?'':' is-default-numi')+'"><img class="my-profile-preview" src="'+esc(hasPhoto?profile.photo:defaultPhoto)+'" alt="'+(hasPhoto?'내 프로필 사진':seasonNames[activeSeason]+' 누미 기본 프로필')+'"></span><div class="profile-photo-field"><label class="profile-photo-change">프로필 사진 변경<input type="file" name="profileAvatar" accept="image/jpeg,image/png,image/webp,image/gif" '+(profileSaving?'disabled':'')+'></label>'+'</div></div>'+'<div class="profile-nickname-field"><label for="profile-nickname">닉네임</label><div class="profile-nickname-row"><input id="profile-nickname" name="profileNickname" value="'+esc(profile.nickname||'')+'" minlength="2" maxlength="12" required autocomplete="nickname" aria-describedby="profile-nickname-guide">'+button('중복확인','profile-nickname-check','soft',profileSaving?'disabled':'')+'</div><small id="profile-nickname-guide" class="muted">한글·영문·숫자·밑줄 2~12자</small></div>'+'<p class="profile-nickname-status" role="status" aria-live="polite">'+esc(profile.nicknameCheckMessage||'')+'</p><p class="error" role="alert"></p><button type="submit" class="btn primary" '+(profileSaving?'disabled':'')+'>'+(profileSaving?'저장 중…':'저장')+'</button></form></div>';
}
function notificationSettings(){
  return '<div class="narrow">'+heading('알림 설정')+(settingsError?'<p class="error" role="alert">'+esc(settingsError)+'</p>'+button('다시 불러오기','notification-settings','soft'):notificationDraft?'<div class="stack">'+[['enabled','전체 알림'],['start','나눔 시작 알림'],['wishes','찜한 나눔 알림'],['notices','공지사항 알림'],['changes','장소·시간 변경 알림'],['ended','나눔 종료 알림']].map(([key,label])=>'<label class="menu-row notification-setting"><strong>'+label+'</strong><input type="checkbox" class="switch" data-notification="'+key+'" '+(notificationDraft[key]?'checked ':'')+(notificationSaving?'disabled ':'')+'></label>').join('')+'</div>':'<p role="status">설정을 불러오고 있어요…</p>')+'</div>';
}
function accountSettings(){
  const providers=accountInfo?.providers||[];
  return '<div class="narrow">'+heading('계정 관리')+(settingsError?'<p class="error" role="alert">'+esc(settingsError)+'</p>'+button('다시 불러오기','account-settings','soft'):accountInfo?'<div class="stack"><section class="panel"><h3>로그인 계정</h3><p>'+esc(accountInfo.email||user)+'</p></section>'+[['kakao','카카오'],['google','Google'],['threads','Threads']].map(([key,label])=>{const linked=providers.some(p=>p===key||key==='threads'&&p.endsWith(':threads'));return '<section class="menu-row"><strong>'+label+'</strong><span class="account-connection '+(linked?'linked':'')+'">'+(linked?'✓ 연결됨':'연결되지 않음')+'</span>'+(key==='threads'?button('OAuth로 연결','own-threads-connect','soft account-link-button'):!linked&&['kakao','google'].includes(key)?button('연결하기','account-link:'+key,'soft account-link-button'):'')+'</section>';}).join('')+menu('로그아웃','logout')+menu('회원 탈퇴','delete-account')+'</div>':'<p role="status">연결 계정을 확인하고 있어요…</p>')+'</div>';
}
async function openAccountSettings(kind){
  if(requireUser({screen:'my',current}))return;
  settingsError='';accountInfo=null;notificationDraft=null;
  const destination=kind==='notifications'?'notificationSettings':'accountSettings',key=user;
  move(destination);
  try{
    const account=demoAuth||isMockSocialUser()?{email:user,providers:[],notifications:window.NanumiAccount.preferences(read('notifications:'+user,null))}:await new window.NanumiAccount(authClient).account();
    if(user!==key||screen!==destination)return;
    accountInfo=account;notificationDraft={...account.notifications,enabled:['start','wishes','notices','changes','ended'].every(name=>account.notifications[name]===true)};
  }catch(error){if(user===key&&screen===destination)settingsError=error.message;}
  if(user===key&&screen===destination)render();
}
async function saveNotificationToggle(input){
  if(!user||!notificationDraft||notificationSaving)return;
  const key=user,field=input.dataset.notification;
  if(!['enabled','start','wishes','notices','changes','ended'].includes(field))return;
  const wasEnabled=notificationDraft[field]===true;
  const next={...notificationDraft,[field]:input.checked};
  const children=['start','wishes','notices','changes','ended'];
  if(field==='enabled')for(const name of children)next[name]=input.checked;
  else next.enabled=children.every(name=>next[name]===true);
  notificationSaving=true;render();
  try{
    let saved;
    if(demoAuth||isMockSocialUser()){saved=window.NanumiAccount.preferences(next);write('notifications:'+key,saved);}
    else saved=await new window.NanumiAccount(authClient).saveNotifications(next);
    if(user===key)notificationDraft=saved;
    if(user===key&&screen==='notificationSettings'){
      const labels={enabled:'전체 알림',start:'나눔 시작 알림',wishes:'찜한 나눔 알림',notices:'공지사항 알림',changes:'장소·시간 변경 알림',ended:'나눔 종료 알림'};
      flash(activeSeason==='spring'&&wasEnabled&&saved[field]===false?labels[field]+'을 해제했어요.':'알림 설정을 저장했어요.');
    }
  }catch(error){if(user===key)flash(error.message);}
  finally{notificationSaving=false;if(user===key&&screen==='notificationSettings')render();}
}
function artistFields() {
  const choosing=screen==='interests';
  const listAttributes=' tabindex="0" role="region" aria-label="아티스트 목록"';
  const search='<label class="artist-search-field">그룹명 검색<span class="artist-search-box">'+icon('search')+'<input type="search" id="artist-search" placeholder="한글 또는 영문으로 검색"></span></label>';
  const filters=choosing
    ? '<div class="interest-agency-row"><div id="interest-agencies" class="filter-rail" role="group" aria-label="소속사"></div>'+button('선택 초기화','interests-reset','interest-reset')+'</div>'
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
  const company=artists.find(([artist])=>artist===name)?.[1]||'';
  const label=name;
  const entry=currentArtistCatalog?.artists.find(item=>item.name===name);
  const subtitle=[...(entry?.aliases||[]),...(artistSearchAliases.get(name)||[]),artistLabel(name)].find(alias=>/[가-힣]/.test(alias)&&normalizeArtistSearch(alias)!==normalizeArtistSearch(name))||'';
  return '<button type="button" class="interest-artist-option interest-type-card" title="'+esc(name)+'" aria-label="'+esc(label)+'" aria-pressed="'+selected+'" data-action="'+esc('interest:'+name)+'">'
    +'<span class="interest-type-agency">'+esc(company==='하이브'?'HYBE':company)+'</span>'
    +'<span class="interest-type-name'+(label.length>8?' interest-type-name-long':'')+'">'+esc(label)+'</span>'
    +'<span class="interest-type-caption">'+esc(subtitle)+'</span>'
    +'<span class="interest-artist-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="m5 12 4 4 10-10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>';
}
function animateArtistSticker(name){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const card=Array.from(app.querySelectorAll('.interest-type-card')).find(item=>item.dataset.action==='interest:'+name);
  if(card?.getAttribute('aria-pressed')!=='true'||typeof card.animate!=='function')return;
  card.animate([{transform:'scale(.97)'},{transform:'scale(1.025)',offset:.55},{transform:'scale(1)'}],{duration:190,easing:'ease-out'});
}
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement&&e.target.classList.contains('interest-artist-photo'))e.target.remove();
},true);
function fitArtistTypeNames(){
  if(screen!=='interests')return;
  app.querySelectorAll('.interest-type-name,.interest-type-caption').forEach(el=>{
    el.style.fontSize='';
    const range=document.createRange();
    range.selectNodeContents(el);
    const available=el.clientWidth,needed=range.getBoundingClientRect().width;
    if(available>0&&needed>available){
      const size=parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize=Math.max(el.classList.contains('interest-type-name')?8:7,size*available/needed-.5)+'px';
    }
  });
}
document.fonts?.addEventListener('loadingdone',fitArtistTypeNames);
function artistResults() {
  const target=document.querySelector('#artist-list');
  if(!target)return;
  const query=normalizeArtistSearch(document.querySelector('#artist-search').value);
  const choosing=screen==='interests';
  const agency=document.querySelector('#agency')?.value;
  const list=artists.filter(([name,company])=>selectableAgencies.includes(company)
    &&(!choosing||autumnHomeArtistAllowed(name,company))
    &&(!agency||company===agency)
    &&(!choosing||!interestAgency||company===interestAgency)
    &&matchesArtistSearch(name,query)).sort((a,b)=>compareArtistNames(a[0],b[0]));
  if(choosing){
    const agencies=document.querySelector('#interest-agencies');
    const activeAction=agencies.contains(document.activeElement)?document.activeElement.dataset.action:null;
    const scrollLeft=agencies.scrollLeft;
    agencies.innerHTML=pill('전체','interest-agency:',!interestAgency)
      +selectableAgencies.map(name=>pill(currentArtistCatalog?.agencies.find(a=>a.id===name)?.name||name,'interest-agency:'+name,interestAgency===name)).join('');
    agencies.scrollLeft=scrollLeft;
    if(activeAction)Array.from(agencies.children).find(item=>item.dataset.action===activeAction)?.focus({preventScroll:true});
  }
  const focusedAction=target.contains(document.activeElement)?document.activeElement.dataset.action:null;
  target.classList.toggle('interest-artist-grid',choosing&&list.length>0);
  target.innerHTML=list.length?list.map(([name,company])=>choosing
    ? interestArtistCard(name)
    : menu(esc(artistLabel(name)),'artist:'+name,company)).join(''):empty('일치하는 아티스트가 없습니다.');
  if(choosing)fitArtistTypeNames();
  if(focusedAction)Array.from(target.querySelectorAll('[data-action]')).find(item=>item.dataset.action===focusedAction)?.focus({preventScroll:true});
  const count=document.querySelector('#interest-count');
  if(count)count.textContent=interestDraft.length
    ? interestDraft.length+'개 선택 완료' : '선택 완료';
}
function interests() {
  return '<section class="narrow interest-screen'+(registration?.onboarding?' join-screen':'')+'" aria-label="관심 소속사·아티스트">'
    +(registration?.onboarding?signupStepHeader(1):'')
    +'<h1 class="interest-title">관심있는 아티스트를 골라보세요</h1>'
    +artistFields()+'<div class="interest-footer">'
    +'<p class="error" id="interest-error" role="alert"></p>'
    +button('<span id="interest-count" aria-live="polite">선택 완료</span>','interests-finish:save','primary')
    +button('건너뛰기','interests-finish','interest-skip')
    +'</div></section>';
}
function eventOptions(value,choices=events,compact=false) {
  return choices.map(e=>'<option value="'+e.id+'" '+(e.id===value?'selected':'')+'>'+esc(compact?e.artist+' · '+e.round+' · '+e.date:e.artist+' · '+e.name+' · '+e.date+' · '+e.round+' · '+e.venue)+'</option>').join('');
}
const postEventSummary = id => {
  const item=events.find(e=>e.id===id);
  return item ? item.name+' · '+item.venue : '';
};
const postFormEvents=()=>events.filter(e=>!e.archived&&isSelectableConcert(e)&&(isMockSocialUser()||localPostPreview||e.serverRegistered!==false));
function startForm(p) {
  const now=Date.now(),endOfDay=dayEnd(now),start=Math.min(Math.floor(now/minute)*minute,endOfDay-minute);
  const chosen=p?(p.concertEvent===undefined?p.event:p.concertEvent):concert||null;
  const eventId=postFormEvents().some(e=>e.id===chosen)?chosen:null;
  formDraft=p?{...p,event:eventId,mapVenue:p.mapVenue||p.event,artist:postArtist(p),photos:window.NanumiPostEditor.gallery(p)}:{event:eventId,mapVenue:eventId||postFormEvents()[0]?.id,artist:artist||events.find(e=>e.id===eventId)?.artist||'',name:'',photos:[],description:'',start,end:Math.min(start+2*hour,endOfDay),total:1,remaining:1,place:'',x:null,y:null,art:0,paused:false,ended:false};
  move('form');
}
let editorLocationConfirmationTimer;
function showEditorLocationConfirmation(){
  queueMicrotask(clearResolvedPostWarnings);
  const node=app.querySelector('[data-map="editor"]');if(!node)return;
  clearTimeout(editorLocationConfirmationTimer);
  node.querySelector('.editor-location-confirmation')?.remove();
  const capsule=document.createElement('span');capsule.className='editor-location-confirmation';
  capsule.setAttribute('role','status');capsule.textContent='✓ 나눔 위치를 지정했어요';node.append(capsule);
  editorLocationConfirmationTimer=setTimeout(()=>capsule.remove(),3000);
}
function editorLocationMap(){
  const venue=events.find(e=>e.id===(formDraft.event||formDraft.mapVenue))||events[0];
  if(!venue)return '<p class="helper">공연장 정보를 불러온 뒤 다시 시도해 주세요.</p>';
  formDraft.mapVenue=venue.id;
  const locationPrompt=read('location-permission','')==='allowed'?'':'<div class="editor-location-consent"><p>위치 권한을 허용하겠습니까?</p><div>'+button('허용','editor-location-allow','primary')+button('허용 안 함','editor-location-deny','soft')+'</div></div>';
  return '<div class="map venue-map-map post-location-map" data-map="editor" data-venue="'+esc(venue.id)+'"><div class="venue-map-surface" aria-label="장소 선택 지도"></div>'+locationPrompt+'<p class="editor-map-loading" role="status">지도를 불러오고 있어요…</p><p class="venue-map-error" role="status" hidden>지도를 불러오지 못했어요. 연결을 확인해 주세요.</p><div class="editor-location-toolbar"><span class="editor-location-message sr-only" role="status"></span><div class="controls">'+iconButton('location','내 위치 표시','editor-location')+'</div></div></div>';
}
function postArtistDialogResults(){
  const input=modal.querySelector('#post-artist-dialog-search'),results=modal.querySelector('#post-artist-dialog-results');if(!input||!results)return;
  const query=normalizeArtistSearch(input.value);
  const interestOrder=user?[...(favorites[user]||[])].sort(compareArtistNames):[];
  const matches=artists.filter(([name])=>matchesArtistSearch(name,query)).sort((a,b)=>{const ai=interestOrder.indexOf(a[0]),bi=interestOrder.indexOf(b[0]);return (ai<0?1:0)-(bi<0?1:0)||(ai>=0&&bi>=0?compareArtistNames(a[0],b[0]):0);});
  const seasonalIcon={spring:'season-spring-motif.svg?v=reference-round-five',summer:'home-summer-shell.svg',autumn:'interest-autumn-ginkgo.svg',winter:'ui-snowflake.svg'}[activeSeason];
  results.innerHTML=matches.map(([name,agency])=>{const selected=formDraft?.artist===name;return button((interestOrder.includes(name)?'<img class="post-artist-option-motif" src="assets/svg/'+seasonalIcon+'" alt="관심 아티스트" width="16" height="16">':'')+'<strong class="post-artist-option-name">'+esc(artistLabel(name))+'</strong><small class="post-artist-option-agency">• '+esc(agencyName(agency))+'</small>','post-artist-select:'+name,'concert-choice post-artist-option'+(interestOrder.includes(name)?' has-interest-icon':'')+(selected?' is-selected':''),'aria-pressed="'+selected+'" title="'+esc(artistLabel(name)+' · '+agencyName(agency))+'"');}).join('')||'<p class="post-artist-search-note">일치하는 아티스트가 없어요.</p>';
}
function openPostArtistDialog(){
  const form=app.querySelector('[data-form="post"]');if(form)saveDraft(form);
  showModal('아티스트 선택','<label class="post-artist-dialog-search"><span class="sr-only">아티스트 검색</span><span class="post-artist-search-wrap">'+icon('search')+'<input id="post-artist-dialog-search" type="search" aria-label="아티스트 검색" placeholder="한글 또는 영문 아티스트명 검색" autocomplete="off" aria-controls="post-artist-dialog-results"></span></label><div id="post-artist-dialog-results" class="stack post-artist-dialog-results" aria-label="아티스트 검색 결과"></div>');
  postArtistDialogResults();
}
function editForm(){return window.NanumiPostEditor.render(formDraft,{artists,events:postFormEvents(),nickname:memberProfile()?.nickname||'나눔하는 팬',back,heading,button,icon,locationMap:editorLocationMap()});}
let postDraftBusy=false;
const postDraftOwner=()=>authUserId||user;
async function saveTemporaryPost(){
  if(postDraftBusy||postSaving||!user)return;
  const form=app.querySelector('[data-form="post"]');if(!form)return;
  saveDraft(form);postDraftBusy=true;
  try{
    const saved=await window.NanumiPostDrafts.save(postDraftOwner(),structuredClone(formDraft));
    formDraft._draftKey=saved.key;
    const hint=app.querySelector('.post-draft-status');
    if(hint)hint.textContent='임시저장 '+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
    flash('이 기기에 임시저장했어요.');
  }catch{flash('임시저장하지 못했어요. 기기의 저장 공간을 확인해 주세요.');}
  finally{postDraftBusy=false;}
}
let pendingPostDraft=null,temporaryPostList=[];
async function loadTemporaryPost(){
  if(postDraftBusy||postSaving||!user)return;
  postDraftBusy=true;
  try{
    const owner=postDraftOwner();
    const rows=await window.NanumiPostDrafts.list(owner);
    if(owner!==postDraftOwner())return;
    temporaryPostList=rows.map(saved=>({...saved,owner}));
    if(!rows.length){flash('저장된 작성 내용이 없어요.');return;}
    showModal('임시저장 불러오기','<div class="stack temporary-post-list">'+rows.map((saved,index)=>button(esc(saved.draft.name?.trim()||'제목 없는 나눔'),'post-draft-select:'+index,'soft temporary-post-title')).join('')+'</div>');
  }catch{flash('임시저장을 불러오지 못했어요. 다시 시도해 주세요.');}
  finally{postDraftBusy=false;}
}
function postFieldTarget(form,name){
  if(name==='artist')return form.querySelector('[data-action="post-artist-open"]');
  if(name==='gallery')return form.querySelector('.post-gallery-add');
  if(name==='location')return form.querySelector('.post-location-map');
  if(name==='date')return form.querySelector('.post-date-open');
  if(['startTime','endTime'].includes(name))return form.querySelector('[data-action="post-time-open:'+name+'"]');
  const field=form.elements[name];return field?.type==='hidden'?form.elements.total:field;
}
function validatePostForm(form){
  const errors=window.NanumiPostEditor.validate(formDraft);
  const messages={date:'나눔 날짜를 선택해 주세요.',startTime:'시작 시간을 선택해 주세요.',endTime:'종료 시간을 선택해 주세요.'};
  for(const [name,message] of Object.entries(messages))if(!form.elements[name]?.value)errors[name]=message;
  if(!form.elements.startTime?.value||!form.elements.endTime?.value){if(form.elements.date?.value)delete errors.date;}
  if(!artists.some(([name])=>name===formDraft.artist))errors.artist='관련 아티스트를 선택해 주세요.';
  if(formDraft.event&&!events.some(e=>e.id===formDraft.event&&e.artist===formDraft.artist))errors.event='선택한 아티스트의 공연 회차를 확인해 주세요.';
  return errors;
}
function clearResolvedPostWarnings(){
  const form=app.querySelector('[data-form="post"]');if(!form||!formDraft)return;
  saveDraft(form);
  const errors=validatePostForm(form);
  for(const name of ['name','description','artist','gallery','place','location','date','startTime','endTime','total','remaining','event']){
    if(errors[name])continue;
    const field=postFieldTarget(form,name);field?.removeAttribute('aria-invalid');
    if(field?.dataset.requiredPlaceholder!==undefined){field.placeholder=field.dataset.requiredPlaceholder;delete field.dataset.requiredPlaceholder;}
    const hint=form.querySelector('#post-error-'+name);if(hint)hint.textContent='';
    field?.querySelectorAll('.post-inbox-hint').forEach(node=>node.remove());
  }
}
function postFieldErrors(form,errors){
  form.querySelectorAll('.post-field-error').forEach(el=>el.textContent='');
  form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
  form.querySelectorAll('[data-required-placeholder]').forEach(el=>{el.placeholder=el.dataset.requiredPlaceholder;delete el.dataset.requiredPlaceholder;});
  form.querySelectorAll('.post-inbox-hint').forEach(el=>el.remove());
  const targets=[];
  for(const [name,message] of Object.entries(errors)){
    const field=postFieldTarget(form,name);
    const emptyText=field?.matches('input,textarea')&&!field.value.trim();
    const insideOnly=emptyText||['gallery','artist','location'].includes(name);
    let hint=form.querySelector('#post-error-'+name);
    if(insideOnly&&field){
      if(!emptyText){const inside=document.createElement('span');inside.className='post-inbox-hint';inside.setAttribute('role','alert');inside.textContent=message;field.append(inside);}
    }else{
      if(!hint&&field){hint=document.createElement('span');hint.id='post-error-'+name;hint.className='post-field-error';hint.setAttribute('role','alert');field.insertAdjacentElement('afterend',hint);}
      if(hint)hint.textContent=message;
    }
    if(field){
      field.setAttribute('aria-invalid','true');
      if(field.matches('input:not([type=date]):not([type=time]),textarea')&&!field.value.trim()){
        field.dataset.requiredPlaceholder=field.placeholder||'';field.placeholder=message;
      }
      if(field.matches('label,.post-location-map'))field.tabIndex=0;
      targets.push(field);
    }
  }
  targets.sort((a,b)=>a===b?0:(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1));
  if(targets[0]){targets[0].scrollIntoView({block:'center',behavior:'instant'});targets[0].focus({preventScroll:true});}
  return !Object.keys(errors).length;
}

async function preparePostPhoto(file){
  const limit=2*1024*1024;
  if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))throw new Error('사진은 JPG·PNG·WEBP·GIF 형식으로 추가해 주세요.');
  if(file.size<=limit)return file;
  if(file.type==='image/gif'||file.size>30*1024*1024)throw new Error('GIF는 2MB 이하, 일반 사진은 30MB 이하로 선택해 주세요.');
  const bitmap=await createImageBitmap(file);
  try{
    let scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
    for(let attempt=0;attempt<4;attempt++){
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext('2d');context.fillStyle='#FFFFFF';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.86-attempt*0.08));
      if(blob&&blob.size<=limit)return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
      scale*=0.75;
    }
    throw new Error('사진 용량을 줄이지 못했어요. 다른 사진을 선택해 주세요.');
  }finally{bitmap.close();}
}
async function addPostPhotos(input){
  const incoming=[...input.files];if(!incoming.length)return;
  if(formDraft.photos.length+incoming.length>10){flash('사진은 최대 10장까지 추가할 수 있어요.');input.value='';return;}
  try{
    const photos=await Promise.all(incoming.map(async original=>{const file=await preparePostPhoto(original);return {url:await fileData(file),kind:'물품',file};}));
    formDraft.photos.push(...photos);updatePostPhotos();
  }catch(problem){flash(problem.message||'사진을 읽지 못했어요. 다시 선택해 주세요.');}
  input.value='';
}
function updatePostPhotos(index=0){
  const area=app.querySelector('#post-photo-area');if(!area)return;
  area.innerHTML=window.NanumiPostEditor.photos(formDraft);
  app.querySelector('#post-photo-count').textContent=formDraft.photos.length+' / 10';
  const hint=app.querySelector('#post-error-gallery');if(hint)hint.textContent='';
  queueMicrotask(clearResolvedPostWarnings);
  area.closest('.post-photo-section')?.classList.toggle('is-empty',!formDraft.photos.length);
}
async function showPostPreview(){
  await postPhotoTask;
  const form=app.querySelector('[data-form="post"]');saveDraft(form);
  if(!postFieldErrors(form,validatePostForm(form)))return;
  const d=formDraft,e=events.find(e=>e.id===d.event);
  showModal('등록 전 미리보기','<div class="post-preview-gallery" tabindex="0" aria-label="사진 미리보기">'+d.photos.map((photo,i)=>'<img src="'+esc(photo.url)+'" alt="'+'나눔 사진 '+(i+1)+'">').join('')+'</div><section class="post-preview-copy"><h3>'+esc(d.name)+'</h3><p>'+esc(d.description)+'</p><dl><div><dt>나눔자</dt><dd>'+esc(memberProfile()?.nickname||'나눔하는 팬')+'</dd></div><div><dt>아티스트</dt><dd>'+esc(d.artist)+'</dd></div><div><dt>공연 회차</dt><dd>'+esc(e?e.round+' · '+e.name:'선택 안 함')+'</dd></div><div><dt>장소</dt><dd>'+esc(d.place)+'</dd></div><div><dt>나눔 시간</dt><dd>'+date(d.start)+' ~ '+window.NanumiPostEditor.time(d.end)+'</dd></div><div><dt>남은 수량</dt><dd>'+d.remaining+' / '+d.total+'개</dd></div><div><dt>진행 상태</dt><dd>'+badge(d)+'</dd></div></dl><p class="error" role="alert"></p><div class="post-submit-actions">'+button('계속 수정','close','soft')+button(d.id?'수정 저장':'등록하기','post-publish','primary')+'</div></section>');
}
async function persistPost(){
  const d=formDraft,original=posts.find(p=>p.id===d.id);
  if(!user||!sharingFan()||d.id&&!own(original))throw new Error('작성자만 등록하거나 수정할 수 있어요.');
  if(offline||simulatedOffline)throw new Error('인터넷 연결을 확인하고 다시 시도해 주세요.');
  if(authConfig&&!isMockSocialUser()&&(!feedStore||!authUserId))throw new Error('실제 저장 서버에 연결할 수 없어요. 새로고침 후 다시 시도해 주세요.');
  if(postSaving)throw new Error('나눔을 저장하고 있어요. 잠시 기다려 주세요.');postSaving=true;
  const receiptSource=d.photos?.[0]?.url||d.photo||'';
  let photos=window.NanumiPostEditor.gallery(d),uploaded=[],writeAttempted=false;
  try{
    if(feedStore&&!isMockSocialUser()){
      if(!authUserId)throw new Error('다시 로그인해 주세요.');
      for(let offset=0;offset<photos.length;offset+=3){
        const batch=await Promise.allSettled(photos.slice(offset,offset+3).map(async photo=>{
        if(!photo.file&&photo.url?.startsWith('data:image/')){
          const blob=await(await fetch(photo.url)).blob();
          photo.file=new File([blob],'restored-photo',{type:blob.type});
        }
        if(photo.file){
        const suffix={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[photo.file.type];
        const path=authUserId+'/'+window.nanumiRandomId()+'.'+suffix;
        const {error}=await authClient.storage.from('nanumi-giveaways').upload(path,photo.file,{contentType:photo.file.type,upsert:false});
        if(error)throw error;uploaded.push(path);
        photo.url=authClient.storage.from('nanumi-giveaways').getPublicUrl(path).data.publicUrl;
      }}));
        const failed=batch.find(result=>result.status==='rejected');if(failed)throw failed.reason;
      }
    }
    photos=photos.map(({url,kind})=>({url,kind}));
    let saved={...d,photos,photo:photos[0]?.url||'',outfitPhoto:'',locationPhoto:'',concertEvent:d.event||null,event:d.event||d.mapVenue,id:d.id||Date.now(),owner:original?.owner||user,nickname:memberProfile()?.nickname||'나눔하는 팬',createdAt:original?.createdAt||Date.now(),version:Math.max(Date.now(),(original?.version||0)+1),quantityUpdatedAt:!original||original.remaining!==d.remaining?Date.now():original.quantityUpdatedAt||original.version};
    if(feedStore&&!isMockSocialUser()){writeAttempted=true;saved=fromFeed(await feedStore.save(feedRecord(saved),original?.remote?original:null));}
    const next=original?posts.map(p=>p.id===original.id?saved:p):[...posts,saved];
    if(!saved.remote){try{if(!localPostPreview)write('posts',next);}catch{throw new Error('사진 용량이 커요. 사진 수나 크기를 줄여 주세요.');}}
    posts=next;
    postReceiptPhoto={id:saved.id,url:receiptSource||saved.photo};
    if(saved.remote&&!localPostPreview)requestAnimationFrame(()=>setTimeout(()=>{try{write('posts',posts);}catch{/* Server data is already durable. */}},0));
    // Server save is complete: show the receipt before secondary cleanup and feed reads.
    void window.NanumiPostDrafts.remove(postDraftOwner(),d._draftKey||d.id).catch(()=>{});
    previous={screen:'home',current:0};current=saved.id;closeModal();move(original?'detail':'postComplete');
    void preparePublishedHome(saved).catch(()=>{ /* The saved post remains available in posts. */ });
    if(original)flash('나눔을 수정했어요.');
  }catch(error){
    if(uploaded.length&&(!writeAttempted||['23514','23503','42501','23505'].includes(error.code)))await authClient.storage.from('nanumi-giveaways').remove(uploaded).catch(()=>{});
    throw error;
  }finally{postSaving=false;}
}
async function preparePublishedHome(saved){
  artist=postArtist(saved);homeAgency=artists.find(([name])=>name===artist)?.[1]||'';
  concert=saved.concertEvent===undefined?saved.event:saved.concertEvent;
  // A post without a round must not erase the artist's existing concert schedule.
  if(!events.some(item=>item.id===concert))concert=linkedHomeConcert();
  filter='all';homeToday=false;homePage=1;
  await reloadHomeFeed();
  // A successful INSERT remains successful if the follow-up list request fails.
  if(feedError&&saved.remote){feedRows=[saved];feedTotal=1;feedReady=true;feedMore=false;}
}
function postComplete(){
  const p=post();if(!p)return empty('등록한 나눔을 찾을 수 없어요.');
  const representative=(postReceiptPhoto?.id===p.id?postReceiptPhoto.url:'')||window.NanumiPostEditor.gallery(p)[0]?.url||p.photo||'';
  return '<section class="post-complete narrow stack"><div class="post-receipt-envelope"><div class="post-receipt-letter"><div class="post-complete-photo">'+(representative?'<img class="post-receipt-image" src="'+esc(representative)+'" alt="'+esc(p.name)+' 대표 사진">':'<p>대표 사진을 불러오지 못했어요.</p>')+'</div><div class="post-complete-summary"><h2 class="post-complete-name">'+esc(p.name)+'</h2><p class="post-complete-quantity">총 <strong>'+esc(String(p.total))+'개</strong></p></div><h1 class="post-complete-message" role="status">'+(localPostPreview?'등록 완료 화면 미리보기':'나눔이 등록되었어요!')+'</h1></div><div class="post-receipt-envelope-front" aria-hidden="true"></div></div><div class="post-receipt-actions">'+button('등록한 나눔 보기','post-complete-detail','primary')+button('나눔 목록으로 이동하기','post-complete-home','soft')+'</div></section>';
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

function communityRoundedPicker(label,selected,options,action){
 const current=options.find(o=>o.value===selected)?.label||options[0]?.label;
 const search=action==='community-artist-pick'?'<input id="community-search" type="search" placeholder="한글 또는 영문으로 검색">':'';
 return '<div class="request-type-field"><span>'+esc(label)+'</span><details class="request-type-dropdown community-type-dropdown"><summary>'+esc(current)+'</summary>'+search+'<div class="request-type-options">'+options.map((o,i)=>(action==='community-concert-pick'&&o.value===''||action==='community-artist-pick'&&o.value==='전체')?'':button(esc(o.label),action+':'+i,'request-type-option'+(o.value===selected?' is-selected':''))).join('')+'</div></details></div>';
}
function threadsEmpty(label,action=''){
 return '<div class="empty threads-season-empty"><span class="threads-season-numi" role="img" aria-label="'+seasonNames[activeSeason]+' 소품을 착용한 누미"><img class="threads-numi-base" src="assets/images/nanumi-welcome.png" alt=""><img class="threads-numi-accessory" src="assets/svg/numi-threads-'+activeSeason+'.svg" alt=""><span class="threads-numi-spark" aria-hidden="true"></span>'+(activeSeason==='summer'?'<span class="threads-numi-splash" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i style="--dx:'+([-51,-39,-27,29,42,54,-46,-20,23,48][i])+'px;--dy:'+([-40,-61,-35,-47,-65,-32,-25,-73,-69,-45][i])+'px;--delay:'+(i%5*45)+'ms;--drop-size:'+(5+i%3*2)+'px"></i>').join('')+'</span>':'')+'</span><p>'+label+'</p>'+action+'</div>';
}
function communityThreads() {
  const matching=events.filter(e=>!e.archived&&isSelectableConcert(e)&&(communityArtist==='전체'||e.artist===communityArtist));
  const selectedEvent=matching.find(e=>e.id===communityConcert);
  const search=threadsSearch.get(communityConcert);
  const names=['전체',...artists.map(a=>a[0])];
  return '<div class="narrow">'+back('community')+heading('Threads 나눔글')
    +'<div class="form">'+communityRoundedPicker('아티스트',communityArtist,names.map(name=>({value:name,label:name})),'community-artist-pick')
    +communityRoundedPicker('공연 회차',communityConcert,[{value:'',label:matching.length?'공연 회차를 선택해 주세요':'등록된 공연 회차가 없어요'},...matching.map(e=>({value:e.id,label:e.name+' · '+e.round+' · '+e.date}))],'community-concert-pick')
    +button(search?.loading?'불러오는 중…':search?'다시 불러오기':'Threads 나눔글 불러오기','load-threads','primary',selectedEvent&&!search?.loading?'':'disabled')
    +(selectedEvent?button('내 Threads 나눔글 연결','threads-link-open','soft'):'')+'</div>'
    +(selectedEvent&&search?threadsFeed(selectedEvent,false):threadsEmpty(matching.length?'공연 회차를 선택하고 나눔글을 불러와 보세요.':'선택한 아티스트의 공연 회차가 없습니다.'))+'</div>';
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
  return '<div class="narrow">'+back(inquiryMode?'requests':'community')+heading(inquiryMode?'문의 작성':'요청 작성')+'<form class="form form-panel" data-form="request">'
    +'<div class="request-type-field"><span id="request-type-caption">요청 유형</span><select name="type" data-change="request-type" hidden aria-hidden="true" tabindex="-1">'+typeNames.map(t=>'<option '+(t===d.type?'selected':'')+'>'+t+'</option>').join('')+'</select><details class="request-type-dropdown"><summary aria-labelledby="request-type-caption request-type-current"><span id="request-type-current">'+esc(d.type)+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="request-type-options">'+typeNames.map((t,i)=>button(esc(t),'request-type-pick:'+i,'request-type-option'+(t===d.type?' is-selected':''),'aria-pressed="'+(t===d.type)+'"')).join('')+'</div></details></div>'
    +'<label>제목<input name="title" maxlength="150" required value="'+esc(d.title)+'"></label>'
    +'<label class="request-letter-field"><span>'+(feedback?'내용':'요청 내용')+'</span><span class="request-letter-paper"><span class="request-letter-heading" aria-hidden="true">나누미에게 '+icon('gift')+'</span><textarea name="body" maxlength="5000" required placeholder="요청하실 내용을 편하게 적어 주세요.">'+esc(d.body)+'</textarea></span></label>'
    +(feedback?'':'<label><span>공식 공지 링크 <small class="optional-field-note">(선택사항)</small></span><input name="link" type="url" placeholder="https://" value="'+esc(d.link)+'"></label>')

    +'<p class="error" role="alert"></p><button class="btn primary">요청 제출</button></form></div>';
}
function requestList() {
  const mine=requests.filter(r=>r.user===user).sort((a,b)=>b.date-a.date);
  return '<div class="narrow'+(inquiryMode?' inquiries-page':'')+'">'+back(inquiryMode?'tab:my':'community')+(inquiryMode?'<div class="inquiry-list-heading">'+heading('문의 내역')+button('문의 작성','inquiry-write','primary')+'</div>':heading('내 요청'))+(requestError?'<p class="error" role="alert">'+requestError+'</p>':'')+'<div class="stack'+(inquiryMode?' inquiry-list-content':'')+'">'+(requestLoading&&!mine.length?(inquiryMode?'':'<p role="status">요청을 확인하고 있어요.</p>'):mine.length?mine.map(r=>'<button class="menu-row request-list-row" data-action="request-detail:'+r.id+'"><span><strong>'+esc(r.title)+'</strong><br><small>'+esc(r.type+' · '+date(r.date))+'</small></span><span class="request-list-trailing"><span class="request-current-status">'+esc(requestStatus(r.status))+'</span></span></button>').join(''):empty('제출한 요청이 없습니다.').replace('assets/images/nanumi-mascot.png','assets/images/nanumi-welcome.png'))+'</div></div>';
}
function requestThreadsLink(request) {
  const text = ['[나누미 요청]',request.type+' · '+request.title].join('\n');
  return '<a class="btn threads-share" href="'+threadsPostUrl(text)+'">Threads에 공유</a>';
}
function requestDetail() {
  const r=requests.find(r=>r.id===requestId&&r.user===user);
  return '<div class="narrow">'+back('requests')+(r?'<div class="request-detail-heading">'+heading(esc(r.title),esc(r.type+' · 접수일 '+date(r.date)))+'<span class="request-current-status">'+esc(requestStatus(r.status))+'</span></div>'+'<div class="panel stack"><p>'+esc(r.body)+'</p>'+officialNoticeLink(r)+(requestError?'<p class="error" role="alert">'+requestError+'</p>':'')+(r.result?'<h3>'+(inquiryMode?'답변':'처리 결과')+'</h3><p>'+esc(r.result)+'</p>':'')+(['미반영','반려'].includes(r.status)?button('근거 보완 후 재요청','resubmit','soft'):'')+'</div>':empty('요청을 찾을 수 없습니다.'))+'</div>';
}
function listPage(title,items,none,backAction='') {
  return '<div class="narrow">'+(backAction?back(backAction):'')+heading(title)+'<div class="cards">'+(items.length?items.map(p=>card(p,true)).join(''):empty(none))+'</div></div>';
}
function wishlist(){
  if(!user)return '<div class="narrow">'+heading('찜')+empty('로그인하면 저장한 나눔을 모아볼 수 있어요.',button('로그인','login','primary'))+'</div>';
  const groups=window.NanumiCollections.dayGroups(posts.filter(p=>hasWish(p)||wishMotion.state(p.id)?.on===false));
  return '<div class="narrow wishes-page">'+(sharingHub()?sharingToolbar('wishes'):'<div class="wishes-heading">'+heading('찜한 나눔')+refreshButton('wishes')+'</div>')+(groups.length?groups.map(group=>'<section class="wish-date-group"><div class="row section-heading"><h2>'+esc(group.label)+'</h2></div><div class="cards">'+group.items.map(p=>card(p,true)).join('')+'</div></section>').join(''):'<div class="empty wishes-empty-illustration"><img src="assets/images/wishes-empty-'+activeSeason+'.png?v=20261207" alt="아직 찜한 나눔이 없어요. 마음에 드는 나눔을 모아보세요!"></div>')+'</div>';
}
function myGiveaways(){
  if(!user||!sharingFan())return '<div class="narrow my-giveaways">'+heading('내가 등록한 나눔')+'<div class="empty mine-empty-text">나눔하는 팬으로 이용할 수 있어요.</div>'+'</div>';
  const all=posts.filter(own).sort((a,b)=>b.id-a.id),counts=window.NanumiCollections.counts(all,status);
  const visible=all.filter(p=>mineFilter==='all'||status(p)===mineFilter);
  return '<div class="narrow my-giveaways">'+(sharingHub()?sharingToolbar('mine'):back('tab:my')+heading('내가 등록한 나눔'))+'<div class="chips mine-status-filters">'+[['all','전체'],...statusOrder.map(s=>[s,statusText[s]])].map(([s,label])=>'<span class="mine-filter-item'+(counts[s]===0?' is-empty':'')+'">'+pill(label+' '+counts[s],'mine-filter:'+s,mineFilter===s)+'</span>').join('')+(sharingHub()?'':refreshButton('mine'))+'</div>'+(visible.length?'<div class="cards mine-list">'+visible.map(p=>'<section class="mine-entry">'+card(p,true)+'<div class="mine-stock-row"><span>남은 수량 <strong>'+p.remaining+'개</strong></span>'+button('+','mine-stock:'+p.id+':1','soft',p.remaining>=p.total||stockBusy.has(p.id)?'disabled aria-label="수량 1개 늘리기"':'aria-label="수량 1개 늘리기"')+button('−','mine-stock:'+p.id+':-1','soft',p.remaining<=0||stockBusy.has(p.id)?'disabled aria-label="수량 1개 줄이기"':'aria-label="수량 1개 줄이기"')+button('삭제','mine-delete:'+p.id,'danger mine-delete','aria-label="'+esc(p.name)+' 삭제"')+'</div>'+(sharingHub()?'<div class="sharing-mine-actions">'+(['live','away'].includes(status(p))?button(p.paused?'나눔 재개':'자리 비움','mine-pause:'+p.id,'soft',stockBusy.has(p.id)?'disabled':''):'')+button('수정하기','mine-edit:'+p.id,'soft')+'</div>':'')+'<small class="muted mine-updated">'+esc(new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(p.quantityUpdatedAt||p.version))+' 갱신</small></section>').join('')+'</div>':'<div class="empty mine-empty-text">해당 상태의 나눔이 없습니다.</div>')+'</div>';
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
async function ownThreadsRequest(path,method='GET',body){
  if(!authClient||!authUserId)throw Error('로그인한 뒤 내 Threads를 연결해 주세요.');
  const {data,error}=await authClient.auth.getSession();
  if(error||!data.session?.access_token)throw Error('로그인한 뒤 다시 시도해 주세요.');
  const endpoint=new URL(authConfig.url).origin+'/functions/v1/nanumi-threads/'+path;
  const response=await fetch(endpoint,{method,headers:{Authorization:'Bearer '+data.session.access_token,apikey:authConfig.publishableKey,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const result=await response.json().catch(()=>({message:'내 Threads 연결은 서버 설정 후 사용할 수 있어요.'}));
  if(!response.ok){const e=Error(result.message||'내 Threads 글을 불러오지 못했어요.');e.code=result.code;throw e;}
  return result;
}
async function connectOwnThreads(){
  const form=app.querySelector('[data-form="post"]');if(form)saveDraft(form);
  showModal('내 Threads 연결','<p role="status">Threads 연결 화면을 열고 있어요…</p>');
  const returnUrl=new URL(location.pathname.replace(/\/index\.html$/,'/'),location.origin).href;
  const result=await ownThreadsRequest('connect','POST',{returnUrl});
  const url=new URL(result.url);
  if(url.protocol!=='https:'||!['threads.net','www.threads.net','threads.com','www.threads.com'].includes(url.hostname))throw Error('Threads 연결 주소를 확인하지 못했어요.');
  // Use the official browser OAuth endpoint; preserve state and the registered callback.
  url.hostname='threads.com';url.pathname='/oauth/authorize';url.hash='';
  try{sessionStorage.setItem('nanumi-threads-return',JSON.stringify({owner:authUserId,event:ownThreadsLinkEvent,target:screen==='form'?'form':'home',draft:screen==='form'&&formDraft?{...formDraft,photos:formDraft.photos.map(({file,...photo})=>photo)}:null,started:Date.now()}));}catch{/* The list can still open without a saved event. */}
  location.assign(url.href);
}
async function openOwnThreads(more=false,{autoConnect=true}={}){
  const owner=authUserId;if(!owner)return;
  if(!more||ownThreadsOwner!==owner){ownThreadsPosts=[];ownThreadsAfter=null;ownThreadsOwner=owner;}
  showModal('내 Threads 나눔글','<p role="status">내 게시글을 불러오고 있어요…</p>');
  modal.dataset.ownThreads='true';
  try{
    const visited=new Set();
    let cursor=more?ownThreadsAfter:null;
    for(let page=0;page<10;page++){
      const result=await ownThreadsRequest('posts'+(cursor?'?after='+encodeURIComponent(cursor):''));
      if(owner!==authUserId)return;
      ownThreadsPosts=[...new Map([...ownThreadsPosts,...(result.posts||[])].filter(p=>threadsPermalink(p.url)&&String(p.text||'').includes('나눔')).map(p=>[p.id,p])).values()].slice(0,3);
      ownThreadsAfter=result.after||null;
      if(ownThreadsPosts.length>=3||!ownThreadsAfter||visited.has(ownThreadsAfter))break;
      visited.add(ownThreadsAfter);cursor=ownThreadsAfter;
    }
    const linkEvent=events.find(e=>e.id===ownThreadsLinkEvent);
    const caption=linkEvent?'<p class="helper">'+esc(linkEvent.artist+' · '+linkEvent.name+' · '+linkEvent.round)+'</p>':'';
    const cards=ownThreadsPosts.map((p,i)=>'<article class="panel stack threads-import-card"><div class="threads-import-heading"><strong>@'+esc(p.author)+'</strong><a class="btn soft threads-import-original" href="'+esc(threadsPermalink(p.url))+'" target="_blank" rel="noopener noreferrer">Threads 원문 보기</a></div><p style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5;max-height:4.5em">'+esc(p.text)+'</p>'+button(linkEvent?'이 회차에 연결':'나눔 작성',(linkEvent?'threads-link-select:':'own-threads-select:')+i,'primary')+'</article>').join('');
    showModal('내 Threads 나눔글','<div class="stack threads-import-list">'+caption+(cards||'<p>‘나눔’이 포함된 내 게시글이 없어요.</p>')+(ownThreadsPosts.length<3&&ownThreadsAfter?button('이전 나눔글 더 찾아보기','own-threads-more','soft'):'')+'</div>');
    modal.dataset.ownThreads='true';
  }catch(error){
    if(owner!==authUserId)return;
    if(error.code==='threads_connect_required'&&!more&&autoConnect){try{await connectOwnThreads();return;}catch(connectionError){error=connectionError;}}
    showModal('내 Threads 연결','<div class="stack"><p role="status">'+esc(error.message)+'</p>'+(error.code==='threads_connect_required'?button('내 Threads 계정 연결','own-threads-connect','primary'):'')+'</div>');
  }
}
async function loadThreads(eventId) {
  const item=events.find(e=>e.id===eventId);
  if(!item)return;
  const previous=threadsSearch.get(eventId);
  if(previous?.loading)return;
  const state={loading:true,posts:previous?.posts||[]};
  threadsSearch.set(eventId,state);
  render();
  try{
    if(isMockSocialUser()){
      state.mock=true;state.posts=demoThreadsPosts.filter(post=>post.event===eventId);
    }else{
      if(!authClient)throw Error('연결을 확인하고 다시 시도해 주세요.');
      const {data,error}=await authClient.from('nanumi_threads_posts').select('id,event_id,author,published_at,summary,url').eq('event_id',eventId).order('published_at',{ascending:false}).limit(100);
      if(error)throw error;
      state.posts=(data||[]).filter(post=>threadsPermalink(post.url)).map(post=>({event:post.event_id,author:post.author,published:Date.parse(post.published_at),summary:post.summary,url:threadsPermalink(post.url)}));
    }
  }catch{state.error=true;}
  finally{
    state.loading=false;
    if(screen==='communityThreads'&&communityConcert===eventId&&threadsSearch.get(eventId)===state)render();
  }
}
async function importOwnThreadsPost(p){
 const owner=authUserId,chosen=events.find(e=>e.id===ownThreadsLinkEvent);
 showModal('나눔 작성으로 가져오기','<p role="status">사진과 내용을 가져오고 있어요…</p>');
 const imported=[];let photoError=false;
 for(let i=0;i<Math.min(10,Number(p.photoCount)||0);i++){
  try{const image=await ownThreadsRequest('photo','POST',{postId:p.id,index:i});
   if(!/^data:image\/(jpeg|png|webp|gif);base64,/.test(image.dataUrl||''))throw Error('image');
   const blob=await (await fetch(image.dataUrl)).blob(),file=await preparePostPhoto(new File([blob],'threads-'+p.id+'-'+i,{type:blob.type}));
   imported.push({url:await fileData(file),file,kind:'물품'});
  }catch{photoError=true;}
 }
 if(owner!==authUserId)return;
 closeModal();startForm();formDraft.source='threads';
 formDraft.name=String(p.text||'').split('\n').find(line=>line.trim())?.slice(0,70)||'Threads 나눔';
 formDraft.description=String(p.text||'').slice(0,5000);formDraft.photos=imported;
 if(chosen){formDraft.event=chosen.id;formDraft.mapVenue=chosen.id;formDraft.artist=chosen.artist;}
 const quantity=String(p.text||'').match(/(?:총\s*|수량\s*[:：]?\s*|선착순\s*)(\d{1,4})\s*(?:개|명|세트)/);
 if(quantity&&Number(quantity[1])>0){formDraft.total=Number(quantity[1]);formDraft.remaining=formDraft.total;}
 const place=String(p.text||'').match(/(?:나눔\s*)?(?:장소|위치)\s*[:：]\s*([^\n]+)/)?.[1]?.trim();
 if(place&&!/추후|당일|공지|미정|예정/.test(place))formDraft.place=place.slice(0,100);
 // Historical post dates never replace the selected concert or default editable schedule.
 render();flash(photoError?'내용을 가져왔어요. 일부 사진은 가져오지 못해 직접 추가해 주세요.':'사진 '+imported.length+'장과 내용을 가져왔어요. 날짜·장소·수량을 확인해 주세요.');
}
function threadsFeed(e,showHeading=true) {
  const state=threadsSearch.get(e.id);
  const posts=[...new Map([...threadsPosts.filter(p=>p.event===e.id&&threadsPermalink(p.url)),...(state?.posts||[])].map(p=>[p.url||p.author+':'+p.published,p])).values()];
  const matches=posts.sort((a,b)=>b.published-a.published);
  const page=paginate(matches, 'threads:'+e.id);
  const entries=page.items.map(p=>'<article class="panel stack"><div class="row between"><strong>Threads · @'+esc(p.author)+'</strong><small>'+date(p.published)+'</small></div><p>'+esc(p.summary)+'</p>'
    +(p.url?'<a class="btn" href="'+esc(threadsPermalink(p.url))+'" target="_blank" rel="noopener noreferrer">Threads에서 보기</a>':button('Threads에서 보기','demo-threads-post:'+demoThreadsPosts.indexOf(p),'soft'))+'</article>').join('');
  return '<section class="stack" style="margin-top:24px" '+(showHeading?'aria-labelledby="threads-heading"><h2 id="threads-heading">Threads 나눔글</h2>':'aria-label="공연 회차의 Threads 나눔글">')
    +'<p class="helper">'+(state?.mock?'체험용 예시 글이에요.':'선택한 공연 회차에 연결된 공개 나눔글이에요. 수량과 진행 여부는 Threads 원문에서 확인해 주세요.')+'</p>'+(state?.loading?'<p role="status">Threads 공개 나눔글을 불러오고 있어요.</p>'+entries
    :threadsError||state?.error?threadsEmpty('Threads 나눔글을 불러오지 못했습니다.',button('다시 시도','retry-threads','soft'))+entries
    :entries?'<p id="giveaway-list-heading" class="muted" tabindex="-1" role="status">나눔글 '+matches.length+'건</p>'+entries+page.controls:threadsEmpty('이 공연 회차에 등록된 Threads 나눔글이 없습니다.'))+'</section>';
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
    if(!isAllowedAgency(name))return '소속사는 JYP, HYBE, SM, YG만 사용할 수 있어요.';
    const next=[...agencies,agencyName(name)];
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
function signupStepHeader(displayStep){
  const labels=['아티스트','약관 동의','프로필','이용 역할'];
  return '<header>'+button('이전','join-back','soft')+'<span>회원가입 · '+displayStep+' / 4</span></header><div class="join-steps" aria-label="'+displayStep+' / 4단계">'+labels.map((label,i)=>'<span class="'+(i+1===displayStep?'current':i+1<displayStep?'done':'')+'"'+(i+1===displayStep?' aria-current="step"':'')+'><i>'+(i+1<displayStep?'✓':i+1)+'</i>'+label+'</span>').join('')+'</div>';
}
function joinLayout(step,title,body){
  if(registration?.editRole)return '<section class="join-screen">'+myExitNav()+'<h1>'+title+'</h1>'+body+'</section>';
  const descriptions=['나눔을 시작하기 전에 필요한 내용을 확인해 주세요.','나눔 친구들에게 보여 줄 프로필을 만들어 주세요.','나에게 맞는 역할로 시작해 보세요. 마이에서 바꿀 수 있어요.'];
  const displayStep=step+1;
  return '<section class="join-screen">'+signupStepHeader(displayStep)+'<div class="join-intro"><h1>'+title+'</h1><p>'+descriptions[step-1]+'</p></div>'+body+'</section>';
}
function joinTerms(){
  const check=(key,label)=>'<label class="join-check"><input type="checkbox" name="'+key+'" '+((key==='all'?['terms','privacy','marketing'].every(name=>registration?.[name]):registration?.[key])?'checked':'')+'>'+label+'</label>';
  return joinLayout(1,'나누미와 함께할 준비됐나요?',
    '<form class="form" data-form="join-terms">'+check('all','전체 동의')+'<div class="panel stack">'+check('terms','[필수] 서비스 이용약관 동의')+check('privacy','[필수] 개인정보 수집 및 이용 동의')+check('marketing','[선택] 마케팅 및 이벤트 알림 동의')+'</div><p class="helper">선택 항목에 동의하지 않아도 서비스를 이용할 수 있어요.</p><p class="error" role="alert"></p><button class="btn primary">다음</button></form>');
}
function joinProfile(){
  return joinLayout(2,'어떤 이름으로 만날까요?',
    '<form class="form" data-form="join-profile"><div class="profile-photo-panel"><button type="button" class="join-avatar avatar-adjust" data-action="avatar-adjust" aria-label="프로필 사진 위치 조절"><img src="'+esc(registration?.photo||'assets/images/nanumi-mascot.png')+'" alt="내 프로필 사진"></button><label>프로필 사진 추가<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" hidden></label></div><label>닉네임<input name="nickname" value="'+esc(registration?.nickname||'')+'" maxlength="12" minlength="2" placeholder="한글·영문·숫자·밑줄로 2~12자까지 입력해 주세요." aria-describedby="nickname-status" required autocomplete="nickname"></label>'+button('닉네임 중복 확인','nickname-check','soft')+'<p id="nickname-status" role="status"></p><p class="error" role="alert"></p><button class="btn primary">이 이름으로 계속하기</button></form>');
}
function joinRole(){
  return joinLayout(3,'나누미를 어떻게 이용할까요?',
    '<form class="form" data-form="join-role"><label class="join-role"><input type="radio" name="role" value="receiver" '+(registration?.role!=='giver'?'checked':'')+'><strong>나눔 받는 팬</strong><span>나눔을 둘러보고 마음에 드는 나눔을 찜해요.</span></label><label class="join-role"><input type="radio" name="role" value="giver" '+(registration?.role==='giver'?'checked':'')+'><strong>나눔하는 팬</strong><span>내 나눔을 등록·관리하고 다른 나눔도 찜해요.</span></label><p class="error" role="alert"></p><button type="submit" class="btn primary" '+(registration?.editRole?'hidden':'')+'>'+ (registration?.interestsChosen?'가입 완료':'관심 아티스트 선택')+'</button></form>');
}
function joinComplete(){
  // Signup finishes on the same animated welcome screen as login.
  return loginWelcome();
}
let welcomeTimer;
function loginWelcome(){
  return '<section class="login-welcome" aria-labelledby="welcome-title"><div class="welcome-art">'+mascotSeasonEffect()+'<span class="welcome-clover c1" aria-hidden="true">✦</span><span class="welcome-clover c2" aria-hidden="true">🍀</span><span class="welcome-clover c3" aria-hidden="true">✦</span><span class="welcome-mascot"><img src="assets/images/nanumi-welcome.png" alt="반겨 주는 누미"></span><span class="welcome-spark s1" aria-hidden="true">✧</span><span class="welcome-spark s2" aria-hidden="true">✧</span></div><h1 id="welcome-title" aria-label="환영합니다!"><span class="welcome-drop-letter" style="--letter-delay:0ms" aria-hidden="true">환</span><span class="welcome-drop-letter" style="--letter-delay:180ms" aria-hidden="true">영</span><span class="welcome-drop-letter" style="--letter-delay:360ms" aria-hidden="true">합</span><span class="welcome-drop-letter" style="--letter-delay:540ms" aria-hidden="true">니</span><span class="welcome-drop-letter" style="--letter-delay:720ms" aria-hidden="true">다</span><span class="welcome-drop-letter" style="--letter-delay:900ms" aria-hidden="true">!</span></h1><p class="welcome-message">누미랑 함께</p><button type="button" class="btn primary" data-action="welcome-home">홈으로 가기</button></section>';
}
function showLoginWelcome(){
  clearTimeout(welcomeTimer);
  const welcomeKey='nanumi-welcome-seen:'+user;
  let alreadyWelcomed=false;
  try{alreadyWelcomed=sessionStorage.getItem(welcomeKey)==='1';sessionStorage.setItem(welcomeKey,'1');}catch{}
  const isReload=performance.getEntriesByType('navigation')[0]?.type==='reload';
  if(alreadyWelcomed||isReload){returnAfterAuth();return;}
  if(authReturn.action!=='map-wishes')authReturn={screen:'home',current:0};
  move('loginWelcome');
  welcomeTimer=setTimeout(()=>{if(screen==='loginWelcome')returnAfterAuth();},3500);
}
function openContact(){
  const item=post();
  if(!user||!item)return;
  showModal('나눔자에게 문의하기','<p>'+esc(item.name)+'</p><form class="form" data-form="contact"><label>문의 내용<textarea name="body" rows="4" maxlength="1000" required placeholder="궁금한 내용을 남겨주세요."></textarea></label><p class="helper">현재 문의 전송은 미리보기로 제공돼요.</p><p class="error" role="alert"></p><button class="btn primary">문의 남기기</button></form>');
}
function validNickname(name){return /^[가-힣a-zA-Z0-9_]{2,12}$/.test(name);}
async function checkNickname(name){
  if(!validNickname(name))throw new Error('닉네임은 한글·영문·숫자·밑줄 2~12자로 입력해주세요.');
  if(isMockSocialUser()||demoAuth){
    const names=read('nickname-owners',{});
    if(names[name.toLowerCase()]&&names[name.toLowerCase()]!==user)throw new Error('이미 사용 중인 닉네임이에요.');
  }else{
    if(!authClient)throw new Error('인증 서버에 연결해주세요.');
    const {data,error}=await authClient.rpc('nanumi_nickname_available',{candidate:name});
    if(error)throw new Error('닉네임 확인 서버에 연결하지 못했어요. 잠시 후 다시 시도해주세요.');
    if(!data)throw new Error('이미 사용 중인 닉네임이에요.');
  }
  return name;
}
async function finishRegistration(nextArtists){
  if(!registration?.terms||!registration?.privacy||!validNickname(registration?.nickname||''))throw new Error('약관과 프로필을 다시 확인해주세요.');
  const progress=registration.onboarding?nextSignupProgress('role',{value:registration.role}):null;
  const profile={nickname:registration.nickname,photo:registration.photo,role:registration.role,marketing:registration.marketing,completed:true};
  if(authClient&&!isMockSocialUser()&&!demoAuth){
    const {data}=await authClient.auth.getUser();
    if(!data.user)throw new Error('로그인이 만료됐어요. 다시 로그인해주세요.');
    const {error}=await authClient.from('nanumi_profiles').upsert({id:data.user.id,nickname:profile.nickname,photo_url:profile.photo,role:profile.role,marketing:profile.marketing,terms_accepted_at:progress?.terms?.acceptedAt||new Date().toISOString(),privacy_accepted_at:progress?.terms?.privacyAcceptedAt||new Date().toISOString()});
    if(error)throw new Error(error.code==='23505'?'이미 사용 중인 닉네임이에요.':'가입 정보를 저장하지 못했어요. 다시 시도해주세요.');
    const {error:metadataError}=await authClient.auth.updateUser({data:{nanumi_profile:{...profile,photo:''},nanumi_interests:nextArtists,nanumi_interests_completed:true,...(progress?{nanumi_signup_progress:progress}:{})}});
    if(metadataError)throw new Error('가입 정보를 저장하지 못했어요. 다시 시도해주세요.');
  }
  if(progress)write('signup-progress:'+user,progress);
  write('profile:'+user,profile);
  const names=read('nickname-owners',{});names[profile.nickname.toLowerCase()]=user;write('nickname-owners',names);
  localStorage.removeItem(storagePrefix+'signup-draft:'+user);
  resetNewMemberConcert();
}
function resetNewMemberConcert(){
  homeAgency='';artist=null;filter='all';homeToday=false;changeEvent(null,false);
}
const screens={
  support,profileSettings,notificationSettings,accountSettings,
  loginWelcome,joinTerms,joinProfile,joinRole,joinComplete,postComplete,
  boot:()=>startupHadSession?'<div class="season-app-splash" role="status" aria-label="나누미를 열고 있어요"><img src="assets/images/splash-'+activeSeason+'.png" alt="'+seasonNames[activeSeason]+' 누미"><h1>나누미</h1></div>':'<div class="startup-loading" role="status">나누미를 준비하고 있어요…</div>',
  onboarding,
  home,map:mapScreen,detail,login:auth,'email-login':auth,signup:auth,my,interests,form:editForm,community,communityThreads,request:requestForm,requests:requestList,requestDetail,admin:adminReview,catalog:adminCatalog,
  mine:myGiveaways,
  wishes:wishlist,
};
function alignMySceneryToNavigation(){
  const main=app.querySelector('main[data-screen="my"]'),nav=app.querySelector(':scope > .nav');
  if(!main||!nav)return;
  const rect=nav.getBoundingClientRect();
  const edge=Math.max(0,window.innerHeight-rect.top);
  main.style.setProperty('--my-nav-edge',edge+'px');
  if(activeSeason==='autumn')main.style.setProperty('--my-scenery-height',(main.getBoundingClientRect().width*724/2172)+ 'px');
}
window.addEventListener('resize',alignMySceneryToNavigation,{passive:true});
window.visualViewport?.addEventListener('resize',alignMySceneryToNavigation,{passive:true});
function alignEmptyMascots(){
  const main=app.querySelector('main[data-screen]');
  if(!main||['map','form'].includes(main.dataset.screen))return;
  const nav=app.querySelector(':scope > .nav');
  const bottom=nav?nav.getBoundingClientRect().top:window.innerHeight;
  main.querySelectorAll('.empty').forEach(box=>{
    if(!box.querySelector('img,.threads-season-numi'))return;
    box.classList.add('centered-numi-empty');
    const top=box.getBoundingClientRect().top+window.scrollY;
    box.style.setProperty('--numi-empty-height',Math.max(0,bottom-top-12)+'px');
  });
}
window.addEventListener('resize',alignEmptyMascots,{passive:true});
window.visualViewport?.addEventListener('resize',alignEmptyMascots,{passive:true});
// Patch the already visible home tree without detaching unchanged cards/images.
function patchHomeTree(parent, freshParent){
  const key=node=>node.nodeType===1?(node.getAttribute('data-post-id')?'post:'+node.getAttribute('data-post-id'):node.getAttribute('data-action')?'action:'+node.getAttribute('data-action'):null):null;
  const originals=[...parent.childNodes], used=new Set();
  for(const fresh of [...freshParent.childNodes]){
    const freshKey=key(fresh);
    let node=originals.find(old=>!used.has(old)&&old.nodeType===fresh.nodeType&&old.nodeName===fresh.nodeName&&(freshKey?key(old)===freshKey:!key(old)));
    if(!node)node=fresh.cloneNode(true);
    else if(node.nodeType===3){if(node.nodeValue!==fresh.nodeValue)node.nodeValue=fresh.nodeValue;}
    else if(node.nodeType===1){
      for(const attr of [...node.attributes])if(!fresh.hasAttribute(attr.name))node.removeAttribute(attr.name);
      for(const attr of [...fresh.attributes])if(node.getAttribute(attr.name)!==attr.value)node.setAttribute(attr.name,attr.value);
      patchHomeTree(node,fresh);
    }
    const anchor=parent.childNodes[used.size];
    if(anchor!==node)parent.insertBefore(node,anchor||null);
    used.add(node);
  }
  for(const old of originals)if(!used.has(old))old.remove();
}
function render() {
  const visibleFeed=app.querySelector('main[data-screen="home"] .home-feed');
  if(visibleFeed&&screen==='home')render.homeFeedHeight=Math.ceil(visibleFeed.getBoundingClientRect().height);

  const visualPreview=new URLSearchParams(location.search),previewScreen=visualPreview.get('ui-preview');
  if(localMapPreview&&['onboarding','login','email-login','signup','joinTerms','joinProfile','joinRole','joinComplete','loginWelcome','notification'].includes(previewScreen)){screen=previewScreen==='notification'?'joinProfile':previewScreen;const season=visualPreview.get('ui-season');if(Object.hasOwn(seasonNames,season)){activeSeason=season;applySeasonTheme();}if(previewScreen==='notification')requestAnimationFrame(()=>{if(!notificationConsent.open)notificationConsent.showModal();});}

  const ticketMotionSelectors=['.ticket-butterfly','.ticket-butterfly .butterfly-wing-left','.ticket-butterfly .butterfly-wing-right','.ticket-season-art i','.ticket-summer-cloud'];
  const ticketMotionAt=performance.now();
  const ticketMotion=screen==='home'&&['spring','summer'].includes(activeSeason)&&render.ticketMotionSeason===activeSeason
    ?ticketMotionSelectors.map(selector=>[...app.querySelectorAll(selector)].map(node=>(node.getAnimations?.()||[]).map(animation=>({name:animation.animationName,time:animation.currentTime,state:animation.playState,rate:animation.playbackRate})))):null;
  const previousAuthScreen=app.querySelector('main')?.dataset.screen;
  const switchingAccountForms=['signup','email-login'].includes(previousAuthScreen)&&['signup','email-login'].includes(screen)&&previousAuthScreen!==screen;
  const previousHomeScroll=window.scrollY;
  const oldDock=app.querySelector('.map-dock'),oldDockScroll=oldDock?.scrollTop||0;
  const oldDockIds=[...(oldDock?.querySelectorAll('[data-map-card]')||[])].map(card=>card.dataset.mapCard).join(',');
  const previousRails = new Map([...app.querySelectorAll('[data-filter-rail]')].map(rail=>[
    rail.dataset.filterRail, {left:rail.scrollLeft, active:rail.querySelector('.on')?.dataset.action, agency:rail.dataset.artistAgency}
  ]));
  const choosingInterests=screen==='interests';
  const authScreen=['loginWelcome','login','email-login','signup','onboarding','boot','interests','joinTerms','joinProfile','joinRole','joinComplete'].includes(screen);
  const header=choosingInterests||['loginWelcome','login','signup','email-login','onboarding','boot','joinTerms','joinProfile','joinRole','joinComplete'].includes(screen)?'':'<header class="top"><div class="wrap"><button class="brand" data-action="tab:home"><span class="santa-brand" role="img" aria-label="나누미 홈"><img src="assets/svg/santa-brand.svg" alt="" aria-hidden="true"><span class="santa-brand-name" aria-hidden="true">나누미</span></span></button>'
    +'<div class="top-actions">'+(!authScreen&&screen!=='form'&&(screen==='home'||sharingFan())?button(brandIcon('write'),'register','primary icon-btn write-giveaway','aria-label="나눔글 작성" title="나눔글 작성"'):'')+'</div></div></header>';
  const settingsPaper=['profileSettings','notificationSettings','accountSettings','mine','support','community','communityThreads','request','requests','requestDetail','admin','catalog'].includes(screen)||(screen==='interests'&&!signupFlow)||(screen==='joinRole'&&registration?.editRole);
  const mainLayout=(choosingInterests?' interest-main':screen==='login'?' login-main':screen==='onboarding'?' onboarding-main':screen==='home'?' home-main':'')+(settingsPaper?' my-settings-main':'');
  const markup=header+'<main class="wrap main'+mainLayout+'" data-screen="'+screen+'">'+banner()+screens[screen]()+'</main>'+(authScreen?'':nav());
  if(screen==='home'&&visibleFeed){
    const fresh=document.createElement('template');fresh.innerHTML=markup;
    patchHomeTree(app,fresh.content);
  }else app.innerHTML=markup;

  if(switchingAccountForms)app.querySelector('main')?.classList.add('auth-form-switch');
  if(screen==='email-login')void window.NanumiLoginMemory.restoreInto(app.querySelector('[data-form="login"]'));
  requestAnimationFrame(alignEmptyMascots);
  if(screen==='my')requestAnimationFrame(alignMySceneryToNavigation);
  if(ticketMotion){
    ticketMotionSelectors.forEach((selector,group)=>{
      app.querySelectorAll(selector).forEach((node,index)=>{
        for(const animation of node.getAnimations?.()||[]){
          const previous=ticketMotion[group]?.[index]?.find(item=>item.name===animation.animationName);
          if(previous&&typeof previous.time==='number')animation.currentTime=previous.time+(previous.state==='running'?(performance.now()-ticketMotionAt)*previous.rate:0);
        }
      });
    });
  }
  render.ticketMotionSeason=screen==='home'?activeSeason:null;
  if(screen==='home'&&activeSeason!=='winter'){
    const statusDots={live:'#A3161A',away:'#D9782D',upcoming:'#2F6F6A',ended:'#8A8580'};
    app.querySelectorAll('.home-filter-header>.chips>.pill').forEach(tab=>{
      const key=tab.dataset.action.split(':')[1];
      if(statusDots[key]){const dot=document.createElement('span');dot.className='filter-status-dot';dot.style.backgroundColor=statusDots[key];dot.setAttribute('aria-hidden','true');tab.prepend(dot);}
      if(tab.classList.contains('on')){
        const ornament=document.createElement('span');ornament.className='filter-season-ornament';ornament.setAttribute('aria-hidden','true');
        const elapsed=Date.now()-rudolphEarStarted;
        if(elapsed>=0&&elapsed<(activeSeason==='autumn'?420:500)){ornament.classList.add('is-arriving');ornament.style.setProperty('--ornament-delay','-'+elapsed+'ms');ornament.style.animationDelay='-'+elapsed+'ms';}
        tab.append(ornament);
      }
    });
  }
  if(screen==='home'&&activeSeason==='winter'){
    app.querySelectorAll('.winter-rudolph-nose').forEach(nose=>nose.remove());
    const tab=app.querySelector('.home-filter-header>.chips>.pill.on');
    if(tab){const nose=document.createElement('span');nose.className='winter-rudolph-nose';nose.setAttribute('aria-hidden','true');tab.append(nose);}
  }
  if(screen==='home'&&Date.now()-rudolphEarStarted<420){
    const tab=app.querySelector('.home-filter-header>.chips>.pill.on');
    if(tab){tab.classList.add('rudolph-ear-pop');tab.style.setProperty('--ear-delay','-'+Math.max(0,Date.now()-rudolphEarStarted)+'ms');}
  }
  window.NanumiWorldMotion?.mount(app);
  if(screen==='home')resumeAgencyTap();
  requestAnimationFrame(fitTicketArtistNames);
  const piece=app.querySelector('.ticket-characters');
  if(piece){const age=Date.now()-ticketCharactersAt;piece.style.display=age<9000?'block':'none';piece.style.animationDelay='-'+age+'ms';}

  if(!(screen==='mine'&&sharingHub())&&['support','community','communityThreads','requests','request','requestDetail','mine','profileSettings','notificationSettings','accountSettings'].includes(screen)){
    const main=app.querySelector('main'),existing=main.querySelector('.back');
    if(existing){existing.classList.add('my-subnav');}
    else main.insertAdjacentHTML('afterbegin',myExitNav());
  }
  if(screen==='interests'&&!signupFlow&&!registration?.onboarding)app.querySelector('.interest-screen')?.insertAdjacentHTML('afterbegin',myExitNav());
  if(screen==='request')app.querySelector('.my-subnav .my-exit')?.remove();
  updateRoleSaveControl();
  app.querySelectorAll('[data-form="post"] label').forEach(label=>{
    const input=label.querySelector('input,select,textarea');
    const text=[...label.childNodes].filter(node=>node.nodeType===3).map(node=>node.textContent.trim()).join(' ').trim();
    if(input&&text)input.setAttribute('aria-label',text);
  });
  if(screen==='home')window.scrollTo({top:previousHomeScroll,behavior:'instant'});
  reuseMaps();
  mapLayoutObserver.disconnect();
  if(screen==='map'){
    for(const node of app.querySelectorAll(':scope>.top,:scope>.nav'))mapLayoutObserver.observe(node);
    requestAnimationFrame(fitMapToAvailableScreen);
  }
  if(screen==='onboarding'){
    const slides=app.querySelector('.intro-slides');
    slides.scrollLeft=slides.clientWidth*introPage;
    slides.addEventListener('scroll',()=>{
      if(!slides.clientWidth)return;
      updateIntroControls(Math.max(0,Math.min(introPages.length-1,Math.round(slides.scrollLeft/slides.clientWidth))));
    },{passive:true});
    slides.addEventListener('keydown',e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setIntroPage(introPage+(e.key==='ArrowRight'?1:-1));}
    });
  }
  if(screen==='interests')artistResults();
  app.querySelectorAll('[data-filter-rail]').forEach(rail=>{
    const active=rail.querySelector('.on');
    const previousRail=previousRails.get(rail.dataset.filterRail);
    if(previousRail&&previousRail.agency===rail.dataset.artistAgency)rail.scrollLeft=previousRail.left;
    else if(rail.hasAttribute('data-artist-agency'))rail.scrollTo({left:0,behavior:'instant'});
    if(active&&active.dataset.action!==previousRail?.active&&!rail.hasAttribute('data-pinned-artists')){
      const bounds=rail.getBoundingClientRect();
      const chip=active.getBoundingClientRect();
      if(chip.left<bounds.left)rail.scrollLeft+=chip.left-bounds.left;
      if(chip.right>bounds.right)rail.scrollLeft+=chip.right-bounds.right;
    }
  });
  drawMaps();
  const nextDock=app.querySelector('.map-dock');
  if(nextDock){
    if([...nextDock.querySelectorAll('[data-map-card]')].map(card=>card.dataset.mapCard).join(',')===oldDockIds)nextDock.scrollTop=oldDockScroll;
    updateMapCardNavigation();
  }
  saveCurrentView();
}
function fitAllMapGiveaways(){
  const entry=liveMaps.get('full');if(!entry||!mapAllConcerts||mapCenterMode!=='venue')return;
  const points=mapPosts('full').map(p=>pinCoordinates(p,entry.venue));if(!points.length)return;
  entry.map.fitBounds([[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]],{padding:55,maxZoom:11.2,duration:0});
}
async function loadMapFeed(){
  if(!feedStore)return;
  const preview=new URLSearchParams(location.search).get('mapPreview')==='1'&&['localhost','127.0.0.1'].includes(location.hostname);
  const store=feedStore;
  // Local previews use the same fixture adapter as home; production uses Supabase directly.
  const query=JSON.stringify([concert,mapAllConcerts,mapHomeFilter]);
  const stillCurrent=()=>store===feedStore&&query===JSON.stringify([concert,mapAllConcerts,mapHomeFilter]);
  if(!mapAllConcerts){const id=concert,rows=await store.forEvent(id);if(stillCurrent())replaceEventFeed(id,rows);return;}
  const rows=await store.mapAll();
  if(!stillCurrent())return;
  posts=posts.filter(p=>!p.remote);mergeFeed(rows);
}
function mapSearchCenter(){return mapCenterMode==='nearby'&&nearby?nearby:{x:500,y:450};}
function mapPosts(mode) {
  const venue=event();if(!venue)return [];
  const center=pinCoordinates(mode==='full'?mapSearchCenter():{x:500,y:450},venue);
  const locations=new Map(events.map(e=>[e.id,e]));
  const preview=new URLSearchParams(location.search).get('mapPreview')==='1'&&['localhost','127.0.0.1'].includes(location.hostname);
  return [...new Map(posts.filter(p=>(preview?p.mock:(p.remote||Boolean(window.NanumiLocalFeed&&feedStore instanceof window.NanumiLocalFeed&&p.mock)))).map(p=>[p.id,p])).values()].flatMap(p=>{
    if(mode==='full'&&mapHomeFilter){
      const name=postArtist(p);
      if(mapHomeFilter.artist&&name!==mapHomeFilter.artist)return [];
      if(mapHomeFilter.agency&&artists.find(([artistName])=>artistName===name)?.[1]!==mapHomeFilter.agency)return [];
    }
    if(!(mode==='full'&&mapAllConcerts)&&(p.concertEvent===undefined?p.event:p.concertEvent)!==concert)return [];
    if(mode==='full'&&mapWishOnly&&!hasWish(p))return [];
    if(!(['live','away','upcoming'].includes(status(p))||(mode==='full'&&includeClosed&&status(p)==='ended')))return [];
    const origin=locations.get(p.mapVenue||p.event);if(!origin)return [];
    const coordinate=pinCoordinates(p,origin);
    if(!coordinate.every(Number.isFinite)||(!(mode==='full'&&mapCenterMode==='venue')&&window.NanumiMapGeometry.distance(center,coordinate)>radius+1e-6))return [];
    // Keep offsets in the post's own venue coordinate system.
    // pinCoordinates resolves that venue again when rendering individual markers.
    return [{...p}];
  });
}
const venueCenter = venue => [venue.lng,venue.lat];
const longitudeMeters = venue => 111320*Math.cos(venue.lat*Math.PI/180);
const pinCoordinates = (point,venue) => {
  // Post offsets belong to their own registered venue, including the all-concert map.
  if(pinCoordinates.events!==events||pinCoordinates.eventCount!==events.length){
    pinCoordinates.events=events;pinCoordinates.eventCount=events.length;
    pinCoordinates.venues=new Map(events.map(event=>[event.id,event]));
  }
  const origin=pinCoordinates.venues.get(point.mapVenue)||pinCoordinates.venues.get(point.concertEvent||point.event)||venue;
  return [origin.lng+(point.x-500)/longitudeMeters(origin),origin.lat-(point.y-450)/111320];
};
function mapDistanceMeters(a,b,venue){return window.NanumiMapGeometry.distance(pinCoordinates(a,venue),pinCoordinates(b,venue));}
function setMapRadius(next){
  if(!mapRadii.includes(next)||next===radius)return;
  radius=next;selected=[];mapSelection.clear();render();
  const entry=liveMaps.get('full');
  if(entry){
    const center=pinCoordinates(mapSearchCenter(),entry.venue),ring=window.NanumiMapGeometry.ring(center,radius);
    entry.map.fitBounds([[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1]))],[Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))]],{padding:28,maxZoom:18,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:300});
  }
  app.querySelector('[data-change="map-radius"]')?.focus({preventScroll:true});
}
function resetMapCamera() {
  mapCamera=null;
  removeMap('full');
}
function removeMap(mode) {
  if(mode==='editor')clearTimeout(editorLocationConfirmationTimer);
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
function cityMapGroups(available){
  const cities=new Map(),venuesById=new Map(events.map(venue=>[venue.id,venue]));
  for(const post of available){
    const venue=venuesById.get(post.mapVenue||post.event);if(!venue)continue;
    const name=venue.venue||'';
    const known=[[/잠실|KSPO|올림픽|고척|블루스퀘어/i,'서울'],[/킨텍스|고양/,'고양'],[/인스파이어|인천/,'인천'],[/부산|벡스코|사직/,'부산'],[/대구|엑스코/,'대구'],[/광주|김대중/,'광주'],[/대전|월드컵경기장/,'대전']].find(([pattern])=>pattern.test(name));
    const city=venue.city||known?.[1]||name;
    if(!cities.has(city))cities.set(city,{posts:[],cityName:city});
    cities.get(city).posts.push(post);
  }
  return [...cities.values()];
}
function mapVenueCount(items){
  const venuesById=new Map(events.map(venue=>[venue.id,venue]));
  return new Set(items.map(post=>{
    const venue=venuesById.get(post.mapVenue||post.event);
    return venue?venue.venue+'|'+venue.lat+'|'+venue.lng:null;
  }).filter(Boolean)).size;
}
function regionalMapPins(entry){
  const available=mapPosts('full'),groups=[],venuesById=new Map(events.map(venue=>[venue.id,venue]));
  for(const city of cityMapGroups(available)){
    if(!entry.venueGroupIds||!city.posts.some(post=>entry.venueGroupIds.has(post.id))){groups.push(city);continue;}
    const venues=new Map();
    for(const post of city.posts){
      const venue=venuesById.get(post.mapVenue||post.event);if(!venue)continue;
      const key=venue.venue+'|'+venue.lat+'|'+venue.lng;
      if(!venues.has(key))venues.set(key,{posts:[],venueStage:true,venueName:venue.venue,coordinate:[venue.lng,venue.lat]});
      venues.get(key).posts.push(post);
    }
    groups.push(...venues.values());
  }
  entry.regionalGroups=groups.map(group=>({...group,coordinate:group.coordinate||venueCenter(venuesById.get(group.posts[0].concertEvent||group.posts[0].event)||venuesById.get(group.posts[0].mapVenue)||entry.venue)}));
  return entry.regionalGroups.map((group,index)=>({lngLat:group.coordinate,kind:'multiple regional-pin',posts:group.posts,regionIndex:index,label:(group.venueName?group.venueName+' · ':'')+group.posts.length+'개 나눔 · 눌러서 펼치기'}));
}
function updateVisibleMapCount(entry,pins){
  if(entry.mode!=='full')return;
  const label=entry.node.closest('.giveaway-map-screen')?.querySelector('.map-count');if(!label)return;
  const bounds=entry.map.getBounds(),visible=new Set();
  // Count the members of visible markers, including grouped posts outside the viewport.
  for(const pin of pins){
    if(!bounds.contains(pin.lngLat||pinCoordinates(pin,entry.venue)))continue;
    for(const post of pin.posts||[])visible.add(post.id);
  }
  label.textContent='현재 화면 나눔 '+visible.size+'건';
}
function individualMarkerZoomScale(zoom,season){
  const maximum=.9;
  return maximum*Math.max(.55,Math.min(1,Math.pow(2,(zoom-17)/5)));
}
function updateMapMarkerScale(entry){
  if(entry.mode!=='full')return;
  const scale=individualMarkerZoomScale(entry.map.getZoom(),activeSeason);
  for(const marker of entry.markers||[]){
    const badge=marker.getElement().querySelector('.giveaway-pin');if(!badge)continue;
    if(badge.classList.contains('cluster'))badge.style.scale=String(30/(parseFloat(badge.style.width)||48));
    else{
      badge.style.scale='1';
      const visual=badge.querySelector('.map-pin-visual');
      if(visual)visual.style.scale=String(scale);
    }
  }
}
function basketMarkerOffsets(points,width,height,gap=44){
  const offsets=new Map(),placed=[],margin=23;
  for(const point of points){
    if(point.x<0||point.x>width||point.y<0||point.y>height)continue;
    const free=p=>placed.every(other=>Math.hypot(p.x-other.x,p.y-other.y)>=gap);
    const inside=p=>p.x>=margin&&p.x<=width-margin&&p.y>=margin&&p.y<=height-margin;
    let result=null;
    for(let i=0;i<2400;i++){
      const radius=Math.sqrt(i)*4,angle=i*2.399963229728653;
      const p={x:point.x+Math.cos(angle)*radius,y:point.y+Math.sin(angle)*radius};
      if(inside(p)&&free(p)){result=p;break;}
    }
    result=result||point;placed.push(result);offsets.set(point.index,[result.x-point.x,result.y-point.y]);
  }
  return offsets;
}
// Keep posts separate in every season until the camera is farther out than a fit-all view.
function mapFitAllZoom(entry,available) {
  if(available.length<3)return -Infinity;
  const points=available.map(post=>pinCoordinates(post,entry.venue));
  const bounds=[[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]];
  const camera=entry.map.cameraForBounds(bounds,{padding:45,maxZoom:20});
  return Number.isFinite(camera?.zoom)?camera.zoom-.35:-Infinity;
}
function venueAnchoredMapPins(available,venue) {
  const groups=new Map();
  for(const post of available){
    const location=events.find(item=>item.id===(post.concertEvent||post.event))||events.find(item=>item.id===post.mapVenue)||venue;
    const coordinate=venueCenter(location);
    const key=coordinate.join(',');
    if(!groups.has(key))groups.set(key,{coordinate,posts:[]});
    groups.get(key).posts.push(post);
  }
  return [...groups.values()].flatMap(group=>group.posts.length>=3
    ?[{lngLat:group.coordinate,kind:'multiple',posts:group.posts,symbol:'gift',venueAnchored:true}]
    :group.posts.map(post=>({lngLat:pinCoordinates(post,venue),kind:status(post),posts:[post],symbol:'gift'})));
}
function summerHierarchyPins(entry){
  const available=mapPosts('full'),locations=new Map(events.map(e=>[e.id,e]));
  const origin=p=>locations.get(p.mapVenue||p.concertEvent||p.event)||entry.venue;
  const key=p=>{const v=origin(p);return v.venue+'|'+v.lng+'|'+v.lat;};
  const zoom=entry.map.getZoom();
  if(zoom<9.5)entry.summerRegionIds=null;
  const regional=mapAllConcerts&&zoom<11&&!entry.summerRegionIds&&!mapSelection.expanded.size;
  const cities=cityMapGroups(available),pins=[];
  for(const city of cities){
    const scoped=entry.summerRegionIds&&city.posts.some(p=>entry.summerRegionIds.has(p.id));
    if(regional||(entry.summerRegionIds&&!scoped)){
      const points=city.posts.map(p=>pinCoordinates(p,entry.venue));
      pins.push({lngLat:[points.reduce((n,p)=>n+p[0],0)/points.length,points.reduce((n,p)=>n+p[1],0)/points.length],kind:'multiple',posts:city.posts,summerRegion:true,label:city.cityName+' · '+city.posts.length+'개 나눔'});continue;
    }
    const venues=new Map();for(const p of city.posts){const k=key(p);if(!venues.has(k))venues.set(k,[]);venues.get(k).push(p);}
    for(const items of venues.values()){
      const opened=items.filter(p=>mapSelection.expanded.has(p.id));
      if(opened.length){pins.push(...opened.map(p=>({lngLat:pinCoordinates(p,entry.venue),kind:status(p),posts:[p]})));continue;}
      const v=origin(items[0]);pins.push({lngLat:items.length>1?[v.lng,v.lat]:pinCoordinates(items[0],entry.venue),kind:items.length>1?'multiple':status(items[0]),posts:items,venueName:v.venue,label:v.venue+' · '+items.length+'개 나눔'});
    }
  }
  return pins;
}
function mapPins(entry) {
  const {map,mode,venue}=entry;
  entry.node?.querySelectorAll?.('.map-spread-thread,.map-merge-ghost').forEach(line=>line.remove());
  const pins=[];
  const winterDynamic=mode==='full';
  const focused=mode==='full'?mapPosts(mode).find(p=>p.id===entry.focusedPostId):null;
  if(mode==='full'&&entry.regroupStage==='venue'&&map.getZoom()<(entry.regionRegroupZoom??13))entry.regroupStage='region';
  const venueRegroup=mode==='full'&&entry.regroupStage==='venue';
  const regionRegroup=mode==='full'&&entry.regroupStage==='region';
  const nativeWinter=!winterDynamic&&mode==='full'&&!regionRegroup&&!(mapAllConcerts&&!mapSelection.expanded.size);
  const regional=!winterDynamic&&!focused&&mode==='full'&&!venueRegroup&&(regionRegroup||(!nativeWinter&&(mapAllConcerts||map.getZoom()<13.5||entry.gatherViewport||entry.venueGroupIds)&&!entry.groupOpenedByUser));
  entry.node.classList.toggle('is-regional-map',regional);
  if(mode==='full'&&map.isStyleLoaded()){
    updateMapRadius(entry);
    for(const id of ['nanumi-radius-fill','nanumi-radius-outline'])if(map.getLayer(id))map.setLayoutProperty(id,'visibility',regional?'none':'visible');
  }
  if(mode==='pick'&&pickedPoint)pins.push({...pickedPoint,kind:'pick-pin',label:'지정 위치',symbol:'pin'});
  if(mode==='editor'&&Number.isFinite(formDraft?.x)&&Number.isFinite(formDraft?.y))pins.push({...formDraft,kind:'pick-pin',label:'만날 장소',symbol:'pin'});
  if(mode==='detail'){
    const item=posts.find(post=>post.id===Number(entry.node.dataset.post));
    if(item)pins.push({...item,kind:'pick-pin',label:item.place,symbol:'pin'});
  }
  if(focused)pins.push({lngLat:pinCoordinates(focused,venue),kind:status(focused),posts:[focused],symbol:'gift'});
  const fitAllPosts=mode==='full'?mapPosts(mode):null;
  const fitAllGather=fitAllPosts?(mapAllConcerts||map.getZoom()<mapFitAllZoom(entry,fitAllPosts)):false;
  const viewportRegroup=!winterDynamic&&mode==='full'&&!regional&&(venueRegroup||(fitAllPosts?fitAllGather:entry.gatherViewport))&&!mapSelection.expanded.size&&!focused;
  const regroupPosts=viewportRegroup?mapPosts(mode):[];
  if(viewportRegroup&&regroupPosts.length>=3){
    pins.push(...venueAnchoredMapPins(regroupPosts,venue));
  }
  if(winterDynamic&&!focused&&activeSeason==='summer')pins.push(...summerHierarchyPins(entry));
  if(winterDynamic&&!focused&&activeSeason!=='summer'){
    entry.winterClusters??=new window.NanumiWinterClusters(map,()=>{if(liveMaps.get(mode)===entry)mapPins(entry);});
    const locations=new Map(events.map(e=>[e.id,e]));
    const available=mapPosts(mode),summerVenueGroups=activeSeason==='summer',regionalWinter=!summerVenueGroups&&(regionRegroup||map.getZoom()<11)&&!entry.winterVenueScope;
    const regions=new Map(cityMapGroups(available).flatMap(group=>group.posts.map(post=>[post.id,group.cityName])));
    const clustered=entry.winterClusters.pins(available,post=>pinCoordinates(post,venue),status,mapSelection.expanded,post=>{
      if(regionalWinter)return 'region:'+regions.get(post.id);
      const origin=locations.get(post.mapVenue||post.concertEvent||post.event)||venue;
      return (summerVenueGroups?String(origin.venue||'').trim()+'|':'')+origin.lng+'|'+origin.lat;
    // Keep venue baskets until explicitly clicked, even when the camera zooms in.
    // The cluster adapter unfolds only the selected IDs and retains other baskets.
    },true);
    if(clustered===null)return;
    if(!regionalWinter)for(const pin of clustered){
      if(pin.posts.length<2)continue;
      const origin=locations.get(pin.posts[0].mapVenue||pin.posts[0].concertEvent||pin.posts[0].event)||venue;
      pin.lngLat=[origin.lng,origin.lat];
    }
    pins.push(...clustered);
  }
  if(nativeWinter&&!focused&&!(viewportRegroup&&regroupPosts.length>=3)){
    entry.winterClusters??=new window.NanumiWinterClusters(map,()=>{if(liveMaps.get(mode)===entry)mapPins(entry);});
    const clustered=fitAllPosts
      ?fitAllPosts.map(post=>({lngLat:pinCoordinates(post,venue),kind:status(post),posts:[post],symbol:'gift'}))
      :entry.winterClusters.pins(mapPosts(mode),post=>pinCoordinates(post,venue),status,mapSelection.expanded);
    if(clustered===null)return;
    pins.push(...clustered);
  }
  if(regional)pins.push(...regionalMapPins(entry));
  if(!winterDynamic&&!focused&&!nativeWinter&&!regional&&!(viewportRegroup&&regroupPosts.length>=3)&&(mode==='full'||mode==='preview')){
    const available=mapPosts(mode);
    const expanded=mode==='full'?mapSelection.expanded:new Set();
    let groups;
    if(mode==='full'&&entry.gatherViewport&&!mapSelection.expanded.size){
      const bounds=map.getBounds();
      const visible=available.filter(post=>bounds.contains(pinCoordinates(post,venue)));
      groups=cityMapGroups(visible);
    }else if(mode==='full')groups=available.map(post=>({posts:[post]}));
    else groups=window.NanumiMapInteraction.groups(available,post=>{
      const point=map.project(pinCoordinates(post,venue));return [point.x,point.y];
    },(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),expanded,28);
    for(const group of groups){
      const post=group.posts[0];
      const gathering=mode==='full'&&entry.gatherViewport&&!mapSelection.expanded.size&&group.posts.length>1;
      const x=gathering?group.posts.reduce((sum,p)=>sum+p.x,0)/group.posts.length:post.x;
      const y=gathering?group.posts.reduce((sum,p)=>sum+p.y,0)/group.posts.length:post.y;
      pins.push({x,y,...(group.posts.length===1?{lngLat:pinCoordinates(post,venue)}:{}),kind:group.posts.length>1?'multiple':status(post),posts:group.posts,symbol:'gift'});
    }
  }
  for(const pin of pins)if(Number.isInteger(pin.regionIndex))pin.wreathSize=44;
  // Individual markers stay exactly at their registered coordinates.
  const offsets=new Map();
  const basketOffsets=new Map(); // Keep grouped markers at their geographical anchor.
  const signature=JSON.stringify([activeSeason,mapSelection.activeId,mapSelection.pulse,[...offsets],[...basketOffsets],pins.map(pin=>[pin.displayLngLat||pin.lngLat||pin.x,pin.y,pin.kind,pin.wreathSize,pin.posts?.map(post=>[post.id,post.name,post.remaining,post.version])])]);
  // Visibility changes with the camera even when post data remains unchanged.
  entry.signature=signature;
  // Reuse unchanged markers instead of removing every DOM/SVG on each selection or move.
  const previous=new Map((entry.markers||[]).map(marker=>[marker.nanumiKey,marker]));
  const size=entry.node.getBoundingClientRect(),margin=80;
  const visiblePins=mode==='full'?pins.filter(pin=>{
    if(pin.posts?.length===1&&pin.posts[0].id===mapSelection.activeId)return true;
    const point=map.project(pin.lngLat||pinCoordinates(pin,venue));
    return point.x>=-margin&&point.y>=-margin&&point.x<=size.width+margin&&point.y<=size.height+margin;
  }):pins;
  if(mode==='full')updateVisibleMapCount(entry,visiblePins);
  entry.markers=visiblePins.map((pin,pinIndex)=>{
    const key=JSON.stringify([activeSeason,pin.lngLat||pinCoordinates(pin,venue),pin.kind,pin.wreathSize,pin.regionIndex,pin.label,pin.venueAnchored,pin.winterRegion,pin.posts?.map(post=>[post.id,post.name,post.remaining,post.version])]);
    const old=previous.get(key);
    if(old){
      previous.delete(key);
      const badge=old.getElement().querySelector('.giveaway-pin');
      const active=pin.posts?.length===1&&pin.posts[0].id===mapSelection.activeId;
      if(badge){badge.classList.toggle('selected',active);badge.setAttribute('aria-pressed',String(active));badge.classList.toggle('map-pulse',Boolean(active&&entry.lastPulse!==mapSelection.pulse));}
      old.getElement().style.zIndex=active?'10':pin.posts?.length>1?'5':pin.kind==='live'?'4':pin.kind==='upcoming'?'3':pin.kind==='away'?'2':'1';
      return old;
    }
    const wrapper=document.createElement('div');
    wrapper.className='venue-map-pin';
    if(pin.venueAnchored)wrapper.dataset.venueAnchored='true';
    const label=pin.label||(pin.posts.length===1?pin.posts[0].name:pin.posts.length+'건의 나눔');
    const badge=document.createElement(pin.posts?'button':'span');
    badge.className='marker '+pin.kind+(pin.posts?' giveaway-pin':'')+(pin.posts?.length>1||Number.isInteger(pin.regionIndex)?' cluster':'');
    badge.title=label;
    badge.setAttribute('aria-label',label);
    const active=pin.posts?.length===1&&pin.posts[0].id===mapSelection.activeId;
    if(pin.posts){
      badge.type='button';
      badge.classList.toggle('selected',active);
      badge.setAttribute('aria-pressed',String(active));
      badge.dataset.mapPost=pin.posts.length===1?pin.posts[0].id:'';
      badge.dataset.mapIds=pin.posts.map(post=>post.id).join(',');
      if(active&&entry.lastPulse!==mapSelection.pulse)badge.classList.add('map-pulse');
      badge.dataset.action=pin.summerRegion?'summer-region:'+pin.posts.map(post=>post.id).join(','):pin.winterRegion?'winter-region:'+pin.posts.map(post=>post.id).join(','):Number.isInteger(pin.regionIndex)?'region-cluster:'+pin.regionIndex:mode==='preview'?'locate:'+pin.posts[0].id:(pin.posts.length>1?'cluster:':'marker:')+pin.posts.map(post=>post.id).join(',');
    }
    badge.innerHTML=pin.posts
      ?'<span class="map-pin-visual" aria-hidden="true">'+seasonalMapSymbol()+'</span>'
      :icon(pin.symbol);
    if(Number.isInteger(pin.regionIndex)){
      badge.classList.add('regional-pin');
      const number=document.createElement('strong');number.textContent=pin.posts.length;
      const size=pin.wreathSize||56;
      badge.style.width=badge.style.minWidth=size+'px';
      badge.style.height=badge.style.minHeight=Math.round(size*82/76)+'px';
      badge.style.paddingBottom=Math.max(2,Math.round(size/14))+'px';
      const digits=String(pin.posts.length).length;
      number.style.fontSize=Math.max(9,Math.floor(size*(digits>=4?.25:.36)))+'px';
      badge.replaceChildren(number);

    }
    if(!regional&&pin.posts?.length>1){
      const count=document.createElement('span');
      count.className='pin-count';
      count.setAttribute('aria-hidden','true');
      count.textContent=pin.posts.length;
      badge.append(count);
    }
    if(activeSeason==='spring'&&(pin.posts?.length>1||Number.isInteger(pin.regionIndex))){
      badge.classList.add('spring-blossom-cluster');
      const count=document.createElement('strong');count.className='blossom-cluster-count';count.textContent=pin.posts.length;
      count.setAttribute('aria-hidden','true');
      count.style.fontSize=String(pin.posts.length>=1000?15:pin.posts.length>=100?17:19)+'px';
      badge.replaceChildren(count);
      badge.style.width=badge.style.minWidth='48px';badge.style.height=badge.style.minHeight='48px';badge.style.paddingBottom='0';
    }
    if(activeSeason==='summer'&&pin.posts?.length>1){
      badge.classList.add('summer-sea-cluster');
      const count=document.createElement('strong');count.className='sea-cluster-count';count.textContent=pin.posts.length;count.setAttribute('aria-hidden','true');
      count.style.fontSize=String(pin.posts.length>=1000?15:pin.posts.length>=100?17:19)+'px';
      badge.replaceChildren(count);badge.style.width=badge.style.minWidth='48px';badge.style.height=badge.style.minHeight='48px';badge.style.paddingBottom='0';
    }
    if(activeSeason==='autumn'&&pin.posts?.length>1){
      badge.classList.add('autumn-acorn-cluster');
      const count=document.createElement('strong');count.textContent=pin.posts.length;count.setAttribute('aria-hidden','true');badge.replaceChildren(count);
    }
    if(activeSeason==='winter'&&pin.posts?.length>1){
      badge.classList.add('winter-wreath');
      const number=document.createElement('strong');
      number.textContent=pin.posts.length;
      number.setAttribute('aria-hidden','true');
      badge.replaceChildren(number);
    }
    if(pin.posts?.length>1){
      badge.classList.remove('spring-blossom-cluster','summer-sea-cluster','autumn-acorn-cluster','winter-wreath');
      badge.classList.add('unified-map-cluster');
      badge.innerHTML='<span class="map-pin-visual" aria-hidden="true">'+seasonalMapSymbol()+'</span><strong class="unified-cluster-count" aria-hidden="true">'+pin.posts.length+'</strong>';
    }

    wrapper.append(badge);
    const offset=basketOffsets.get(pinIndex)||(pin.posts?.length===1?offsets.get(pin.posts[0].id):null);
    if(offset){
      badge.style.left=offset[0]+'px';badge.style.top=offset[1]+'px';
    }

    wrapper.style.zIndex=active?'10':pin.posts?.length>1?'5':pin.kind==='live'?'4':pin.kind==='upcoming'?'3':pin.kind==='away'?'2':'1';
    const draggable=mode==='pick'&&pin.kind==='pick-pin';
    const marker=new (entry.lib||window.maplibregl).Marker({element:wrapper,draggable}).setLngLat(pin.lngLat||pinCoordinates(pin,venue)).addTo(map);
    marker.nanumiKey=key;
    revealWinterGroupMarker(entry,marker,pin);
    if(draggable){
      wrapper.classList.add('draggable-location-pin');
      wrapper.setAttribute('aria-label','선택한 장소 마커. 끌어서 위치를 수정할 수 있어요.');
      marker.on('dragstart',()=>{entry.draggingLocation=true;});
      marker.on('dragend',()=>{
        const point=marker.getLngLat();
        const selectedPoint={x:Math.round(500+(point.lng-venue.lng)*longitudeMeters(venue)),y:Math.round(450-(point.lat-venue.lat)*111320)};
        if(mode==='editor'){
          Object.assign(formDraft,selectedPoint);
          const error=app.querySelector('#post-error-location');
          showEditorLocationConfirmation();
          if(error)error.textContent='';
        }else pickedPoint=selectedPoint;
        entry.draggingLocation=false;
        const confirm=modal.querySelector('[data-action="confirm-pick"]');if(confirm)confirm.disabled=false;
        const hint=modal.querySelector('.pick-help');if(hint)hint.textContent='마커를 끌어 수정했어요. 이 위치로 지정해 주세요.';
      });
    }
    return marker;
  });
  previous.forEach(marker=>marker.remove());
  // Render each marker directly at its own coordinate; no position tween.
  updateMapMarkerScale(entry);
  entry.lastPulse=mapSelection.pulse;
  entry.lastSpread=mapSelection.spreadPulse;
}
function updateMapRadius(entry){
  const {map}=entry;
  for(const id of ['nanumi-radius-outline','nanumi-radius-fill'])if(map.getLayer(id))map.removeLayer(id);
  if(map.getSource('nanumi-search-radius'))map.removeSource('nanumi-search-radius');
}
function applyMapFonts(style){
  for(const layer of style.layers||[]){
    if(!layer.layout?.['text-field'])continue;
    const bold=/bold|semibold|medium/i.test(JSON.stringify(layer.layout['text-font']||''));
    layer.layout['text-font']=[bold?'SUIT Bold':'SUIT Regular'];
  }
  return style;
}
function applySpringMapColors(style){
  if(activeSeason!=='spring')return style;
  for(const layer of style.layers||[]){
    const id=layer.id.toLowerCase(),source=layer['source-layer']||'',kind=id+' '+source;
    const paint=layer.paint||(layer.paint={});
    if(layer.type==='background')paint['background-color']='#F7F5F1';
    if(layer.type==='raster')paint['raster-opacity']=0;
    if(layer.type==='fill'){
      if(/water|lake|ocean/.test(kind))paint['fill-color']='#CCE2ED';
      else if(/park|grass|wood|forest|garden|pitch|cemetery/.test(kind)){
        paint['fill-color']='#E5EDDF';paint['fill-opacity']=1;
      }else if(/building/.test(kind))paint['fill-color']='#EDE8E2';
      else paint['fill-color']='#F7F5F1';
      if('fill-outline-color' in paint)paint['fill-outline-color']='#D8D3CD';
    }
    if(layer.type==='line'){
      if(/transportation|road|path|bridge|tunnel/.test(kind))paint['line-color']=/casing/.test(id)?'#D8D3CD':'#FFFCFA';
      else if(/water/.test(kind))paint['line-color']='#B8D5E3';
      else if(/park|land|boundary/.test(kind))paint['line-color']='#D2D8CC';
    }
    if(layer.type==='symbol'&&layer.layout?.['text-field']){
      paint['text-color']='#66565D';paint['text-halo-color']='#FFFCFA';paint['text-halo-width']=1.5;paint['text-halo-blur']=.3;
    }
  }
  return style;
}
function styleVenueMap(_previousStyle,style) {
  delete style.glyphs;
  for(const layer of style.layers){
    layer.paint=layer.paint||{};
    const id=layer.id.toLowerCase();
    if(layer.type==='background')layer.paint['background-color']='#DEE7EE';
    if(layer.type==='fill'&&/land|park|grass|wood|residential|industrial|pitch|sand/.test(id+' '+(layer['source-layer']||'')))layer.paint['fill-color']='#DEE7EE';
    if(layer.type==='fill'&&/water|lake/.test(id+' '+(layer['source-layer']||'')))layer.paint['fill-color']='#B1CCDF';
    if(layer.type==='line'&&/road|path|bridge|tunnel/.test(id))layer.paint['line-color']=/casing/.test(id)?'#C8D6E0':'#FBFBF9';
    if(layer.type==='symbol'&&layer.layout?.['text-field']&&/poi|entrance|gate|venue/.test(id)){
      layer.paint['text-color']='#01422B';layer.paint['text-halo-color']='#FBFBF9';layer.paint['text-halo-width']=1.4;
    }
    if(layer.source!=='openmaptiles')continue;
    const text=layer.layout?.['text-field'];
    if(text&&JSON.stringify(text).includes('"name"')){
      layer.layout['text-field']=['coalesce',['get','name:ko'],['get','name_ko'],text];
    }
    if(layer.id==='building'){
      delete layer.maxzoom;
      layer.paint['fill-color']='#ECF0ED';
      layer.paint['fill-outline-color']='#9CADB8';
    }else if(layer.id==='building-3d'){
      layer.layout={...layer.layout,visibility:'none'};
    }else if(layer.id==='road_path_pedestrian'||layer.id==='bridge_path_pedestrian'){
      layer.paint['line-color']='#FBFBF9';
      layer.paint['line-width']=['interpolate',['linear'],['zoom'],14,1,18,2,22,4];
    }
  }
  if(style.layers.some(layer=>layer.id==='nanumi-facility-labels'))return applyMapFonts(applySpringMapColors(style));
  // All map surfaces share readable, zoom-independent facility labels.
  const facilityTypes=['toilets','toilet','cafe'];
  const facilityMatch=['any',['in',['get','class'],['literal',facilityTypes]],['in',['get','subclass'],['literal',facilityTypes]]];
  const poiTemplate=style.layers.find(layer=>layer.id==='poi_r1');
  for(const layer of style.layers){
    if(layer['source-layer']!=='poi'||layer.type!=='symbol')continue;
    layer.layout={...layer.layout,visibility:'visible','text-size':13,'text-padding':3};
    if(/^poi_r/.test(layer.id)){
      layer.minzoom=Math.min(layer.minzoom||17,layer.id==='poi_r20'?16:15);
      layer.filter=['all',layer.filter||true,['!',facilityMatch]];
    }
  }
  if(poiTemplate){
    const facility=JSON.parse(JSON.stringify(poiTemplate));
    facility.id='nanumi-facility-labels';facility.minzoom=15;delete facility.maxzoom;
    facility.filter=facilityMatch;
    facility.layout={...facility.layout,'text-font':['Noto Sans Regular'],'text-size':13,'text-padding':3,
      'text-field':['coalesce',['get','name:ko'],['get','name_ko'],['get','name'],['case',['any',['==',['get','class'],'cafe'],['==',['get','subclass'],'cafe']],'카페','화장실']]};
    style.layers.push(facility);
  }
  if(style.layers.some(layer=>layer.source==='openmaptiles'&&layer['source-layer']==='building')){
    style.layers.push({id:'nanumi-building-names',type:'symbol',source:'openmaptiles','source-layer':'building',minzoom:17,
      filter:['any',['has','name:ko'],['has','name_ko'],['has','name']],
      layout:{'text-field':['coalesce',['get','name:ko'],['get','name_ko'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':13,'text-max-width':8,'text-padding':4},
      paint:{'text-color':'#01422B','text-halo-color':'#FBFBF9','text-halo-width':1.5}});
  }
  return applyMapFonts(applySpringMapColors(style));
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
    paint:{'fill-color':'#DEE7EE','fill-opacity':0.7}});
  map.addLayer({id:source+'-lines',source,type:'line',minzoom,
    paint:{'line-color':'#7497B6','line-opacity':0.65,'line-width':1.15}});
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
let mapFontsReady=false,mapFontsLoading=null;
function drawMaps() {
  if(!mapFontsReady&&document.fonts){
    if(!mapFontsLoading)mapFontsLoading=Promise.all([document.fonts.load('14px "SUIT Regular"'),document.fonts.load('700 14px "SUIT Bold"')]).finally(()=>{mapFontsReady=true;drawMaps();});
    return;
  }
  document.querySelectorAll('[data-map]').forEach(node=>{
    if(!node.clientWidth||!node.clientHeight)return;
    const mode=node.dataset.map;
    const venue=mode==='detail'?(events.find(item=>item.id===post()?.event)||events.find(item=>item.id===node.dataset.venue)):events.find(item=>item.id===node.dataset.venue);
    const error=node.querySelector('.venue-map-error');
    let entry=liveMaps.get(mode);
    if(entry?.node!==node){
      removeMap(mode);
      const picking=mode==='pick'||mode==='editor';
      // Use the same working map renderer and style as the map tab.
      const useMapbox=false;
      const lib=useMapbox?window.mapboxgl:window.maplibregl;
      if(!lib?.Map){error.hidden=false;node.querySelector('.editor-map-loading')?.setAttribute('hidden','');return;}
      const camera=mode==='full'&&mapCamera?.venue===venue.id?mapCamera:null;
      try {
        const map=new lib.Map({container:node.querySelector('.venue-map-surface'),
          ...(useMapbox?{style:window.nanumiMapboxConfig.style,accessToken:window.nanumiMapboxConfig.accessToken,attributionControl:false}:{style:activeSeason==='spring'?'./assets/maps/map-spring-style.json?v=20261129-natural-spring':venueMapStyle,transformStyle:styleVenueMap,attributionControl:false}),
          localIdeographFontFamily:false,
          center:mode==='detail'?pinCoordinates(post(),venue):mode==='pick'&&pickedPoint?pinCoordinates(pickedPoint,venue):mode==='editor'&&Number.isFinite(formDraft?.x)?pinCoordinates(formDraft,venue):camera?.center||(mode==='full'?pinCoordinates({x:425,y:390},venue):venueCenter(venue)),
          zoom:picking?17:mode==='detail'?16:camera?.zoom||(mode==='full'&&mapAllConcerts?10.8:initialMapZoom),interactive:mode!=='detail',
          minZoom:picking?2:4,maxZoom:22,dragRotate:false,pitchWithRotate:false,touchPitch:false});
        map.touchZoomRotate.disableRotation();
        // The inline editor map must not capture the page's scroll gesture.
        if(mode==='editor'){
          map.dragPan.disable();map.scrollZoom.disable();map.touchZoomRotate.disable();
          map.doubleClickZoom.disable();map.boxZoom.disable();map.keyboard.disable();
        }
        entry={node,mode,venue,map,lib,markers:[],lastPulse:mapSelection.pulse,gatherViewport:mode==='full'&&mapStartGrouped};
        if(mode==='full')mapStartGrouped=false;
        liveMaps.set(mode,entry);
        let ready=false;
        const fallback=()=>{
          if(ready||!node.isConnected||liveMaps.get(mode)!==entry)return;
          if(useMapbox&&window.maplibregl?.Map){node.dataset.engine='fallback';removeMap(mode);drawMaps();}
          else{error.hidden=false;node.querySelector('.editor-map-loading')?.setAttribute('hidden','');}
        };
        const loadTimeout=picking?setTimeout(fallback,10000):null;
        map.on('remove',()=>{if(loadTimeout)clearTimeout(loadTimeout);});
        map.on('load',()=>{
          ready=true;
          map.resize();
          if(loadTimeout)clearTimeout(loadTimeout);
          error.hidden=true;
          node.querySelector('.editor-map-loading')?.setAttribute('hidden','');
          if(picking&&window.NanumiEditorLocation)entry.location=window.NanumiEditorLocation.attach({map,lib,node,hasSelection:()=>mode==='editor'?Number.isFinite(formDraft?.x):!!pickedPoint,consented:read('location-permission','')==='allowed'});
          if(mode==='pick'&&modal.querySelector('.pick-help'))modal.querySelector('.pick-help').textContent='지도를 움직이거나 눌러 만날 장소를 선택해 주세요.';
          if(picking){for(const layer of map.getStyle().layers||[]){const text=layer.layout?.['text-field'];if(text&&JSON.stringify(text).includes('name')){const fallback=typeof text==='string'&&/^\{[^}]+\}$/.test(text)?['get',text.slice(1,-1)]:text;map.setLayoutProperty(layer.id,'text-field',['coalesce',['get','name_ko'],['get','name:ko'],fallback]);}}}
          addDomeDiagram(entry);
          if(mode==='full')mapPins(entry);
        });
        map.on('error',event=>{
          console.warn('지도 연결 오류:',String(event.error?.message||'').replace(/access_token=[^&\s]+/g,'access_token=[public]'));
          if(!ready)fallback();
        });
        if(mode==='full'){
          const showOtherMarkers=()=>{if(entry.focusedPostId!=null){entry.focusedPostId=null;mapPins(entry);}};
          map.on('dragstart',showOtherMarkers);
          map.on('movestart',event=>{if(event.originalEvent)showOtherMarkers();});
          node.addEventListener('wheel',showOtherMarkers,{passive:true});
          // Counts are refreshed by mapPins on moveend, rather than scanning every animation frame.
          map.on('zoomstart',cameraEvent=>{entry.lastGatherZoom=map.getZoom();entry.userZoomGesture=Boolean(cameraEvent?.originalEvent);});
          map.on('zoom',cameraEvent=>{
            updateMapMarkerScale(entry);
            if(entry.groupCameraMoving)return;
            const zoom=map.getZoom(),wasGathered=entry.gatherViewport;
            if(!entry.userZoomGesture&&!cameraEvent?.originalEvent){entry.lastGatherZoom=zoom;return;}
            if(entry.lastGatherZoom!==undefined){
              if(zoom<entry.lastGatherZoom-1e-6)maybeRegroupMap(entry,zoom);
              else if(zoom>entry.lastGatherZoom+1e-6)entry.gatherViewport=false;
            }
            entry.lastGatherZoom=zoom;
            if(wasGathered!==entry.gatherViewport||entry.clusterZoom===undefined||Math.abs(zoom-entry.clusterZoom)>=.4){entry.clusterZoom=zoom;mapPins(entry);}
          });
        }
        map.on('moveend',()=>{
          if(entry.groupCameraMoving){clearTimeout(entry.groupCameraTimer);entry.groupCameraMoving=false;entry.lastGatherZoom=map.getZoom();entry.regroupAfterZoom=map.getZoom()-1.5;}
          if(mode==='full'&&liveMaps.get(mode)===entry)mapCamera={venue:venue.id,center:map.getCenter(),zoom:map.getZoom()};
          if(!entry.draggingLocation)mapPins(entry);
          saveCurrentView();
        });
        if(mode==='full')map.on('click',event=>{
          const target=event.originalEvent?.target;
          if(target?.closest?.('.venue-map-pin,.giveaway-pin,.map-dock,.map-group-navigation,.map-card-close,.controls,.maplibregl-ctrl'))return;
          hideMapGiveaways();saveCurrentView();
        });
        if(picking){
          const choose=lngLat=>{
            if(mode==='editor'){
              Object.assign(formDraft,{x:Math.round(500+(lngLat.lng-venue.lng)*longitudeMeters(venue)),y:Math.round(450-(lngLat.lat-venue.lat)*111320)});
              const hint=app.querySelector('#post-error-location');
              if(hint)hint.textContent='';
              showEditorLocationConfirmation();
              mapPins(entry);return;
            }
            pickedPoint={x:Math.round(500+(lngLat.lng-venue.lng)*longitudeMeters(venue)),y:Math.round(450-(lngLat.lat-venue.lat)*111320)};
            mapPins(entry);modal.querySelector('[data-action="confirm-pick"]').disabled=false;
            modal.querySelector('.pick-help').textContent='마커를 끌어서 수정하거나 이 위치로 지정해 주세요.';
          };
          map.on('click',({lngLat})=>choose(lngLat));
        }
      } catch {
        if(useMapbox&&window.maplibregl?.Map){node.dataset.engine='fallback';removeMap(mode);drawMaps();}
        else{error.hidden=false;node.querySelector('.editor-map-loading')?.setAttribute('hidden','');}
        return;
      }
    }
    entry.map.resize();
    mapPins(entry);
  });
}
function hideMapGiveaways(){
  mapCardRequested=false;
  const focusedEntry=liveMaps.get('full');if(focusedEntry){focusedEntry.map.stop();focusedEntry.focusedPostId=null;}
  if(screen!=='map'||!selected.length)return;
  selected=[];
  mapSelection.clear();
  app.querySelector('.map-dock')?.remove();
  app.querySelector('.map-card-close')?.remove();
  app.querySelectorAll('.map-group-navigation').forEach(el=>el.remove());
  const count=app.querySelector('.map-count');
  if(count)count.textContent='현재 화면 나눔 확인 중…';
  const entry=liveMaps.get('full');
  if(entry)mapPins(entry);
}
function maybeRegroupMap(entry,zoom){
  if(activeSeason==='summer'){
    if(entry.groupCameraMoving)return false;
    if(!mapSelection.expanded.size)return false;
    if(zoom>(entry.regroupAfterZoom??-Infinity))return false;
    const members=mapPosts('full').filter(p=>mapSelection.expanded.has(p.id));
    const points=members.map(p=>entry.map.project(pinCoordinates(p,entry.venue)));
    const close=points.filter((p,i)=>points.some((q,j)=>i!==j&&Math.hypot(p.x-q.x,p.y-q.y)<44)).length;
    if(zoom>12&&close<Math.max(2,points.length*.25))return false;
    mapSelection.collapse();entry.groupOpenedByUser=false;entry.regroupAfterZoom=null;return true;
  }
  if(entry.groupCameraMoving)return false;
  if(entry.regroupAfterZoom!=null&&zoom>entry.regroupAfterZoom)return false;
  prepareMapRegroup(entry);mapSelection.collapse();entry.regroupAfterZoom=null;
  return true;
}
function prepareMapRegroup(entry){
  entry.winterVenueScope=false;if(entry.winterClusters){entry.winterClusters.regionMembers=null;entry.winterClusters.regionSnapshot=[];}
  if(mapSelection.expanded.size||entry.groupOpenedByUser){
    entry.regroupStage='venue';
    entry.regionRegroupZoom=Math.min(13.5,(entry.venueOverviewZoom??14)-.75);
  }
  entry.gatherViewport=true;entry.groupOpenedByUser=false;entry.venueGroupIds=null;
}
function revealWinterGroupMarker(entry,marker,pin){
  if(pin.posts?.length!==1||!entry.markerReveal)return;
  const reveal=entry.markerReveal,id=pin.posts[0].id,index=reveal.order.get(id);
  if(index===undefined||reveal.shown.has(id)||!mapSelection.expanded.has(id))return;
  reveal.shown.add(id);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const node=marker.getElement(),delay=Math.max(0,reveal.start+index*reveal.step-performance.now());
  node.style.pointerEvents='none';
  const animation=node.animate([{opacity:0},{opacity:1}],{delay,duration:180,easing:'ease-out',fill:'both'});
  animation.onfinish=()=>{node.style.pointerEvents='';animation.cancel();};
}
function expandMapGroup(ids){
  mapCardRequested=false;
  const focusedEntry=liveMaps.get('full');if(focusedEntry)focusedEntry.focusedPostId=null;
  const visible=new Set(mapPosts('full').map(post=>post.id));
  const members=[...new Set(ids)].filter(id=>visible.has(id));
  if(!members.length)return;
  const entry=liveMaps.get('full');
  if(entry){entry.venueOverviewZoom=entry.map.getZoom();entry.regroupStage=null;entry.groupOpenedByUser=true;entry.gatherViewport=false;entry.venueGroupIds=null;}
  if(entry)entry.markerReveal={order:new Map(members.map((id,index)=>[id,index])),shown:new Set(),start:performance.now()+350,step:Math.min(45,1200/Math.max(1,members.length-1))};
  mapSelection.expand(members);
  mapSelection.activeId=null;
  selected=[];
  app.querySelectorAll('.map-dock,.map-card-close,.map-group-navigation').forEach(node=>node.remove());
  if(entry)mapPins(entry);
  focusExpandedGroup(members,21,{individuals:true});
  saveCurrentView();
}
function selectMapPost(id,{expand=null}={}){
  const visible=new Set(mapPosts('full').map(p=>p.id));
  if(!visible.has(id))return;
  mapCardRequested=!expand;
  const focusEntry=liveMaps.get('full');
  if(focusEntry)focusEntry.focusedPostId=null;
  selected=(expand?mapSelection.expand(expand.filter(value=>visible.has(value))):mapSelection.choose(id)).filter(value=>visible.has(value));
  render();
  pulseMapClover();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    app.querySelector('.map-dock')?.animate?.([
      {opacity:0,transform:'translateY(16px)'},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:280,easing:'cubic-bezier(.2,.7,.3,1)',iterations:1});
  }

  if(!expand)requestAnimationFrame(()=>{
    const entry=liveMaps.get('full'),post=posts.find(p=>p.id===id);
    if(!entry||!post||mapSelection.activeId!==id)return;
    const dock=app.querySelector('.map-dock');
    const bottom=Math.min((dock?.getBoundingClientRect().height||210)+24,entry.node.clientHeight*.6);
    // Move the camera, never the registered marker coordinate.
    entry.map.easeTo({center:pinCoordinates(post,entry.venue),zoom:Math.max(17,entry.map.getZoom()),padding:{top:24,bottom,left:24,right:24},duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:320});
  });
}
function pulseMapClover(){
  pulseMapClover.motion?.cancel();
  pulseMapClover.motion=null;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const clover=app.querySelector('.map-clover-button.is-active>svg');
  if(!clover?.animate)return;
  pulseMapClover.motion=clover.animate([
    {transform:'translateY(0) scale(1)'},
    {transform:'translateY(-2px) scale(1.12)',offset:.45},
    {transform:'translateY(0) scale(1)'}
  ],{duration:190,easing:'ease-out',iterations:1});
}
function updateMapCardNavigation(){
  app.querySelectorAll('[data-map-clover]').forEach(button=>{
    const active=Number(button.dataset.mapClover)===mapSelection.activeId;
    button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));
  });
}
function focusExpandedGroup(ids,maxZoom=21,{venueGroups=false,individuals=false}={}){
  const entry=liveMaps.get('full');if(!entry?.map.fitBounds)return;
  const members=new Set(ids);
  const points=mapPosts('full').filter(p=>members.has(p.id)).map(p=>{
    if(!venueGroups)return pinCoordinates(p,entry.venue);
    const origin=events.find(e=>e.id===(p.mapVenue||p.concertEvent||p.event))||entry.venue;
    return [origin.lng,origin.lat];
  }).filter(p=>p.every(Number.isFinite));
  if(!points.length)return;
  const lngs=points.map(p=>p[0]),lats=points.map(p=>p[1]);
  entry.map.stop();
  entry.groupCameraMoving=true;
  clearTimeout(entry.groupCameraTimer);
  entry.groupCameraTimer=setTimeout(()=>{entry.groupCameraMoving=false;},450);
  const bounds=[[Math.min(...lngs),Math.min(...lats)],[Math.max(...lngs),Math.max(...lats)]];
  if(venueGroups||individuals){
    const camera=entry.map.cameraForBounds(bounds,{padding:44,maxZoom:Math.min(18,maxZoom)});
    if(camera)entry.map.easeTo({...camera,zoom:Math.max(entry.map.getZoom()+.75,camera.zoom),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:350});
    return;
  }
  entry.map.fitBounds(bounds,{padding:{top:44,bottom:44,left:44,right:44},maxZoom:Math.min(18,maxZoom),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:350});
}
function setZoom(target,delta){
  if(['spring','summer','autumn','winter'].includes(activeSeason)){
    target.classList.remove('drop-pressed');void target.offsetWidth;target.classList.add('drop-pressed');
    clearTimeout(target.dropPressTimer);target.dropPressTimer=setTimeout(()=>target.classList.remove('drop-pressed'),150);
  }
  const mode=target.closest('[data-map]')?.dataset.map;
  const entry=liveMaps.get(mode),map=entry?.map;
  if(!map)return;
  if(mode==='full'&&delta<0){entry.map.stop();entry.groupCameraMoving=false;clearTimeout(entry.groupCameraTimer);if(maybeRegroupMap(entry,map.getZoom()+delta)){mapPins(entry);saveCurrentView();}}
  map.easeTo({zoom:map.getZoom()+delta});
}
function focusMap(point,zoom) {
  const entry=liveMaps.get('full');
  if(entry)entry.map.easeTo({center:pinCoordinates(point,entry.venue),zoom:zoom??entry.map.getZoom()});
}
function positionPostDateCalendar(){
  if(!modal.open||!modal.classList.contains('post-date-sheet'))return;
  const field=app.querySelector('.post-date-open');if(!field)return;
  const anchor=field.getBoundingClientRect(),sheet=modal.getBoundingClientRect(),canvas=app.getBoundingClientRect();
  const left=Math.max(Math.max(16,canvas.left+8),Math.min(anchor.left,Math.min(innerWidth-16,canvas.right-8)-sheet.width));
  const below=anchor.bottom+6,above=anchor.top-sheet.height-6;
  const top=below+sheet.height<=innerHeight-12?below:above>=12?above:Math.max(12,Math.min(below,innerHeight-sheet.height-12));
  modal.style.setProperty('--post-date-left',left+'px');modal.style.setProperty('--post-date-top',top+'px');
}
window.addEventListener('resize',positionPostDateCalendar);
function showModal(title,body) {
  delete modal.dataset.ownThreads;
  const scrollableBody=title==='등록 전 미리보기'||title==='내 Threads 나눔글';
  modal.classList.toggle('scrollable-dialog',scrollableBody);
  if(scrollableBody)body='<div class="dialog-scroll-body">'+body+'</div>';
  modal.classList.remove('autumn-map-concert-sheet','autumn-map-artist-dialog','summer-artist-round-dialog');
  modal.classList.toggle('email-verification-dialog',title==='이메일 인증 완료');
  modal.classList.toggle('season-theme-dialog',title==='계절 테마');
  modal.classList.toggle('post-time-sheet',title==='시작 시간 선택'||title==='종료 시간 선택');
  modal.classList.toggle('post-date-sheet',title==='나눔 날짜 선택');
  modal.classList.toggle('location-pick-dialog',title==='장소 선택');
  modal.classList.toggle('concert-choice-dialog',title==='공연 회차 선택'||title==='아티스트 선택');
  modal.classList.toggle('post-artist-dialog',title==='아티스트 선택');
  modal.classList.toggle('artist-search-dialog',title==='아티스트 찾기');
  modal.classList.toggle('map-place-sheet',title==='이 장소 나눔 전체보기');
  modal.innerHTML='<div class="row between section-heading"><h2>'+title+'</h2>'+((modal.classList.contains('post-time-sheet')||modal.classList.contains('post-date-sheet'))?'<button type="button" class="time-sheet-close" data-action="close" aria-label="닫기"><span aria-hidden="true">×</span></button>':button('닫기','close'))+'</div>'+body;
  if(title==='계절 테마'){
    const close=modal.querySelector('.section-heading [data-action="close"]');
    if(close){close.classList.add('season-theme-close');modal.append(close);}
  }
  modal.showModal();
  drawMaps();
}
function closeModal(){if(modal.open)modal.close();}
async function savePost(p,patch,source=posts) {
  let saved={...p,...patch,quantityUpdatedAt:patch.remaining!==undefined&&patch.remaining!==p.remaining?Date.now():p.quantityUpdatedAt||p.version,version:Math.max(Date.now(),p.version+1)};
  if(p.remote){
    if(!feedStore||!authUserId||isMockSocialUser())throw new Error('작성자만 수정할 수 있어요.');
    saved=fromFeed(await feedStore.save(feedRecord(saved),p));
  }
  const next=source.map(item=>item.id===p.id?saved:item);
  try{if(!localPostPreview)write('posts',next);}catch(error){if(!saved.remote)throw error;}
  posts=next;
  detailQuantityCheckedAt.set(saved.id,Date.now());
  const feedIndex=feedRows.findIndex(item=>item.id===saved.id);if(feedIndex>=0)feedRows[feedIndex]=saved;
  return saved;
}
function saveDraft(form){
  const data=new FormData(form);
  for(const name of ['event','artist','name','description','place'])formDraft[name]=String(data.get(name)||'');
  const date=data.get('date');formDraft.start=Date.parse(date+'T'+data.get('startTime'));formDraft.end=Date.parse(date+'T'+data.get('endTime'));
  formDraft.total=String(data.get('total')||'').trim()?Number(data.get('total')):NaN;
  formDraft.remaining=formDraft.id?(String(data.get('remaining')||'').trim()?Number(data.get('remaining')):NaN):formDraft.total;
  formDraft.paused=data.get('progress')==='away';formDraft.ended=data.get('progress')==='ended';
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
  interestsSaving=false;
  signupFlow=onboarding;
  interestAgency='';
  interestDraft=[...(favorites[user]||[])];
  agencyDraft=[...(favoriteAgencies[user]||[])];
  move('interests');
}
function restoreArtistPreferences(account){
  const key=account.email||'account:'+account.id;
  const metadata=account.user_metadata||{};
  if(metadata.nanumi_signup_progress?.version===1)write('signup-progress:'+key,metadata.nanumi_signup_progress);
  else localStorage.removeItem(storagePrefix+'signup-progress:'+key);
  // Only explicit account completion can bypass signup; a cached/profile row alone cannot.
  const completed=metadata.nanumi_signup_progress?.version===1&&signupProgressStage(metadata.nanumi_signup_progress)===4;
  const cached=read('profile:'+key,null);
  write('profile:'+key,{...(cached||{}),...(metadata.nanumi_profile||{}),completed});
  write('onboarded:'+key,metadata.nanumi_signup_progress?.version===1
    ?Boolean(metadata.nanumi_signup_progress.artists?.completed)
    :metadata.nanumi_profile?.completed===true);
  if(Array.isArray(metadata.nanumi_interests)){
    const savedInterests=reloadedView?.owner===key&&Array.isArray(reloadedView.homeFavoriteArtists)?reloadedView.homeFavoriteArtists:null;
    const localArtists=Array.isArray(favorites[key])?favorites[key]:null;
    favorites[key]=(localArtists||savedInterests||metadata.nanumi_interests).filter(name=>typeof name==='string');
    favoriteAgencies[key]=Array.isArray(favoriteAgencies[key])?favoriteAgencies[key]:(reloadedView?.owner===key&&Array.isArray(reloadedView.homeFavoriteAgencies)?reloadedView.homeFavoriteAgencies:(Array.isArray(metadata.nanumi_agencies)?metadata.nanumi_agencies:[]));
    write('favorites',favorites);
    write('favorite-agencies',favoriteAgencies);

  }
}
async function restoreServerProfile(account){
  // Use the same authenticated transport as sign-in, including local tab routing.
  let {data,error}=await authClient.rpc('nanumi_current_profile');
  if(error&&['PGRST202','42883'].includes(error.code)){
    const result=await authClient.from('nanumi_profiles').select('id,nickname,photo_url,role,marketing').eq('id',account.id).limit(1);
    data=result.data?.[0]||null;error=result.error;
  }
  if(error)throw error;
  if(data&&data.id!==account.id)throw new Error('프로필 계정이 일치하지 않아요. 다시 로그인해 주세요.');
  if(data)write('profile:'+(account.email||'account:'+account.id),{nickname:data.nickname,photo:data.photo_url,role:data.role,marketing:data.marketing,completed:account.user_metadata?.nanumi_signup_progress?.version===1&&signupProgressStage(account.user_metadata.nanumi_signup_progress)===4});
}
async function loadArtistCatalog(){
  const {data,error}=await authClient.from('nanumi_artists')
    .select('english_name,korean_name,aliases,photo_url,agency:nanumi_agencies(name)')
    .eq('active',true).order('sort_order');
  if(error||!data?.length)return;
  const next=data.filter(item=>item.english_name&&item.agency?.name&&isAllowedAgency(item.agency.name));
  if(!next.length)return;
  artists=next.map(item=>[item.english_name,agencyName(item.agency.name)]);
  for(const show of window.NanumiConcertSchedule?.rows||[]){if(isAllowedAgency(show.agency)&&!artists.some(([name])=>name===show.artist))artists.push([show.artist,agencyName(show.agency)]);}
  selectableAgencies.splice(0,selectableAgencies.length,...allowedAgencies);
  for(const item of next){
    artistSearchAliases.set(item.english_name,[...(artistSearchAliases.get(item.english_name)||[]),item.korean_name,...(item.aliases||[])].filter(Boolean));
    if(item.photo_url)window.artistPhotos[item.english_name]=item.photo_url;
  }
}
function loginStepTimeout(task,milliseconds,message){
  let timer;
  return Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),milliseconds);})]).finally(()=>clearTimeout(timer));
}
// Completed signup stages are account metadata; profile photos stay in the profile row.
function signupProgressStage(progress){
  const confirmedTerms=progress?.terms?.completed&&progress.terms.acceptedAt&&progress.terms.privacyAcceptedAt;
  if(!progress?.artists?.completed||(!progress.artists.submittedAt&&!confirmedTerms))return 0;
  if(!progress?.terms?.completed||!progress.terms.acceptedAt||!progress.terms.privacyAcceptedAt)return 1;
  if(!progress?.profile?.completed||!validNickname(progress.profile.nickname||''))return 2;
  if(!progress?.role?.completed||!['receiver','giver'].includes(progress.role.value))return 3;
  return 4;
}
function accountSignupProgress(){
  const saved=read('signup-progress:'+user,null);
  if(saved?.version===1)return saved;
  // Saved favorites or the legacy interests flag do not prove this signup step was submitted.
  return {version:1};
}
function nextSignupProgress(stage,value){
  const progress=accountSignupProgress(),order=['artists','terms','profile','role'],index=order.indexOf(stage);
  if(index<0||signupProgressStage(progress)<index)throw new Error('이전 단계를 먼저 완료해 주세요.');
  const next={...progress,[stage]:{...value,completed:true,...(stage==='artists'?{submittedAt:new Date().toISOString()}:{} )},version:1};
  if(stage==='terms'&&(!value.acceptedAt||!value.privacyAcceptedAt))throw new Error('필수 약관에 직접 동의해 주세요.');
  if(stage==='profile'&&!validNickname(value.nickname||''))throw new Error('닉네임을 다시 확인해 주세요.');
  if(stage==='role'&&!['receiver','giver'].includes(value.value))throw new Error('이용 역할을 선택해 주세요.');
  next.complete=signupProgressStage(next)===4;
  return next;
}
async function saveSignupProgress(stage,value,extra={}){
  const owner=user,id=authUserId,next=nextSignupProgress(stage,value);
  if(authClient&&!demoAuth&&!isMockSocialUser()){
    const result=await loginStepTimeout(authClient.auth.updateUser({data:{...extra,nanumi_signup_progress:next}}),12000,'단계 저장이 지연되고 있어요. 다시 시도해 주세요.');
    if(result.error)throw new Error('단계를 저장하지 못했어요. 다시 시도해 주세요.');
    if(user!==owner||authUserId!==id)throw new Error('로그인 계정이 변경됐어요. 다시 확인해 주세요.');
  }
  write('signup-progress:'+owner,next);
  return next;
}
function resumeSignupSetup(){
  if(memberProfile()?.completed&&signupProgressStage(accountSignupProgress())===4)return false;
  const progress=accountSignupProgress(),draft=read('signup-draft:'+user,{}),profile=memberProfile()||{};
  registration={...draft,onboarding:true,interestsChosen:true,
    terms:Boolean(progress.terms?.completed),privacy:Boolean(progress.terms?.completed),marketing:Boolean(progress.terms?.marketing),
    nickname:progress.profile?.nickname||draft.nickname||'',photo:profile.photo||draft.photo||'',
    checkedNickname:progress.profile?.completed?progress.profile.nickname:'',role:progress.role?.value||draft.role||'receiver'};
  authReturn={screen:'home',current:0};
  const stage=signupProgressStage(progress);
  if(stage===0)openInterests(false);else move(['interests','joinTerms','joinProfile','joinRole'][Math.min(stage,3)]);
  return true;
}
async function saveSignupProfile(){
  const progress=accountSignupProgress();
  if(signupProgressStage(progress)<2)throw new Error('약관 동의를 먼저 저장해 주세요.');
  const owner=user,id=authUserId;
  if(authClient&&!demoAuth&&!isMockSocialUser()){
    const {error}=await authClient.from('nanumi_profiles').upsert({id,nickname:registration.nickname,photo_url:registration.photo||'',role:registration.role||'receiver',marketing:Boolean(progress.terms.marketing),terms_accepted_at:progress.terms.acceptedAt,privacy_accepted_at:progress.terms.privacyAcceptedAt});
    if(error)throw new Error(error.code==='23505'?'이미 사용 중인 닉네임이에요.':'프로필을 저장하지 못했어요. 다시 시도해 주세요.');
  }
  if(owner!==user||id!==authUserId)throw new Error('로그인 계정이 변경됐어요.');
  await saveSignupProgress('profile',{nickname:registration.nickname});
  write('profile:'+owner,{nickname:registration.nickname,photo:registration.photo||'',role:registration.role||'receiver',marketing:Boolean(progress.terms.marketing),completed:false});
}
function completeLogin(email,signup=false) {
  if(logoutRequested)return;
  restoringInitialView=false;
  resetLoginHomeSelection=true;
  activeSeason=resolvedSeasonTheme();applySeasonTheme();
  user=email;
  if(demoAuth)write('user',user);
  const previewStarted=Number(sessionStorage.getItem(previewInterestsKey));
  sessionStorage.removeItem(previewInterestsKey);
  const previewInterests=localMapPreview&&previewStarted>0&&Date.now()-previewStarted<30*minute;
  if(previewInterests){authReturn={screen:'home',current:0};openInterests(false);return;}
  if(resumeSignupSetup())return;
  if(authUserId&&resumeThreadsCallback())return;
  move('home');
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
let logoutRequested=false;
let clearLocalAuthSession=()=>{};
let authLogoutTask=Promise.resolve();
const previewFeedReady = window.NanumiLocalFeed ? initializeFeed() : Promise.resolve();
const startupHadSession=hasPersistedAuthSession();
// Start authentication after all module-level verification state is initialized.
const authReady = authConfig ? Promise.resolve().then(()=>initializeAuth()) : Promise.resolve();
function resumeThreadsCallback(){
 const clean=new URL(location.href);
 const key='nanumi-threads-return';
 let saved;try{saved=JSON.parse(sessionStorage.getItem(key)||'null');}catch{}
 const result=clean.searchParams.get('threads')||(Date.now()-saved?.connectedAt<10*minute?'connected':null);
 if(!['connected','cancelled'].includes(result))return false;
 if(result==='connected'&&!authUserId){
   try{sessionStorage.setItem(key,JSON.stringify({...saved,connectedAt:saved?.connectedAt||Date.now()}));}catch{}
   move('login');
   const status=document.querySelector('#social-login-status');
   if(status)status.textContent='Threads 연결을 완료했어요. 이 브라우저에서 나누미에 로그인하면 내 나눔글이 열려요.';
   return true;
 }
 if(clean.searchParams.has('threads')){
   clean.searchParams.delete('threads');
   history.replaceState({},'',clean.pathname+clean.search+clean.hash);
 }
 try{sessionStorage.removeItem(key);}catch{}
 if(!authUserId){move('login');return true;}
 if(saved?.owner&&saved.owner!==authUserId)return false;
 const event=events.find(e=>e.id===saved?.event);
 ownThreadsLinkEvent=event?.id||'';
 if(event){communityArtist=event.artist;communityConcert=event.id;move('communityThreads');}
 else if(saved?.target==='form'&&saved.owner===authUserId&&Date.now()-saved.started<30*minute){
   formDraft=saved.draft||null;if(formDraft)move('form');else startForm();
 }else move('home');
 if(result==='connected')void openOwnThreads(false,{autoConnect:false});
 else flash('Threads 연결을 취소했어요. 작성하던 내용은 유지돼요.');
 return true;
}
// A directly opened mockup can browse bundled data without waiting for network authentication.
const startupReady = location.protocol==='file:' ? previewFeedReady : authReady;
async function linkAccountProvider(provider,control){
 if(!['kakao','google'].includes(provider)||control.disabled)return;
 control.disabled=true;
 try{
  await authReady;
  if(!authClient||demoAuth||isMockSocialUser())throw new Error('실제 계정으로 로그인한 뒤 연결해 주세요.');
  const {data:sessionData,error:sessionError}=await authClient.auth.getSession();
  if(sessionError||!sessionData.session)throw new Error('로그인이 만료되었어요. 다시 로그인해 주세요.');
  const redirect=new URL(location.origin+location.pathname);redirect.searchParams.set('account-link-return','1');
  const {data,error}=await authClient.auth.linkIdentity({provider,options:{redirectTo:redirect.href,skipBrowserRedirect:true}});
  if(error)throw error;
  if(!data?.url)throw new Error('연결 페이지를 열지 못했어요. 다시 시도해 주세요.');
  location.assign(data.url);
 }catch(error){
  const code=String(error?.code||'');
  const message=code==='manual_linking_disabled'?'계정 연결 설정이 꺼져 있어요. 관리자에게 문의해 주세요.':code==='identity_already_exists'?'이미 다른 계정에 연결된 계정이에요.':code==='provider_disabled'?'이 로그인 서비스의 연결 설정을 확인해 주세요.':error?.message?.includes('실제 계정')?error.message:'계정 연결을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.';
  flash(message);control.disabled=false;
 }
}
function restoreSocialLoginButtons(){
  if(screen!=='login')return;
  app.querySelectorAll('[data-action^="social-login:"]').forEach(button=>{
    button.disabled=false;button.removeAttribute('aria-busy');
  });
  const message=app.querySelector('#social-login-status');if(message&&!message.dataset.authError)message.textContent='';
}
window.addEventListener('pageshow',restoreSocialLoginButtons);
window.addEventListener('focus',restoreSocialLoginButtons);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)restoreSocialLoginButtons();});
function showKakaoLoginFailure(){
  showModal('카카오 로그인','<p>카카오 로그인 연결이 아직 준비되지 않아 요청을 완료할 수 없어요.</p><div style="display:flex;justify-content:flex-end;margin-top:20px"><button type="button" class="btn primary" style="width:auto;min-width:76px" data-action="social-error-login">확인</button></div>');
}
async function startSocialLogin(id,loginButton) {
  logoutRequested=false;socialLoginError='';
  const provider=socialProviders.find(item=>item.id===id);
  const message=document.querySelector('#social-login-status');
  if(!provider||!message||loginButton.disabled)return;
  // Provider enabled in Supabase alone does not mean the Kakao app is configured.
  if(id==='kakao'&&authConfig?.kakaoLoginReady!==true){showKakaoLoginFailure();return;}
  if(id==='threads'){message.textContent='스레드 로그인은 아직 연결 준비 중이에요. 카카오톡이나 Google로 로그인해 주세요.';return;}
  if(!authConfig){message.textContent='소셜 로그인 설정이 아직 연결되지 않았어요.';return;}
  loginButton.disabled=true;
  message.textContent=provider.name+' 로그인으로 이동하고 있어요.';
  try {
    await authLogoutTask;
    await authReady;
    if(!authClient)throw new Error('Authentication unavailable');
    if(id==='google'){
      const {data:existing,error:sessionError}=await authClient.auth.getSession();
      if(!sessionError&&existing.session?.user?.identities?.some(identity=>identity.provider==='google')){
        const account=await latestAuthenticatedAccount(existing.session);
        authUserId=account.id;user=account.email||'account:'+account.id;
        restoreArtistPreferences(account);
        try{await restoreServerProfile(account);}catch(problem){if(!memberProfile()?.completed)throw problem;}
        completeLogin(user);return;
      }
    }
    if(id==='apple'||id==='kakao'){
      const response=await fetch(nanumiBackendUrl(new URL('/auth/v1/settings',authConfig.url).href),{
        headers:{apikey:authConfig.publishableKey},
        signal:AbortSignal.timeout(12000),
      });
      if(!response.ok)throw new Error('Apple provider settings unavailable');
      const settings=await response.json();
      if(settings.external?.[id]!==true){
        if(id==='kakao'){loginButton.disabled=false;showKakaoLoginFailure();return;}
        message.textContent='Apple 로그인 연결을 준비하고 있어요. 다른 로그인 방법을 이용해 주세요.';
        loginButton.disabled=false;
        return;
      }
    }
    sessionStorage.removeItem('nanumi-mock-social-user');
    const {data,error}=await authClient.auth.signInWithOAuth({
      provider:provider.provider||provider.id,
      options:{
        redirectTo:location.origin+location.pathname,
        skipBrowserRedirect:true,

      },
    });
    if(error||!data?.url)throw error||new Error('OAuth URL unavailable');
    sessionStorage.setItem(oauthReturnKey,JSON.stringify({provider:id,target:authReturn,previous,started:Date.now()}));
    if(id==='google')try{localStorage.setItem(oauthAttemptKey,JSON.stringify({provider:id,started:Date.now()}));}catch{}
    // OAuth completion must not restore the pre-login screen from browser history.
    oauthNavigationPending=true;
    sessionStorage.removeItem(currentViewKey);
    history.replaceState({},'',location.href);
    location.assign(data.url);
  }catch{
    oauthNavigationPending=false;
    sessionStorage.removeItem(oauthReturnKey);
    message.textContent=provider.name+' 로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.';
    loginButton.disabled=false;
    if(id==='kakao')showKakaoLoginFailure();
  }
}
const isMockSocialUser = () => ['numi_demo@apple.test','myday_demo@threads.test'].includes(user);
function showEmailVerificationNotice(){
  showModal('이메일 인증 완료','<div class="otp-success-art"><img class="account-home-numi" src="assets/images/home-'+activeSeason+'-numi.png?v=uploaded-20261208" alt="누미"></div><p class="verification-message" role="status"><strong>이메일 인증이 완료됐어요!</strong></p><button type="button" class="btn primary verification-confirm" data-action="verification-login">로그인하기</button>');
}
function pendingSignupCode(){try{const p=JSON.parse(localStorage.getItem('nanumi-email-verification-pending')||'null');return p?.mode==='otp'?p:null;}catch{return null;}}
function signupCodeScreen(){const p=pendingSignupCode();return '<div class="narrow signup-code-screen">'+heading('이메일 인증')+'<form class="form form-panel" data-form="signup-code"><label for="signup-code"><span>인증코드</span><input aria-label="인증코드" placeholder="메일로 보낸 인증코드를 입력하세요" id="signup-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10" required aria-describedby="signup-code-message"></label><p id="signup-code-message" class="error" role="alert" aria-live="polite"></p><button type="submit" class="btn primary">인증하기</button><div class="signup-code-secondary"><button type="button" class="btn soft" data-action="signup-code-resend">코드 다시 보내기</button><button type="button" class="btn soft" data-action="signup-code-reset">다른 이메일로 가입</button></div></form></div>';}
let signupCodeBusy=false,signupCodeTimer;
function expireSignupCode(){const p=pendingSignupCode();if(!p||Date.now()<(p.expiresAt||p.resendAt||0)||signupCodeBusy)return false;localStorage.removeItem('nanumi-email-verification-pending');sessionStorage.removeItem('nanumi-signup-return');if(screen==='signup'){closeModal();render();flash('인증 시간이 지났어요. 이메일을 입력하고 다시 시작해 주세요.');}return true;}
window.addEventListener('focus',expireSignupCode);document.addEventListener('visibilitychange',()=>{if(!document.hidden)expireSignupCode();});
function updateSignupCodeWait(){if(expireSignupCode())return;const p=pendingSignupCode(),b=app.querySelector('[data-action="signup-code-resend"]');if(!b)return;const left=Math.max(0,Math.ceil(((p?.resendAt||0)-Date.now())/1000));b.disabled=signupCodeBusy||left>0;b.textContent=left?'코드 다시 보내기 ('+left+'초)':'코드 다시 보내기';}
async function submitSignupCode(resend=false){
 if(expireSignupCode())return;
 const form=app.querySelector('[data-form="signup-code"]'),p=pendingSignupCode();if(!form||!p||signupCodeBusy)return;
 const msg=form.querySelector('.error'),input=form.elements.code,token=input.value.replace(/\s/g,'');
 if(resend&&Date.now()<p.resendAt){updateSignupCodeWait();return;}
 if(!resend&&!/^[0-9]{6,10}$/.test(token)){msg.textContent='메일에 있는 숫자 인증코드를 모두 입력해 주세요.';input.focus();return;}
 signupCodeBusy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);form.setAttribute('aria-busy','true');msg.textContent='';
 try{
  if(!authClient)await authReady;
  const {data,error}=await authClient.functions.invoke('nanumi-signup',{body:{action:resend?'resend-code':'verify-code',verificationCheck:p.verificationCheck,...(resend?{}:{token})}});
  if(error||data?.error){const code=data?.error?.code;msg.textContent=code==='otp_expired'?'코드가 올바르지 않거나 만료됐어요. 코드를 확인하거나 다시 받아 주세요.':code==='over_email_send_rate_limit'||code==='over_request_rate_limit'?'재발송 요청이 많아요. 잠시 후 다시 시도해 주세요.':code==='invalid_verification_check'?'가입 인증 요청이 만료됐어요. 회원가입 화면에서 다시 시작해 주세요.':code==='invalid_code'?'인증코드를 다시 확인해 주세요.':'인증 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';return;}
  if(resend){p.resendAt=Date.now()+60000;p.expiresAt=p.resendAt;localStorage.setItem('nanumi-email-verification-pending',JSON.stringify(p));msg.textContent='새 인증코드를 보냈어요. 가장 최근 메일의 코드를 입력해 주세요.';input.value='';}
  else if(data?.verified===true){input.value='';localStorage.removeItem('nanumi-email-verification-pending');sessionStorage.removeItem('nanumi-signup-return');localStorage.removeItem('nanumi-email-verification-completed');showEmailVerificationNotice();}
  else{msg.textContent='인증 결과를 확인하지 못했어요. 다시 시도해 주세요.';}
 }catch{msg.textContent='인증 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';}
 finally{signupCodeBusy=false;form.removeAttribute('aria-busy');form.querySelectorAll('button').forEach(b=>b.disabled=false);updateSignupCodeWait();}
}
setInterval(updateSignupCodeWait,1000);
function receiveEmailVerificationComplete(){
  if(socialCallbackAtOpen||oauthLoginHandled)return false;
  if(!['signup','email-login','login'].includes(screen))return false;
  let completed,pending;
  try{completed=JSON.parse(localStorage.getItem('nanumi-email-verification-completed')||'null');pending=JSON.parse(sessionStorage.getItem('nanumi-signup-return')||'null');}catch{return false;}
  if(!completed?.email||!pending?.email||completed.email.toLowerCase()!==pending.email.toLowerCase()||!Number.isFinite(completed.at)||Date.now()-completed.at>15*60*1000)return false;
  sessionStorage.removeItem('nanumi-signup-return');
  sessionStorage.setItem('nanumi-email-verification-notice','1');
  const url=new URL(location.href);url.searchParams.delete('ui-preview');history.replaceState(null,'',url.pathname+url.search);
  showEmailVerificationNotice();return true;
}
window.addEventListener('storage',event=>{if(event.key==='nanumi-email-verification-completed')receiveEmailVerificationComplete();});
let emailVerificationNoticeBusy=false;
let emailVerificationPollBusy=false,emailVerificationPollAt=0,emailVerificationPollTimer;
async function pollEmailVerification(){
 if(document.hidden||emailVerificationPollBusy||!authClient||Date.now()-emailVerificationPollAt<5000)return;
 let pending;try{pending=JSON.parse(localStorage.getItem('nanumi-email-verification-pending')||'null');}catch{return;}
 if(pending?.mode==='otp')return;
 if(!pending?.verificationCheck||!['signup','email-login','login'].includes(screen))return;
 emailVerificationPollBusy=true;emailVerificationPollAt=Date.now();
 try{const {data,error}=await authClient.functions.invoke('nanumi-signup',{body:{action:'verification-status',verificationCheck:pending.verificationCheck}});
  if(error||data?.verified!==true)return;
  const current=JSON.parse(localStorage.getItem('nanumi-email-verification-pending')||'null');if(current?.verificationCheck!==pending.verificationCheck)return;
  if(!sessionStorage.getItem('nanumi-signup-return'))sessionStorage.setItem('nanumi-signup-return',JSON.stringify({email:pending.email}));
  localStorage.removeItem('nanumi-email-verification-pending');localStorage.setItem('nanumi-email-verification-completed',JSON.stringify({email:pending.email,at:Date.now()}));receiveEmailVerificationComplete();
 }catch{/* Retry when the app is visible; never infer success from a network failure. */}finally{emailVerificationPollBusy=false;}
}
function pendingVerificationEmail(){
  try{return JSON.parse(localStorage.getItem('nanumi-email-verification-pending')||'null')?.email||'';}
  catch{return '';}
}
function openHotspotVerification(){
  if(!hotspotSignup||!pendingVerificationEmail())return;
  showModal('이메일 인증','<p>메일에서 나누미 인증 링크를 길게 눌러 복사한 다음 아래에 붙여넣어 주세요.</p><form class="form" data-form="hotspot-verify-email"><label>나누미 인증 링크<input type="url" name="confirmationUrl" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><p class="error" role="alert"></p><button type="submit" class="btn primary">이메일 인증하기</button></form>');
}
function signupVerificationToken(link,authUrl){
  try{
    const url=new URL(link),auth=new URL(authUrl);
    const token=url.searchParams.get('token'),type=url.searchParams.get('type');
    if(url.origin===auth.origin&&url.pathname==='/auth/v1/verify'&&!url.username&&!url.password&&['signup','email'].includes(type)&&/^[a-zA-Z0-9_-]{32,128}$/.test(token||''))return {token_hash:token,type};
  }catch{/* Invalid URLs are handled by the caller. */}
  return null;
}
async function showEmailVerificationComplete(session){
  // A verified Google session is a login, not completion of an old email signup.
  if(socialCallbackAtOpen||oauthLoginHandled||session?.user?.app_metadata?.provider==='google')return false;
  if(emailVerificationNoticeBusy)return true;
  if(!session?.user?.email_confirmed_at)return false;
  const pendingEmail=pendingVerificationEmail();
  if(!pendingEmail||pendingEmail.toLowerCase()!==session.user.email?.toLowerCase())return false;
  if(new URLSearchParams(location.search).get('threads')==='connected'){
    try{localStorage.removeItem('nanumi-email-verification-pending');}catch{}
    return false;
  }
  emailVerificationNoticeBusy=true;
  try{
    localStorage.removeItem('nanumi-email-verification-pending');
    localStorage.setItem('nanumi-email-verification-completed',JSON.stringify({email:pendingEmail,at:Date.now()}));
    await authClient.auth.signOut({scope:'local'});
    authUserId=null;user='';history.replaceState(null,'',location.pathname);
    move('email-login');
    showEmailVerificationNotice();
    return true;
  }finally{emailVerificationNoticeBusy=false;}
}
function authFailureDetail(problem){
 const name=String(problem?.name||'Error');
 const message=String(problem?.message||'알 수 없는 오류').replace(/https?:\/\/\S+/g,'[주소]').replace(/(?:eyJ|sb_)[A-Za-z0-9_.-]+/g,'[숨김]').slice(0,180);
 return name+': '+message;
}
function nanumiBackendUrl(input){
 const url=new URL(typeof input==='string'?input:input.url||String(input),location.href);
 if(window.nanumiBackendProxy&&['127.0.0.1','localhost'].includes(location.hostname)&&url.origin===new URL(authConfig.url).origin&&/^\/(auth|rest|storage)\/v1\//.test(url.pathname))return location.origin+'/__nanumi_backend'+url.pathname+url.search;
 return input;
}
let resumeSessionBusy=false;
let restoringInitialView=Boolean(reloadedView);
async function latestAuthenticatedAccount(session){
  const {data,error}=await loginStepTimeout(authClient.auth.getUser(),14000,'로그인 정보를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.');
  if(error)throw error;
  if(!data?.user?.id||data.user.id!==session?.user?.id)throw new Error('로그인 계정을 확인하지 못했어요. 다시 로그인해 주세요.');
  return data.user;
}
async function resumeSavedLogin(){
  if(restoringInitialView||resumeSessionBusy||logoutRequested||!authClient||!hasPersistedAuthSession())return;
  resumeSessionBusy=true;
  try{
    const {data,error}=await authClient.auth.getSession();
    if(error||!data.session||logoutRequested)return;
    const account=await latestAuthenticatedAccount(data.session),key=account.email||'account:'+account.id;
    const needsRestore=!user||!authUserId||['boot','login','email-login','onboarding','loginWelcome'].includes(screen);
    authUserId=account.id;user=key;restoreArtistPreferences(account);
    if(needsRestore){
      try{await restoreServerProfile(account);}catch{}
      if(logoutRequested)return;
      void initializeFeed();
      // An async session check must never replace a page already restored or opened.
      if(restoringInitialView||!['boot','login','email-login','onboarding','loginWelcome'].includes(screen))return;
      if(memberProfile()?.completed&&read('onboarded:'+key,false))move('home');
      else completeLogin(key);
    }
  }catch{/* Keep the persisted session while offline; retry on reconnect. */}
  finally{resumeSessionBusy=false;}
}
window.addEventListener('online',()=>{void resumeSavedLogin();});
window.addEventListener('pageshow',()=>{void authReady.then(()=>resumeSavedLogin());});
window.addEventListener('focus',()=>{void resumeSavedLogin();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void resumeSavedLogin();});
function hasPersistedAuthSession(){
  if(!authConfig||logoutRequested)return false;
  const key='sb-'+new URL(authConfig.url).hostname.split('.')[0]+'-auth-token';
  for(const name of ['sessionStorage','localStorage']){
    try{const session=JSON.parse(globalThis[name].getItem(key)||'null');if(session?.refresh_token&&session?.user?.id)return true;}catch{}
  }
  return false;
}
async function initializeAuth() {
// Read the latest persisted token: other tabs may already have rotated it.
const authSessionMemory=new Map();
const authSessionVolatile=new Set();
const authSessionStorage={
 getItem(key){
   if(authSessionVolatile.has(key))return authSessionMemory.get(key)??null;
   try{const value=localStorage.getItem(key);if(value!==null){authSessionMemory.set(key,value);return value;}}catch{}
   try{const value=sessionStorage.getItem(key);if(value!==null){try{localStorage.setItem(key,value);sessionStorage.removeItem(key);}catch{}return value;}}catch{}
   return authSessionMemory.get(key)??null;
 },
 setItem(key,value){
   authSessionMemory.set(key,value);
   try{
     localStorage.setItem(key,value);authSessionVolatile.delete(key);
     try{sessionStorage.removeItem(key);}catch{}
   }catch(problem){
     if(!['QuotaExceededError','SecurityError'].includes(problem?.name)&&problem?.code!==22&&problem?.code!==1014)throw problem;
     authSessionVolatile.add(key);
     try{sessionStorage.setItem(key,value);}catch{}
   }
 },
 removeItem(key){
   authSessionMemory.delete(key);authSessionVolatile.delete(key);
   try{localStorage.removeItem(key);}catch{}
   try{sessionStorage.removeItem(key);}catch{}
 }
};

  clearLocalAuthSession=()=>{
    authSessionMemory.clear();authSessionVolatile.clear();
    const project=new URL(authConfig.url).hostname.split('.')[0];
    for(const suffix of ['','-code-verifier','-user'])authSessionStorage.removeItem('sb-'+project+'-auth-token'+suffix);
  };
  const params=new URLSearchParams(authResponseUrlAtOpen.search);
  // A saved attempt is not an OAuth response (cancel/back/reload must remain retryable).
  const callback=socialCallbackAtOpen||params.has('error')||params.has('error_code');
  let oauthReturn;
  try {
    if(callback){
      oauthReturn=JSON.parse(sessionStorage.getItem(oauthReturnKey)||'null');
      sessionStorage.removeItem(oauthReturnKey);
    }
    const createClient=window.supabase?.createClient;
    if(!createClient)throw new Error('인증 연결 파일을 불러오지 못했어요. 페이지를 다시 열어 주세요.');
    authClient = createClient(authConfig.url, authConfig.publishableKey, {auth:{flowType:authResponseHasTokens?'implicit':'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:!params.has('code'),storage:authSessionStorage},global:{fetch:async(input,options={})=>{const controller=new AbortController();const abort=()=>controller.abort();options.signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,12000);try{const target=nanumiBackendUrl(input);const response=await fetch(target,{...options,signal:controller.signal});if(!response.ok)console.warn('Nanumi backend response',new URL(typeof target==='string'?target:target.url,location.href).pathname,response.status);return response;}catch(problem){console.warn('Nanumi backend connection',problem?.name||'Error');throw problem;}finally{clearTimeout(timer);options.signal?.removeEventListener('abort',abort);}}}});
    authClient.auth.onAuthStateChange((event,session)=>{
      if(['SIGNED_IN','TOKEN_REFRESHED'].includes(event))setTimeout(()=>showEmailVerificationComplete(session),0);
      if(event==='PASSWORD_RECOVERY')setTimeout(()=>openPasswordReset(),0);
      if(event==='SIGNED_OUT'&&user&&!isMockSocialUser()){
        user='';authUserId=null;requests=requests.filter(r=>!r.remote);requestLoadEpoch++;signupFlow=false;move('login');
      }
    });
    const recheckVerification=async()=>{
      if(!document.hidden&&receiveEmailVerificationComplete())return;
      await pollEmailVerification();
      if(document.hidden||!localStorage.getItem('nanumi-email-verification-pending'))return;
      const {data}=await authClient.auth.getSession();
      await showEmailVerificationComplete(data.session);
    };
    window.addEventListener('focus',()=>{void recheckVerification();});
    document.addEventListener('visibilitychange',()=>{void recheckVerification();});
    if(emailVerificationPollTimer)clearInterval(emailVerificationPollTimer);
    emailVerificationPollTimer=setInterval(()=>{void pollEmailVerification();},10000);
    void pollEmailVerification();
    // Surface URL processing failures instead of silently treating them as an empty session.
    if(authResponseHasTokens){const initialized=await loginStepTimeout(authClient.auth.initialize(),20000,'구글 로그인 정보를 확인하고 있어요. 잠시 후 다시 시도해 주세요.');if(initialized.error)throw initialized.error;}
    let restoredSession;
    if(params.has('code')){
      const exchange=await loginStepTimeout(authClient.auth.exchangeCodeForSession(params.get('code')),20000,'구글 로그인 확인이 지연되고 있어요. 다시 시도해 주세요.');
      if(exchange.error)throw exchange.error;
      if(!exchange.data?.session)throw Object.assign(new Error('로그인 세션을 받지 못했어요.'),{code:'oauth_session_missing'});
      restoredSession=exchange;
    }
    if(!restoredSession)for(let attempt=0;attempt<3;attempt++){try{restoredSession=await loginStepTimeout(authClient.auth.getSession(),14000,'저장된 로그인 세션 확인이 지연되고 있어요.');if(restoredSession.error)throw restoredSession.error;if(!restoredSession.data?.session&&callback&&attempt<2){await new Promise(resolve=>setTimeout(resolve,500));continue;}break;}catch(problem){if(logoutRequested||!hasPersistedAuthSession()||attempt===2)throw problem;await new Promise(resolve=>setTimeout(resolve,1000));}}
    let {data,error}=restoredSession;
    if(error) throw error;
    // Replace legacy tokens containing inline profile images before sending headers.
    if(data.session?.access_token?.length>8192){
      const refreshed=await loginStepTimeout(authClient.auth.refreshSession(),14000,'저장된 로그인 정보를 갱신하고 있어요. 잠시 후 다시 시도해 주세요.');
      if(refreshed.error)throw refreshed.error;
      data=refreshed.data;
    }
    if(logoutRequested)return;
    authUserId=data.session?.user?.id||null;
    void loginStepTimeout(loadArtistCatalog(),10000,'아티스트 목록 조회 지연').catch(()=>{});
    const mockSession=sessionStorage.getItem('nanumi-mock-social-user');
    if(mockSession==='numi_demo@apple.test')sessionStorage.removeItem('nanumi-mock-social-user');
    if(mockSession==='myday_demo@threads.test'){
      user=mockSession;
      await initializeFeed();
      if(params.get('onboarding')!=='preview'&&!memberProfile()?.completed)completeLogin(user);
      return;
    }
    if(params.get('password-reset')==='1'){if(data.session&&!params.has('error')){openPasswordReset();return;}openAuthHelp('인증 링크가 만료되었거나 유효하지 않아요. 재설정 메일을 다시 요청해 주세요.');return;}
    if(!oauthReturn&&await showEmailVerificationComplete(data.session))return;
    const account=data.session?await latestAuthenticatedAccount(data.session):null;
    const email=account?.email;
    const accountKey=email||(account?.id?'account:'+account.id:'');
    if(oauthReturn && (params.has('error')||params.has('error_code')||!accountKey))throw new Error('OAuth callback failed');
    if(accountKey&&!logoutRequested) {
      user=accountKey;
      restoreArtistPreferences(account);
      try{await loginStepTimeout(restoreServerProfile(account),10000,'프로필 조회가 지연되고 있어요.');}catch(problem){if(!memberProfile()?.completed)throw problem;console.warn('Nanumi profile sync deferred');}
      void initializeFeed();
      if(params.get('threads')==='connected')return;
      if(params.has('account-link-return')){await openAccountSettings('account');return;}
      if((callback||oauthReturn)&&!params.has('error')&&!params.has('error_code')){
        // OAuth has already authenticated this member. Use the same onboarding
        // entry as email login; never restore a previous login form afterward.
        sessionStorage.removeItem(currentViewKey);
        history.replaceState({},'',location.pathname);
        authReturn={screen:'home',current:0};
        previous={screen:'home',current:0};
        oauthLoginHandled=true;
        localStorage.removeItem(oauthAttemptKey);
        socialLoginError='';
        localStorage.removeItem('nanumi-email-verification-pending');
        localStorage.removeItem('nanumi-email-verification-completed');
        sessionStorage.removeItem('nanumi-email-verification-notice');
        completeLogin(accountKey);
        return;
      }

      if(oauthReturn&&Date.now()-oauthReturn.started<15*60*1000){
        if(Object.hasOwn(screens,oauthReturn.target?.screen))authReturn=oauthReturn.target;
        if(Object.hasOwn(screens,oauthReturn.previous?.screen))previous=oauthReturn.previous;
        if(!memberProfile()?.completed||!read('onboarded:'+accountKey,false))completeLogin(accountKey);else move('home');
        return;
      }
      const pending=JSON.parse(sessionStorage.getItem('nanumi-signup-return') || 'null');
      if(pending?.email===email && pending.target && Object.hasOwn(screens,pending.target.screen)){
        authReturn=pending.target;
        previous=pending.previous;
        sessionStorage.removeItem('nanumi-signup-return');
      }
      if(localMapPreview&&(params.get('onboarding')==='preview'||params.get('view')==='interests'))return;
      if(!canRestoreCurrentReload()&&(!memberProfile()?.completed||!read('onboarded:'+accountKey,false))){completeLogin(accountKey);return;}
      if(reloadedView||!['boot','login','email-login','onboarding','loginWelcome'].includes(screen))return;
      move('home');
    }else if(callback){
      clearOAuthResponseUrl();
      oauthLoginHandled=true;
      move('login');
      setSocialLoginError('구글 로그인 정보를 앱에서 받지 못했어요. (oauth_session_missing) 같은 브라우저에서 다시 시작해 주세요.');
    }else{if(pendingOAuthAtOpen){localStorage.removeItem(oauthAttemptKey);sessionStorage.removeItem(oauthReturnKey);}void initializeFeed();}
  }catch(problem){
    authInitializationIssue=authFailureDetail(problem);

    if(callback){
      clearOAuthResponseUrl();
      oauthLoginHandled=true;
      if(Object.hasOwn(screens,oauthReturn?.target?.screen))authReturn=oauthReturn.target;
      move('login');
      const message=document.querySelector('#social-login-status');
      const code=String(problem?.code||problem?.name||'oauth_failed').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60);
      setSocialLoginError('구글 로그인 확인을 완료하지 못했어요. ('+code+') 로그인한 브라우저에서 다시 시작해 주세요.');
    }else {if(!localMapPreview||!feedReady)feedError='서버에 연결하지 못했어요. 연결을 확인하고 다시 시도해 주세요.';}
  }
}
function updateRefreshedHome(){
  // Preserve the header, ticket, filters and unchanged photo/card DOM.
  const feed=app.querySelector('.home-feed');if(!feed){render();return;}
  const template=document.createElement('template');template.innerHTML=home();
  const fresh=template.content.querySelector('.home-feed');if(!fresh)return;
  const list=feed.querySelector('.cards'),nextList=fresh.querySelector('.cards');
  if(list&&nextList){
    const existing=new Map([...list.children].filter(node=>node.dataset.postId).map(node=>[node.dataset.postId,node]));
    const wanted=[];
    for(const next of [...nextList.children]){
      const old=existing.get(next.dataset.postId);
      wanted.push(old&&old.outerHTML===next.outerHTML?old:next);
    }
    for(let index=0;index<wanted.length;index++)if(list.children[index]!==wanted[index])list.insertBefore(wanted[index],list.children[index]||null);
    while(list.children.length>wanted.length)list.lastElementChild.remove();
  }
  for(const selector of ['.home-feed-update','#home-feed-end']){
    const old=feed.querySelector(selector),next=fresh.querySelector(selector);
    if(old&&next&&old.innerHTML!==next.innerHTML)old.innerHTML=next.innerHTML;
  }
  const oldError=feed.querySelector(':scope>.error'),nextError=fresh.querySelector(':scope>.error');
  if(!nextError)oldError?.remove();else if(oldError)oldError.replaceWith(nextError);else feed.append(nextError);
  updateHomeTail();saveCurrentView();
}
async function refresh(scope) {
  if(refreshBusy||feedLoading)return;
  if(offline||simulatedOffline){flash('정보를 불러오지 못했어요. 다시 시도해 주세요.');return;}
  const origin=screen,detailId=current,eventId=concert,key=homeQueryKey(),epoch=feedEpoch;
  const saved=feedAnchor();
  refreshBusy=true;updateHomeTail();
  const refreshArrow=scope==='home'?app.querySelector('.home-filter-refresh .bulk-refresh>.icon'):scope==='map'?app.querySelector('.map-refresh-button>.icon'):scope==='wishes'?app.querySelector('.wishes-heading .bulk-refresh>.icon'):scope==='detail'?app.querySelector('[data-action="detail-refresh"]>.icon'):null;
  const refreshMotion=refreshArrow?.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    ?refreshArrow.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:600,easing:'ease-in-out',iterations:1}).finished.catch(()=>{})
    :Promise.resolve();
  try{
    if(feedStore){
      if(scope==='wishes'){
        if(authUserId)await syncCloudWishes();
        const ids=(wishes[user]||[]).filter(id=>id>0),rows=await feedStore.byIds(ids);
        const found=new Set(rows.map(row=>Number(row.id)));
        posts=posts.filter(p=>!ids.includes(p.id)||found.has(p.id));mergeFeed(rows);
      }else if(scope==='detail'){
        const store=feedStore,owner=authUserId,row=await store.get(detailId);
        if(store!==feedStore||owner!==authUserId||screen!==origin||current!==detailId)return;
        if(row){mergeFeed([row]);detailQuantityCheckedAt.set(detailId,Date.now());}else posts=posts.filter(p=>p.id!==detailId);
      }else if(scope==='map'){
        await loadMapFeed();
        if(key===homeQueryKey()&&feedReady&&!isMockSocialUser()){
          const list=localHomePosts();feedTotal=list.length;homePage=Math.min(homePage,Math.max(1,Math.ceil(list.length/homePageSize)));feedRows=list.slice((homePage-1)*homePageSize,homePage*homePageSize);
          feedCursor=feedRows.at(-1)||null;feedMore=list.length>feedRows.length;
          feedTodayCount=posts.filter(p=>homeEventIds().includes(p.event)&&sameDay(p.start,Date.now())&&status(p)!=='ended').length;
        }
      }else if(!isMockSocialUser()){
        const ids=feedRows.map(p=>p.id),eventIds=homeEventIds();
        const [result,existing,todayCount]=await Promise.all([
          feedStore.page({...homeFeedQuery(),page:homePage,size:homePageSize}),
          feedStore.byIds(ids),feedStore.todayCount(eventIds)
        ]);
        if(epoch!==feedEpoch||key!==homeQueryKey())return;
        const visible=new Set(existing.map(row=>Number(row.id))),old=new Set(ids);
        posts=posts.filter(p=>!old.has(p.id)||visible.has(p.id));
        mergeFeed(existing);mergeFeed(result.rows);
        feedRows=result.rows.map(fromFeed);feedTotal=result.total;homePage=result.page;feedTodayCount=todayCount;
        feedCursor=result.rows.at(-1)||null;feedMore=result.total>feedRows.length;feedReady=true;
        feedError='';feedAppendError='';
      }else{
        const eventIds=homeEventIds(),snapshots=await Promise.all(eventIds.map(id=>feedStore.forEvent(id)));
        eventIds.forEach((id,index)=>replaceEventFeed(id,snapshots[index]));
      }
    }else posts=read('posts',posts);
    if(scope!=='home')await refreshMotion;
    checkedAt=Date.now();loadError=false;
    if(scope==='home'&&epoch===feedEpoch&&key===homeQueryKey())homeRefreshedAt=checkedAt;
    if(screen===origin&&key===homeQueryKey()&&(scope!=='detail'||current===detailId)){
      if(scope==='home')updateRefreshedHome();else render();
      restoreFeedAnchor(saved);
    }
    showRefreshComplete(checkedAt);
  }catch{flash('정보를 불러오지 못했어요. 다시 시도해 주세요.');}
  finally{refreshBusy=false;updateHomeTail();}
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
  if(target?.matches('.concert-ticket')&&!e.target.closest('.ticket-stub'))return;
  if(!target)return;
  const [action,...parameters]=target.dataset.action.split(':');
  const arg=parameters.join(':');
  const p=post();
  switch(action){
    case 'remember-login':{
      const enabled=target.getAttribute('aria-pressed')!=='true';
      target.setAttribute('aria-pressed',String(enabled));
      target.querySelector('span').textContent=enabled?'☑':'☐';
      window.NanumiLoginMemory.choose(enabled);
      break;
    }
    case 'password-visibility': {
      const field=target.closest('.password-input-wrap')?.querySelector('input');
      if(!field)break;
      const shown=field.type==='password';
      field.type=shown?'text':'password';
      target.setAttribute('aria-pressed',String(shown));
      target.setAttribute('aria-label',(arg==='passwordConfirm'?'비밀번호 확인':'비밀번호')+(shown?' 숨기기':' 보기'));
      target.innerHTML=passwordEye(shown);
      break;
    }
    case 'tab': if(arg==='wishes'&&sharingHub()){if(feedStore&&authUserId&&!isMockSocialUser()){try{const rows=await feedStore.own(authUserId);posts=posts.filter(item=>!item.remote||item.owner!==authUserId);mergeFeed(rows);}catch{flash('내 나눔을 불러오지 못했어요. 다시 시도해 주세요.');}}move(posts.some(item=>own(item)&&['live','away'].includes(status(item)))?'mine':'wishes');break;}if(['wishes','my'].includes(arg)&&requireUser({screen:arg,current}))break;if(arg==='map'&&screen!=='map'){mapCardRequested=false;mapStartGrouped=screen==='home';}if(arg==='map'&&screen!=='map'&&screen!=='detail'){if(screen==='home'){mapHomeFilter=homeAgency||artist?{agency:homeAgency||'',artist:artist||null}:null;mapAllConcerts=!concert;}selected=[];mapSelection.reset();resetMapCamera();}if(arg==='map'&&!event()){concert=(mapHomeFilter?homeConcertOptions()[0]:null)?.id||events[0]?.id||null;mapAllConcerts=true;}move(arg);if(arg==='map'){fitAllMapGiveaways();if(feedStore&&concert){void loadMapFeed().then(()=>{if(screen!=='map')return;const entry=liveMaps.get('full');if(entry)mapPins(entry);}).catch(()=>{if(screen==='map')flash('지도를 새로 불러오지 못했어요.');});}}break;
    case 'startup-retry':location.reload();break;
    case 'signup-code-reset':if(!signupCodeBusy){localStorage.removeItem('nanumi-email-verification-pending');sessionStorage.removeItem('nanumi-signup-return');render();}break;
    case 'signup-code-resend':await submitSignupCode(true);break;
    case 'verification-login':{
      sessionStorage.removeItem('nanumi-email-verification-notice');closeModal();const url=new URL(location.href);url.searchParams.delete('ui-preview');url.hash='';history.replaceState(null,'',url.pathname+url.search);move('email-login');break;
    }
    case 'auth-prompt-login':closeModal();move('login');break;
    case 'browse':sessionStorage.removeItem('nanumi-mock-social-user');user='';authReturn={screen:'home',current:0};move('home');break;
    case 'profile-photo-delete':{
      if(profileSaving||!profileDraft)break;
      const form=app.querySelector('[data-form="profile-settings"]');
      profileDraft.nickname=form?.elements.profileNickname.value??profileDraft.nickname;
      profileDraft.photo='';profileDraft.file=null;profileDraft.photoRemoved=true;render();break;
    }
    case 'profile-nickname-check':{
      if(!profileDraft||profileSaving)break;
      const form=app.querySelector('[data-form="profile-settings"]'),field=form?.elements.profileNickname;
      if(!field)break;
      const name=field.value.trim(),owner=user,draft=profileDraft,statusBox=form.querySelector('.profile-nickname-status');
      draft.nickname=field.value;target.disabled=true;statusBox.textContent='닉네임을 확인하고 있어요…';
      try{
        if(!validNickname(name))throw new Error('닉네임은 한글·영문·숫자·밑줄 2~12자로 입력해주세요.');
        if(name!==memberProfile()?.nickname)await checkNickname(name);
        if(user===owner&&profileDraft===draft&&field.value.trim()===name){draft.nicknameCheckMessage=name===memberProfile()?.nickname?'현재 사용 중인 닉네임이에요.':'사용할 수 있는 닉네임이에요.';statusBox.textContent=draft.nicknameCheckMessage;form.querySelector('.error').textContent='';}
      }catch(problem){if(user===owner&&profileDraft===draft&&field.value.trim()===name){draft.nicknameCheckMessage=problem.message||'닉네임을 확인하지 못했어요. 다시 시도해 주세요.';statusBox.textContent=draft.nicknameCheckMessage;}}
      finally{target.disabled=false;}break;
    }
    case 'profile-settings':if(!requireUser({screen:'my',current})){profileDraft={...memberProfile()};move('profileSettings');}break;
    case 'select-season':
      if(!Object.hasOwn(seasonNames,arg))break;
      if(activeSeason===arg)break;
      activeSeason=arg;write('season-theme',arg);write('season-theme-period',currentSeasonPeriod());applySeasonTheme();render();
      // Keep the existing ornament nodes and their animation timelines alive.
      modal.querySelectorAll('.season-theme-card').forEach(card=>{
        const selected=card.dataset.action==='select-season:'+arg;
        card.setAttribute('aria-pressed',String(selected));
        const status=card.querySelector('.season-status');if(status)status.textContent=selected?'✓ 적용 중':'';
      });
      break;
    case 'season-theme':
      showModal('계절 테마',seasonThemeCards());break;
    case 'notification-settings':await openAccountSettings('notifications');break;
    case 'account-settings':await openAccountSettings('account');break;
    case 'my-inquiries':if(!requireUser({screen:'requests',current})){inquiryMode=true;move('requests');await loadRequests();}break;
    case 'inquiry-write':requestDraft={...newRequest(),type:'앱 이용 의견'};inquiryMode=true;move('request');break;
    case 'delete-account':
      if(!user)break;
      showModal('나누미를 탈퇴할까요?','<p>계정과 프로필, 관심 아티스트, 찜, 작성한 나눔 및 문의가 삭제되며 복구할 수 없어요. Threads 연결도 해제되며 다시 가입하면 새로 연결해야 해요.</p><div class="stack">'+button('계속 이용하기','close','primary')+button('탈퇴하기','delete-account-confirm','danger')+'</div>');break;
    case 'delete-account-confirm': {
      if(!user||target.disabled)break;
      const key=user,deletedUserId=authUserId,draftOwner=postDraftOwner();
      target.disabled=true;
      try{
        if(!isMockSocialUser()&&!demoAuth){
          if(!authClient)throw new Error('인증 서버에 연결해주세요.');
          const {error}=await authClient.functions.invoke('delete-account',{body:{confirmation:'DELETE_MY_ACCOUNT'}});
          if(error)throw new Error('탈퇴를 처리하지 못했어요. 잠시 후 다시 시도해주세요.');
          try{await authClient.auth.signOut({scope:'local'});}catch{}
        }
        clearLocalAuthSession();
        try{const drafts=await window.NanumiPostDrafts.list(draftOwner);for(const draft of drafts)await window.NanumiPostDrafts.remove(draftOwner,draft.key);}catch{}
        for(const store of [localStorage,sessionStorage]){
          for(const name of [currentViewKey,'nanumi-threads-return',oauthReturnKey,oauthAttemptKey,'nanumi-signup-return','nanumi-mock-social-user','nanumi-email-verification-pending','nanumi-email-verification-completed','nanumi-email-verification-notice'])store.removeItem(name);
        }
        for(const name of ['season-theme','location-permission','notification-permission','user'])localStorage.removeItem(storagePrefix+name);
        await window.NanumiLoginMemory.clearAfterDeletion();
        formDraft=null;profileDraft=null;ownThreadsPosts=[];ownThreadsOwner=null;ownThreadsAfter=null;ownThreadsLinkEvent='';threadsSearch.clear();
        delete modal.dataset.ownThreads;
        authUserId=null;accountInfo=null;resetNewMemberConcert();
        activeSeason=calendarSeason();applySeasonTheme();
        for(const name of ['profile:','signup-draft:','signup-progress:','onboarded:','test-account:','notifications:','notification-permission:'])localStorage.removeItem(storagePrefix+name+key);
        const names=read('nickname-owners',{});for(const nickname of Object.keys(names))if(names[nickname]===key)delete names[nickname];write('nickname-owners',names);
        delete favorites[key];delete favoriteAgencies[key];delete wishes[key];
        write('favorites',favorites);write('favorite-agencies',favoriteAgencies);write('wishes',wishes);
        posts=posts.filter(item=>item.owner!==key&&item.owner!==deletedUserId);write('posts',posts);
        requests=requests.filter(item=>item.user!==key);write('requests',requests);
        write('inquiries',read('inquiries',[]).filter(item=>item.sender!==key));
        sessionStorage.removeItem('nanumi-mock-social-user');user='';registration=null;signupFlow=false;closeModal();move('login');flash('탈퇴가 완료됐어요.');
      }catch(error){flash(error.message);target.disabled=false;}break;
    }
    case 'join-back': {
      if(registration){
        const form=app.querySelector('[data-form="join-profile"],[data-form="join-role"],[data-form="join-terms"]');
        if(form?.elements.nickname)registration.nickname=form.elements.nickname.value;
        if(form?.elements.role)registration.role=form.elements.role.value;
        for(const key of ['terms','privacy','marketing','all'])if(form?.elements[key])registration[key]=form.elements[key].checked;
        write('signup-draft:'+user,registration);
      }
      if(screen==='interests'){move('login');}
      else if(screen==='joinTerms'){
        if(registration?.interestsChosen)openInterests(false);
        else move('signup');
      }else if(screen==='joinProfile')move('joinTerms');
      else if(screen==='joinRole')move('joinProfile');
      else if(screen==='joinComplete')move('joinRole');
      break;
    }
    case 'join-start':registration=null;returnAfterAuth();break;
    case 'welcome-home':clearTimeout(welcomeTimer);if(screen==='joinComplete'){registration=null;authReturn={screen:'home',current:0};}returnAfterAuth();break;
    case 'nickname-check': {
      const form=target.closest('form'),name=form.elements.nickname.value.trim();
      target.disabled=true;
      try{await checkNickname(name);registration.checkedNickname=name;form.querySelector('#nickname-status').textContent='사용할 수 있는 닉네임이에요.';form.querySelector('.error').textContent='';}
      catch(error){form.querySelector('.error').textContent=error.message;form.querySelector('#nickname-status').textContent='';}
      finally{target.disabled=false;}break;
    }
    case 'role-save':if(registration?.editRole)app.querySelector('[data-form="join-role"]')?.requestSubmit();break;
    case 'my-exit':requestMyExit();break;
    case 'my-exit-now':exitToMy();break;
    case 'notification-exit':notificationConsent.close();move('my');break;
    case 'back': restore(previous);break;
    case 'close': closeModal();break;
    case 'detail':
      if(modal.contains(target))closeModal();
      openDetail(Number(arg));
      break;
    case 'intro-next':setIntroPage(introPage+1);break;
    case 'intro-page':setIntroPage(Number(arg));break;
    case 'intro-finish':
      write('intro-completed',true);
      move('login');
      break;
    case 'hotspot-verify-email':openHotspotVerification();break;
    case 'email-login':leaveAuthPreview();move('email-login');break;
    case 'login': case 'signup':
      leaveAuthPreview();
      if(screen!=='login'&&screen!=='signup')authReturn={screen,current};
      move(action);break;
    case 'account-link': await linkAccountProvider(arg,target);break;
    case 'social-error-login':sessionStorage.removeItem(oauthReturnKey);closeModal();move('login');break;
    case 'social-login': await startSocialLogin(arg,target);break;
    case 'mock-social-login':
      if(arg!=='threads')break;
      closeModal();
      sessionStorage.setItem('nanumi-mock-social-user','myday_demo@threads.test');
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
    case 'logout': {
      logoutRequested=true;
      const logoutClient=authClient&&!isMockSocialUser()?authClient:null;
      clearLocalAuthSession();
      sessionStorage.removeItem('nanumi-mock-social-user');
      sessionStorage.removeItem('nanumi-signup-return');
      user='';authUserId=null;registration=null;signupFlow=false;interestsSaving=false;
      requests=requests.filter(r=>!r.remote);requestLoadEpoch++;selected=[];mapSelection.reset();
      if(demoAuth)write('user','');
      closeModal();move('login');flash('로그아웃했습니다.');
      // Finish the old session before permitting another sign-in.
      authLogoutTask=(async()=>{
        try{if(logoutClient)await logoutClient.auth.signOut({scope:'local'});}
        catch(problem){console.warn('Local logout cleanup:',problem?.name||'Error');}
        finally{clearLocalAuthSession();}
      })();
      break;
    }
    case 'wish': {
      if(screen==='map'){
        const mapTab=app.querySelector('.nav [data-action="tab:map"]');
        mapTab?.classList.remove('nav-menu-pop','nav-heart-pop');
        mapTab?.querySelectorAll('*').forEach(node=>node.getAnimations().forEach(animation=>animation.cancel()));
      }
      if(requireUser({screen:'detail',current:Number(arg),action:'wish'}))break;
      const item=posts.find(p=>p.id===Number(arg));if(!item)break;
      const on=!hasWish(item);
      try{
        if(!await setWish(item,on))break;
        if(!on&&(screen==='wishes'||screen==='map'&&mapWishOnly))await wishMotion.finished(item.id);
        if(screen==='map'){
          // Update wishes without recreating the map or resetting its camera.
          updateWishControls(item.id);
          const entry=liveMaps.get('full');
          if(entry){
            if(!on&&mapWishOnly){
              entry.focusedPostId=null;mapSelection.clear();selected=[];mapCardRequested=false;
              app.querySelector('.map-dock')?.remove();app.querySelector('.map-card-close')?.remove();
            }
            mapPins(entry);
          }
          saveCurrentView();
        }else if(screen==='wishes')render();
      }catch{flash('찜을 저장하지 못했어요. 다시 시도해주세요.');}
      break;
    }
    case 'artists': showModal('아티스트 찾기',artistFields());artistResults();break;
    case 'home-agency': {
      homeAgency=arg;artist=null;filter='all';homeToday=false;
      changeEvent(null,true,{preserveCards:true});requestHomeTicketTear();animateAgencyTap(arg);break;
    }
    case 'artist':
      if(artist===arg&&event()){closeModal();requestHomeTicketTear();render();break;}
      artist=arg;filter='all';homeToday=false;
      closeModal();changeEvent(linkedHomeConcert());requestHomeTicketTear();break;
    case 'avatar-adjust':if(registration?.sourcePhoto||registration?.photo)openAvatarAdjust();else app.querySelector('input[name=avatar]')?.click();break;
    case 'filter':rudolphEarStarted=Date.now();filter=arg;listPages.delete('home');reloadHomeFeed();render();break;
    case 'home-refresh':await refresh('home');break;
    case 'wishes-refresh':await refresh('wishes');break;
    case 'home-retry':if(!authClient&&authConfig)await initializeAuth();else if(!feedStore&&authClient)await initializeFeed();else await reloadHomeFeed();render();break;
    case 'home-page':await changeHomePage(Number(arg));break;
    case 'home-today':homeToday=!homeToday;reloadHomeFeed();render();break;
    case 'home-reset':homeAgency='';artist=null;concert=null;mapAllConcerts=true;filter='all';homeToday=false;requestHomeTicketTear();reloadHomeFeed();render();break;
    case 'list-page': {
      const key=screen==='home'?'home':'threads:'+communityConcert;
      const page=Number(arg);
      if(!Number.isInteger(page)||page<1)break;
      if(screen==='home')break;
      listPages.set(key,page);
      render();
      const heading=document.querySelector('#giveaway-list-heading');
      heading?.focus({preventScroll:true});
      heading?.scrollIntoView({block:'start'});
      break;
    }
    case 'map-artist-pick':{
      if(activeSeason!=='autumn'||screen!=='map'||!artists.some(([name])=>name===arg))break;
      autumnMapSelectedArtist=arg;
      const match=autumnMapConcertOptions().find(e=>e.artist===arg&&e.id===concert)||autumnMapConcertOptions().find(e=>e.artist===arg);
      if(match)await applyAutumnMapConcert(match.id);
      else{closeModal();concert=null;mapAllConcerts=false;selected=[];mapSelection.reset();mapCardRequested=false;resetMapCamera();render();}
      break;
    }
    case 'map-show-change':if(activeSeason==='autumn'&&screen==='map')openAutumnMapConcertSheet(false);break;
    case 'map-round-change':if(activeSeason==='autumn'&&screen==='map'&&!mapAllConcerts)openAutumnMapConcertSheet(true);break;
    case 'map-concert-pick':if(activeSeason==='autumn'&&screen==='map')await applyAutumnMapConcert(arg);break;
    case 'map-concert-all':if(activeSeason==='autumn'&&screen==='map')await applyAutumnMapConcert(null,true);break;
    case 'map-concert-retry':if(activeSeason==='autumn'&&screen==='map')await applyAutumnMapConcert(concert,mapAllConcerts);break;
    case 'map-concert-reload':if(activeSeason==='autumn'&&screen==='map'){closeModal();await initializeFeed();openAutumnMapConcertSheet(false);}break;
    case 'concert': {
      if(screen==='map'){openSummerArtistRoundCards();break;}
      const interests=user?(favorites[user]||[]):[];
      const base=screen==='map'?events.filter(e=>!e.archived&&isSelectableConcert(e)):homeConcertOptions();
      const list=[...base].sort((a,b)=>{const ai=interests.indexOf(a.artist),bi=interests.indexOf(b.artist);return (ai<0?Infinity:ai)-(bi<0?Infinity:bi)||0;});
      showModal('공연 회차 선택','<div class="stack">'+(list.length?list.map(concertChoice).join(''):'<div class="concert-schedule-empty">'+empty('등록된 공연 일정이 아직 없어요.')+'</div>')+'</div>');break;
    }
    case 'event':
      if(screen==='map'&&!mapAllConcerts&&concert===arg){
        mapHomeFilter=null;
        closeModal();mapAllConcerts=true;mapCardRequested=false;selected=[];mapSelection.reset();resetMapCamera();
        if(feedStore){try{await loadMapFeed();}catch{flash('지도를 새로 불러오지 못했어요.');}}
        render();fitAllMapGiveaways();break;
      }
      if(screen==='map')mapAllConcerts=false;closeModal();filter='all';artist=events.find(e=>e.id===arg).artist;homeAgency=artists.find(([name])=>name===artist)?.[1]||'';changeEvent(arg);if(screen==='home')requestHomeTicketTear();if(screen==='map'&&feedStore){try{await loadMapFeed();render();}catch{flash('지도를 새로 불러오지 못했어요.');}}break;
    case 'interests':if(user)openInterests(false);break;
    case 'interests-reset': {
      if(!user||interestsSaving)break;
      interestsSaving=true;target.disabled=true;
      try{
        if(authClient&&!isMockSocialUser()){
          const {error}=await authClient.auth.updateUser({data:{nanumi_interests:[],nanumi_agencies:[]}});
          if(error)throw error;
        }
        favorites[user]=[];favoriteAgencies[user]=[];
        write('favorites',favorites);write('favorite-agencies',favoriteAgencies);
        interestDraft=[];agencyDraft=[];interestAgency='';
        document.querySelector('#artist-search').value='';
        document.querySelector('#interest-error').textContent='';
        artistResults();flash('관심 아티스트 선택을 초기화했어요.');
      }catch{document.querySelector('#interest-error').textContent='초기화하지 못했어요. 연결을 확인하고 다시 시도해주세요.';}
      finally{interestsSaving=false;target.disabled=false;}
      break;
    }
    case 'interest-agency':
      interestAgency=arg;
      artistResults();break;
    case 'interest':{
      interestDraft=interestDraft.includes(arg)?interestDraft.filter(a=>a!==arg):[...interestDraft,arg];
      document.querySelector('#interest-error').textContent='';
      artistResults();animateArtistSticker(arg);break;
    }
    case 'interests-finish': {
      if(interestsSaving)break;
      const saving=arg==='save';
      if(saving&&!interestDraft.length){
        document.querySelector('#interest-error').textContent='아티스트를 선택하거나 건너뛰기를 눌러주세요.';
        break;
      }
      const nextArtists=saving?[...interestDraft]:[...(favorites[user]||[])];
      const nextAgencies=[...new Set(nextArtists.map(name=>artists.find(([n])=>n===name)?.[1]).filter(Boolean))];
      interestsSaving=true;
      app.querySelectorAll('.interest-footer button').forEach(b=>b.disabled=true);
      try {
        if(signupFlow&&registration&&!registration.onboarding)await loginStepTimeout(finishRegistration(nextArtists),12000,'가입 정보 저장이 지연되고 있어요. 다시 시도해주세요.');
        if(authClient&&!demoAuth&&!isMockSocialUser()){
          const metadata={nanumi_interests:nextArtists,nanumi_agencies:nextAgencies,nanumi_interests_completed:true};
          if(registration?.onboarding&&!memberProfile()?.completed)await saveSignupProgress('artists',{names:nextArtists,agencies:nextAgencies},metadata);
          else{const {error}=await loginStepTimeout(authClient.auth.updateUser({data:metadata}),12000,'관심 아티스트 저장이 지연되고 있어요. 다시 시도해주세요.');if(error)throw error;}
        }
      }catch(error){
        document.querySelector('#interest-error').textContent=error.message||'저장하지 못했어요. 연결을 확인하고 다시 시도해주세요.';
        app.querySelectorAll('.interest-footer button').forEach(b=>b.disabled=false);
        interestsSaving=false;
        break;
      }
      interestsSaving=false;
      if(saving){
        nextArtists.filter(name=>!(favorites[user]||[]).includes(name)).forEach(name=>pendingInterestSnowflakes.add('artist:'+name));
        nextAgencies.filter(name=>!(favoriteAgencies[user]||[]).includes(name)).forEach(name=>pendingInterestSnowflakes.add('home-agency:'+name));
        favorites[user]=nextArtists;
        favoriteAgencies[user]=nextAgencies;
        write('favorites',favorites);
        write('favorite-agencies',favoriteAgencies);
        if(interestDraft.length&&(!signupFlow||authReturn.screen==='home')){
          artist=interestDraft[0];
          homeAgency=artists.find(([name])=>name===artist)?.[1]||'';
          filter='all';
          changeEvent(events.find(e=>e.artist===artist)?.id||null,false);
        }
      }
      write('onboarded:'+user,true);
      if(!memberProfile()?.completed){
        registration=registration||read('signup-draft:'+user,{nickname:'',photo:'',role:'receiver',terms:false,privacy:false,marketing:false});
        registration.interestsChosen=true;
        if(demoAuth||isMockSocialUser())await saveSignupProgress('artists',{names:nextArtists,agencies:nextAgencies});
        write('signup-draft:'+user,registration);
        signupFlow=false;
        resumeSignupSetup();break;
      }
      const justJoined=signupFlow&&registration;
      signupFlow=false;
      if(justJoined){resetNewMemberConcert();move('joinComplete');break;}
      returnAfterAuth();
      break;
    }
    case 'post-date-open':{
      const form=app.querySelector('[data-form="post"]'),field=form?.elements.date;if(!field||!window.NanumiDateCalendar)break;
      showModal('나눔 날짜 선택','<div class="post-date-calendar"></div>');
      const dispose=window.NanumiDateCalendar.mount(modal.querySelector('.post-date-calendar'),field.value,value=>{field.value=value;const display=form.querySelector('.post-date-open');if(display)display.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));saveDraft(form);dispose();closeModal();display?.focus();});positionPostDateCalendar();break;
    }
    case 'post-time-open':{
      if(!['startTime','endTime'].includes(arg))break;
      const form=app.querySelector('[data-form="post"]'),field=form?.elements[arg];if(!field||!window.NanumiTimeWheel)break;
      showModal((arg==='startTime'?'시작':'종료')+' 시간 선택',window.NanumiTimeWheel.render());
      window.NanumiTimeWheel.mount(modal,field.value,value=>{field.value=value;const display=form.querySelector('[data-action="post-time-open:'+arg+'"]');if(display)display.value=window.NanumiTimeWheel.format(value);field.dispatchEvent(new Event('change',{bubbles:true}));saveDraft(form);closeModal();display?.focus();});break;
    }
    case 'post-preview':showPostPreview();break;
    case 'post-draft-save':await saveTemporaryPost();break;
    case 'post-draft-load':await loadTemporaryPost();break;
    case 'post-draft-select':{
      const saved=temporaryPostList[Number(arg)];
      if(!saved||!user||saved.owner!==postDraftOwner())break;
      pendingPostDraft=saved;
      showModal('임시저장을 불러올까요?','<p>현재 작성 중인 내용을 선택한 임시저장 글로 바꿔요.</p><div class="stack">'+button('불러오기','post-draft-restore','primary')+button('계속 작성','close','soft')+'</div>');break;
    }
    case 'post-draft-restore':{
      if(pendingPostDraft?.owner!==postDraftOwner()||!user)break;
      formDraft={...pendingPostDraft.draft,_draftKey:pendingPostDraft.key};pendingPostDraft=null;temporaryPostList=[];
      closeModal();render();flash('저장한 작성 내용을 불러왔어요.');break;
    }
    case 'post-publish':{
      if(target.disabled)break;target.disabled=true;
      try{await persistPost();}catch(problem){modal.querySelector('.error').textContent=problem.message||'저장하지 못했어요. 다시 시도해 주세요.';}finally{target.disabled=false;}
      break;
    }
    case 'post-photo-delete':formDraft.photos.splice(Number(arg),1);updatePostPhotos(Math.max(0,Number(arg)-1));break;
    case 'register':formDraft=null;if(requireUser({screen:'form',current:0}))break;if(!sharingFan()){showModal('나눔하는 팬으로 참여하기','<p>나눔을 등록하려면 나눔하는 팬으로 변경해주세요.</p>'+button('역할 변경하기','role-settings','primary'));break;}
      showModal('나눔 등록','<div class="stack register-methods">'+button((activeSeason==='winter'?icon('gift'):'<img class="register-write-icon" src="assets/svg/ui-write-season.svg" alt="" aria-hidden="true">')+' 직접 글 작성','register-direct','primary')+button('Threads 글 불러오기','register-threads','soft')+'</div>');break;
    case 'register-direct':if(user&&sharingFan()){closeModal();startForm();}break;
    case 'register-threads':if(user&&sharingFan()){ownThreadsLinkEvent='';await openOwnThreads();}break;
    case 'own-threads-more':if(user&&(ownThreadsLinkEvent||sharingFan()))await openOwnThreads(true);break;
    case 'threads-link-open':{
      if(requireUser({screen:'communityThreads',current}))break;
      if(!events.some(e=>e.id===communityConcert))break;
      ownThreadsLinkEvent=communityConcert;await openOwnThreads();break;
    }
    case 'threads-link-select':{
      const item=ownThreadsOwner===authUserId&&ownThreadsPosts[Number(arg)],event=events.find(e=>e.id===ownThreadsLinkEvent);
      if(!item||!event)break;
      showModal('공연 회차에 연결','<form class="form" data-form="threads-link" data-post-id="'+esc(item.id)+'" data-event-id="'+esc(event.id)+'"><strong>'+esc(event.artist+' · '+event.name+' · '+event.round)+'</strong><p>'+esc(item.text.slice(0,280))+'</p><label><input type="checkbox" name="confirmPublic" required> 이 글은 공개 나눔글이며, 선택한 회차 목록에 요약·작성자·원문 링크를 공개합니다.</label><p class="error" role="alert"></p><button type="submit" class="btn primary">이 회차에 연결</button></form>');break;
    }
    case 'own-threads-connect':{
      try{await connectOwnThreads();}catch(error){showModal('내 Threads 연결','<p role="status">'+esc(error.message)+'</p>');}break;
    }
    case 'own-threads-select':{
      const p=ownThreadsOwner===authUserId&&ownThreadsPosts[Number(arg)];if(!p||!user||!sharingFan())break;
      await importOwnThreadsPost(p);break;
    }
    case 'threads-paste':if(user&&sharingFan())showModal('Threads 글 붙여넣기','<form class="form" data-form="threads-import"><label>게시글 내용<textarea name="body" rows="6" required maxlength="3000" placeholder="내 Threads 나눔글 내용을 붙여넣어주세요."></textarea></label><p class="helper">공연 회차·장소·시간·수량을 확인해 주세요.</p><p class="error" role="alert"></p><button class="btn primary">이 내용으로 나눔 작성</button></form>');break;
    case 'role-settings':closeModal();registration={...memberProfile(),terms:true,privacy:true,editRole:true};move('joinRole');break;
    case 'form-back':if(app.querySelector('[data-form="post"]'))saveDraft(app.querySelector('[data-form="post"]'));if(formDraft?.name||formDraft?.photos?.length){showModal('작성을 마칠까요?','<p>작성하던 내용은 이 창에서 이어서 수정할 수 있어요.</p><div class="stack">'+button('계속 작성','close','primary')+button('작성 취소','post-exit','soft')+'</div>');}else move(formDraft.id?'detail':'home');break;
    case 'post-exit':closeModal();move(formDraft.id?'detail':'home');break;
    case 'edit':if(own(p))startForm(p);break;
    case 'pick':{
      const form=document.querySelector('[data-form="post"]');
      saveDraft(form);
      mapMode=concert;concert=formDraft.event||formDraft.mapVenue||events[0]?.id;formDraft.mapVenue=concert;
      pickedPoint=formDraft.x==null?null:{x:formDraft.x,y:formDraft.y};
      showModal('장소 선택','<p class="helper pick-help" role="status">지도를 불러오고 있어요…</p>'+mapView('pick')+'<div class="stack pick-actions">'+button('지도 중심 위치 선택','pick-center','soft')+button('이 위치로 지정','confirm-pick','primary pick-confirm',pickedPoint?'':'disabled')+'</div>');
      break;
    }
    case 'pick-center':{const entry=liveMaps.get('pick');if(entry){const center=entry.map.getCenter();pickedPoint={x:Math.round(500+(center.lng-entry.venue.lng)*longitudeMeters(entry.venue)),y:Math.round(450-(center.lat-entry.venue.lat)*111320)};mapPins(entry);modal.querySelector('[data-action="confirm-pick"]').disabled=false;modal.querySelector('.pick-help').textContent='선물 마커 위치를 확인하고 지정해 주세요.';}break;}
    case 'confirm-pick':if(pickedPoint){Object.assign(formDraft,pickedPoint);const hint=app.querySelector('#post-error-location');if(hint)hint.textContent='';closeModal();showEditorLocationConfirmation();}break;
    case 'sharing-wishes':if(sharingHub())move('wishes');break;
    case 'mine-edit':{
      const item=posts.find(item=>item.id===Number(arg));
      if(sharingHub()&&item&&own(item)){previous={screen:'mine',current:0};startForm(item);}break;
    }
    case 'mine-pause':{
      const item=posts.find(item=>item.id===Number(arg));
      if(!sharingHub()||!item||!own(item)||stockBusy.has(item.id)||!['live','away'].includes(status(item)))break;
      stockBusy.add(item.id);render();
      try{if(offline||simulatedOffline)throw new Error('offline');await savePost(item,{paused:!item.paused});flash(item.paused?'자리 비움으로 변경했어요.':'나눔을 재개했어요.');}
      catch{flash('상태를 저장하지 못했어요. 다시 시도해 주세요.');}
      finally{stockBusy.delete(item.id);if(screen==='mine')render();}break;
    }
    case 'mine':if(!requireUser({screen:'mine',current})){if(feedStore&&authUserId&&!isMockSocialUser()){try{const rows=await feedStore.own(authUserId);posts=posts.filter(p=>!p.remote||p.owner!==authUserId);mergeFeed(rows);}catch{flash('내 나눔을 불러오지 못했어요. 다시 시도해 주세요.');}}move('mine');}break;
    case 'support':move('support');break;
    case 'community':inquiryMode=false;move('community');break;
    case 'community-artist-pick':{
      const name=['전체',...artists.map(a=>a[0])][Number(arg)];if(name===undefined)break;
      communityArtist=name;communityConcert='';render();break;
    }
    case 'community-concert-pick':{
      const matching=events.filter(e=>!e.archived&&isSelectableConcert(e)&&(communityArtist==='전체'||e.artist===communityArtist));
      const option=['',...matching.map(e=>e.id)][Number(arg)];if(option===undefined)break;
      communityConcert=option;if(option)await loadThreads(option);else render();break;
    }
    case 'community-threads':move('communityThreads');break;
    case 'load-threads':threadsError=false;await loadThreads(communityConcert);break;
    case 'requests':if(!requireUser({screen:'requests',current})){move('requests');await loadRequests();}break;
    case 'request-type-pick':{
      const form=target.closest('form'),type=typeNames[Number(arg)];if(!form||!type)break;
      form.elements.type.value=type;storeRequestDraft(form);render();
      app.querySelector('.request-type-dropdown>summary')?.focus();break;
    }
    case 'request-refresh':await loadRequests();if(!requestError){checkedAt=Date.now();showRefreshComplete(checkedAt);}break;
    case 'post-artist-open':openPostArtistDialog();break;
    case 'post-artist-select':{
      if(!artists.some(([name])=>name===arg))break;
      const form=app.querySelector('[data-form="post"]');if(!form)break;
      form.elements.artist.value=arg;
      form.querySelector('.post-artist-open-label').textContent=artistLabel(arg);
      form.querySelector('.post-artist-search-hint')?.remove();

      form.elements.artist.dispatchEvent(new Event('change',{bubbles:true}));
      form.querySelector('#post-error-artist').textContent='';
      queueMicrotask(clearResolvedPostWarnings);
      postArtistDialogResults();
      break;
    }
    case 'post-complete-detail':previous={screen:'home',current:0};move('detail');break;
    case 'post-complete-home':if(post())await preparePublishedHome(post());move('home');break;
    case 'request':
      requestDraft=newRequest();
      if(!requireUser({screen:'request',current}))move('request');break;
    case 'request-detail':requestId=Number(arg);move('requestDetail');if(remoteRequests())await loadRequests();break;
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
    case 'mine-refresh':if(refreshBusy)break;refreshBusy=true;updateRefreshButtons();try{if(feedStore&&authUserId&&!isMockSocialUser()){const rows=await feedStore.own(authUserId);posts=posts.filter(p=>!p.remote||p.owner!==authUserId);mergeFeed(rows);}render();checkedAt=Date.now();showRefreshComplete(checkedAt);}catch{flash('내 나눔을 불러오지 못했어요. 다시 시도해 주세요.');}finally{refreshBusy=false;updateRefreshButtons();}break;
    case 'auth-help':openAuthHelp();break;
    case 'mine-filter':mineFilter=arg;render();break;
    case 'mine-delete':{
      const item=posts.find(p=>p.id===Number(arg));if(!own(item))break;
      current=item.id;previous={screen:'mine',current:0};
      showModal('게시글을 삭제할까요?','<div class="stack"><p>'+esc(item.name)+'</p><p class="muted">삭제한 게시글은 목록과 지도에서 사라집니다.</p>'+button('취소','close','soft')+button('게시글 삭제','delete','danger')+'</div>');
      break;
    }
    case 'mine-stock':{
      const [id,delta]=parameters.map(Number),item=posts.find(p=>p.id===id);
      if(!item||!own(item)||!sharingFan()||stockBusy.has(id)||![-1,1].includes(delta))break;
      const remaining=item.remaining+delta;if(remaining<0||remaining>item.total)break;
      stockBusy.add(id);render();
      try{
        if(offline||simulatedOffline)throw new Error('offline');
        await savePost(item,{remaining});
        if(remaining===0)flash('남은 수량이 0개여서 나눔이 종료됐어요.');
      }catch{flash('수량을 저장하지 못했어요. 기존 수량을 유지합니다. 다시 시도해 주세요.');}
      finally{stockBusy.delete(id);if(screen==='mine')render();}
      break;
    }
    case 'quick-quantity':{
      const item=post(),amount=Number(arg);if(!own(item)||stockBusy.has(item.id)||![1,5].includes(amount)||item.remaining<amount)break;
      stockBusy.add(item.id);app.querySelectorAll('[data-action^="quick-quantity:"]').forEach(button=>button.disabled=true);
      try{await savePost(item,{remaining:item.remaining-amount});flash(amount+'개 나눔을 반영했어요.');}
      catch{flash('수량을 저장하지 못했어요. 새로고침 후 다시 시도해 주세요.');}
      finally{stockBusy.delete(item.id);if(screen==='detail'&&current===item.id)render();}
      break;
    }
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
          const saved=await savePost(p,{paused:!p.paused});
          render();
          flash(statusText[status(saved)]+' 상태로 변경했습니다.');
        } catch { flash('상태를 저장하지 못했습니다. 다시 시도해주세요.'); }
      }break;
    case 'confirm':if(own(p))showModal(arg==='end'?'나눔을 종료할까요?':'게시글을 삭제할까요?','<div class="stack"><p class="muted">'+(arg==='end'?'종료된 나눔은 종료 상태로 표시됩니다.':'삭제한 게시글은 목록과 지도에서 사라집니다.')+'</p>'+button(arg==='end'?'나눔 종료':'게시글 삭제',arg,'danger')+'</div>');break;
    case 'end':case 'delete':
      if(own(p)){
        if(offline||simulatedOffline){flash('저장하지 못했습니다. 연결을 확인해주세요.');break;}
        try {
          if(action==='end'){await savePost(p,{ended:true});closeModal();render();flash('나눔을 종료했습니다.');}
          else{
            if(p.remote)await feedStore.remove(p.id);
            const next=posts.filter(item=>item.id!==p.id);
            write('posts',next);
            posts=next;closeModal();restore(previous);flash('게시글을 삭제했습니다.');
          }
        } catch { flash('변경사항을 저장하지 못했습니다. 다시 시도해주세요.'); }
      }break;
    case 'detail-refresh':refresh('detail');break;
    case 'photo-zoom':break;
    case 'detail-slide':{
      const gallery=target.closest('.detail-gallery'),index=Number(arg);
      detailPhotoSelection={id:post()?.id,index};
      [...gallery.querySelector('.detail-slides').children].forEach((slide,i)=>slide.hidden=i!==index);
      gallery.querySelectorAll('.detail-photo-tab').forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
      drawMaps();
      break;
    }
    case 'map-list':if(arg==='all'){if(feedStore){try{await loadMapFeed();}catch{flash('지도를 새로 불러오지 못했어요.');}}}if(arg==='wishes'&&requireUser({screen:'map',current,action:'map-wishes'}))break;mapWishOnly=arg==='wishes';selected=[];mapSelection.clear();render();fitAllMapGiveaways();break;
    case 'map-refresh':await refresh('map');break;
    case 'locate':{
      closeModal();
      const item=posts.find(p=>p.id===Number(arg));
      if(!item)break;
      concert=item.event;mapReset();
      radius=mapRadii.find(n=>Math.hypot(item.x-500,item.y-450)<=n&&n>=radius)||1000;
      if(status(item)==='ended')includeClosed=true;
      mapSelection.expanded.add(item.id);selected=mapSelection.choose(item.id);move('map');focusMap(item,16);
      if(status(item)==='upcoming')flash('예정된 나눔의 위치입니다.');
      break;
    }
    case 'marker':selectMapPost(Number(arg));break;
    case 'map-card-select':{const target=app.querySelector('.map-result[data-map-card="'+arg+'"] [data-action^="detail:"]');if(target)target.click();break;}
    case 'map-place-list':openMapPlaceList();break;
    case 'map-place-pick':selectMapPlacePost(Number(arg));break;
    case 'region-cluster':{
      const entry=liveMaps.get('full'),group=entry?.regionalGroups?.[Number(arg)];if(!group)break;
      closeModal();
      const ids=group.posts.map(post=>post.id);
      if(group.venueStage){expandMapGroup(ids);}
      else{
        entry.regroupStage=null;entry.venueGroupIds=new Set(ids);entry.groupOpenedByUser=false;entry.gatherViewport=false;
        selected=[];mapSelection.reset();
        app.querySelectorAll('.map-dock,.map-card-close,.map-group-navigation').forEach(node=>node.remove());
        mapPins(entry);
        focusExpandedGroup(ids,14);
        saveCurrentView();
      }
      break;
    }
    case 'summer-region':{
      const entry=liveMaps.get('full');if(!entry)break;
      const ids=arg.split(',').map(Number);entry.summerRegionIds=new Set(ids);
      entry.focusedPostId=null;mapSelection.reset();selected=[];mapCardRequested=false;
      app.querySelectorAll('.map-dock,.map-card-close,.map-group-navigation').forEach(n=>n.remove());
      mapPins(entry);focusExpandedGroup(ids,14,{venueGroups:true});saveCurrentView();break;
    }
    case 'winter-region':{
      const entry=liveMaps.get('full');if(!entry?.winterClusters)break;
      entry.map.stop();
      const ids=arg.split(',').map(Number);
      const wanted=new Set(ids),venues=new Map(events.map(e=>[e.id,e]));
      const locations=new Set(mapPosts('full').filter(post=>wanted.has(post.id)).map(post=>{
        const origin=venues.get(post.mapVenue||post.concertEvent||post.event)||entry.venue;
        return origin.lng+'|'+origin.lat;
      }));
      // A region with one venue has no intermediate venue choice to make.
      if(locations.size===1){expandMapGroup(ids);break;}
      entry.winterClusters.regionSnapshot=entry.winterClusters.lastPins;
      entry.winterClusters.regionMembers=new Set(ids);entry.winterVenueScope=true;
      entry.focusedPostId=null;entry.groupOpenedByUser=true;entry.gatherViewport=false;entry.regroupStage=null;
      mapSelection.reset();selected=[];mapCardRequested=false;
      app.querySelectorAll('.map-dock,.map-card-close,.map-group-navigation').forEach(node=>node.remove());
      mapPins(entry);focusExpandedGroup(ids,16,{venueGroups:true});saveCurrentView();break;
    }
    case 'cluster':{expandMapGroup(arg.split(',').map(Number));break;}
    case 'map-card-close':hideMapGiveaways();break;
    case 'map-center':{
      if(arg==='nearby'&&!nearby){if(!locationConsent.open)locationConsent.showModal();break;}
      mapCenterMode=arg;selected=[];mapSelection.clear();render();focusMap(mapSearchCenter());break;
    }
    case 'zoom-in':setZoom(target,1);break;
    case 'zoom-out':setZoom(target,-1);break;
    case 'editor-location-deny':{
      write('location-permission','denied');
      const node=target.closest('[data-map]');node?.querySelector('.editor-location-consent')?.remove();
      const entry=liveMaps.get(node?.dataset.map);
      entry?.location?.stop();
      if(entry?.venue)entry.map.easeTo({center:venueCenter(entry.venue),zoom:17});
      break;
    }
    case 'editor-location-allow':
    case 'editor-location':{
      const node=target.closest('[data-map]');
      if(action==='editor-location'&&read('location-permission','')!=='allowed'){
        if(!node.querySelector('.editor-location-consent'))node.insertAdjacentHTML('beforeend','<div class="editor-location-consent"><p>위치 권한을 허용하겠습니까?</p><div>'+button('허용','editor-location-allow','primary')+button('허용 안 함','editor-location-deny','soft')+'</div></div>');
        break;
      }
      write('location-permission','allowed');node?.querySelector('.editor-location-consent')?.remove();
      const entry=liveMaps.get(node?.dataset.map);
      if(entry?.location)entry.location.request();else flash('지도 연결을 확인한 뒤 다시 눌러 주세요.');
      break;
    }
    case 'notification-consent':
      if(!notificationConsent.open)break;
      write('notification-permission',arg);
      write('notification-permission:'+user,arg);
      notificationConsent.close();
      break;
    case 'location':
      if(screen==='map' && event() && !locationConsent.open)locationConsent.showModal();
      break;
    case 'location-deny':
      write('location-permission','denied');
      locationConsent.close();
      locationRequest++;
      nearby=null;
      mapCenterMode='venue';
      resetMapCamera();
      render();
      document.querySelector('[data-action="location"]')?.focus();
      break;
    case 'location-allow':{
      if(!locationConsent.open)break;
      locationConsent.close();
      write('location-permission','allowed');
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
        mapCenterMode='nearby';selected=[];mapSelection.clear();
        render();
        focusMap(nearby);
        flash('현재 위치를 중심으로 주변 나눔을 표시했어요.');
      },error=>{
        if(!isCurrent())return;
        nearby=null;
        mapCenterMode='venue';
        resetMapCamera();
        render();
        flash(error.code===1?'위치 권한이 꺼져 있어 공연장을 중심으로 표시합니다.':'현재 위치를 확인할 수 없어 공연장을 중심으로 표시합니다.');
      },{timeout:7000});
      break;
    }
  }
});
notificationConsent.addEventListener('close',()=>{notificationConsent.querySelector('[data-action="notification-exit"]')?.remove();restoreAfterAuth();});
modal.addEventListener('click',event=>{
  if(!modal.open||!modal.classList.contains('season-theme-dialog'))return;
  if(event.target.closest('.season-theme-card,[data-action]'))return;
  event.preventDefault();event.stopPropagation();closeModal();
});
modal.addEventListener('close',()=>{
  if(mapMode!==undefined){
    concert=mapMode;mapMode=undefined;
    removeMap('pick');pickedPoint=null;
    render();
  }
});
async function signupWithPolicy(email,password){
  const redirectTo=hotspotSignup?'http://127.0.0.1:18083/':location.origin+location.pathname;
  // Signup is anonymous: do not wait for an unrelated saved session to refresh.
  const signupClient=window.supabase.createClient(authConfig.url,authConfig.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'nanumi-signup-request'}});
  const {data:payload,error}=await loginStepTimeout(signupClient.functions.invoke('nanumi-signup',{body:{email,password,redirectTo}}),20000,'인증메일 발송 응답이 늦어지고 있어요. 메일함을 먼저 확인한 뒤 다시 시도해 주세요.');
  if(error){
    const response=error.context;
    const status=typeof response?.status==='number'?response.status:0;
    let code;
    if(typeof response?.json==='function'){
      try{
        const body=await response.json();
        const reported=body?.error?.code||body?.code;
        if(typeof reported==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(reported))code=reported;
      }catch{/* A gateway can return HTML or an empty body. */}
    }
    return {data:{user:null,session:null},error:{status,code:code||(status===429?'over_request_rate_limit':status?'signup_http_error':'signup_connection_failed')}};
  }
  if(payload?.error)return {data:{user:null,session:null},error:payload.error};
  if(!payload?.data?.user)throw new Error('회원가입 응답을 확인하지 못했어요.');
  if(payload.data.session)return {data:{user:null,session:null},error:{code:'confirmation_required'}};
  return {data:payload.data,error:null,verificationCheck:payload.verificationCheck||null};
}
function usablePassword(value){return value.length>=8&&/[A-Za-z]/.test(value)&&/[0-9]/.test(value)&&/[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/.test(value);}
function updatePasswordFeedback(form){
  const password=form.elements.password.value,confirm=form.elements.passwordConfirm.value,usable=usablePassword(password),match=Boolean(confirm)&&confirm===password;
  const guide=form.querySelector('#password-guide'),confirmation=form.querySelector('#password-match');
  const clover=form.querySelector('[data-password-clover]');if(clover)clover.hidden=!usable;
  const confirmClover=form.querySelector('[data-confirm-clover]');if(confirmClover)confirmClover.hidden=!(usable&&match);
  guide.textContent=!password?'영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.':usable?'사용 가능한 비밀번호예요.':'사용할 수 없는 비밀번호예요. 영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.';
  guide.dataset.state=!password?'idle':usable?'valid':'invalid';
  confirmation.textContent=!confirm?'':!match?'비밀번호가 달라요. 다시 확인해 주세요.':usable?'비밀번호가 일치해요.':'위 비밀번호의 조건을 먼저 확인해 주세요.';
  confirmation.dataset.state=!confirm?'idle':usable&&match?'valid':'invalid';
  if(password&&!usable)form.elements.password.setAttribute('aria-invalid','true');else form.elements.password.removeAttribute('aria-invalid');
  if(confirm&&!match)form.elements.passwordConfirm.setAttribute('aria-invalid','true');else form.elements.passwordConfirm.removeAttribute('aria-invalid');
}
let validationHintId=0;
function clearInputHint(field){
  const hintId=field.dataset.validationHint;
  if(!hintId)return;
  document.getElementById(hintId)?.remove();
  const described=(field.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==hintId);
  if(described.length)field.setAttribute('aria-describedby',described.join(' '));else field.removeAttribute('aria-describedby');
  field.removeAttribute('aria-invalid');delete field.dataset.validationHint;
}
function inputHintText(field){
  const label=field.getAttribute('aria-label')||[...(field.labels?.[0]?.childNodes||[])].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ')||'필수 항목';
  const validity=field.validity;
  const last=label.charCodeAt(label.length-1),particle=last>=0xac00&&last<=0xd7a3&&(last-0xac00)%28===0?'를':'을';
  if(validity.valueMissing){
    if(field.type==='checkbox')return '계속하려면 이 항목을 확인해 주세요.';
    if(field.name==='passwordConfirm')return '비밀번호를 한 번 더 입력해 주세요.';
    return label+particle+(field.tagName==='SELECT'?' 선택해 주세요.':' 입력해 주세요.');
  }
  if(validity.typeMismatch&&field.type==='email')return '이메일 주소를 다시 확인해 주세요. 예: myday@example.com';
  if(validity.rangeUnderflow)return field.min+' 이상으로 입력해 주세요.';
  if(validity.rangeOverflow)return field.max+' 이하로 입력해 주세요.';
  if(validity.tooShort)return field.minLength+'자 이상으로 입력해 주세요.';
  if(validity.tooLong)return field.maxLength+'자 이내로 입력해 주세요.';
  if(validity.stepMismatch||validity.badInput)return '입력한 숫자나 날짜를 다시 확인해 주세요.';
  return '입력 내용을 다시 확인해 주세요.';
}
document.addEventListener('invalid',e=>{
  const field=e.target;
  if(!field.form?.matches('[data-form]'))return;
  e.preventDefault();
  clearInputHint(field);
  const hint=document.createElement('span');
  hint.id='nanumi-input-hint-'+(++validationHintId);hint.className='nanumi-input-hint';hint.setAttribute('role','alert');
  hint.textContent=inputHintText(field);(field.closest('label')||field).insertAdjacentElement('afterend',hint);
  field.dataset.validationHint=hint.id;field.setAttribute('aria-invalid','true');
  field.setAttribute('aria-describedby',((field.getAttribute('aria-describedby')||'')+' '+hint.id).trim());
  if(field.form.querySelector(':invalid')===field)field.focus();
},true);
document.addEventListener('input',e=>{
  if(e.target.form?.dataset.form==='post')queueMicrotask(clearResolvedPostWarnings);
  if(e.target.name==='profileNickname'&&profileDraft){profileDraft.nickname=e.target.value;profileDraft.nicknameCheckMessage='';const status=e.target.form?.querySelector('.profile-nickname-status');if(status)status.textContent='';}
  if(e.target.id==='autumn-map-artist-search'){renderAutumnMapArtists();return;}
 if(e.target.id==='community-search')e.target.closest('details').querySelectorAll('.request-type-option').forEach(b=>{b.style.display=matchesArtistSearch(b.textContent,normalizeArtistSearch(e.target.value))?'':'none';});
  if(e.target.dataset.validationHint)clearInputHint(e.target);
  if(e.target.form?.dataset.form==='signup'&&['password','passwordConfirm'].includes(e.target.name))updatePasswordFeedback(e.target.form);
  if(e.target.id==='artist-search')artistResults();
  if(e.target.id==='post-artist-dialog-search')postArtistDialogResults();
  if(e.target.form?.dataset.form==='post'){
    e.target.removeAttribute('aria-invalid');if(e.target.dataset.requiredPlaceholder!==undefined){e.target.placeholder=e.target.dataset.requiredPlaceholder;delete e.target.dataset.requiredPlaceholder;}const hint=e.target.form.querySelector('#post-error-'+e.target.name);if(hint)hint.textContent='';
    if(e.target.name==='total'){const remaining=e.target.form.elements.remaining;if(remaining){remaining.max=e.target.value;if(!formDraft?.id)remaining.value=e.target.value;}}
  }
});
document.addEventListener('change',async e=>{
  if(e.target.form?.dataset.form==='post')setTimeout(clearResolvedPostWarnings,0);
  if(e.target.name==='avatar'&&registration){const file=e.target.files?.[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024){flash('JPG·PNG·WebP 사진을 2MB 이하로 선택해 주세요.');e.target.value='';return;}registration.nickname=e.target.form.elements.nickname.value;registration.sourcePhoto=await fileData(file);openAvatarAdjust();return;}

  if(e.target.name==='role'&&e.target.form?.dataset.form==='join-role')updateRoleSaveControl();
  if(e.target.dataset.notification){await saveNotificationToggle(e.target);return;}
  if(e.target.name==='profileAvatar'&&profileDraft){
    const file=e.target.files?.[0];if(!file)return;
    profileDraft.nickname=e.target.form.elements.profileNickname.value;
    if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>2*1024*1024){flash('JPG·PNG·WebP·GIF 사진을 2MB 이하로 선택해 주세요.');e.target.value='';return;}
    const key=user,draft=profileDraft;const source=await fileData(file);e.target.value='';
    if(user!==key||profileDraft!==draft||screen!=='profileSettings')return;
    openAvatarAdjust({source,onApply:async canvas=>{
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
      if(!blob)throw new Error('사진을 처리하지 못했어요. 다시 시도해 주세요.');
      if(user!==key||profileDraft!==draft||screen!=='profileSettings')return;
      draft.nickname=app.querySelector('[name="profileNickname"]')?.value??draft.nickname;
      draft.file=new File([blob],'profile-avatar.jpg',{type:'image/jpeg'});draft.photo=canvas.toDataURL('image/jpeg',.9);draft.photoRemoved=false;render();
    }});
    return;
  }
  if(e.target.form?.dataset.form==='post'&&['progress','date','startTime','endTime','remaining'].includes(e.target.name)){
    const form=e.target.form,data=new FormData(form),progress=String(data.get('progress'));
    const start=Date.parse(data.get('date')+'T'+data.get('startTime')),end=Date.parse(data.get('date')+'T'+data.get('endTime'));
    form.elements.progress.dataset.status=status({ended:progress==='ended',paused:progress==='away',remaining:Number(data.get('remaining')),start,end});
  }
  if(e.target.dataset.validationHint)clearInputHint(e.target);
  if(e.target.name==='gallery'&&e.target.form?.dataset.form==='post'){postPhotoTask=addPostPhotos(e.target);return;}
  if(e.target.name==='artist'&&e.target.form?.dataset.form==='post'){
    saveDraft(e.target.form);formDraft.event='';
    e.target.form.elements.event.innerHTML='<option value="">공연 회차 선택 안 함</option>'+eventOptions('',postFormEvents().filter(event=>event.artist===e.target.value),true);
  }
  if(e.target.matches('input[type="file"]'))e.target.classList.toggle('has-file',Boolean(e.target.files?.length));
  if(e.target.form?.dataset.form==='join-terms'){
    const form=e.target.form;
    if(e.target.name==='all')form.querySelectorAll('input:not([name="all"])').forEach(input=>input.checked=e.target.checked);
    form.elements.all.checked=['terms','privacy','marketing'].every(name=>form.elements[name].checked);
    if(registration){for(const name of ['terms','privacy','marketing'])registration[name]=form.elements[name].checked;write('signup-draft:'+user,registration);}
  }
  if(e.target.id==='agency')artistResults();
  switch(e.target.dataset.change){
    case 'map-radius':setMapRadius(Number(e.target.value));break;
    case 'closed':
      includeClosed=e.target.checked;
      render();
      app.querySelector('[data-change="closed"]')?.focus({preventScroll:true});
      break;
    case 'request-type':storeRequestDraft(e.target.form);render();break;
    case 'community-artist':communityArtist=e.target.value;communityConcert='';render();break;
    case 'community-concert':communityConcert=e.target.value;render();break;
  }
  if(e.target.name==='event'&&e.target.form?.dataset.form==='post'){
    saveDraft(e.target.form);
    if(formDraft.event){formDraft.mapVenue=formDraft.event;formDraft.x=null;formDraft.y=null;}
    const mapNode=app.querySelector('[data-map="editor"]');
    if(mapNode){removeMap('editor');mapNode.outerHTML=editorLocationMap();drawMaps();}
  }
});
document.addEventListener('submit',async e=>{
  const form=e.target, mode=form.dataset.form;
  if(!mode||['password-help','password-reset'].includes(mode))return;
  e.preventDefault();
  const data=new FormData(form);
  const error=message=>{form.querySelector('.error').textContent=message;};
  if(mode==='hotspot-verify-email'){
    if(!hotspotSignup||!pendingVerificationEmail()||user)return;
    if(!authClient)return error('인증 연결을 준비하고 있어요. 잠시 후 다시 눌러주세요.');
    const submit=form.querySelector('button[type="submit"]');
    if(submit.disabled)return;
    const token=signupVerificationToken(String(data.get('confirmationUrl')||'').trim(),authConfig.url);
    if(!token)return error('메일에서 나누미의 가입 인증 링크를 복사해 붙여넣어 주세요.');
    submit.disabled=true;error('');
    try{
      const verifier=window.supabase.createClient(authConfig.url,authConfig.publishableKey,{auth:{
        storageKey:'nanumi-signup-verification',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,
      }});
      const {data:verified,error:problem}=await loginStepTimeout(verifier.auth.verifyOtp(token),12000,'인증을 확인하지 못했어요.');
      if(!problem&&verified.session){
        if(!user&&await showEmailVerificationComplete(verified.session))return;
        return error('가입에 사용한 이메일의 인증 링크를 확인해 주세요.');
      }
      error('인증 링크가 만료되었거나 이미 사용됐어요. 인증을 마쳤다면 이메일로 로그인해 보세요.');
    }catch{error('인증 서버에 연결하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');}
    finally{form.reset();submit.disabled=false;}
    return;
  }
  if(mode==='profile-settings'){
    if(!user||!profileDraft||profileSaving)return;
    const name=String(data.get('profileNickname')||'').trim(),key=user,submit=form.querySelector('[type="submit"]');
    profileSaving=true;submit.disabled=true;submit.textContent='저장 중…';
    try{
      if(!validNickname(name))throw new Error('닉네임은 한글·영문·숫자·밑줄 2~12자로 입력해주세요.');
      if(demoAuth||isMockSocialUser())await checkNickname(name);
      let profile;
      if(demoAuth||isMockSocialUser())profile={...memberProfile(),nickname:name,photo:profileDraft.photo||''};
      else{
        const row=await new window.NanumiAccount(authClient).saveProfile({nickname:name,file:profileDraft.file,currentPhoto:profileDraft.photoRemoved?'':memberProfile()?.photo||''});
        profile={nickname:row.nickname,photo:row.photo_url,role:row.role,marketing:row.marketing,completed:true};
      }
      if(user!==key)return;
      write('profile:'+key,profile);const owners=read('nickname-owners',{});for(const nickname of Object.keys(owners))if(owners[nickname]===key)delete owners[nickname];owners[name.toLowerCase()]=key;write('nickname-owners',owners);profileDraft=null;move('my');flash('프로필을 저장했어요.');
    }catch(problem){if(user===key&&screen==='profileSettings')error(problem.message||'프로필을 저장하지 못했어요.');}
    finally{profileSaving=false;submit.disabled=false;submit.textContent='저장';}
    return;
  }
  if(mode==='threads-link'){
    if(!user||!data.get('confirmPublic'))return error('공개 안내에 동의해 주세요.');
    const submit=form.querySelector('[type="submit"]');submit.disabled=true;
    try{await ownThreadsRequest('link','POST',{postId:form.dataset.postId,eventId:form.dataset.eventId,confirmPublic:true});const event=events.find(e=>e.id===form.dataset.eventId);closeModal();if(event){communityArtist=event.artist;communityConcert=event.id;move('communityThreads');await loadThreads(event.id);}flash('선택한 공연 회차에 연결했어요.');}
    catch(problem){error(problem.message||'연결하지 못했어요.');}finally{submit.disabled=false;}return;
  }
  if(mode==='threads-import'){
    if(!user||!sharingFan())return error('나눔하는 팬으로 로그인해주세요.');
    const body=String(data.get('body')||'').trim();if(!body)return error('게시글 내용을 입력해주세요.');
    closeModal();startForm();formDraft.source='threads';formDraft.description=body;formDraft.name=body.split('\n')[0].slice(0,70);render();return;
  }
  if(mode==='contact'){
    if(!user)return error('로그인 후 이용해주세요.');
    const body=String(data.get('body')||'').trim();
    if(!body||body.length>1000)return error('문의 내용을 1~1000자로 입력해주세요.');
    write('inquiries',[...read('inquiries',[]),{id:Date.now(),post:current,sender:user,body}]);
    closeModal();flash('문의 미리보기를 저장했어요.');return;
  }
  if(mode.startsWith('join-')){
    if(!user||!registration)return error('로그인 후 다시 시도해주세요.');
    const submit=form.querySelector('button.primary');
    if(submit.disabled)return;
    submit.disabled=true;updateRoleSaveControl();
    try{
      if(mode==='join-terms'){
        if(!data.has('terms')||!data.has('privacy'))return error('필수 약관에 모두 동의해주세요.');
        const acceptedAt=new Date().toISOString();
        await saveSignupProgress('terms',{acceptedAt,privacyAcceptedAt:acceptedAt,policyVersion:'2026-12-10',marketing:data.has('marketing')});
        Object.assign(registration,{terms:true,privacy:true,marketing:data.has('marketing')});
        write('signup-draft:'+user,registration);move('joinProfile');
      }else if(mode==='join-profile'){
        const name=String(data.get('nickname')||'').trim();
        if(registration.checkedNickname!==name)return error('닉네임 중복 확인을 눌러주세요.');
        await checkNickname(name);
        const photo=data.get('avatar');
        if(photo?.size&&!registration.photo){
          if(!photo.type.startsWith('image/')||photo.size>2*1024*1024)return error('프로필 사진은 2 MB 이하의 이미지로 선택해주세요.');
          registration.photo=await fileData(photo);
        }
        registration.nickname=name;
        await saveSignupProfile();
        write('signup-draft:'+user,registration);move('joinRole');
      }else if(mode==='join-role'){
        const role=data.get('role');
        if(!['receiver','giver'].includes(role))return error('역할을 선택해주세요.');
        registration.role=role;
        if(registration.editRole){
          await finishRegistration(favorites[user]||[]);registration=null;move('my');flash('역할을 변경했어요.');
        }else if(registration.interestsChosen||read('onboarded:'+user,false)){
          await finishRegistration(favorites[user]||[]);signupFlow=false;move('joinComplete');
        }else{write('signup-draft:'+user,registration);openInterests(true);}
      }
    }catch(problem){error(problem.message||'저장하지 못했어요. 다시 시도해주세요.');}
    finally{submit.disabled=false;updateRoleSaveControl();}
    return;
  }
  if(mode==='signup-code'){e.preventDefault();await submitSignupCode();return;}
  if(mode==='login'||mode==='signup'){
    const email=String(data.get('email')).toLowerCase().trim();
    const password=String(data.get('password'));
    const signup=mode==='signup';
    logoutRequested=false;
    if(signup&&!usablePassword(password))return error('비밀번호는 영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.');
    if(signup&&password!==String(data.get('passwordConfirm')))return error('비밀번호가 일치하지 않아요. 다시 확인해 주세요.');
    const submit=form.querySelector('button.btn.primary');
    if(submit.disabled)return;
    submit.disabled=true;
    const submitLabel=submit.textContent;
    submit.setAttribute('aria-busy','true');
    submit.textContent=signup?'인증메일 보내는 중…':'로그인 중…';
    error('');
    try {
      if(!signup)await loginStepTimeout(authLogoutTask,15000,'이전 로그아웃을 마무리하고 있어요. 잠시 후 다시 눌러 주세요.');
      if(!signup&&!authClient)await loginStepTimeout(authReady,15000,'인증 연결 파일을 불러오지 못했어요. 새로고침해 주세요.');
      if(demoAuth){
        const message=await submitLocalAuth(email,password,signup);
        if(message)error(message);

        return;
      }
      if((!signup&&!authClient)||(signup&&!window.supabase?.createClient))return error('인증 준비 실패 · '+(authInitializationIssue||'연결 파일을 불러오지 못했어요.'));
      if(!signup)localStorage.removeItem('nanumi-email-verification-pending');
      const result=signup
        ? await signupWithPolicy(email,password)
        : await loginStepTimeout(authClient.auth.signInWithPassword({email,password}),15000,'로그인 응답이 지연되고 있어요. 네트워크 연결을 확인하고 다시 시도해 주세요.');
      if(result.error){
        const messages={
          invalid_credentials:'이메일 또는 비밀번호를 확인해주세요.',
          email_not_confirmed:'받은 이메일에서 주소를 확인한 뒤 로그인해주세요.',
          over_email_send_rate_limit:'이메일 요청이 많습니다. 잠시 후 다시 시도해주세요.',
          over_request_rate_limit:'요청이 많습니다. 잠시 후 다시 시도해주세요.',
          weak_password:'영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.',
          signup_unavailable:'가입 요청이 많거나 서버가 응답하지 않아요. 잠시 후 다시 시도해 주세요.',
          signup_connection_failed:'인증 메일을 요청하지 못했어요. 아이폰에서 인터넷 연결을 확인해 주세요.',
          email_address_not_authorized:'인증 서버의 메일 발송 설정에서 이 이메일 주소를 허용하지 않아요.',
          email_address_invalid:'이메일 주소를 다시 확인해 주세요.',
          redirect_not_allowed:'앱 주소를 확인하지 못했어요. 나누미 로그인 화면을 다시 열어 주세요.',
          user_already_exists:'이미 가입한 이메일이에요. 이메일 로그인이나 기존 소셜 로그인을 이용해 주세요.',
          email_exists:'이미 가입한 이메일이에요. 이메일 로그인이나 기존 소셜 로그인을 이용해 주세요.',
        };
        const problem=result.error;
        const networkFailure=problem.name==='AuthRetryableFetchError'||/failed to fetch|network|load failed|fetch failed/i.test(problem.message||'');
        const legacyInvalid=/invalid login credentials/i.test(problem.message||'');
        const detail=String(problem.code||problem.name||'unknown').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60);
        const status=Number(problem.status)||0;
        if(signup)return error((messages[problem.code]||'회원가입 서버가 요청을 완료하지 못했어요.')+' (오류: '+detail+(status?' / '+status:'')+')');
        return error(messages[problem.code] || (legacyInvalid?'이메일 또는 비밀번호를 확인해주세요.':networkFailure?'인증 서버에 연결하지 못했어요. 인터넷 연결과 브라우저의 연결 차단 여부를 확인해 주세요.':status===429?'로그인 요청이 많아요. 잠시 후 다시 시도해 주세요.':status>=500?'인증 서버에서 오류가 발생했어요. 잠시 후 다시 시도해 주세요.':'로그인에 실패했어요.')+' (오류: '+detail+(status?' / '+status:'')+')');
      }
      if(signup&&result.data.user&&Array.isArray(result.data.user.identities)&&result.data.user.identities.length===0){
        return error('이미 가입한 이메일이에요. 이메일 로그인이나 기존 소셜 로그인을 이용해 주세요.');
      }
      if(!result.data.session){
        sessionStorage.setItem('nanumi-signup-return',JSON.stringify({email,target:authReturn,previous}));
        if(signup){sessionStorage.removeItem('nanumi-email-verification-notice');localStorage.removeItem('nanumi-email-verification-completed');localStorage.setItem('nanumi-email-verification-pending',JSON.stringify({email,verificationCheck:result.verificationCheck||null,mode:'otp',resendAt:Date.now()+60000,expiresAt:Date.now()+60000}));}
        form.reset();
        if(signup)updatePasswordFeedback(form);
        if(signup){render();updateSignupCodeWait();return;}
        return error('인증 메일을 확인해주세요. 이메일 확인 후 서비스를 이용할 수 있어요.');
      }
      const account=result.data.session.user;
      const profileTask=loginStepTimeout(restoreServerProfile(account),10000,'로그인은 확인됐지만 프로필을 불러오지 못했어요. 다시 로그인해 주세요.');
      if(!signup){
        const remember=form.querySelector('[data-action="remember-login"]')?.getAttribute('aria-pressed')==='true';
        void window.NanumiLoginMemory.saveAfterLogin({email,password,remember}).catch(()=>{});
      }
      authUserId=account.id;
      restoreArtistPreferences(account);
      const loginUrl=new URL(location.href);loginUrl.searchParams.delete('ui-preview');loginUrl.hash='';
      history.replaceState({},'',loginUrl.pathname+loginUrl.search);
      write('intro-completed',true);
      await profileTask;
      const pending=JSON.parse(sessionStorage.getItem('nanumi-signup-return') || 'null');
      if(pending?.email===account.email && pending.target && Object.hasOwn(screens,pending.target.screen)){
        authReturn=pending.target;
        previous=pending.previous;
        sessionStorage.removeItem('nanumi-signup-return');
      }
      completeLogin(account.email,signup||Boolean(account.user_metadata?.nanumi_onboarding&&!read('onboarded:'+account.email,false)));
      void initializeFeed().then(()=>{if(['home','map'].includes(screen))render();}).catch(()=>flash('나눔 목록을 불러오지 못했어요. 새로고침해 주세요.'));
    }catch(problem){
      error('로그인 처리 실패 · '+authFailureDetail(problem));
    }finally{
      submit.disabled=false;submit.textContent=submitLabel;submit.removeAttribute('aria-busy');
    }
    return;
  }
  if(mode==='post'){
    const submit=form.querySelector('[type="submit"]');if(submit.disabled||postSaving)return;
    submit.disabled=true;const label=submit.textContent;submit.setAttribute('aria-busy','true');
    try{
      await postPhotoTask;
      if(!form.isConnected)return;
      saveDraft(form);
      if(!postFieldErrors(form,validatePostForm(form)))return;
      error('');submit.textContent='등록하고 있어요…';
      await persistPost();
    }catch(problem){error(problem.message||'나눔을 저장하지 못했어요. 다시 시도해 주세요.');}
    finally{submit.disabled=false;submit.textContent=label;submit.removeAttribute('aria-busy');}
    return;
  }
  if(mode==='quantity'){
    const postId=current;
    const remaining=Number(data.get('remaining'));
    const save=async()=>{
      if(!form.isConnected||screen!=='detail'||current!==postId)return;
      if(failNext||offline||simulatedOffline){
        failNext=false;
        return error('저장하지 못했습니다. 기존 수량을 유지합니다. 다시 시도해주세요.');
      }
      let latest=localPostPreview?posts:read('posts',posts);
      if(post()?.remote&&feedStore){
        try{const row=await feedStore.get(postId);if(row){mergeFeed([row]);latest=posts;}}catch{return error('최신 수량을 확인하지 못했어요. 다시 시도해주세요.');}
      }
      const p=latest.find(item=>item.id===postId);
      if(!own(p))return error('작성자만 수량을 수정할 수 있습니다.');
      try {
        if(conflictNext){
          conflictNext=false;
          const simulated={...p,remaining:Math.max(0,p.remaining-1),version:Math.max(Date.now(),p.version+1)};
          write('posts',latest.map(item=>item.id===p.id?simulated:item));
        }
        if(Number(form.dataset.version)!==p.version||!p.remote&&!localPostPreview&&read('posts',latest).find(item=>item.id===p.id)?.version!==p.version){
          form.querySelector('[type="submit"]').disabled=true;
          form.querySelector('[data-action="quantity-latest"]').hidden=false;
          return error('다른 곳에서 먼저 수정했습니다. 최신 수량을 확인한 뒤 다시 수정해주세요.');
        }
        if(!String(data.get('remaining')??'').trim()||!Number.isInteger(remaining)||remaining<0||remaining>p.total){
          return error('0개 이상, 전체 수량 이하로 입력해주세요.');
        }
        await savePost(p,{remaining},latest);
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
    if(isInfoRequest(requestDraft.type)&&requestDraft.link?.trim()&&!link)return error('공식 공지 링크를 올바른 주소로 입력해주세요.');
    if(requestSaving)return;requestSaving=true;
    const submit=form.querySelector('button.btn.primary');if(submit)submit.disabled=true;
    try{
      let saved;
      if(remoteRequests())saved=requestRow(await new window.NanumiRequests(authClient).create({...requestDraft,link}));
      else if(demoAuth||isMockSocialUser())saved={...requestDraft,link,id:Date.now(),user,date:Date.now(),status:'접수',unreadByAdmin:true};
      else throw new Error('로그인이 만료됐어요.');
      const next=[...requests,saved];if(!saved.remote&&!localPostPreview)write('requests',next);
      requests=next;requestDraft=null;move('requests');flash('요청이 접수됐습니다.');
    }catch{error('요청을 저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');}
    finally{requestSaving=false;if(submit)submit.disabled=false;}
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
window.addEventListener('resize',()=>{
  if(screen==='onboarding')render();
  else if(screen==='interests')fitArtistTypeNames();
  else {updateMapCloverNavigation();drawMaps();}
});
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
// Recover a stalled startup to the login chooser without deleting saved data.
setTimeout(()=>{
  if(screen!=='boot'||restoringInitialView)return;
  move('login');
},12000);
// A slow authentication service should not leave a blank loading screen.
setTimeout(()=>{if(screen==='boot'&&!reloadedView&&!startupHadSession&&!hasPersistedAuthSession())move('onboarding');},4000);
startupReady.finally(async()=>{
  if(oauthLoginHandled){restoringInitialView=false;return;}
  if(resumeThreadsCallback())return;
  if(localMapPreview&&new URLSearchParams(location.search).get('ui-preview')==='season-login'&&!user){move('login');return;}

  if(localMapPreview&&new URLSearchParams(location.search).get('ui-preview')==='email-verification'){
    move('email-login');showEmailVerificationNotice();return;
  }

  if(mapCloverDemo){
    const sample=posts.find(p=>p.mock&&events.some(e=>e.id===p.event));
    if(sample){
      concert=sample.event;radius=500;includeClosed=true;mapWishOnly=false;mapCenterMode='venue';resetMapCamera();mapSelection.reset();
      selected=[];move('map');return;
    }
  }
  if(localMapPreview&&!reloadedView&&new URLSearchParams(location.search).get('view')==='welcome'){
    move('loginWelcome');return;
  }
  if(user&&!canRestoreCurrentReload()&&(!memberProfile()?.completed||!read('onboarded:'+user,false))){
    if(!['interests','joinTerms','joinProfile','joinRole','joinComplete'].includes(screen))completeLogin(user);
    return;
  }
  const authCallback=new URLSearchParams(location.search);
  const returnedFromOAuth=authCallback.has('code')||authCallback.has('error')||authCallback.has('error_code')||authCallback.has('account-link-return');
  try{if(!returnedFromOAuth&&await restoreReloadedView())return;}finally{restoringInitialView=false;}
  if(localMapPreview&&new URLSearchParams(location.search).get('view')==='my'){
    if(user&&!memberProfile()?.completed)return;
    move(user?'my':'login');return;
  }
  if(localMapPreview&&new URLSearchParams(location.search).get('view')==='map'){
    if(!event())concert=events[0]?.id||null;
    if(feedStore&&concert){try{replaceEventFeed(concert,await feedStore.forEvent(concert));}catch{flash('정보를 불러오지 못했어요. 다시 시도해 주세요.');}}
    move('map');return;
  }
  if(localMapPreview&&new URLSearchParams(location.search).get('view')==='home'){
    if(localPostPreview)user='numi_demo@apple.test';
    move('home');return;
  }
  if(localMapPreview&&new URLSearchParams(location.search).get('view')==='interests'){
    if(!user)user='numi_demo@apple.test';
    openInterests(false);
    return;
  }
  if(localMapPreview&&new URLSearchParams(location.search).get('onboarding')==='preview'){
    introPage=0;
    move('onboarding');
    return;
  }
  if(screen!=='boot')return;
  if(user&&location.hash==='#login'){
    move('login');
    return;
  }
  if(user){write('intro-completed',true);move('home');return;}
  if(startupHadSession&&hasPersistedAuthSession()){void resumeSavedLogin();return;}
  move('onboarding');
});

window.NanumiPhotoSort.install({getPhotos:()=>formDraft?.photos||[],onChange:index=>updatePostPhotos(index)});

window.NanumiArtistRail.install();
window.NanumiWorldMotion.install();
document.addEventListener('keydown',event=>{
  if(event.target.matches('.map-result[data-map-card]')&&['Enter',' '].includes(event.key)){
    event.preventDefault();selectMapPost(Number(event.target.dataset.mapCard));
  }
});


// Crop a chosen profile photograph before persisting its actual pixels.
async function openAvatarAdjust(options={}){
 const source=options.source||registration?.sourcePhoto||registration?.photo;if(!source)return;
 const image=new Image();image.src=source;try{await image.decode();}catch{flash('사진을 열지 못했어요. 다른 사진을 선택해 주세요.');return;}
 const dialog=document.createElement('dialog');dialog.className='avatar-crop-dialog';
 dialog.innerHTML='<h2>프로필 사진 위치 조절</h2><p>한 손가락으로 이동하고, 두 손가락으로 확대·축소해 주세요.</p><canvas width="560" height="560" aria-label="원형 프로필 사진 미리보기"></canvas><label class="avatar-crop-zoom">사진 크기<input type="range" min="1" max="4" step="0.01" value="1" aria-label="사진 확대 비율"></label><div class="avatar-crop-actions"><button type="button" data-crop="cancel">취소</button><button type="button" data-crop="save">적용</button></div>';
 document.body.append(dialog);const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');let zoom=1,x=0,y=0,gesture=null;const pointers=new Map();
 const base=560/Math.min(image.naturalWidth,image.naturalHeight);
 function clamp(){const w=image.naturalWidth*base*zoom,h=image.naturalHeight*base*zoom;x=Math.max((560-w)/2,Math.min((w-560)/2,x));y=Math.max((560-h)/2,Math.min((h-560)/2,y));}
 function draw(){clamp();dialog.querySelector('[type=range]').value=zoom;ctx.clearRect(0,0,560,560);ctx.drawImage(image,280-image.naturalWidth*base*zoom/2+x,280-image.naturalHeight*base*zoom/2+y,image.naturalWidth*base*zoom,image.naturalHeight*base*zoom);}
 function beginGesture(){const a=[...pointers.values()];gesture=a.length>1?{count:2,distance:Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y),cx:(a[0].x+a[1].x)/2,cy:(a[0].y+a[1].y)/2,zoom,x,y}:{count:1,cx:a[0]?.x,cy:a[0]?.y,zoom,x,y};}
 canvas.onpointerdown=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);beginGesture();};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId)||!gesture)return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const a=[...pointers.values()],rect=canvas.getBoundingClientRect(),ratio=560/rect.width;
 if(a.length>1&&gesture.count===2){const cx=(a[0].x+a[1].x)/2,cy=(a[0].y+a[1].y)/2;zoom=Math.max(1,Math.min(4,gesture.zoom*Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y)/Math.max(1,gesture.distance)));const scale=zoom/gesture.zoom;x=(cx-rect.left)*ratio-280-((gesture.cx-rect.left)*ratio-280-gesture.x)*scale;y=(cy-rect.top)*ratio-280-((gesture.cy-rect.top)*ratio-280-gesture.y)*scale;}
 else{x=gesture.x+(a[0].x-gesture.cx)*ratio;y=gesture.y+(a[0].y-gesture.cy)*ratio;}draw();};
 canvas.onpointerup=canvas.onpointercancel=e=>{pointers.delete(e.pointerId);if(pointers.size)beginGesture();else gesture=null;};
 dialog.querySelector('[type=range]').oninput=e=>{const next=Number(e.target.value);x*=next/zoom;y*=next/zoom;zoom=next;draw();};
 dialog.querySelector('[data-crop=cancel]').onclick=()=>dialog.close();
 dialog.querySelector('[data-crop=save]').onclick=async event=>{if(options.onApply){event.target.disabled=true;try{await options.onApply(canvas);dialog.close();}catch(error){flash(error.message||'사진을 적용하지 못했어요.');event.target.disabled=false;}return;}registration.photo=canvas.toDataURL('image/jpeg',.8);delete registration.sourcePhoto;write('signup-draft:'+user,registration);const preview=app.querySelector('.avatar-adjust img');if(preview)preview.src=registration.photo;const photoNote=app.querySelector('.join-profile-file-note');if(photoNote)photoNote.textContent='등록완료';const input=app.querySelector('input[name=avatar]');if(input)input.value='';dialog.close();};
 dialog.onclose=()=>dialog.remove();dialog.showModal();draw();
}

function openAuthHelp(message=''){
 showModal('이메일·비밀번호 찾기','<div class="auth-help"><h3>이메일 찾기</h3><p>이 기기에 저장된 로그인 이메일: <strong>'+esc(window.NanumiLoginMemory.email()||'저장된 이메일 없음')+'</strong></p><p class="muted">저장된 이메일이 없다면 가입 인증 메일을 받았던 메일함을 확인해 주세요. 소셜 계정은 해당 서비스에서 확인할 수 있어요.</p><h3>비밀번호 재설정</h3><p>가입한 이메일로 재설정 링크를 보내드려요. 카카오·구글 전용 계정은 해당 서비스에서 비밀번호를 변경해 주세요.</p><form data-form="password-help" class="form"><label>이메일<input type="email" name="email" autocomplete="email" required></label><p class="error" role="alert">'+esc(message)+'</p><p class="recovery-status" role="status"></p><button class="btn primary" type="submit">재설정 메일 받기</button></form></div>');
}
let recoverySubmitting=false;
function openPasswordReset(){
 showModal('새 비밀번호를 설정해 주세요','<form data-form="password-reset" class="form"><label>새 비밀번호<span class="password-input-wrap"><input type="password" name="password" autocomplete="new-password" required>'+passwordToggle('password')+'</span></label><small>영문·숫자·특수문자 조합, 최소 8자</small><label>새 비밀번호 확인<span class="password-input-wrap"><input type="password" name="passwordConfirm" autocomplete="new-password" required>'+passwordToggle('passwordConfirm')+'</span></label><p class="error" role="alert"></p><button type="submit" class="btn primary">비밀번호 변경하기</button></form>');
}
document.addEventListener('submit',async event=>{
 const form=event.target,mode=form.dataset.form;if(!['password-help','password-reset'].includes(mode))return;event.preventDefault();if(recoverySubmitting)return;
 const error=form.querySelector('.error'),submit=form.querySelector('[type=submit]');error.textContent='';
 const data=new FormData(form);if(mode==='password-reset'&&(!usablePassword(String(data.get('password')))||data.get('password')!==data.get('passwordConfirm'))){error.textContent='비밀번호 규칙과 비밀번호 확인이 일치하는지 확인해 주세요.';return;}
 recoverySubmitting=true;submit.disabled=true;
 try{await authReady;if(!authClient||demoAuth)throw Error('실제 인증 서버에 연결된 계정에서 이용해 주세요.');
 if(mode==='password-help'){
 const wait=Number(sessionStorage.getItem('nanumi-reset-after')||0)-Date.now();if(wait>0)throw Error(Math.ceil(wait/1000)+'초 후 다시 요청해 주세요.');
 const redirect=new URL(location.pathname,location.origin);redirect.searchParams.set('password-reset','1');
 const result=await authClient.auth.resetPasswordForEmail(String(data.get('email')).trim(),{redirectTo:redirect.href});if(result.error)throw result.error;
 sessionStorage.setItem('nanumi-reset-after',String(Date.now()+60000));form.querySelector('.recovery-status').textContent='입력한 이메일로 가입된 계정이 있다면 재설정 링크를 보냈어요. 스팸함도 확인해 주세요. 재전송은 60초 후 가능합니다.';
 }else{const session=await authClient.auth.getSession();if(!session.data.session)throw Error('유효한 재설정 링크로 다시 접속해 주세요.');const account=session.data.session.user;if(!account.identities?.some(identity=>identity.provider==='email'))throw Error('소셜 로그인 전용 계정은 카카오·구글에서 비밀번호를 변경해 주세요.');const result=await authClient.auth.updateUser({password:String(data.get('password'))});if(result.error)throw result.error;await authClient.auth.signOut();history.replaceState({},'',location.pathname);closeModal();move('email-login');flash('비밀번호가 변경됐어요. 새 비밀번호로 로그인해 주세요.');}
 }catch(problem){error.textContent=problem.status===429?'요청이 많아요. 잠시 후 다시 시도해 주세요.':problem.message||'인증 요청에 실패했어요. 다시 시도해 주세요.';}finally{recoverySubmitting=false;submit.disabled=false;}
});

document.addEventListener('keydown',event=>{if(event.target.matches?.('.post-time-open,.post-date-open')&&['Enter',' '].includes(event.key)){event.preventDefault();event.target.click();}});

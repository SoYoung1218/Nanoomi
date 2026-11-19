const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
function fixture({failWrite=false,failRead=false}={}){
  const stored=[],moves=[],uploads=[],removed=[];
  const d={name:'응원 포토카드',artist:'DAY6',description:'한 분당 한 장',place:'동문',event:'d1',mapVenue:'d1',start:Date.now(),end:Date.now()+3600000,total:20,remaining:18,x:588,y:339,photos:[{url:'data:image/png;base64,AA',kind:'물품',file:{type:'image/png'}}]};
  const ctx=vm.createContext({formDraft:d,posts:[],user:'user@example.test',authUserId:'owner-1',authConfig:true,offline:false,simulatedOffline:false,postSaving:false,localPostPreview:false,
    sharingFan:()=>true,own:()=>true,isMockSocialUser:()=>false,postDraftOwner:()=> 'owner-1',
    window:{NanumiPostEditor:{gallery:d=>d.photos.map(p=>({...p}))},NanumiPostDrafts:{remove:async()=>{}}},
    memberProfile:()=>({nickname:'누미팬'}),artists:[['DAY6','JYP']],events:[{id:'d1',artist:'DAY6'}],
    artist:'BTS',homeAgency:'HYBE',concert:'old-event',filter:'ended',homeToday:true,homePage:4,
    feedRows:[],feedTotal:0,feedReady:false,feedMore:false,feedError:'',crypto:{randomUUID:()=> 'image-id'},
    authClient:{storage:{from:()=>({upload:async(path)=>{uploads.push(path);return {};},getPublicUrl:()=>({data:{publicUrl:'https://images.example/goods.png'}}),remove:async(paths)=>{removed.push(...paths);}})}},
    feedStore:{save:async row=>{if(failWrite)throw Object.assign(Error('write denied'),{code:'42501'});const saved={...row,id:42,created_at:new Date().toISOString(),updated_at:new Date().toISOString(),quantity_updated_at:new Date().toISOString()};stored.push(saved);return saved;}},
    postArtist:p=>p.artist,write(){},closeModal(){},move:s=>moves.push(s),flash(){},Date,Math,Error,
    reloadHomeFeed:async()=>{if(failRead){ctx.feedError='조회 실패';ctx.feedRows=[];}else{ctx.feedError='';ctx.feedRows=stored.map(ctx.fromFeed);ctx.feedTotal=stored.length;}},
    esc:s=>String(s??''),art:p=>'<img src="'+p.photo+'">',badge:()=>'<span>진행 중</span>',postNickname:p=>p.nickname,wishBtn:p=>'<button data-action="wish:'+p.id+'">찜</button>'
  });
  vm.runInContext(source.slice(source.indexOf('function fromFeed('),source.indexOf('function mergeFeed(')),ctx);
  vm.runInContext(source.slice(source.indexOf('function feedRecord('),source.indexOf('\n',source.indexOf('function feedRecord('))),ctx);
  vm.runInContext(source.slice(source.indexOf('async function persistPost('),source.indexOf('function postComplete(')),ctx);
  vm.runInContext(source.slice(source.indexOf('function homeGiveawayCard('),source.indexOf('function card(')),ctx);
  return {ctx,stored,moves,uploads,removed};
}
(async()=>{
  const a=fixture();await a.ctx.persistPost();
  assert.equal(a.stored.length,1);assert.equal(a.stored[0].owner_id,'owner-1');assert.equal(a.uploads.length,1);
  assert.equal(a.ctx.posts.length,1);assert.equal(a.ctx.feedRows[0].id,42);assert.equal(a.ctx.homePage,1);
  assert.equal(a.ctx.filter,'all');assert.equal(a.ctx.homeToday,false);assert.equal(a.ctx.artist,'DAY6');assert.equal(a.ctx.concert,'d1');
  const html=a.ctx.homeGiveawayCard(a.ctx.feedRows[0]);
  for(const text of ['응원 포토카드','누미팬','진행 중','18개','https://images.example/goods.png','wish:42','detail:42'])assert.ok(html.includes(text),text);
  for(const text of ['한 분당 한 장','동문'])assert.ok(!html.includes(text),'details remain in detail screen');
  assert.deepEqual(a.moves,['postComplete']);
  const b=fixture({failRead:true});await b.ctx.persistPost();assert.equal(b.ctx.feedRows[0].id,42);assert.ok(b.ctx.feedError);assert.deepEqual(b.moves,['postComplete']);
  const c=fixture({failWrite:true});await assert.rejects(c.ctx.persistPost());assert.equal(c.ctx.posts.length,0);assert.deepEqual(c.moves,[]);assert.equal(c.removed.length,1);
  console.log('PASS: uploaded photo + saved fields use shared home card, clear stale filters/page, confirmed post survives list-read failure, failed write never reports success');
})().catch(e=>{console.error(e);process.exitCode=1;});

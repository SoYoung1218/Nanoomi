const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..');
async function main(){
  const context=vm.createContext({window:{},location:{hostname:'127.0.0.1'},Intl,Date,Map,Set,encodeURIComponent});
  vm.runInContext(fs.readFileSync(path.join(root,'artist-catalog.js'),'utf8'),context);
  vm.runInContext(fs.readFileSync(path.join(root,'mockup-feed.js'),'utf8'),context);
  const artists=context.window.nanumiArtistCatalog.artists.filter(a=>a.active).map(a=>[a.name,a.agency]);
  let writes=0;
  const real={events:async()=>[],page:async()=>({rows:[],total:0,page:1}),byIds:async()=>[],get:async()=>null,save:()=>writes++,remove:()=>writes++,wish:()=>writes++};
  const feed=new context.window.NanumiLocalFeed(real,artists,[]);
  const events=await feed.events();
  assert.equal(events.length,artists.length);
  assert.equal(new Set(feed.rows.map(r=>r.id)).size,artists.length*12);
  for(const [artist] of artists){
    const first=await feed.page({artist,page:1,size:10});
    const second=await feed.page({artist,page:2,size:10});
    assert.equal(first.total,12);assert.equal(first.rows.length,10);assert.equal(second.rows.length,2);
    assert(!first.rows.some(a=>second.rows.some(b=>a.id===b.id)));
    const mapped=await feed.forEvent(events.find(e=>e.artist_name===artist).id);
    assert.equal(mapped.length,12);
    for(const state of ['live','away','upcoming','ended']){
      const result=await feed.page({artist,state});
      assert(result.total>0);assert(result.rows.every(r=>r.state===state));
    }
    assert(first.rows.every(r=>r.photo.startsWith('data:image/svg+xml')&&r.nickname&&r.place&&r.mock));
  }
  const id=feed.rows[0].id;
  assert.equal((await feed.get(id)).id,id);
  assert.equal((await feed.byIds([id])).length,1);
  assert.throws(()=>feed.remove(id));assert.throws(()=>feed.save({}, {mock:true}));assert.throws(()=>feed.wish('user',id,true));assert.equal(writes,0);
  const production=vm.createContext({window:{},location:{hostname:'nanoomi.example'}});
  vm.runInContext(fs.readFileSync(path.join(root,'mockup-feed.js'),'utf8'),production);
  assert.equal(production.window.NanumiLocalFeed,undefined);
  console.log(`PASS: ${artists.length} artists, ${feed.rows.length} unique local giveaways; pagination, statuses, map/detail, write isolation and production exclusion.`);
}
main().catch(e=>{console.error(e);process.exitCode=1;});

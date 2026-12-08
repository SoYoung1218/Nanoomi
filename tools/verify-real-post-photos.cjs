const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={window:{}};vm.createContext(context);
vm.runInContext(fs.readFileSync('assets/js/post-editor.js','utf8'),context);
const app=fs.readFileSync('assets/js/app.js','utf8');
vm.runInContext(app.slice(app.indexOf('function postPhotoGallery(p){'),app.indexOf('const art = p =>')),context);
const actual='https://example.supabase.co/storage/v1/object/public/nanumi-giveaways/user/real.jpg';
for(const source of ['threads','direct']){
 const result=context.postPhotoGallery({name:'키링',source,remote:true,photos:[{url:actual,kind:'물품'}]});assert.equal(result[0].url,actual);
}
assert.equal(context.postPhotoGallery({name:'키링',remote:true,photo:actual})[0].url,actual);
assert.equal(context.postPhotoGallery({name:'키링',mock:true,photos:[{url:actual} ]})[0].url,'mock-goods/keychain.png');
assert.equal(context.postPhotoGallery({name:'스티커'})[0].url,'mock-goods/stickers.png');
console.log('PASS: real Threads/direct and legacy photos preserved; mock examples retain illustrations');

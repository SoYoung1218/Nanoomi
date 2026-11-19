const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context={window:{}};
for(const file of ['artist-catalog.js','artist-logos.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const wikiNames={
  'LEE HYUN / MIDNATT':'이현(가수)',ZICO:'지코',BUMZU:'범주(가수)','HWANG MIN HYUN':'황민현',RM:'RM',Jin:'진(방탄소년단)',SUGA:'슈가(방탄소년단)','j-hope':'제이홉',Jimin:'지민',V:'뷔','Jung Kook':'정국',
  JUN:'준(세븐틴)',HOSHI:'호시',WOOZI:'우지','THE 8':'디에잇',DINO:'디노(세븐틴)',KANGTA:'강타','nævis':'나이비스',TAEYEON:'태연',HYOYEON:'효연',YOONA:'윤아',KEY:'키(SHINee)',MINHO:'민호',SUHO:'수호(EXO)',CHANYEOL:'찬열',KAI:'카이(EXO)',IRENE:'아이린(Red Velvet)',SEULGI:'슬기(Red Velvet)',JOY:'조이(Red Velvet)',TAEYONG:'태용',DOYOUNG:'도영(NCT)',JAEHYUN:'재현(NCT)',YUTA:'유타(NCT)',HAECHAN:'해찬','U-Know':'유노윤호','MAX CHANGMIN':'최강창민',YESUNG:'예성',RYEOWOOK:'려욱',ZHOUMI:'조미(슈퍼주니어)',
  'J.Y. Park':'박진영',YAOCHEN:'야오천',NAYEON:'나연(TWICE)',YEJI:'예지(ITZY)','Young K':'Young K',SUNGJIN:'성진(DAY6)',WONPIL:'원필','JUN. K':'Jun. K',WOOYOUNG:'우영(2PM)',NICHKHUN:'닉쿤','EUN JIWON':'은지원','KANG SEUNG YOON':'강승윤',
  'Xdinary Heroes':'Xdinary Heroes','XngHan&Xoul':'XngHan&Xoul',
};
const decode=s=>s.replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"');
function attr(tag,name){return decode(tag.match(new RegExp('\\b'+name+'=["\']([^"\']+)["\']','i'))?.[1]||'');}
async function get(url){const response=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw new Error('HTTP '+response.status);return response;}
async function item(artist,index){
  const oldSource=context.window.artistLogos[artist.name]?.source;
  const title=wikiNames[artist.name]||artist.name;
  const source=oldSource?.startsWith('https://namu.wiki/w/')?oldSource:'https://namu.wiki/w/'+encodeURIComponent(title);
  const html=await (await get(source)).text();
  const pageTitle=html.match(/<title>([^<]+)/i)?.[1]||'';
  if(/just a moment|captcha|access denied|security verification/i.test(pageTitle))throw new Error('Access challenge');
  const tags=html.match(/<img\b[^>]+>/gi)||[];
  const images=tags.filter(tag=>attr(tag,'data-src')).map(tag=>({url:attr(tag,'data-src'),alt:attr(tag,'alt'),size:Number(attr(tag,'data-filesize'))}));
  const imageTag=(html.match(/<meta\b[^>]+>/gi)||[]).find(tag=>attr(tag,'property')==='og:image');
  const og=attr(imageTag||'','content');
  const candidate=images.find(img=>/\.(?:webp|png|jpe?g)(?:\?|$)/i.test(img.url)&&img.size>20000);
  let image=og&&!/\.svg(?:\?|$)/i.test(og)?og:candidate?.url;
  if(!image||!image.includes('namu.wiki/'))throw new Error('Representative photo not found');
  if(image.startsWith('//'))image='https:'+image;
  const response=await get(image);
  const contentType=response.headers.get('content-type')||'';
  if(!contentType.startsWith('image/')||contentType.includes('svg'))throw new Error('Representative image is not a photo');
  const file='artist-namu-photo-'+index+'.'+(contentType.includes('png')?'png':contentType.includes('webp')?'webp':'jpg');
  const bytes=Buffer.from(await response.arrayBuffer());
  if(bytes.length<5000)throw new Error('Image too small');
  fs.writeFileSync(path.join(root,file),bytes);
  return {name:artist.name,file,source,pageTitle,image,bytes:bytes.length,candidates:images.filter(i=>i.size>20000).slice(0,2).map(i=>({alt:i.alt,size:i.size,url:i.url}))};
}
async function main(){
  let artists=context.window.nanumiArtistCatalog.artists;
  if(process.argv.includes('--sample'))artists=artists.filter(a=>['BTS','SEVENTEEN','Jin'].includes(a.name));
  const results=[],failures=[];
  for(let start=0;start<artists.length;start+=3){
    const batch=await Promise.allSettled(artists.slice(start,start+3).map((a,offset)=>item(a,context.window.nanumiArtistCatalog.artists.indexOf(a))));
    batch.forEach((entry,offset)=>{const name=artists[start+offset].name;if(entry.status==='fulfilled'){results.push(entry.value);console.log('OK '+name);}else{failures.push({name,error:entry.reason.message});console.log('FAILED '+name+': '+entry.reason.message);}});
  }
  const suffix=process.argv.includes('--sample')?'-sample':'';
  fs.writeFileSync(path.join(root,'tools','namu-photos'+suffix+'.json'),JSON.stringify({results,failures},null,2));
  if(!suffix){const photos=Object.fromEntries(results.map(entry=>[entry.name,entry.file]));fs.writeFileSync(path.join(root,'artist-namu-photos.js'),'Object.assign(window.artistPhotos, '+JSON.stringify(photos,null,2)+');\n');}
  console.log(JSON.stringify({count:results.length,failures}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});

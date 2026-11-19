const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'artist-photos.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(path.join(root,'artist-catalog.js'),'utf8'),context);
const titles={
  'LEE HYUN / MIDNATT':'Lee Hyun',ZICO:'Zico (rapper)',BUMZU:'Bumzu','HWANG MIN HYUN':'Hwang Min-hyun',
  RM:'RM (musician)',Jin:'Jin (singer)',SUGA:'Suga','j-hope':'J-Hope',Jimin:'Jimin',V:'V (singer)','Jung Kook':'Jungkook',
  JUN:'Jun (Chinese entertainer)',HOSHI:'Hoshi (South Korean singer)',WOOZI:'Woozi','THE 8':'The8',DINO:'Dino (South Korean singer)',
  KANGTA:'Kangta','nævis':'Naevis',TAEYEON:'Taeyeon',HYOYEON:'Hyoyeon',YOONA:'Im Yoon-ah',KEY:'Key (entertainer)',MINHO:'Choi Min-ho',
  SUHO:'Suho',CHANYEOL:'Chanyeol',KAI:'Kai (entertainer, born 1994)',IRENE:'Irene (singer)',SEULGI:'Seulgi',JOY:'Joy (singer)',
  TAEYONG:'Taeyong',DOYOUNG:'Doyoung (singer)',JAEHYUN:'Jaehyun',YUTA:'Yuta Nakamoto',HAECHAN:'Haechan',
  'U-Know':'Yunho','MAX CHANGMIN':'Changmin',YESUNG:'Yesung',RYEOWOOK:'Kim Ryeo-wook',ZHOUMI:'Zhou Mi (singer)',
  'J.Y. Park':'Park Jin-young',YAOCHEN:'Yao Chen (singer)',NAYEON:'Nayeon',YEJI:'Yeji (singer)',
  'Young K':'Young K',SUNGJIN:'Sungjin',WONPIL:'Wonpil','JUN. K':'Jun. K',WOOYOUNG:'Jang Woo-young',NICHKHUN:'Nichkhun',
  'EUN JIWON':'Eun Ji-won','KANG SEUNG YOON':'Kang Seung-yoon',
};
async function main(){
  const missing=context.window.nanumiArtistCatalog.artists.filter(a=>!context.window.artistPhotos[a.name]);
  const result={},sources={},failures=[];
  for(let i=0;i<missing.length;i+=15){
    const batch=missing.slice(i,i+15);
    const url=new URL('https://en.wikipedia.org/w/api.php');
    Object.entries({action:'query',format:'json',redirects:'1',prop:'pageimages',piprop:'thumbnail|name',pithumbsize:'480',titles:batch.map(a=>titles[a.name]||a.name).join('|')}).forEach(([k,v])=>url.searchParams.set(k,v));
    const response=await fetch(url,{headers:{'User-Agent':'NanumiLocalPreview/1.0 (artist selection mockup)'},signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw new Error('Wikipedia lookup failed: '+response.status);
    const data=await response.json();
    const pages=Object.values(data.query?.pages||{});
    const redirects=new Map((data.query?.redirects||[]).map(r=>[r.from,r.to]));
    const normalized=new Map((data.query?.normalized||[]).map(r=>[r.from,r.to]));
    for(const artist of batch){
      let title=titles[artist.name]||artist.name;title=normalized.get(title)||title;title=redirects.get(title)||title;
      const page=pages.find(p=>p.title===title);
      if(!page?.thumbnail?.source){failures.push(artist.name);continue;}
      result[artist.name]=page.thumbnail.source;
      sources[artist.name]={page:'https://en.wikipedia.org/wiki/'+encodeURIComponent(page.title),image:page.pageimage,url:page.thumbnail.source};
    }
  }
  result.YAOCHEN='https://d1meds70430yck.cloudfront.net/artists/main/1763569853331-7d302403.png';
  sources.YAOCHEN={page:'https://www.jype.com/Artist',url:result.YAOCHEN};
  const sm=fs.readFileSync(path.join(root,'tools','smtown-artists-source.html'),'utf8');
  const naevis=sm.match(/<img[^>]+src="([^"]+)"[^>]+(?:alt|title)="naevis"/i)?.[1]||sm.match(/<img[^>]+(?:alt|title)="naevis"[^>]+src="([^"]+)"/i)?.[1];
  if(naevis){result['nævis']=naevis.startsWith('http')?naevis:new URL(naevis,'https://smtown-official.jp/').href;sources['nævis']={page:'https://smtown-official.jp/pickup/',url:result['nævis']};}
  fs.writeFileSync(path.join(root,'artist-solo-photos.js'),'Object.assign(window.artistPhotos, '+JSON.stringify(result,null,2)+');\n');
  fs.writeFileSync(path.join(root,'artist-photo-sources.json'),JSON.stringify(sources,null,2));
  console.log(JSON.stringify({added:Object.keys(result).length,missing:failures.filter(name=>!result[name])}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});

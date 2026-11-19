const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const decode=s=>s.replace(/&#8217;/g,'’').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#039;/g,"'");
const html=fs.readFileSync(path.join(root,'sm-artists-source.html'),'utf8');
const rows=[...html.matchAll(/<div class="artist-item artist-item--(solo|group|unit)"([^>]+)>/g)].map(m=>{
  const attr=name=>decode(m[2].match(new RegExp(name+'="([^"]*)"'))?.[1]||'');
  return {type:m[1],id:attr('data-artist-id'),name:attr('data-name'),aliases:attr('data-keyword').split(',').filter(Boolean),group:attr('data-chip-text')};
});
fs.writeFileSync(path.join(root,'tools','sm-roster.json'),JSON.stringify(rows,null,2));
console.log(JSON.stringify({count:rows.length,independent:rows.filter(row=>row.type==='solo'&&!row.group),units:rows.filter(row=>row.type==='unit').map(row=>row.name)},null,2));

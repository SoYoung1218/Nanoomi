const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),css=fs.readFileSync(path.join(root,'status-colors.css'),'utf8');
const dart=fs.readFileSync(path.join(root,'../nanumi-flutter/lib/status_colors.dart'),'utf8');
const states=[['진행 중','live','D97878'],['자리 비움','away','D9A06C'],['예정','upcoming','7FAF91'],['종료','ended','A9ADB3']];
function luminance(hex){const c=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
for(const [label,key,color] of states){
  assert(css.includes(`--status-${key}:#${color}`));
  assert(new RegExp(`'${label}': GiveawayStatusColors\\(\\s*Color\\(0xff${color.toLowerCase()}\\)`).test(dart));
  const background=css.match(new RegExp(`--status-${key}-bg:#([A-Fa-f0-9]{6})`))[1];
  const foreground=css.match(new RegExp(`--status-${key}-text:#([A-Fa-f0-9]{6})`))[1];
  assert((luminance(background)+.05)/(luminance(foreground)+.05)>=4.5);
  assert(css.includes(`:root .badge.${key}`));
}
assert(!/\.badge\.sold/.test(css));
assert(!/\.(?:qty|home-stock|pill|primary|btn)\b/.test(css.replace(/\/\*[\s\S]*?\*\//g,'')));
for(const f of ['lib/ui.dart','lib/screens/map.dart','lib/screens/editor.dart'])assert(fs.readFileSync(path.join(root,'../nanumi-flutter',f),'utf8').includes('status_colors.dart'));
console.log('PASS: shared Flutter/web four-state palette, badge contrast >=4.5:1, legacy sold excluded, brand controls untargeted.');

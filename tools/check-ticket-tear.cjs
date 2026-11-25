const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let now=0,reduced=false;
const effects=[],pieces=[];
function element(html=''){return {innerHTML:html,style:{},setAttribute(){},
  getBoundingClientRect:()=>({width:88}),remove(){this.removed=true;},
  animate(frames,options){const a={frames,options,cancel(){this.cancelled=true;}};effects.push(a);return a;}};}
const stub=element('1회차'),ticket={dataset:{ticketSignature:'d1'},querySelector:()=>stub,append:p=>pieces.push(p)};
const root={querySelector:()=>ticket},ctx=vm.createContext({window:{},Date:{now:()=>now},
  matchMedia:()=>({matches:reduced}),document:{createElement:()=>element()}});
vm.runInContext(fs.readFileSync('ticket-tear.js','utf8'),ctx);
const motion=ctx.window.NanumiTicketTear;
motion.mount(root);assert.equal(effects.length,0,'initial rendering is still');
now=100;motion.chosen();ticket.dataset.ticketSignature='d2';stub.innerHTML='2회차';motion.mount(root);
assert.equal(effects.length,2);assert.equal(pieces.at(-1).innerHTML,'1회차');
assert.equal(pieces.at(-1).style.width,'88px');assert.equal(pieces.at(-1).inert,true);
assert.equal(effects[0].options.duration,1100);assert.equal(stub.innerHTML,'2회차');
const previous=effects[0];now=200;motion.mount(root);
assert.equal(previous.cancelled,true);assert.equal(effects.at(-1).currentTime,100,'redraw resumes instead of replaying');
now=1300;motion.mount(root);const count=effects.length;
motion.mount(root);assert.equal(effects.length,count,'finished transition does not replay');
reduced=true;ticket.dataset.ticketSignature='d3';stub.innerHTML='3회차';motion.mount(root);
assert.equal(effects.length,count,'reduced motion updates without tearing');
console.log('PASS: 1100ms slow old-stub tear + new-stub reveal, fixed slot width, no initial/repeated animation, redraw resume and reduced motion.');

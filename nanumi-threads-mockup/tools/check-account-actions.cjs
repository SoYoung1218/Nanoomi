const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
const context=vm.createContext({screen:'email-login',window:{NanumiLoginMemory:{email:()=>'',enabled:()=>false}},
  icon:()=>'',cloverIcon:()=>'',passwordToggle:()=>'',esc:String,
  button:(text,action,classes='')=>'<button type="button" class="btn '+classes+'" data-action="'+action+'">'+text+'</button>'});
vm.runInContext(source.slice(source.indexOf('function auth()'),source.indexOf('function menu(')),context);
for(const screen of ['email-login','signup']){
  context.screen=screen;const html=context.auth();
  assert.equal((html.match(/<form\b/g)||[]).length,1,'one auth form, without nested forms');
  assert.equal((html.match(/<\/form>/g)||[]).length,1);
  assert.match(html,/class="auth account-entry" data-form="/);
  assert(html.indexOf('account-actions')>html.indexOf('password-input-wrap'));
  assert(html.indexOf('type="submit"')<html.indexOf('</form>'),'primary button stays inside the form for loading and submit handlers');
  assert(html.indexOf('class="account-submit"')<html.indexOf('account-actions'),'primary buttons follow fields instead of being pinned to the bottom');
  if(screen==='signup')assert.match(html,/account-submit-note/);else assert.doesNotMatch(html,/account-submit-note|&nbsp;/,'login has no empty helper spacer');
  assert.equal((html.match(/>둘러보기<\/button>/g)||[]).length,1);
  if(screen==='signup'){assert(html.indexOf('>이메일 로그인</button>')<html.indexOf('account-footer'));}
  if(screen==='email-login'){
    assert(html.indexOf('account-social-login')>html.indexOf('type="submit"'));
    assert(html.indexOf('account-social-login')<html.indexOf('account-footer'),'social login follows the primary button, above browse');
  }
}
assert.match(fs.readFileSync('account-welcome.css','utf8'),/\[data-form=login\] \.account-submit\{gap:18px\}/);
console.log('PASS: submit directly below fields; secondary login link below submit; browse pinned separately; single connected form.');

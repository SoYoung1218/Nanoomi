// No real accounts or requests: exercise the Apple provider gate and OAuth handoff.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('app.js', 'utf8');
const loginSource = source.slice(source.indexOf('async function startSocialLogin('), source.indexOf('const isMockSocialUser'));

function fixture({enabled = true, settingsStatus = 200, networkError = false, oauthError = false} = {}) {
  const message = {textContent: ''}, button = {disabled: false};
  const storage = new Map([['nanumi-mock-social-user', 'numi_demo@apple.test']]);
  const calls = [], redirects = [];
  const ctx = vm.createContext({
    socialProviders: [{id:'apple', name:'Apple'}, {id:'google', name:'Google'}, {id:'kakao', name:'카카오톡'}],
    document: {querySelector: () => message},
    authConfig: {url:'https://project.supabase.co', publishableKey:'public-test-key'},
    authReady: Promise.resolve(),
    authClient: {auth:{signInWithOAuth: async options => {
      calls.push(options);
      return oauthError ? {error:new Error('provider error')} : {data:{url:'https://project.supabase.co/auth/v1/authorize?provider='+options.provider}};
    }}},
    sessionStorage: {removeItem:key=>storage.delete(key), setItem:(key,value)=>storage.set(key,value)},
    location: {origin:'http://127.0.0.1:18083', pathname:'/', assign:url=>redirects.push(url)},
    fetch: async (url, options) => {
      assert.equal(String(url), 'https://project.supabase.co/auth/v1/settings');
      assert.equal(options.headers.apikey, 'public-test-key');
      if(networkError)throw new Error('network error');
      return {ok:settingsStatus===200, json:async()=>({external:{apple:enabled}})};
    },
    URL, AbortSignal, Date, oauthReturnKey:'oauth-return', authReturn:{screen:'map'}, previous:{screen:'detail'},
    showModal:()=>assert.fail('Apple must never open a mock login dialog'),
  });
  vm.runInContext(loginSource, ctx);
  return {ctx, message, button, storage, calls, redirects};
}

(async()=>{
  const ready=fixture();
  await ready.ctx.startSocialLogin('apple', ready.button);
  assert.equal(ready.calls.length,1);
  assert.equal(ready.calls[0].provider,'apple');
  assert.equal(ready.calls[0].options.redirectTo,'http://127.0.0.1:18083/');
  assert.equal(ready.calls[0].options.skipBrowserRedirect,true);
  assert.equal(ready.redirects.length,1);
  assert.equal(ready.storage.has('nanumi-mock-social-user'),false);
  assert.equal(JSON.parse(ready.storage.get('oauth-return')).target.screen,'map');

  for(const options of [{enabled:false},{networkError:true},{settingsStatus:503},{oauthError:true}]){
    const unavailable=fixture(options);
    await unavailable.ctx.startSocialLogin('apple', unavailable.button);
    assert.equal(unavailable.redirects.length,0);
    assert.equal(unavailable.button.disabled,false);
    assert.ok(unavailable.message.textContent.length>0);
    assert.equal(unavailable.storage.has('oauth-return'),false);
    if(!options.oauthError)assert.equal(unavailable.calls.length,0);
  }
  for(const id of ['kakao','google']){
    const other=fixture({networkError:true});
    await other.ctx.startSocialLogin(id,other.button);
    assert.equal(other.calls[0].provider,id);
    assert.equal(other.redirects.length,1);
  }
  console.log('PASS: Apple uses real OAuth only when enabled; disabled/error states recover without mock login; Kakao/Google handoffs unchanged.');
})().catch(error=>{console.error(error);process.exitCode=1;});

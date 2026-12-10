const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.self = global;
global.location = 'https://app.example/assets/vendor/supabase.js';
global.importScripts = () => {};
const {AuthClient} = require('../assets/vendor/supabase-2.49.8.js');
global.document = {};
global.window = {location: {href: 'https://app.example/', hash: ''}, history: {state: {}, replaceState() {}}};
const source = fs.readFileSync(require('node:path').join(__dirname, '../assets/js/app.js'), 'utf8');
async function main() {
  const input = {access_token: 'test-access', refresh_token: 'test-refresh', expires_in: '3600', token_type: 'bearer'};
  const context = {flowType: 'pkce', _debug() {}, _getUser: async () => ({data: {user: {id: 'verified-user'}}, error: null})};
  const parse = AuthClient.prototype._getSessionFromURL;
  const old = await parse.call(context, input, 'implicit');
  assert.ok(old.error, 'the old fixed PKCE client rejects a token-fragment return');
  context.flowType = 'implicit';
  const restored = await parse.call(context, input, 'implicit');
  assert.equal(restored.error, null);
  assert.equal(restored.data.session.user.id, 'verified-user');
  context.flowType = 'pkce';
  context._exchangeCodeForSession = async () => ({data: {session: {user: {id: 'code-user'}}}, error: null});
  const code = await parse.call(context, {code: 'test-code'}, 'pkce');
  assert.equal(code.data.session.user.id, 'code-user');
  context.flowType = 'implicit';
  context._getUser = async () => ({data: {}, error: new (require('../assets/vendor/supabase-2.49.8.js').AuthSessionMissingError)()});
  assert.ok((await parse.call(context, input, 'implicit')).error, 'invalid tokens must still be rejected');
  assert.ok(source.includes("flowType:authResponseHasTokens?'implicit':'pkce'"));
  assert.ok(source.includes('const callback=socialCallbackAtOpen||params.has'));
  assert.ok(!source.includes('const callback=Boolean(pendingOAuthAtOpen)'));
  let cleaned;
  const cleared = [];
  const cleanContext = vm.createContext({URL, URLSearchParams,
    location: {href: 'https://app.example/?code=used-code&view=login#error=expired'},
    history: {state: {}, replaceState: (_, __, value) => {cleaned = value;}},
    localStorage: {removeItem: key => cleared.push(key)}, sessionStorage: {removeItem: key => cleared.push(key)},
    oauthAttemptKey: 'attempt', oauthReturnKey: 'return'
  });
  vm.runInContext(source.slice(source.indexOf('function clearOAuthResponseUrl('), source.indexOf('function setSocialLoginError(')), cleanContext);
  cleanContext.clearOAuthResponseUrl();
  assert.equal(cleaned, '/?view=login');
  assert.deepEqual(cleared, ['attempt', 'return']);
  console.log('PASS: real SDK token-fragment return, PKCE code return, invalid session rejection, stale-attempt guard');
}
main().catch(error => {console.error(error.message); process.exitCode = 1;});

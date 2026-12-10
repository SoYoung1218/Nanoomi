const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(require('node:path').join(__dirname, '../assets/js/app.js'), 'utf8');
const helpers = source.slice(source.indexOf('function signupProgressStage('), source.indexOf('function completeLogin('));
const values = new Map();
let fail = false, remote, row, route;
const context = vm.createContext({
  user: 'first@example.test', authUserId: 'first', demoAuth: false,
  registration: null, authReturn: null, favorites: {}, favoriteAgencies: {}, storagePrefix: 'test:',
  localStorage: {removeItem(key) {values.delete(key.replace(/^test:/, ''));}}, resetNewMemberConcert() {}, reloadedView: null,
  validNickname: name => /^[가-힣a-zA-Z0-9_]{2,12}$/.test(name),
  read: (key, fallback) => values.has(key) ? values.get(key) : fallback,
  write: (key, value) => values.set(key, structuredClone(value)),
  memberProfile: () => values.get('profile:' + context.user),
  isMockSocialUser: () => false, loginStepTimeout: promise => promise,
  openInterests: () => { route = 'interests'; }, move: screen => { route = screen; },
  authClient: {
    auth: {getUser: async () => ({data: {user: {id: context.authUserId}}}), updateUser: async ({data}) => {if (fail) return {error: {message: 'offline'}}; remote = structuredClone(data); return {error: null};}},
    from: () => ({upsert: async data => {if (fail) return {error: {message: 'offline'}}; row = structuredClone(data); return {error: null};}}),
    rpc: async () => ({data: row, error: null})
  }
});
vm.runInContext(helpers, context);
vm.runInContext(source.slice(source.indexOf('function restoreArtistPreferences('), source.indexOf('async function loadArtistCatalog(')), context);
vm.runInContext(source.slice(source.indexOf('async function finishRegistration('), source.indexOf('function resetNewMemberConcert(')), context);
(async () => {
  const stage = () => context.signupProgressStage(context.accountSignupProgress());
  assert.equal(stage(), 0);
  context.resumeSignupSetup(); assert.equal(route, 'interests');
  assert.throws(() => context.nextSignupProgress('role', {value: 'giver'}));
  fail = true;
  await assert.rejects(context.saveSignupProgress('artists', {names: ['DAY6']}));
  assert.equal(stage(), 0);
  fail = false;
  await context.saveSignupProgress('artists', {names: ['DAY6'], agencies: ['JYP']});
  context.resumeSignupSetup(); assert.equal(route, 'joinTerms');
  assert.throws(() => context.nextSignupProgress('terms', {}));
  fail = true;
  await assert.rejects(context.saveSignupProgress('terms', {acceptedAt: 'now', privacyAcceptedAt: 'now'}));
  assert.equal(stage(), 1);
  fail = false;
  await context.saveSignupProgress('terms', {acceptedAt: 'consent-time', privacyAcceptedAt: 'consent-time', marketing: false});
  context.resumeSignupSetup(); assert.equal(route, 'joinProfile');
  context.registration.nickname = '누미123'; context.registration.photo = 'photo-data';
  await context.saveSignupProfile();
  assert.equal(stage(), 3); assert.equal(row.terms_accepted_at, 'consent-time');
  assert.equal(row.photo_url, 'photo-data');
  assert.equal(values.get('profile:first@example.test').completed, false);
  assert.equal(JSON.stringify(remote).includes('photo-data'), false);
  context.resumeSignupSetup(); assert.equal(route, 'joinRole');
  assert.equal(context.registration.nickname, '누미123');
  // A new device restores server metadata and the separately stored photo.
  const persisted = structuredClone(remote.nanumi_signup_progress);
  values.clear(); values.set('signup-progress:first@example.test', persisted);
  values.set('profile:first@example.test', {photo: row.photo_url, completed: false});
  context.resumeSignupSetup(); assert.equal(route, 'joinRole');
  assert.equal(context.registration.photo, 'photo-data');
  context.registration.role = 'giver';
  fail = true;
  await assert.rejects(context.finishRegistration(['DAY6'])); assert.equal(stage(), 3);
  fail = false;
  await context.finishRegistration(['DAY6']); assert.equal(stage(), 4);
  assert.equal(row.terms_accepted_at, 'consent-time');
  assert.equal(row.role, 'giver');
  assert.equal(remote.nanumi_signup_progress.complete, true);
  assert.equal(values.get('profile:first@example.test').completed, true);
  assert.equal(context.resumeSignupSetup(), false);
  context.user = 'second@example.test'; context.authUserId = 'second';
  assert.equal(stage(), 0); context.resumeSignupSetup(); assert.equal(route, 'interests');
  // Legacy completed profiles keep access without repeating consent.
  values.set('profile:second@example.test', {completed: true});
  assert.equal(context.resumeSignupSetup(), false);
  // A stale local completion or existing draft row must not skip a fresh account's setup.
  values.set('signup-progress:second@example.test', {version: 1, artists: {completed: true}});
  const freshAccount = {id: 'second', email: context.user, user_metadata: {nanumi_onboarding: true}};
  context.restoreArtistPreferences(freshAccount);
  row = {id: 'second', nickname: '임시프로필', role: 'receiver', photo_url: ''};
  await context.restoreServerProfile(freshAccount);
  context.resumeSignupSetup(); assert.equal(route, 'interests'); assert.equal(stage(), 0);
  freshAccount.user_metadata.nanumi_signup_progress = {version: 1, artists: {completed: true, names: ['DAY6']}};
  context.restoreArtistPreferences(freshAccount);
  context.resumeSignupSetup(); assert.equal(route, 'interests', 'old artist completion without a submitted step must reopen artists');
  delete freshAccount.user_metadata.nanumi_signup_progress;
  // Old Google login/preferences flags must not count as submitting signup artists.
  freshAccount.user_metadata.nanumi_interests_completed = true;
  freshAccount.user_metadata.nanumi_interests = ['DAY6'];
  context.restoreArtistPreferences(freshAccount);
  context.resumeSignupSetup(); assert.equal(route, 'interests'); assert.equal(stage(), 0);
  // An explicitly completed legacy account still enters home.
  freshAccount.user_metadata.nanumi_profile = {completed: true, nickname: '기존회원'};
  context.restoreArtistPreferences(freshAccount);
  await context.restoreServerProfile(freshAccount);
  assert.equal(context.resumeSignupSetup(), false);
  assert.match(source, /if\(!data\.has\('terms'\)\|\|!data\.has\('privacy'\)\)return error/);
  console.log('PASS: sequential progress, consent guard, failed saves, resume, server restoration, account isolation, legacy completion');
})().catch(error => {console.error(error); process.exitCode = 1;});

// 3.6.19: checks the anonymous usage counts (js/anon-counts.js) and the Worker's side of them
// (worker/rdydeck-worker.js), with the network faked:
//   - a count holds only kind, event, game (for games and shares) and src, and nothing off the lists goes out
//   - src is 'play' in the Google Play app and 'web' otherwise
//   - 'back' goes once a day, only after an earlier day was seen on this device
//   - nothing is sent offline, on the github.io copy, on the stream card or in a test browser, and at most 50 a page load
//   - each hook counts once at the right moment, and the app still starts with the module in it
//   - the Worker refuses anything off the lists, keeps only daily totals (day, event, game, src, n) and stores no IP or header
// Needs jsdom from the grade check: cd tests && npm ci. Then: node tests/anon-counts-check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml } from '../app-file.mjs';
import worker, { cleanCount, takeReport, countsHtml, COUNT_EVENTS, COUNT_GAMES, COUNT_SHARES } from '../worker/rdydeck-worker.js';

const require = createRequire(import.meta.url);
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = fs.readFileSync(path.join(ROOT, 'js/anon-counts.js'), 'utf8');
const CHROME = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const DASH = new RegExp('[\\u2013\\u2014]');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const localDay = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

// ── The module alone, in a bare page ──
// opts: url, online, ua, beacon (true: sendBeacon, false: none), storage {k: v}, session {k: v}, before (script run first)
function page(opts = {}) {
  const dom = new JSDOM('<!doctype html><body></body>', { url: opts.url || 'https://rdydeck.com/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, posts = [], beacons = [], fetches = [];
  Object.defineProperty(w.navigator, 'userAgent', { value: opts.ua || CHROME, configurable: true });
  Object.defineProperty(w.navigator, 'onLine', { value: opts.online !== false, configurable: true });
  if (opts.beacon) {
    w.navigator.sendBeacon = (u, blob) => { beacons.push(u + ' ' + blob.type); const r = new w.FileReader(); r.onload = () => posts.push(JSON.parse(r.result)); r.readAsText(blob); return true; };
  } else w.navigator.sendBeacon = undefined;
  w.fetch = (u, init) => {
    fetches.push({ u: String(u), init });
    if (opts.fetchThrows) throw new Error('no network');
    posts.push(JSON.parse(init.body));
    return opts.fetchRejects ? Promise.reject(new Error('Failed to fetch')) : Promise.resolve(new Response('{"ok":true}'));
  };
  for (const [k, v] of Object.entries(opts.storage || {})) w.localStorage.setItem(k, v);
  for (const [k, v] of Object.entries(opts.session || {})) w.sessionStorage.setItem(k, v);
  if (opts.before) w.eval(opts.before);
  w.eval(SRC);
  return { w, d: w.document, posts, beacons, fetches };
}
const keys = p => Object.keys(p).sort().join(',');

{
  const { w, posts, fetches } = page();
  ok(w.rdCount('grade') === true, 'a grade count goes out on rdydeck.com');
  await sleep(10);
  ok(posts.length === 1 && keys(posts[0]) === 'event,kind,src' && posts[0].kind === 'count' && posts[0].event === 'grade' && posts[0].src === 'web',
    'grade: only kind, event and src: ' + JSON.stringify(posts[0]));
  const f = fetches[0];
  ok(f && f.u === '/api/report' && f.init.method === 'POST' && f.init.keepalive === true && f.init.credentials === 'omit',
    'with no sendBeacon it uses fetch to /api/report with keepalive and credentials omit');
  ok(w.rdCount('game', 'rare-pull') === true && w.rdCount('share', 'grade') === true, 'a game and a share go out');
  await sleep(10);
  ok(keys(posts[1]) === 'event,game,kind,src' && posts[1].game === 'rare-pull' && keys(posts[2]) === 'event,game,kind,src' && posts[2].game === 'grade',
    'game and share carry only kind, event, game and src');
  const n = posts.length;
  const bad = [['hack'], ['game'], ['game', 'chess'], ['game', 'Prize'], ['share', 'sparring'], ['grade', 'x'], ['grade', ''], ['back', 'prize'], ['count'], [{ event: 'grade' }], ['game', { toString: () => 'prize' }]];
  const sent = bad.map(a => w.rdCount(...a));
  await sleep(10);
  ok(sent.every(x => x === false) && posts.length === n, 'nothing off the lists goes out: ' + bad.map(a => JSON.stringify(a)).join(' '));
  ok(w.rdCountBody('game', 'sparring') && w.rdCountBody('game', 'nope') === null && w.rdCountBody('nope') === null, 'rdCountBody keeps to the lists');
  ok(!/\d{4}-\d\d-\d\dT|ts|time|deck|v3|version/i.test(JSON.stringify(posts)), 'no time, deck or version in any count');
}
{
  const { posts, beacons, fetches, w } = page({ beacon: true });
  w.rdCount('grade');
  for (let i = 0; i < 100 && !posts[0]; i++) await sleep(20);   // the sent body is read a moment later, longer on a busy machine
  ok(beacons.length === 1 && beacons[0] === '/api/report application/json' && !fetches.length && posts[0] && posts[0].event === 'grade', 'sendBeacon is used when there is one');
}
{
  const { w, posts } = page({ before: 'var PT_PLAY = true;' });
  w.rdCount('game', 'prize'); await sleep(10);
  ok(posts[0] && posts[0].src === 'play', 'src is play in the Google Play app (PT_PLAY)');
  const b = page({ before: 'var PT_PLAY = false;', session: { pt_channel: 'play' } });
  b.w.rdCount('grade'); await sleep(10);
  ok(b.posts[0] && b.posts[0].src === 'web', 'PT_PLAY false wins over the visit mark');
  const c = page({ session: { pt_channel: 'play' } });
  c.w.rdCount('game', 'sparring'); await sleep(10);
  ok(c.posts[0] && c.posts[0].src === 'play', 'on the Sparring page (no PT_PLAY) the visit mark gives play');
  const e = page();
  e.w.rdCount('grade'); await sleep(10);
  ok(e.posts[0] && e.posts[0].src === 'web', 'src is web on the website');
}
// back
{
  const today = localDay(), yest = localDay(new Date(Date.now() - 864e5 * 1.5));
  const a = page();
  await sleep(10);
  ok(!a.posts.length && a.w.localStorage.getItem('rd_last_visit') === today, 'first visit: no back, only the date is kept (' + today + ')');
  ok(a.w.localStorage.length === 1, 'the date is the only thing the counts keep on the device');
  const b = page({ storage: { rd_last_visit: yest } });
  await sleep(10);
  ok(b.posts.length === 1 && b.posts[0].event === 'back' && keys(b.posts[0]) === 'event,kind,src', 'an earlier day seen: back goes once: ' + JSON.stringify(b.posts));
  ok(b.w.localStorage.getItem('rd_last_visit') === today, 'and the date moves to today');
  const c = page({ storage: { rd_last_visit: today } });
  await sleep(10);
  ok(!c.posts.length, 'same day again: no back');
  const d = page({ storage: { rd_last_visit: 'abc' } });
  await sleep(10);
  ok(!d.posts.length && d.w.localStorage.getItem('rd_last_visit') === today, 'a value that is not a date: no back, replaced by today');
  const e = page({ storage: { rd_last_visit: '2999-01-01' } });
  await sleep(10);
  ok(!e.posts.length, 'a date after today (clock moved back): no back');
  const off = page({ storage: { rd_last_visit: yest }, online: false });
  await sleep(10);
  ok(!off.posts.length && off.w.localStorage.getItem('rd_last_visit') === yest && off.w.rdCount('grade') === false, 'offline: nothing sent and the date is left for next time');
}
// where it never sends
for (const [what, o] of [
  ['the github.io copy', { url: 'https://optumesto.github.io/PrizeTrainer/' }],
  ['localhost', { url: 'http://localhost:8080/' }],
  ['the stream card (?overlay=1)', { url: 'https://rdydeck.com/?overlay=1' }],
  ['a test browser (jsdom user agent)', { ua: 'Mozilla/5.0 (linux) AppleWebKit/537.36 (KHTML, like Gecko) jsdom/24.1.3' }],
  ['offline', { online: false }],
]) {
  const p = page(Object.assign({ storage: { rd_last_visit: '2020-01-01' } }, o));
  const r = [p.w.rdCount('grade'), p.w.rdCount('game', 'prize'), p.w.rdCount('share', 'grade')];
  await sleep(10);
  ok(r.every(x => x === false) && !p.posts.length && !p.fetches.length && p.w.localStorage.getItem('rd_last_visit') === '2020-01-01', 'nothing sent or written on ' + what);
}
{
  const p = page({ url: 'https://www.rdydeck.com/' });
  p.w.rdCount('grade'); await sleep(10);
  ok(p.posts.length === 1, 'www.rdydeck.com sends too');
}
// cap and errors
{
  const p = page();
  let n = 0; for (let i = 0; i < 80; i++) if (p.w.rdCount('game', 'prize')) n++;
  await sleep(10);
  ok(n === 50 && p.posts.length === 50, 'at most 50 counts a page load: ' + p.posts.length);
  const t = page({ fetchThrows: true });
  let threw = false; try { t.w.rdCount('grade'); } catch (_) { threw = true; }
  const r = page({ fetchRejects: true });
  try { r.w.rdCount('grade'); } catch (_) { threw = true; }
  await sleep(20);
  ok(!threw, 'a failing network never throws');
}

// ── The hooks, with stand-ins for the app's functions ──
{
  const before = `
    var state = { activeDeckId: 'd1', decks: [] }; var DAILY_ID = '__daily';
    var decks = { d1: { id: 'd1', history: [] }, __daily: { id: '__daily', history: [] } };
    function findDeck(id) { return decks[id] || null; }
    var reveals = 0;
    async function revealPrizes(force) { reveals++; if (force !== 'keep') findDeck(state.activeDeckId).history.unshift({ score: 4 }); }
    function drillStat(deck, key) {}
    var pzS = { over: false }; function pzFinish() { pzS.over = true; }
    var rpG = { over: false }; function rpEnd() { rpG.over = true; }
    var _gtgKey = 'k'; var gtgS = { results: { k: { g: [] } } }; function gtgStore() { return gtgS; }
    function gtgGuess() { const r = gtgS.results.k; r.g.push(1); if (r.g.length >= 2) r.done = true; }
    function renderGrade() {}
    function showScreen(n) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + n)); }
    async function v45ShareGrade() { if (state.activeDeckId === 'd1') document.body.insertAdjacentHTML('beforeend', '<div id="gs261-pic"></div>'); }
    async function shareDaily() {} async function sharePuzzle() {} async function rpShare() {} async function shareGtg() {}
    async function clearAllStorage() { return 'cleared'; }
    document.body.innerHTML = '<div class="screen" id="screen-home"></div><div class="screen" id="screen-review"><button id="rv-tab-grade" class="active"></button><div id="grade-body"><div class="g-ring"></div></div></div>';
  `;
  const { w, d, posts } = page({ before });
  const last = () => posts[posts.length - 1];
  const grades = () => posts.filter(p => p.event === 'grade').length;
  w.showScreen('review'); w.renderGrade(); w.renderGrade(); await sleep(10);
  ok(grades() === 1, 'grade: once while the deck page stays open, even if the grade is drawn again');
  w.showScreen('home'); w.renderGrade(); await sleep(10);
  ok(grades() === 1, 'grade: not counted when the deck page is not open');
  w.showScreen('review'); w.renderGrade(); await sleep(10);
  ok(grades() === 2, 'grade: opening the deck page again is a new view');
  w.eval("state.activeDeckId = 'd2'"); w.renderGrade(); await sleep(10);
  ok(grades() === 3, 'grade: another deck is counted');
  d.getElementById('rv-tab-grade').classList.remove('active'); w.eval("state.activeDeckId = 'd3'"); w.renderGrade(); await sleep(10);
  ok(grades() === 3, 'grade: not counted when another tab is open');
  d.getElementById('rv-tab-grade').classList.add('active'); d.querySelector('.g-ring').remove(); w.eval("state.activeDeckId = 'd4'"); w.renderGrade(); await sleep(10);
  ok(grades() === 3, 'grade: not counted when no grade shows (no card data)');

  w.eval("state.activeDeckId = 'd1'");
  await w.revealPrizes('keep'); await sleep(10);
  ok(!posts.some(p => p.event === 'game'), 'prize game: nothing when the prizes are not revealed (kept guessing)');
  await w.revealPrizes(); await sleep(10);
  ok(last().event === 'game' && last().game === 'prize', 'prize game finished: game prize');
  w.eval("state.activeDeckId = '__daily'"); await w.revealPrizes(); await sleep(10);
  ok(last().game === 'daily-challenge', 'Daily challenge finished: game daily-challenge');
  const g = posts.length;
  w.drillStat({}, 'gold', 1, 1); w.drillStat({}, 'res', 3, 4); w.drillStat(null, 'read', 5, 6); w.drillStat({}, 'reach', 1, 2); await sleep(10);
  ok(posts.slice(g).map(p => p.game).join(',') === 'goldfish,resource-count,prize-read', 'Goldfish and the two drills count; the reach check inside a prize game does not');
  w.pzFinish(); w.pzFinish(); await sleep(10);
  ok(posts.filter(p => p.game === 'daily-puzzle').length === 1, 'Daily puzzle: once when it ends');
  w.rpEnd(); w.rpEnd(); await sleep(10);
  ok(posts.filter(p => p.game === 'rare-pull').length === 1, 'Rare Pull: once when it ends');
  w.gtgGuess(); await sleep(10);
  ok(!posts.some(p => p.game === 'guess-the-grade'), 'Guess the Grade: not on a guess that does not finish');
  w.gtgGuess(); w.gtgGuess(); await sleep(10);
  ok(posts.filter(p => p.game === 'guess-the-grade').length === 1, 'Guess the Grade: once when it is finished');

  w.eval("state.activeDeckId = 'd2'"); await w.v45ShareGrade(); await sleep(10);
  ok(!posts.some(p => p.event === 'share'), 'grade share: nothing when the sheet did not open');
  w.eval("state.activeDeckId = 'd1'"); await w.v45ShareGrade(); await w.shareDaily(); await w.sharePuzzle(); await w.rpShare(); await w.shareGtg(); await sleep(10);
  ok(posts.filter(p => p.event === 'share').map(p => p.game).join(',') === 'grade,daily-challenge,daily-puzzle,rare-pull,guess-the-grade', 'each share sheet counts with what it shares');
  ok(posts.every(p => /^(event,kind,src|event,game,kind,src)$/.test(keys(p))), 'every count carries only the listed fields');
  ok(w.localStorage.getItem('rd_last_visit') && (await w.clearAllStorage()) === 'cleared' && !w.localStorage.getItem('rd_last_visit'), 'Clear all data deletes the last visit date and keeps its own answer');
}

// ── The whole app, with the module in its place ──
{
  const posts = [], errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
  const yest = localDay(new Date(Date.now() - 864e5 * 1.5));
  const dom = new JSDOM(readAppHtml(), {
    url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w.navigator, 'userAgent', { value: CHROME, configurable: true });
      Object.defineProperty(w.navigator, 'onLine', { value: true, configurable: true });
      w.navigator.sendBeacon = undefined;
      w.localStorage.setItem('rd_last_visit', yest);
      w.fetch = async (input, init) => {
        const url = new URL(String(input && input.url || input), 'https://rdydeck.com/');
        if (url.pathname === '/api/report') { posts.push(JSON.parse(init.body)); return new Response('{"ok":true}', { status: 200 }); }
        if (url.hostname === 'rdydeck.com') { const f = path.join(ROOT, url.pathname); if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200 }); }
        return new Response('', { status: 404 });
      };
      w.Response = Response;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
      w.HTMLCanvasElement.prototype.getContext = () => null;
      try { delete w.indexedDB; } catch (_) {}
      w.requestIdleCallback = fn => setTimeout(fn, 0);
    },
  });
  const w = dom.window;
  await sleep(3500);
  ok(errors.length === 0, 'the app starts with no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  ok(typeof w.rdCount === 'function', 'the module is loaded in the app');
  const counts = posts.filter(p => p.kind === 'count');
  ok(counts.length === 1 && counts[0].event === 'back' && counts[0].src === 'web', 'opening the app after an earlier day sends one back: ' + JSON.stringify(counts));
  const n = posts.length;
  w.drillStat(null, 'read', 4, 6); await sleep(20);
  ok(posts.length === n + 1 && posts[n].game === 'prize-read' && keys(posts[n]) === 'event,game,kind,src', 'a drill in the app is counted through the real drillStat');
  ok(w.eval('state.drillStats.read.g') === 1, 'and the drill result is still saved as before');
  ok(posts.every(p => p.kind !== 'count' || !('v' in p)), 'no count carries the app version');
}

// ── Sparring page ──
{
  const html = fs.readFileSync(path.join(ROOT, 'opponent/play.html'), 'utf8'), js = fs.readFileSync(path.join(ROOT, 'opponent/play.js'), 'utf8');
  ok(/<script src="play\.js"><\/script>\s*<script src="\.\.\/js\/anon-counts\.js"><\/script>/.test(html), 'the Sparring page loads the module after play.js');
  const at = js.indexOf("rdCount('game', 'sparring')"), over = js.lastIndexOf('if (!S.over) {', at);
  ok(at > 0 && over > 0 && at - over < 900 && (js.match(/rdCount\(/g) || []).length === 1, 'Sparring counts once, inside the first game over');
}

// ── Lists match between the app and the Worker ──
{
  const arr = name => JSON.parse(SRC.match(new RegExp('const ' + name + " = (\\[[^\\]]*\\])"))[1].replace(/'/g, '"'));
  ok(JSON.stringify(arr('EVENTS')) === JSON.stringify(COUNT_EVENTS) && JSON.stringify(arr('GAMES')) === JSON.stringify(COUNT_GAMES) && JSON.stringify(arr('SHARES')) === JSON.stringify(COUNT_SHARES),
    'the app and the Worker use the same lists');
}

// ── The Worker ──
{
  const good = [
    [{ kind: 'count', event: 'grade', src: 'web' }, { event: 'grade', game: '', src: 'web' }],
    [{ kind: 'count', event: 'back', src: 'play' }, { event: 'back', game: '', src: 'play' }],
    [{ kind: 'count', event: 'game', game: 'sparring', src: 'web' }, { event: 'game', game: 'sparring', src: 'web' }],
    [{ kind: 'count', event: 'share', game: 'guess-the-grade', src: 'play' }, { event: 'share', game: 'guess-the-grade', src: 'play' }],
  ];
  ok(good.every(([b, want]) => JSON.stringify(cleanCount(b)) === JSON.stringify(want)), 'cleanCount takes the listed counts');
  const bad = [
    null, 'count', [], { kind: 'error', event: 'grade', src: 'web' },
    { kind: 'count', event: 'grade' }, { kind: 'count', event: 'grade', src: 'ios' }, { kind: 'count', event: 'visit', src: 'web' },
    { kind: 'count', event: 'grade', src: 'web', game: '' }, { kind: 'count', event: 'back', src: 'web', game: 'prize' },
    { kind: 'count', event: 'game', src: 'web' }, { kind: 'count', event: 'game', game: 'chess', src: 'web' }, { kind: 'count', event: 'share', game: 'sparring', src: 'web' },
    { kind: 'count', event: 'grade', src: 'web', v: 'v3.4.24' }, { kind: 'count', event: 'grade', src: 'web', id: 'abc' },
    { kind: 'count', event: 'game', game: 'prize', src: 'web', deck: 'Dragapult ex' }, { kind: 'count', event: 'grade', src: 'web', ts: 1 },
  ];
  ok(bad.every(b => cleanCount(b) === null), 'cleanCount refuses anything off the lists or with any other field');
}
let sqlite = null;
try { sqlite = await import('node:sqlite'); } catch (_) {}
if (!sqlite) {
  console.log('skip the Worker database checks: this Node has no node:sqlite (Node 22.13 or later has it)');
} else {
  const db = new sqlite.DatabaseSync(':memory:');
  // A stand-in for Cloudflare D1 with the calls the Worker makes.
  const D1 = {
    prepare(sql) {
      const st = { args: [], bind(...a) { st.args = a; return st; },
        first: async () => db.prepare(sql).get(...st.args) || null,
        run: async () => db.prepare(sql).run(...st.args),
        all: async () => ({ results: db.prepare(sql).all(...st.args) }) };
      return st;
    },
    async batch(list) { for (const s of list) await s.run(); },
  };
  const limits = [];
  const env = { DB: D1, LIMIT: { limit: async ({ key }) => { limits.push(key); return { success: true }; } }, REPORTS_KEY: 'k'.repeat(20) };
  const ctx = { waitUntil() {} };
  const IP = '203.0.113.77', UA = 'Mozilla/5.0 SecretBrowser/9.9';
  const post = (b, origin = 'https://rdydeck.com') => worker.fetch(new Request('https://rdydeck.com/api/report', {
    method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b),
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': IP, 'User-Agent': UA, Origin: origin, Referer: 'https://rdydeck.com/?deck=secret' } }), env, ctx);
  const rows = () => db.prepare('SELECT day, event, game, src, n FROM counts ORDER BY event, game, src').all().map(r => ({ ...r }));
  const today = new Date().toISOString().slice(0, 10);

  let r = await post({ kind: 'count', event: 'grade', src: 'web' });
  let j = await r.json();
  ok(r.status === 200 && j.ok && j.kept, 'a count is taken');
  await post({ kind: 'count', event: 'grade', src: 'web' });
  await post({ kind: 'count', event: 'grade', src: 'play' });
  await post({ kind: 'count', event: 'game', game: 'daily-puzzle', src: 'web' });
  ok(JSON.stringify(rows()) === JSON.stringify([
    { day: today, event: 'game', game: 'daily-puzzle', src: 'web', n: 1 },
    { day: today, event: 'grade', game: '', src: 'play', n: 1 },
    { day: today, event: 'grade', game: '', src: 'web', n: 2 },
  ]), 'repeats add to one daily total per day, event, game and src: ' + JSON.stringify(rows()));
  const cols = db.prepare('PRAGMA table_info(counts)').all().map(c => c.name).join(',');
  ok(cols === 'day,event,game,src,n', 'the counts table has only day, event, game, src and n: ' + cols);
  const dump = JSON.stringify(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(t => db.prepare(`SELECT * FROM ${t.name}`).all()));
  ok(!dump.includes(IP) && !dump.includes('SecretBrowser') && !dump.includes('secret'), 'no IP, user agent or other header is stored anywhere');
  ok(limits.length && limits.every(k => k === 'count:' + IP), 'counts use their own rate limit key: ' + limits[0]);

  const before = JSON.stringify(rows());
  const refused = [
    { kind: 'count', event: 'grade', src: 'web', v: 'v3.4.24' },
    { kind: 'count', event: 'game', game: 'chess', src: 'web' },
    { kind: 'count', event: 'game', game: 'prize', src: 'web', deck: 'Dragapult ex' },
    { kind: 'count', event: 'grade', src: 'web', game: 'prize' },
    { kind: 'count', event: 'grade' },
    '{"kind":"count",',
  ];
  const codes = [];
  for (const b of refused) codes.push((await post(b)).status);
  ok(codes.every(c => c === 400) && JSON.stringify(rows()) === before, 'off-list or extra fields are refused with 400 and change nothing: ' + codes.join(','));
  ok((await post({ kind: 'count', event: 'grade', src: 'web' }, 'https://evil.example')).status === 403 && JSON.stringify(rows()) === before, 'another site is refused (403)');

  // Daily cap.
  db.prepare("UPDATE days SET n = 20000 WHERE day = ?").run('count-' + today);
  r = await post({ kind: 'count', event: 'back', src: 'web' }); j = await r.json();
  ok(r.status === 200 && j.kept === false && JSON.stringify(rows()) === before, 'over the daily cap: answered, not kept');
  const capRow = db.prepare('SELECT n FROM days WHERE day = ?').get('count-' + today);
  const reportRow = db.prepare('SELECT n FROM days WHERE day = ?').get(today);
  ok(capRow && !reportRow, 'counts have their own daily cap, apart from error reports');

  // Error reports still work, with their own key.
  limits.length = 0;
  r = await post({ kind: 'error', v: 'v3.4.24', msg: 'TypeError: x is undefined', stack: '', page: 'home', br: 'Chrome', os: 'Android', play: false });
  ok(r.status === 200 && db.prepare('SELECT COUNT(*) AS c FROM errors').get().c === 1 && limits[0] === 'report:' + IP, 'error reports still work, with their own rate limit key');

  // No database bound: answered, not kept.
  j = await (await worker.fetch(new Request('https://rdydeck.com/api/report', { method: 'POST', body: JSON.stringify({ kind: 'count', event: 'grade', src: 'web' }), headers: { Origin: 'https://rdydeck.com' } }), {}, ctx)).json();
  ok(j.ok && j.kept === false, 'with no database bound a count is answered and dropped');

  // The reports page.
  const page = await (await worker.fetch(new Request('https://rdydeck.com/api/reports?key=' + 'k'.repeat(20)), env, ctx)).text();
  ok(/<h2>Usage counts<\/h2>/.test(page) && page.includes(today) && /Finished: daily-puzzle/.test(page) && /1 Play/.test(page), 'the reports page shows the usage counts by day');
  ok((await worker.fetch(new Request('https://rdydeck.com/api/reports?key=wrong-key-wrong-key'), env, ctx)).status === 404, 'the reports page still needs the key');
  ok(countsHtml([]) === '<p>None yet.</p>', 'no counts yet says so');
  ok(typeof takeReport === 'function', 'takeReport is exported for checks');
}

// ── Privacy Policy ──
{
  const pp = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8');
  const line = 'RdyDeck counts a few actions, like grading a deck or finishing a daily game, and whether this device has visited before. These counts carry no name, account, device ID or deck list and are kept only as daily totals.';
  ok(pp.includes(line), 'the Privacy Policy has the usage counts line');
  ok(!pp.includes('Cloudflare Web Analytics is the only analytics tool RdyDeck uses.'), 'the Privacy Policy no longer says Cloudflare Web Analytics is the only analytics');
  for (const f of ['privacy.html', 'delete-data.html', 'js/anon-counts.js', 'worker/rdydeck-worker.js', 'opponent/play.js', 'tests/anon-counts-check.mjs'])
    ok(!DASH.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), 'no en or em dash in ' + f);
}

if (fails) { console.error(`\n${fails} failed.`); process.exit(1); }
console.log('\nAnonymous counts check passed.');

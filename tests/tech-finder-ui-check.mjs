// 3.7.4: Tech Finder on screen. Loads the app in jsdom (no network) and checks the Against picker on
// Meta Stats > Copy Counts and on the Grade tab's Copy Count:
//   - with today's meta-cards.json (no vs yet): Runs It vs Doesn't from techs, saying the split by count
//     comes with the next weekly update;
//   - with meta-cards.json rebuilt from .github/cards-cache.json by meta-cards.mjs (vs in it): the record
//     at each count against the picked deck, a win rate only at 20 matches or more (copyMin), N/A below;
//   - All Decks gives back the view as it was, and the pick is kept on this device.
//
//   node tests/tech-finder-ui-check.mjs
//
// Needs jsdom: npm install --prefix tests (versions pinned in tests/package.json).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml, staleStamps } from '../app-file.mjs';
import { buildMetaCards } from '../meta-cards.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(path.join(HERE, 'package.json'));
const { JSDOM, VirtualConsole } = require('jsdom');

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stale = staleStamps();
if (stale.length) { console.error('Stamps out of date (node app-file.mjs --stamp): ' + stale.join(', ')); process.exit(1); }

// meta-cards.json as the next weekly run builds it (vs), from the committed caches.
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
// 3.8.5: the repo's file has the split by count now (vs), so the file from before it is the same one without vs.
const mc0 = read('meta-cards.json');
mc0.decks.forEach(x => { delete x.vs; delete x.vsEvents; delete x.vsFull; });
const mu = read('matchups.json'), mcache = read('.github/matchups-cache.json');
const names = {};
for (const e of mcache.events) if (!e.skip && Date.parse(e.date) >= Date.parse(mc0.since) - 86400000) for (const [id, x] of Object.entries(e.decks)) if (!names[id]) names[id] = x.name;
const mcNew = buildMetaCards(read('.github/cards-cache.json').events, { since: mc0.since, newest: mc0.newest && mc0.newest.since, newestName: mc0.newest && mc0.newest.name, from: mc0.from, cols: mu.cols, names });

async function fakeFetch(input) {
  const url = new URL(typeof input === 'string' ? input : (input && input.url) || String(input), 'https://rdydeck.com/');
  if (url.hostname === 'rdydeck.com') {
    if (url.pathname === '/meta-cards.json') return new Response(JSON.stringify(mc0), { status: 200, headers: { 'content-type': 'application/json' } });
    const f = path.join(ROOT, url.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return new Response('', { status: 404 });
}
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
const dom = new JSDOM(readAppHtml(), {
  url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    w.fetch = fakeFetch;
    w.Response = Response; w.Request = Request; w.Headers = Headers;
    w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
    w.AbortSignal.timeout = () => new AbortController().signal;
    w.matchMedia = () => ({ matches: false, media: '', addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
    w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.scrollTo = () => {}; w.scrollBy = () => {};
    w.HTMLElement.prototype.scrollIntoView = function () {};
    w.HTMLCanvasElement.prototype.getContext = () => null;
    try { delete w.indexedDB; } catch (_) {}
    w.requestIdleCallback = fn => setTimeout(fn, 0);
    w.localStorage.setItem('rd_mode94', 'expert');
    w.addEventListener('error', e => errors.push('error: ' + (e.message || e.error)));
    w.addEventListener('unhandledrejection', e => errors.push('unhandled rejection: ' + (e.reason && e.reason.message || e.reason)));
  },
});
const w = dom.window, d = w.document;
await sleep(3000);
ok(w.eval('typeof tf96Set') === 'function', 'v96-tech-finder.js loaded');

w.eval(`openMetaStats('copies')`);
for (let i = 0; i < 40 && !w.eval('mv92MC'); i++) await sleep(100);
ok(!!w.eval('mv92MC') && !w.eval('mv92MC.decks.some(d => d.vs)'), 'a meta-cards.json from before the split by count has no vs');
w.eval(`cc94Deck = 'dragapult-ex'; ms94Render()`);
const body = () => d.getElementById('stats-body');
const pick = () => d.getElementById('tf96-pick-ms');
ok(pick() && pick().options[0].value === '' && pick().options.length === 1 + mc0.opponents.filter(o => o[0] !== 'dragapult-ex').length, 'Against picker: All Decks and every opponent but the deck itself');
ok(!/Won\/Matches/.test(body().textContent) && /Most Wins at/.test(body().textContent), 'All Decks: Copy Counts as before');

// Today's file: Runs It vs Doesn't.
w.eval(`tf96Set('mega-rayquaza-ex', 'ms')`);
ok(w.localStorage.getItem('rd_tf96_opp') === 'mega-rayquaza-ex' && pick().value === 'mega-rayquaza-ex', 'pick kept on this device');
let t = body().textContent;
const tech = mc0.decks.find(x => x.id === 'dragapult-ex').techs['mega-rayquaza-ex'].cards[0];
ok(/Runs It vs Doesn't/.test(t) && /appears after the next weekly data update/.test(t), 'no vs yet: Runs It vs Doesn\'t, split comes with the next update');
ok(t.includes(tech[0]) && t.includes(`${tech[2]}/${tech[3]}`) && t.includes(`${tech[4]}/${tech[5]}`), 'fallback shows the techs record: ' + tech.join(' '));

// Rebuilt file: the split by count.
w.eval(`mv92MC = ${JSON.stringify(mcNew)}; ms94Render()`);
t = body().textContent;
const D = mcNew.decks.find(x => x.id === 'dragapult-ex');
const vsRows = D.vs['mega-rayquaza-ex'];
ok(/Won\/Matches/.test(t) && !/appears after/.test(t) && !/Runs It vs Doesn't/.test(t), 'vs in the file: count split shown');
const first = D.cards[vsRows[0][0]][0];
ok(t.includes(first), 'a card from vs is listed: ' + first);
let thin = 0, bad = 0, chips = 0;
body().querySelectorAll('.cc92-k').forEach(k => {
  chips++;
  const [w0, m] = k.querySelector('small').textContent.replace(/,/g, '').split('/').map(Number), b = k.querySelector('b').textContent;
  if (m < 20) { thin++; if (b !== 'N/A') bad++; } else if (b !== Math.round(w0 / m * 100) + '%') bad++;
});
ok(chips > 0 && !bad, `every chip: win rate at 20+ matches, N/A under (${chips} chips, ${thin} N/A)`);
// A deck and opponent with a count under 20 matches: that count reads N/A.
let thinAt = null;
for (const x of mcNew.decks) for (const [o, rows] of Object.entries(x.vs || {})) for (const r of rows) for (let i = 3; i < r.length; i += 3) if (!thinAt && r[i] < 20) thinAt = [x, o, x.cards[r[0]][0]];
ok(!!thinAt, 'the rebuilt file has a count under 20 matches somewhere');
if (thinAt) {
  w.eval(`cc94Deck = ${JSON.stringify(thinAt[0].id)}; tf96Set(${JSON.stringify(thinAt[1])}, 'ms')`);
  const card = [...body().querySelectorAll('.cc92-c')].find(c => c.querySelector('.cc92-h span').textContent === thinAt[2]);
  const det = body().querySelector('details.mv92-more');
  const all = card || [...(det ? det.querySelectorAll('.cc92-c') : [])].find(c => c.querySelector('.cc92-h span').textContent === thinAt[2]);
  ok(all && [...all.querySelectorAll('.cc92-k b')].some(b => b.textContent === 'N/A'), `N/A shown for ${thinAt[2]} (${thinAt[0].id} against ${thinAt[1]})`);
}

// A deck and opponent with no vs row falls back with a plain line.
const none = mcNew.decks.find(x => x.copyEvents && x.cards.some(c => Array.isArray(c[8])) && mcNew.opponents.some(o => o[0] !== x.id && !(x.vs && x.vs[o[0]])));
if (none) {
  const opp = mcNew.opponents.find(o => o[0] !== none.id && !(none.vs && none.vs[o[0]]))[0];
  w.eval(`cc94Deck = ${JSON.stringify(none.id)}; tf96Set(${JSON.stringify(opp)}, 'ms')`);
  t = body().textContent;
  ok(/No card has two counts with enough matches/.test(t) && /Runs It vs Doesn't/.test(t) && !/appears after/.test(t), `too few against ${opp} for ${none.id}: says so`);
}
// The picked deck itself as the opponent reads as All Decks.
w.eval(`tf96Opp = 'mega-rayquaza-ex'; cc94Deck = 'mega-rayquaza-ex'; ms94Render()`);
ok(pick().value === '' && !/Won\/Matches/.test(body().textContent), 'the deck itself is never its own opponent');
w.eval(`tf96Set('', 'ms')`);
ok(w.localStorage.getItem('rd_tf96_opp') === '', 'All Decks kept');

// Grade tab: the deck closest to yours is Dragapult (stubbed), against Mega Rayquaza.
w.eval(`mv92Arch = () => ({ a: { id: 'dragapult-ex' }, mc: mv92MC.decks.find(d => d.id === 'dragapult-ex') })`);
const mine = vsRows.slice(0, 2).map(r => D.cards[r[0]]);
w.eval(`state.decks.push({ id: 'tf96', name: 'TF', format: 'standard', cards: ${JSON.stringify(mine.map((c, i) => ({ name: c[0], count: i + 1, supertype: 'Trainer' })))} }); state.activeDeckId = 'tf96'`);
const host = d.createElement('div'); host.id = 'tf96-host'; d.body.appendChild(host);
host.innerHTML = w.eval(`mv92CopyCount(state.decks.find(d => d.id === 'tf96'))`);
ok(!!d.getElementById('tf96-pick-g') && !/Won\/Matches/.test(host.textContent), 'Grade tab: picker on Copy Count, All Decks as before');
d.getElementById('tf96-pick-g').value = 'mega-rayquaza-ex';
w.eval(`tf96Set('mega-rayquaza-ex', 'g')`);
const sec = d.getElementById('cc92-sec');
t = sec.textContent;
ok(sec.open && /Won\/Matches/.test(t) && mine.every(c => t.includes(c[0])) && /You/.test(t), 'Grade tab against Mega Rayquaza: your cards by count, open after the pick');
ok(sec.querySelectorAll('.cc92-c').length === mine.length, 'only your cards: ' + sec.querySelectorAll('.cc92-c').length);
ok(d.querySelectorAll('#cc92-sec').length === 1, 'drawn once');
// Today's file on the Grade tab.
w.eval(`mv92MC = ${JSON.stringify(mc0)}`);
host.innerHTML = w.eval(`mv92CopyCount(state.decks.find(d => d.id === 'tf96'))`);
ok(/Runs It vs Doesn't/.test(host.textContent) && /appears after the next weekly data update/.test(host.textContent), 'Grade tab, no vs yet: Runs It vs Doesn\'t');

// No dashes in anything drawn.
ok(!/[\u2013\u2014]/.test(body().innerHTML + host.innerHTML), 'no en or em dashes');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
console.log(fails ? fails + ' failed' : 'tech finder ui check: all passed');
process.exit(fails ? 1 : 0);

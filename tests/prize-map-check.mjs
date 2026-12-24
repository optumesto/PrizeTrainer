// Prize Map Planner check (js/v96-prize-map.js). Two parts:
//   1. The arithmetic, by hand against real top lists (top-lists.json, with the Sparring card file
//      opponent/decks.js as the planner reads them): Dragapult ex against Mega Lucario ex and against the
//      Mega Kangaskhan ex Basic Box. Each number below was worked out from the printed cards:
//        Phantom Dive (200, no Weakness on Mega Lucario ex's side for Dragon) into Mega Lucario ex (340 HP,
//        3 Prize cards): 2 hits. Two Mega Lucario ex are 6 Prize cards in 4 turns.
//        Mega Brave (270, Fighting) into Dragapult ex (320 HP, no Weakness): 2 hits. Into Dudunsparce ex
//        (270 HP, Fighting Weakness x2): 540, 1 hit. Aura Jab (130) into Meowth ex (170 HP, Fighting
//        Weakness): 260, 1 hit. So Mega Lucario takes 6 Prize cards in 3 turns (3 Pokémon ex, 1 hit each).
//        Into Munkidori (110 HP, Fighting Resistance -30): Mega Brave 270 - 30 = 240, 1 hit, Resistance on.
//        Mind Bend (60, Psychic) into Mega Lucario ex (Psychic Weakness): 120, 3 hits.
//        Against Basic Box: Phantom Dive into Meowth ex (170 HP, 2 Prize cards): 1 hit; Basic Box plays 3,
//        so 3 turns. Mega Kangaskhan ex is 300 HP and 3 Prize cards; its Rapid-Fire Combo (200+) counts 200
//        and is marked Varies.
//      Plus the rules the screen states: printed damage only ("60×" counts 60 and Varies), an attack that
//      "isn't affected by Weakness or Resistance" skips both, a target is never used more times than its
//      deck plays it, and the turns are the sum of the hits.
//   2. The screen, in jsdom: two top lists, then a saved deck, drawn with no error, Pokémon, attack and deck
//      names inside data-no-tr, the Expert table marked xp94, no ad spot, and the saved deck's grade the
//      same before and after.
//      With --strings=<file.json> (and <file>-pat.json beside it), every English text the screen shows
//      outside data-no-tr must be a key of the app's dictionary or of that file, or match one of its patterns.
//
//   node tests/prize-map-check.mjs [--strings=/path/prize-map.json] [--show]   (--show prints the saved deck screen's text)
// Needs jsdom: npm install --prefix tests.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml, staleStamps } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(path.join(HERE, 'package.json'));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// ── 1. The arithmetic ──
const P = require(path.join(ROOT, 'js/v96-prize-map.js'));
const sandbox = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'opponent/decks.js'), 'utf8'))(sandbox);
const K = sandbox.RdyOppDecks.cards;
// 3.8.5: the three lists' Pokémon as top-lists.json had them on 6 Dec 2026. The file changes every week (Dragapult
// dropped Dudunsparce ex), and the numbers below were worked out by hand for these lists.
const TOP = {
  'dragapult-ex': { list: `Pokémon: 20
4 Dreepy TWM 128
4 Drakloak TWM 129
3 Dragapult ex TWM 130
2 Munkidori TWM 95
2 Budew ASC 16
1 Dunsparce TEF 128
1 Dudunsparce TEF 129
1 Dudunsparce ex JTG 121
1 Fezandipiti ex ASC 142
1 Meowth ex POR 62` },
  'mega-lucario-ex': { list: `Pokémon: 18
3 Riolu PRE 50
3 Mega Lucario ex MEG 77
3 Dunsparce JTG 120
2 Dudunsparce TEF 129
1 Dudunsparce ex JTG 121
2 Lunatone MEG 74
2 Solrock MEG 75
1 Makuhita MEG 72
1 Hariyama MEG 73` },
  'basic-box-m': { list: `Pokémon: 21
4 Mega Kangaskhan ex MEG 104
3 Meowth ex POR 62
2 Teal Mask Ogerpon ex TWM 25
2 Latias ex SSP 76
2 Lillie's Clefairy ex JTG 56
1 Wellspring Mask Ogerpon ex TWM 64
1 Fezandipiti ex ASC 142
1 Iron Leaves ex TEF 25
1 Raging Bolt ex TEF 123
1 Chien-Pao SSP 56
1 Talonflame ex DLR 88
1 Koraidon ex ASC 121
1 Tapu Koko ex JTG 51` },
};
/** A top list's Pokémon as the planner reads them, exact printing from the Sparring card file. */
function side(id) {
  const out = [];
  let mon = false;
  for (const l of TOP[id].list.split('\n')) {
    if (/^Pok/.test(l)) { mon = true; continue; }
    if (/^(Trainer|Energy)/.test(l)) { mon = false; continue; }
    const m = /^(\d+) (.+) ([A-Z0-9]{2,4}) (\d+)$/.exec(l);
    if (!mon || !m) continue;
    const r = K[`${m[2]} (${m[3]} ${m[4]})`] || (K[m[2]] && K[m[2]].set === m[3] && String(K[m[2]].num) === m[4] ? K[m[2]] : null);
    ok(!!r, `${id}: ${m[2]} ${m[3]} ${m[4]} is in the Sparring card file`);
    if (r) out.push(P.pm96FromSpar(r, +m[1], { set: m[3], num: m[4] }));
  }
  return out;
}
const mon = (S, n) => S.find(r => r.name === n);
const atk = (r, n) => r.atks.find(a => a.name === n);
const hit = (S1, by, a, S2, t) => P.pm96Hit(atk(mon(S1, by), a), mon(S1, by), mon(S2, t));

const DRA = side('dragapult-ex'), LUC = side('mega-lucario-ex'), BOX = side('basic-box-m');
ok(mon(LUC, 'Mega Lucario ex').p === 3 && mon(LUC, 'Mega Lucario ex').hp === 340, 'Mega Lucario ex: 340 HP, 3 Prize cards');
ok(mon(DRA, 'Dragapult ex').p === 2 && mon(DRA, 'Dragapult ex').hp === 320 && !mon(DRA, 'Dragapult ex').weak, 'Dragapult ex: 320 HP, 2 Prize cards, no Weakness');
ok(mon(DRA, 'Dreepy').p === 1, 'Dreepy: 1 Prize card');
ok(mon(BOX, 'Mega Kangaskhan ex').p === 3 && mon(BOX, 'Mega Kangaskhan ex').hp === 300, 'Mega Kangaskhan ex: 300 HP, 3 Prize cards');
let h = hit(DRA, 'Dragapult ex', 'Phantom Dive', LUC, 'Mega Lucario ex');
ok(h.dmg === 200 && h.hits === 2 && !h.w, 'Phantom Dive into Mega Lucario ex: 200, 2 hits');
h = hit(LUC, 'Mega Lucario ex', 'Mega Brave', DRA, 'Dragapult ex');
ok(h.dmg === 270 && h.hits === 2, 'Mega Brave into Dragapult ex: 270, 2 hits');
h = hit(LUC, 'Mega Lucario ex', 'Mega Brave', DRA, 'Dudunsparce ex');
ok(h.dmg === 540 && h.hits === 1 && h.w, 'Mega Brave into Dudunsparce ex: Weakness x2, 540, 1 hit');
h = hit(LUC, 'Mega Lucario ex', 'Aura Jab', DRA, 'Meowth ex');
ok(h.dmg === 260 && h.hits === 1 && h.w, 'Aura Jab into Meowth ex: Weakness x2, 260, 1 hit');
h = hit(LUC, 'Mega Lucario ex', 'Mega Brave', DRA, 'Munkidori');
ok(h.dmg === 240 && h.hits === 1 && h.r && !h.w, 'Mega Brave into Munkidori: Resistance -30, 240, 1 hit');
h = hit(DRA, 'Munkidori', 'Mind Bend', LUC, 'Mega Lucario ex');
ok(h.dmg === 120 && h.hits === 3 && h.w, 'Mind Bend into Mega Lucario ex: Weakness x2, 120, 3 hits');
ok(atk(mon(LUC, 'Riolu'), 'Quick Attack').varies && atk(mon(LUC, 'Riolu'), 'Quick Attack').base === 10, 'Quick Attack (10+) counts 10 and Varies');
const beam = atk(mon(LUC, 'Solrock'), 'Cosmic Beam');
ok(beam.noWR && beam.varies, 'Cosmic Beam skips Weakness and Resistance and Varies (it can do nothing)');
ok(atk(mon(DRA, 'Dudunsparce ex'), 'Tenacious Tail').varies && atk(mon(DRA, 'Dudunsparce ex'), 'Tenacious Tail').base === 60, 'Tenacious Tail (60×) counts 60 and Varies');
ok(!atk(mon(DRA, 'Dragapult ex'), 'Phantom Dive').varies, 'Phantom Dive (200, Bench counters) is printed damage, not Varies');
ok(atk(mon(BOX, 'Mega Kangaskhan ex'), 'Rapid-Fire Combo').varies && atk(mon(BOX, 'Mega Kangaskhan ex'), 'Rapid-Fire Combo').base === 200, 'Rapid-Fire Combo (200+) counts 200 and Varies');
ok(!(atk(mon(DRA, 'Fezandipiti ex'), 'Cruel Arrow').base > 0), 'Cruel Arrow (no printed damage) is an effect, not counted');

const check = (name, R, S2, want) => {
  ok(R.plan && R.plan.turns === want, `${name}: ${want} turns to take 6 Prize cards (got ${R.plan ? R.plan.turns : 'none'})`);
  if (!R.plan) return;
  ok(R.plan.steps.reduce((a, s) => a + s.n * s.x.best.hits, 0) === R.plan.turns, `${name}: the turns are the sum of the hits`);
  ok(R.plan.prizes >= 6, `${name}: the plan takes at least 6 Prize cards`);
  ok(R.plan.steps.every(s => s.n <= s.x.t.n), `${name}: no target is used more times than its deck plays it`);
  console.log('     ' + R.plan.steps.map(s => `${s.n}x ${s.x.t.name} (${s.x.best.by.name}: ${s.x.best.atk.name}, ${s.x.best.hits} hits)`).join(', '));
};
const dl = P.pm96Race(DRA, LUC), ld = P.pm96Race(LUC, DRA);
check('Dragapult ex vs Mega Lucario ex', dl, LUC, 4);
ok(dl.plan && dl.plan.steps.length === 1 && dl.plan.steps[0].x.t.name === 'Mega Lucario ex' && dl.plan.steps[0].n === 2, 'Dragapult ex plan: 2 Mega Lucario ex');
check('Mega Lucario ex vs Dragapult ex', ld, DRA, 3);
ok(ld.cheap && ld.cheap.t.p / ld.cheap.best.hits === 2, 'Mega Lucario ex cheapest trade: 2 Prize cards a hit');
const db = P.pm96Race(DRA, BOX);
check('Dragapult ex vs Basic Box', db, BOX, 3);
ok(db.cheap && db.cheap.t.name === 'Meowth ex' && db.cheap.best.hits === 1, 'Dragapult ex cheapest trade into Basic Box: Meowth ex in 1 hit');
check('Basic Box vs Dragapult ex', P.pm96Race(BOX, DRA), DRA, 3);
// Copies cap the plan: 3 Meowth ex alone are 6 Prize cards in 3 turns, 1 Meowth ex alone can't be 6.
const meow = n => [Object.assign({}, mon(BOX, 'Meowth ex'), { n })];
ok(P.pm96Race(DRA, meow(3)).plan.turns === 3, 'against 3 Meowth ex alone: 3 turns');
ok(P.pm96Race(DRA, meow(1)).plan === null, 'against 1 Meowth ex alone: no plan reaches 6 Prize cards');
// Shapes from the other two sources.
const td = P.pm96FromTd({ name: 'Latias ex', hp: 210, types: ['Psychic'], weak: [{ type: 'Darkness', value: '×2' }], res: [{ type: 'Fighting', value: '-30' }],
  attacks: [{ name: 'Eon Blade', cost: ['Psychic', 'Psychic', 'Colorless'], dmg: '200', text: "During your next turn, this Pokémon can't attack." }] }, 2, { name: 'Latias ex', set: 'SSP', num: '76' });
ok(td.p === 2 && td.weak.type === 'darkness' && td.weak.x === 2 && td.res.type === 'fighting' && td.res.n === 30 && td.atks[0].base === 200 && td.atks[0].cost.length === 3, 'TCGdex card text reads HP, Weakness, Resistance, Prize value and attacks');
const sv = P.pm96FromSaved({ name: 'Mega Gardevoir ex', hp: 360, types: ['psychic'], weak: 'darkness', prizeValue: 3, attacks: [{ name: 'Overflowing Wishes', cost: ['psychic'], pd: '', text: 'x' }, { name: 'Mega Symphonia', cost: ['psychic', 'psychic'], pd: '50×', text: 'This attack does 50 damage for each Psychic Energy attached to all of your Pokémon.' }] }, 2);
ok(sv.p === 3 && sv.resQ && sv.weak.x === 2 && sv.atks[0].base === 0 && sv.atks[1].varies, 'a saved card: Prize value, Weakness x2, Resistance not read, printed damage only');
ok(P.pm96Prize('Mega Starmie ex') === 3 && P.pm96Prize('Pikachu ex') === 2 && P.pm96Prize('Dreepy') === 1, 'Prize value from the rule box name: Mega ex 3, ex 2, else 1');

// ── 2. The screen ──
const stale = staleStamps();
if (stale.length) { console.error('Stale stamps (run node app-file.mjs --stamp): ' + stale.join(', ')); process.exit(1); }
const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');
const cache = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HERE, 'grade-cards.json.gz'))).toString('utf8'));
const LOCAL = /\/(top-lists|meta-stats|matchups|rulings)\.json$/;
async function fakeFetch(input, init) {
  const url = typeof input === 'string' ? input : (input && input.url) || String(input);
  const m = LOCAL.exec(new URL(url, 'https://rdydeck.com/').pathname);
  // The three pinned lists stand in for this week's, so the screen shows the numbers worked out above.
  if (m && m[1] === 'top-lists') {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'top-lists.json'), 'utf8'));
    for (const id in TOP) if (j.decks[id]) j.decks[id].list = TOP[id].list + '\n\n' + j.decks[id].list.slice(j.decks[id].list.indexOf('Trainer'));
    return new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (m) return new Response(fs.readFileSync(path.join(ROOT, m[1] + '.json'), 'utf8'), { status: 200, headers: { 'content-type': 'application/json' } });
  const hit = cache[((init && init.method) || 'GET').toUpperCase() + ' ' + url];
  return hit ? new Response(hit.b, { status: hit.s, headers: { 'content-type': hit.t } }) : new Response('', { status: 503 });
}
class Local extends ResourceLoader {
  fetch(url) {
    const u = new URL(url);
    if (u.hostname === 'rdydeck.com' && u.pathname === '/opponent/decks.js') return Promise.resolve(fs.readFileSync(path.join(ROOT, 'opponent/decks.js')));
    return Promise.resolve(Buffer.from(''));
  }
}
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
vc.on('error', e => errors.push(String(e && e.message || e)));
const dom = new JSDOM(readAppHtml(path.join(ROOT, 'index.html')), {
  url: 'https://rdydeck.com/', runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc,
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
    Object.defineProperty(w.navigator, 'onLine', { value: true, configurable: true });
    try { delete w.indexedDB; } catch (_) {}
    w.requestIdleCallback = fn => setTimeout(fn, 0);
  },
});
const w = dom.window, d = w.document;
const tick = ms => new Promise(r => setTimeout(r, ms));
await tick(3000);
ok(w.eval('typeof openPrizeMap') === 'function' && w.eval('typeof pm96Race') === 'function', 'js/v96-prize-map.js is loaded');
const body = () => d.getElementById('prizemap-body');
const waitFor = async test => { for (let i = 0; i < 80 && !test(); i++) await tick(150); };

w.eval(`md94Set('expert')`);
w.eval(`openPrizeMap('t:dragapult-ex', 't:mega-lucario-ex')`);
await waitFor(() => /Turns to Take 6 Prize Cards/.test(body().textContent));
ok(d.getElementById('screen-prizemap').classList.contains('active'), 'the screen opens');
const bigs = [...body().querySelectorAll('.pm96-n')].map(n => n.textContent.trim());
ok(bigs[0] === '4' && bigs[1] === '3', `two top lists: Dragapult 4 turns, Mega Lucario 3 turns on screen (got ${bigs.join(', ')})`);
ok(/Counts printed damage only\./.test(body().textContent), 'the screen says it counts printed damage only');
ok(!!body().querySelector('section.xp94 .pm96-g'), 'the every attack table is Expert only (xp94)');
ok(!body().querySelector('.ad32, ins.adsbygoogle') && !d.querySelector('#screen-prizemap .ad32'), 'no ad spot on the screen');
const names = new Set();
Object.values(K).forEach(r => { names.add(r.name); (r.attacks || []).forEach(a => names.add(a.name)); });
['Dragapult', 'Mega Lucario'].forEach(n => names.add(n));
const loose = [];
const tw = d.createTreeWalker(body(), 4);
while (tw.nextNode()) {
  const n = tw.currentNode, v = n.nodeValue.replace(/\s+/g, ' ').trim();
  if (v && names.has(v) && !n.parentElement.closest('[data-no-tr]')) loose.push(v);
}
ok(!loose.length, 'every Pokémon, attack and deck name is inside data-no-tr' + (loose.length ? ': ' + [...new Set(loose)].join(', ') : ''));

// The sheet: the decks played most first.
w.eval(`pm96Pick('them')`);
await waitFor(() => !!d.querySelector('#pm96-sheet .pm96-grid'));
ok(!!d.querySelector('#pm96-sheet .pm96-grid .pm96-tile'), 'Their Deck sheet starts with the decks played most');
const sheetText = d.getElementById('pm96-sheet') ? d.getElementById('pm96-sheet').innerHTML : '';
w.eval('closeSheet()');

// A saved deck: card data from the deck itself where the other sources miss, and its grade does not move.
const lists = JSON.parse(fs.readFileSync(path.join(HERE, 'grade-lists.json'), 'utf8'));
const L = lists.find(l => l.deck === 'mega-absol-box') || lists[0];
const listText = list => ['pokemon', 'trainer', 'energy'].map(part => {
  const rows = list.cards.filter(c => c.part === part);
  return rows.length ? ({ pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' })[part] + ': ' + rows.reduce((a, c) => a + c.count, 0) + '\n'
    + rows.map(c => [c.count, c.name, c.set, c.number].filter(Boolean).join(' ')).join('\n') : '';
}).filter(Boolean).join('\n\n');
const before = await w.eval(`(async function (text) {
  const cards = parseDeckList(text);
  const deck = { id: 'pm96test', name: 'Prize Map Test', cards, history: [], format: 'standard' };
  deck.coverage = await enrichDeckCards(deck.cards); deck.enrichVer = ENRICH_VER;
  state.decks.push(deck); state.activeDeckId = deck.id;
  return gradeDeck(deck).overall;
})`)(listText(L));
w.eval(`openPrizeMap('d:pm96test', 't:dragapult-ex')`);
await waitFor(() => /Turns to Take 6 Prize Cards/.test(body().textContent));
ok(/Turns to Take 6 Prize Cards/.test(body().textContent), `a saved deck (${L.deckName}) against Dragapult draws`);
if (process.argv.includes('--show')) console.log(body().innerText || [...body().querySelectorAll('h3,h4,p,tr,.pm96-cheap,.pm96-big')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join('\n'));
const after = w.eval(`gradeDeck(findDeck('pm96test')).overall`);
ok(before === after, `the saved deck's grade is the same before and after (${before}, ${after})`);
// A saved deck with a Pokémon the Sparring card file does not hold, and no TCGdex text here (the fake network
// answers 503): the planner reads the deck's own data, says Resistance not read, and still plans.
w.eval(`(() => {
  const src = findDeck('pm96test'), cards = JSON.parse(JSON.stringify(src.cards));
  const c = cards.find(x => cardCategory(x) === 'pokemon' && x.hp && (x.attacks || []).some(a => a.pd));
  c.name = 'Zzyzx Test Mon'; c.set = 'ZZZ'; c.num = '1';
  state.decks.push({ id: 'pm96test2', name: 'Prize Map Test 2', cards, history: [], format: 'standard' });
})()`);
w.eval(`openPrizeMap('d:pm96test2', 't:dragapult-ex')`);
await waitFor(() => /Turns to Take 6 Prize Cards/.test(body().textContent));
ok(/Resistance not read for Zzyzx Test Mon\. Counted as none\./.test(body().textContent.replace(/\s+/g, ' ')), 'a Pokémon read from the deck\'s own data is named: Resistance not read, counted as none');
ok([...body().querySelectorAll('.pm96-mons tr')].some(tr => /Zzyzx Test Mon/.test(tr.textContent) && /Not read/.test(tr.textContent)), 'its Resistance shows Not read in the Pokémon table');
w.eval(`openPrizeMap('d:pm96test', 't:dragapult-ex')`);
await waitFor(() => /Turns to Take 6 Prize Cards/.test(body().textContent));
w.eval(`md94Set('casual')`); w.eval('pm96Render()');
ok(/Expert Mode adds/.test(body().textContent), 'Casual mode offers Expert');
const casualHtml = body().innerHTML;
w.eval(`md94Set('expert')`);
// Ways in: the Odds tab and Deck Compare each show one button.
w.eval(`openReview('pm96test')`); await tick(300); w.eval(`showReviewTab('odds')`); await tick(600);
ok(d.querySelectorAll('#odds-body .pm96-open').length === 1, 'the Odds tab has one Prize Map Planner button');
w.eval(`openDeckCompare('d:pm96test', 't:dragapult-ex')`);
await waitFor(() => !!d.querySelector('#compare-body .pm96-open'));
ok(d.querySelectorAll('#compare-body .pm96-open').length === 1, 'Deck Compare has one Prize Map Planner button');
// #prizemap=<id>
w.eval(`location.hash = '#prizemap=basic-box-m'`); await tick(200);
await waitFor(() => /Turns to Take 6 Prize Cards/.test(body().textContent) && w.eval('pm96.them') === 't:basic-box-m');
ok(w.eval('pm96.them') === 't:basic-box-m' && w.eval('pm96.me') === 'd:pm96test', '#prizemap=basic-box-m opens it against Basic Box');
ok(!errors.length, 'no JS errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));

// Strings: every English text shown outside data-no-tr is in a dictionary.
const SARG = (process.argv.find(a => a.startsWith('--strings=')) || '').slice(10);
if (SARG) {
  const mine = JSON.parse(fs.readFileSync(SARG, 'utf8'));
  const patFile = SARG.replace(/\.json$/, '-pat.json');
  const pats = fs.existsSync(patFile) ? JSON.parse(fs.readFileSync(patFile, 'utf8')).map(p => new RegExp(p.re)) : [];
  // The app's own patterns are left out: some catch any text and work it out in code.
  const ES = w.eval('I18N_ES');
  const box = d.createElement('div');
  box.innerHTML = [body().innerHTML, casualHtml, sheetText].join('');
  d.body.appendChild(box);
  const missing = new Set();
  let seen = 0;
  const look = v => { seen++; if (!v || !/[A-Za-z]/.test(v) || v === 'x' || /^\d+x$/.test(v) || v === 'HP') return;
    if (mine[v] || ES[v] || pats.some(r => r.test(v))) return;
    // A text of several sentences is translated sentence by sentence.
    const s = v.match(/[^.!?]+[.!?]+/g);
    if (s && s.join('') === v.replace(/\s+(?=\S)/g, m => m) && s.length > 1 && s.every(x => mine[x.trim()] || ES[x.trim()])) return;
    missing.add(v); };
  const t2 = d.createTreeWalker(box, 4);
  while (t2.nextNode()) { const n = t2.currentNode; if (!n.parentElement.closest('[data-no-tr],style,script')) look(n.nodeValue.replace(/\s+/g, ' ').trim()); }
  box.querySelectorAll('[aria-label],[placeholder],[title]').forEach(e => { if (e.closest('[data-no-tr]')) return; ['aria-label', 'placeholder', 'title'].forEach(a => look(e.getAttribute(a))); });
  console.log(`     ${seen} texts looked at`);
  ok(!missing.size, 'every English text has a translation' + (missing.size ? ':\n       ' + [...missing].join('\n       ') : ''));
  const langs = ['es', 'pt', 'fr', 'de', 'it'];
  const thin = Object.entries(mine).filter(([, v]) => !langs.every(l => typeof v[l] === 'string' && v[l].trim()));
  ok(!thin.length, `${Object.keys(mine).length} strings, each in 5 languages` + (thin.length ? ': ' + thin.map(([k]) => k).join(', ') : ''));
  const dash = Object.entries(mine).filter(([k, v]) => /[–—]/.test(k + Object.values(v).join('')));
  ok(!dash.length, 'no en or em dash in any string' + (dash.length ? ': ' + dash.map(([k]) => k).join(', ') : ''));
}

console.log(fails ? `\n${fails} FAILED` : '\nAll prize map checks pass.');
process.exit(fails ? 1 : 0);

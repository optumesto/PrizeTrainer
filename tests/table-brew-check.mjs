// Table Tools and Brew Finder check (3.7.4): loads the app in jsdom with no network.
// Table Tools: coin flips (Flip, Flip 2, Flip Until Tails) and this visit's tally, damage on the Active and
// Bench (+10, +50, -10, never under 0), Swap, the 5 or 8 Bench spots, the Special Conditions as the rulebook has
// them (Asleep, Confused and Paralyzed replace each other), End Turn running Pokémon Checkup (Poisoned 10,
// Burned 20 and a flip, Asleep a flip, Paralyzed ending after its owner's next turn), Prize cards, Undo, Reset
// with a confirm, the screen wake lock taken and let go, sessionStorage only, no ads and the footer line.
// Brew Finder: cards-text.json is read only once Brew Finder opens; search by name, Ability or attack name and
// card text with the matched line; the kind, Trainer kind, type, Stage, HP, Retreat, Weakness and ACE SPEC
// filters; Works With; a card opens the card details sheet; Add to Builder keeps to 4. Also checks cards.json's
// new Retreat Cost and Weakness keys and that cards-text.json matches cards.json. Every English label on both
// screens is either in the app's dictionaries or in the strings files for the coordinator
// (TB_STRINGS=dir, default /home/claude/gaps/strings).
//
//   node tests/table-brew-check.mjs
//
// Needs jsdom: npm install --prefix tests (versions pinned in tests/package.json).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml, staleStamps } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(path.join(HERE, 'package.json'));
const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');
class Local extends ResourceLoader {
  fetch(url) {
    const u = new URL(url);
    if (u.hostname === 'rdydeck.com') { const f = path.join(ROOT, u.pathname); if (fs.existsSync(f)) return Promise.resolve(fs.readFileSync(f)); }
    return Promise.resolve(Buffer.from(''));
  }
}

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const stale = staleStamps();
if (stale.length) { console.error('Stamps out of date (node app-file.mjs --stamp): ' + stale.join(', ')); process.exit(1); }

// ── the data files ──
const CJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards.json'), 'utf8'));
const TJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards-text.json'), 'utf8'));
const mons = CJ.cards.filter(c => c.k === 'P');
ok(mons.every(c => Number.isInteger(c.rc) && c.rc >= 0 && c.rc <= 5), `cards.json: every Pokémon has a Retreat Cost (${mons.length})`);
ok(mons.filter(c => c.wk).every(c => /^[GRWLPFDMYNC]+$/.test(c.wk)) && mons.filter(c => c.wk).length > mons.length * 0.8, 'cards.json: Weakness types are type letters, on most Pokémon');
ok(CJ.cards.filter(c => c.k !== 'P').every(c => c.rc == null && c.wk == null), 'cards.json: Trainers and Energy carry no Retreat or Weakness');
const keys = new Set(CJ.cards.map(c => c.s + ' ' + c.no));
const tk = Object.keys(TJ.cards);
ok(tk.length > CJ.cards.length * 0.95 && tk.every(k => keys.has(k)), `cards-text.json: ${tk.length} cards, every key a card in cards.json`);
ok(!JSON.stringify(TJ).includes('You may play only 1 Supporter card during your turn'), 'cards-text.json: the reminders every card of a kind prints are left out');
const lineOk = l => Array.isArray(l) && /^[AKR]$/.test(l[0]) && typeof l[2] === 'string';
ok(tk.every(k => TJ.cards[k].every(lineOk)), 'cards-text.json: every line is [kind, name, text, ...]');

// ── the app ──
const fetched = [];
async function fakeFetch(input) {
  const url = new URL(typeof input === 'string' ? input : (input && input.url) || String(input), 'https://rdydeck.com/');
  fetched.push(url.pathname);
  if (url.hostname === 'rdydeck.com') {
    const f = path.join(ROOT, url.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': /\.js$/.test(f) ? 'text/javascript' : 'application/json' } });
    return new Response('', { status: 404 });
  }
  return new Response('', { status: 503 });
}
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
let wakeReq = 0, wakeRel = 0;
const dom = new JSDOM(readAppHtml(), {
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
    if (!w.crypto || !w.crypto.getRandomValues) Object.defineProperty(w, 'crypto', { value: globalThis.crypto, configurable: true });
    Object.defineProperty(w.navigator, 'onLine', { value: true, configurable: true, writable: true });
    Object.defineProperty(w.navigator, 'wakeLock', { configurable: true, value: { request: async () => { wakeReq++; const l = new w.EventTarget(); l.release = async () => { wakeRel++; l.dispatchEvent(new w.Event('release')); }; return l; } } });
    try { delete w.indexedDB; } catch (_) {}
    w.requestIdleCallback = fn => setTimeout(fn, 0);
    w.addEventListener('error', e => errors.push('error: ' + (e.message || e.error)));
    w.addEventListener('unhandledrejection', e => errors.push('unhandled rejection: ' + (e.reason && e.reason.message || e.reason)));
  },
});
const w = dom.window, d = w.document;
await sleep(3500);
ok(w.eval('typeof openTableTools') === 'function' && w.eval('typeof openBrewFinder') === 'function', 'both files loaded');
ok(!fetched.includes('/cards-text.json'), 'cards-text.json is not read when the app opens');

// ═══ Table Tools ═══
const T = () => w.eval('tt96');
const body = () => d.getElementById('table-body');
const txt = el => el.textContent.replace(/\s+/g, ' ').trim();
w.openTableTools();
await sleep(50);
ok(d.getElementById('screen-table').classList.contains('active'), 'Table Tools opens its screen');
ok(txt(body()).includes('For practice and casual games. At an event, use what your event allows.'), 'the footer line is there');
ok(wakeReq === 1, 'the screen wake lock is asked for');
ok(!d.querySelector('#screen-table ins, #screen-table .adsbygoogle, #screen-table [class*="ad-slot"], #screen-table [id^="ad-"]'), 'no ad spot on Table Tools');
ok(!/Iono/.test(txt(body())), 'no card name on Table Tools');
// coin
w.tt96Flip(1); await sleep(700);
ok(T().flips.length === 1 && /^[HT]$/.test(T().flips[0]), 'Flip: one flip, heads or tails');
ok(/Heads|Tails/.test(txt(d.getElementById('tt96-coin'))), 'the coin shows the side');
w.tt96Flip(2); await sleep(700);
ok(T().flips.length === 3 && T().last.length === 2 && d.querySelectorAll('.tt96-r').length === 2, 'Flip 2: two flips, both shown');
w.tt96Flip('t'); await sleep(700);
ok(T().last[T().last.length - 1] === 'T' && T().last.slice(0, -1).every(x => x === 'H'), 'Flip Until Tails: heads until the first tails');
let hs = 0; for (let i = 0; i < 4000; i++) hs += w.eval('tt96Bit()') ? 1 : 0;
ok(hs > 1800 && hs < 2200, `the coin is fair enough (${hs} heads in 4000)`);
// damage
const A = who => T().p[who].act;
w.tt96Dmg('me', 'a', 10); w.tt96Dmg('me', 'a', 50); w.tt96Dmg('me', 'a', -10);
ok(A('me').d === 50 && txt(d.querySelector('.tt96-side.me .tt96-slot.act .tt96-d b')) === '50', '+10 +50 -10 on the Active reads 50');
w.tt96Dmg('op', 0, -10);
ok(T().p.op.bench[0] === 0, 'damage never goes under 0');
ok(d.querySelectorAll('.tt96-side.me .tt96-bench .tt96-slot').length === 5, '5 Bench spots by default');
w.tt96Bench8('me', 1);
ok(d.querySelectorAll('.tt96-side.me .tt96-bench .tt96-slot').length === 8 && d.querySelectorAll('.tt96-side.op .tt96-bench .tt96-slot').length === 5, '8 Bench spots when a card allows it, for that player only');
// conditions
w.tt96Cond('me', 'asleep'); w.tt96Cond('me', 'confused');
ok(!A('me').c.asleep && A('me').c.confused, 'Confused replaces Asleep');
w.tt96Cond('me', 'poisoned'); w.tt96Cond('me', 'burned');
ok(A('me').c.confused && A('me').c.poisoned && A('me').c.burned, 'Burned and Poisoned sit beside Confused');
ok(d.querySelectorAll('.tt96-side.me .tt96-tips li').length === 3, 'each condition on shows its reminder');
// swap
w.tt96Dmg('me', 2, 30);
w.tt96Swap('me', 2);
ok(A('me').d === 30 && T().p.me.bench[2] === 50 && !Object.keys(A('me').c).length, 'Swap: the damage moves with each Pokémon and Special Conditions end on the Bench');
// checkup
w.tt96Cond('me', 'poisoned'); w.tt96Cond('me', 'burned');
w.tt96Cond('op', 'paralyzed');   // during turn 1, your turn
ok(T().turn === 1 && T().who === 'me' && A('op').parT === 1, 'Paralyzed is marked with the turn it came');
w.tt96EndTurn();
ok(A('me').d === 60, 'Checkup: Poisoned 10 and Burned 20 on your Active (30 to 60)');
ok(T().chk.rows.some(r => r[1] === 'Poisoned: 1 damage counter') && T().chk.rows.some(r => /^Burned: 2 damage counters, then (Heads, recovered|Tails, still Burned)$/.test(r[1])), 'Checkup lists Poisoned and the Burned flip');
ok(A('op').c.paralyzed, "Paralyzed stays through the Checkup after the other player's turn");
ok(T().turn === 2 && T().who === 'op' && txt(body()).includes("Opponent's Turn"), 'End Turn: turn 2, the opponent');
w.tt96EndTurn();
ok(!A('op').c.paralyzed && T().chk.rows.some(r => r[0] === 'op' && r[1] === 'Paralyzed: ended'), "Paralyzed ends at the Checkup after its owner's next turn");
w.tt96Cond('me', 'asleep');
let woke = 0, kept = 0;
for (let i = 0; i < 40; i++) { w.tt96Cond('me', 'asleep'); if (!A('me').c.asleep) w.tt96Cond('me', 'asleep'); w.tt96EndTurn(); if (A('me').c.asleep) kept++; else woke++; }
ok(woke > 5 && kept > 5, `Asleep: a flip at each Checkup (${woke} woke, ${kept} stayed)`);
// prizes
w.tt96Prize('op', 0);
ok(T().p.op.prizes === 5 && d.querySelectorAll('.tt96-side.op .tt96-pip.took').length === 1, 'tap a Prize card: 5 left');
w.tt96Prize('op', 5);
ok(T().p.op.prizes === 6, 'tap a taken Prize card: it goes back');
for (let i = 0; i < 6; i++) w.tt96Prize('me', T().p.me.prizes - 1);
ok(T().p.me.prizes === 0 && txt(body()).includes('All Prize cards taken'), 'Prize cards stop at 0');
// undo, storage, reset
const before = JSON.stringify(T());
w.tt96Dmg('op', 'a', 50);
w.tt96DoUndo();
ok(JSON.stringify(T()) === before, 'Undo puts the last change back');
ok(!!w.sessionStorage.getItem('rd_table_v1') && !Object.keys(w.localStorage).some(k => /table/i.test(k)), 'kept in sessionStorage only');
w.rdConfirm = async () => false;
await w.tt96Reset();
ok(T().p.me.prizes === 0, 'Reset asks first: No keeps the table');
w.rdConfirm = async () => true;
await w.tt96Reset();
ok(T().p.me.prizes === 6 && T().turn === 1 && !T().flips.length, 'Reset: everything back to the start');
// wake lock let go
w.showScreen('home');
await sleep(30);
ok(wakeRel === 1, 'the wake lock is let go when Table Tools closes');
w.openTableTools();
await sleep(30);
ok(wakeReq === 2, 'and asked for again when it opens');
const tableTexts = [];
const walk = (root, out) => {
  const tw = d.createTreeWalker(root, w.NodeFilter.SHOW_ELEMENT | w.NodeFilter.SHOW_TEXT);
  for (let n = tw.currentNode; n; n = tw.nextNode()) {
    if (n.nodeType === 1) {
      if (n.closest('[data-no-tr]')) continue;
      for (const a of ['placeholder', 'title', 'aria-label']) if (n.getAttribute(a)) out.push(n.getAttribute(a));
      continue;
    }
    if (n.parentElement && n.parentElement.closest('[data-no-tr],script,style')) continue;
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    if (t) out.push(t);
  }
};
// show every part once for the label check
w.tt96Cond('me', 'asleep'); w.tt96Cond('me', 'burned'); w.tt96Cond('me', 'paralyzed'); w.tt96Cond('me', 'poisoned'); w.tt96Cond('op', 'confused');
w.tt96Flip(2); await sleep(700);
w.tt96EndTurn();
d.querySelector('.tt96-rules').open = true;
walk(body(), tableTexts);
for (let i = 0; i < 6; i++) w.tt96Prize('me', T().p.me.prizes - 1);
walk(body(), tableTexts);
w.showScreen('home');

// ═══ Brew Finder ═══
const B = () => w.eval('bf96');
const R = () => w.eval('bf96List');
const brew = () => d.getElementById('brew-body');
w.openBrewFinder();
await sleep(600);
ok(fetched.includes('/cards-text.json'), 'cards-text.json is read once Brew Finder opens');
ok(w.eval('bf96Cards.length') === CJ.cards.length && w.eval('bf96Text.size') === tk.length, 'both files loaded');
const search = async q => { w.bf96Type(q); await sleep(200); return R(); };
let r = await search("Boss's Orders");
ok(r.length && r[0].e.n === "Boss's Orders", 'a name search puts the card with that name first');
r = await search('Iono');
ok(r.every(x => !/^Iono$/.test(x.e.n)), 'Iono is not in Standard, so no card named Iono');
r = await search('Basic Psychic Energy');
ok(r.length > 3 && r.every(x => x.m.s === 4 || x.m.s <= 2) && d.querySelectorAll('#bf96-results mark').length > 0, `card text search: ${r.length} cards, the matched part marked`);
ok([...d.querySelectorAll('#bf96-results .bf96-line')].every(el => el.hasAttribute('data-no-tr')) && [...d.querySelectorAll('#bf96-results .bf96-n')].every(el => el.hasAttribute('data-no-tr')), 'card names and lines stay English (data-no-tr)');
const any = mons.find(c => c.w && TJ.cards[c.s + ' ' + c.no] && TJ.cards[c.s + ' ' + c.no].some(l => l[0] === 'K'));
const atk = TJ.cards[any.s + ' ' + any.no].find(l => l[0] === 'K')[1];
r = await search(atk);
ok(r.some(x => x.e.n === any.n && x.m.l && x.m.l.n === atk), `an attack name finds its card with that attack's line (${atk})`);
ok(r.findIndex(x => x.m.s === 4) < 0 || r.findIndex(x => x.m.s === 4) > r.findIndex(x => x.m.s === 3), 'attack name matches come before card text matches');
await search('');
w.bf96Set('kind', 'P'); w.bf96Set('rc', '0');
ok(R().length > 10 && R().every(x => x.e.k === 'P' && x.e.rc === 0), `Retreat 0: ${R().length} Pokémon, all free to retreat`);
w.bf96Set('rc', ''); w.bf96Set('wk', 'R');
ok(R().length > 10 && R().every(x => /R/.test(x.e.wk)), 'Weakness Fire');
w.bf96Set('wk', ''); w.bf96Set('ty', 'P'); w.bf96Set('st', '2'); w.bf96Set('hp0', '300'); w.bf96Set('hp1', '380');
ok(R().length > 0 && R().every(x => /P/.test(x.e.ty) && x.e.st === 2 && x.e.hp >= 300 && x.e.hp <= 380), `Psychic Stage 2 with 300 to 380 HP: ${R().length}`);
ok(d.querySelectorAll('#bf96-results .bf96-row').length === Math.min(25, R().length), 'results come 25 at a time');
w.bf96Clear();
w.bf96Set('kind', 'T'); w.bf96Set('tk', 'S');
ok(R().length > 20 && R().every(x => x.e.tk === 'S'), 'Supporters only');
w.bf96Set('tk', ''); w.bf96Set('ace', true);
ok(R().length > 5 && R().every(x => x.e.ace && x.e.k === 'T'), 'ACE SPEC Trainers');
w.bf96Set('kind', 'E'); w.bf96Set('tk', 'X');
ok(R().length >= 2 && R().every(x => x.e.k === 'E' && !x.e.be && x.e.ace), 'Special ACE SPEC Energy');
w.bf96Clear();
ok(R().length === CJ.cards.length && d.querySelector('.bf96-more'), 'no filter: every card, with Show More');
w.bf96More();
ok(d.querySelectorAll('#bf96-results .bf96-row').length === 50, 'Show More adds 25');
// open a card
await search("Boss's Orders");
w.bf96Open(0);
await sleep(100);
ok(d.getElementById('x-modal').classList.contains('active') && /Boss's Orders/.test(d.getElementById('x-modal-inner').textContent), 'tapping a card opens the card details sheet');
w.closeSheet();
// add to builder
ok(!!d.querySelector('.bf96-add'), 'Add to Builder shows (the builder has bldAdd)');
const rows0 = w.eval('bld.rows.length');
for (let i = 0; i < 5; i++) w.bf96Add(0);
const arv = w.eval('bld.rows').find(x => x.name === "Boss's Orders");
ok(arv && arv.count === 4, 'Add to Builder adds one at a time and stops at 4');
ok(/Boss's Orders/.test(w.localStorage.getItem('rd_builder_draft_v1') || ''), 'the builder draft is saved on the device');
w.eval(`bld.rows = bld.rows.filter(r => r.name !== "Boss's Orders"); bldWrite();`);
ok(w.eval('bld.rows.length') === rows0, 'builder put back as it was');
// Works With
const pickMon = ['Gardevoir ex', 'Dragapult ex', 'Charizard ex'].map(n => mons.find(c => c.n === n)).find(Boolean);
w.bf96Mode('with');
w.bf96WType(pickMon.n.slice(0, 5)); await sleep(200);
ok(d.querySelectorAll('.bf96-sug button').length > 0, 'Works With suggests Pokémon as you type');
w.bf96Pick(pickMon.s + ' ' + pickMon.no);
await sleep(50);
const wt = txt(brew());
ok(wt.includes('Cards Whose Text Names It'), 'labeled Cards Whose Text Names It');
ok(!/synergy|grade|score/i.test(wt.replace(/Grade/g, '')), 'no synergy grade or score on Works With');
const groups = w.eval('bf96WithFind(bf96.pick)');
const tyName = { P: 'Psychic', R: 'Fire', N: 'Dragon' }[pickMon.ty[0]];
const tyG = groups.find(g => g.id === 'type');
ok(tyG && tyG.words.includes(tyName + ' Pokémon') && tyG.rows.length > 0 && tyG.rows.every(x => x.m.l.t.includes(tyName + ' Pokémon')), `${pickMon.n}: cards whose text names ${tyName} Pokémon (${tyG && tyG.rows.length})`);
const all = groups.flatMap(g => g.rows);
ok(all.every(x => x.e.s + ' ' + x.e.no !== pickMon.s + ' ' + pickMon.no), 'the picked card is not listed');
ok(new Set(all.map(x => x.e.s + ' ' + x.e.no)).size === all.length, 'each card shows once, under its first reason');
const brewTexts = [];
walk(brew(), brewTexts);
w.bf96Mode('find');
for (const k of ['P', 'T', 'E']) { w.bf96Set('kind', k); walk(brew(), brewTexts); }
await search('Basic Psychic Energy'); walk(brew(), brewTexts);
await search('zzzz'); walk(brew(), brewTexts);

// ═══ every label is translated or handed to the coordinator ═══
const SD = process.env.TB_STRINGS || '/home/claude/gaps/strings';
let mine = {}, pats = [];
try { mine = JSON.parse(fs.readFileSync(path.join(SD, 'table-brew.json'), 'utf8')); } catch (_) {}
try { pats = JSON.parse(fs.readFileSync(path.join(SD, 'table-brew-pat.json'), 'utf8')); } catch (_) {}
const ES = w.eval('I18N_ES');
// 3.8.5: a word that is also an attack name (Psychic) is translated only inside the elements I18N_SCOPED names.
const SC = w.eval('I18N_SCOPED');
const known = s => /^[\d\s.,+\-×]*$/.test(s) || ES[s] || (SC[s] && /bf96/.test(SC[s][0])) || mine[s] || pats.some(p => new RegExp(p.re).test(s))
  || (s.split(/(?<=[.!?:])\s+/).length > 1 && s.split(/(?<=[.!?:])\s+/).every(x => ES[x] || mine[x]));
const miss = [...new Set(tableTexts.concat(brewTexts))].filter(s => !known(s));
ok(!miss.length, 'every English label is known: ' + (miss.length ? miss.join(' | ') : 'yes'));
const langs = ['es', 'pt', 'fr', 'de', 'it'];
ok(Object.values(mine).every(v => langs.every(l => typeof v[l] === 'string' && v[l] && !/[\u2013\u2014]/.test(v[l]))) && pats.every(p => langs.every(l => p[l] && !/[\u2013\u2014]/.test(p[l]))), 'strings files: all five languages, no dashes');
ok(!Object.keys(mine).some(k => /[\u2013\u2014]/.test(k)), 'no dashes in the English');

ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
console.log(fails ? `\n${fails} failed` : '\nAll passed');
process.exit(fails ? 1 : 0);

// Paste a Battle Log check (3.8.4): node tests/battle-log-check.mjs
// The log reader and Log a Match's paste box (js/v99-battle-log.js), on logs I write here in the shape
// TCG Live copies them (older "Turn # 1 - Name's Turn" logs and newer "Name's Turn" ones). This fails if:
//   - the reader gets the result, the Prize cards each side took, who went first, the turns, how it
//     ended, the mulligans, the Prize race, the Prize cards you took or your opening hand wrong,
//   - it reads a log in another language, or text that isn't a log, as a log,
//   - it can't tell whose log it is when only one side's cards are named, or guesses when it can't tell,
//   - Log a Match isn't filled in from a pasted log (one game, and each game of a best of three),
//   - a saved match keeps the log text or a player name, or loses its summary in the backup,
//   - the Battle Log button or sheet is missing, a grade moves, or a script error is thrown,
//   - a string the paste box or the sheet shows is missing from one of the 5 other languages, or holds a dash.
//
// Needs jsdom: npm install --prefix tests.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml, staleStamps } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const require = createRequire(path.join(HERE, 'package.json'));
const { JSDOM, VirtualConsole } = require('jsdom');

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const stale = staleStamps();
if (stale.length) { console.error('Stamps out of date (node app-file.mjs --stamp): ' + stale.join(', ')); process.exit(1); }

// ── Logs, written here in the shape TCG Live copies them ──
const ME = 'QqPlayerOne', THEM = 'ZzRivalTwo';
/** A game I win 6 to 2 after going first; my cards come from `c` (names in my list). */
function logA(c, style) {
  const T = (n, who) => style === 'new' ? `${who}'s Turn` : `Turn # ${n} - ${who}'s Turn`;
  const dash = style === 'joined' ? ' ' : '\n';
  return [
    'Setup',
    `${ME} chose heads for the opening coin flip.`,
    `${ME} won the coin toss.`,
    `${ME} decided to go first.`,
    `${ME} drew 7 cards for the opening hand.${dash}- 7 drawn cards.`,
    `   • ${c.slice(0, 7).join(', ')}`,
    `${THEM} drew 7 cards for the opening hand.`,
    '- 7 drawn cards.',
    `${THEM} took a mulligan.`,
    `${ME} played ${c[0]} to the Active Spot.`,
    `${THEM} played Dreepy to the Active Spot.`,
    '',
    T(1, ME),
    `${ME} drew ${c[7]}.`,
    `${ME} played ${c[8]}.`,
    `- ${ME} drew 2 cards.`,
    `- ${c[9]}, ${c[10]}`,
    `${ME} ended their turn.`,
    '',
    T(1, THEM),
    `${THEM} drew a card.`,
    `${THEM} played Buddy-Buddy Poffin.`,
    `- ${THEM} drew 2 cards and played them to the Bench.`,
    '- Dreepy, Duskull',
    `${THEM} evolved Dreepy to Drakloak in the Active Spot.`,
    `${THEM}'s Drakloak used Bite on ${ME}'s ${c[0]} for 40 damage.`,
    `${ME}'s ${c[0]} was Knocked Out!`,
    `${THEM} took a Prize card.${dash}A card was added to ${THEM}'s hand.`,
    `${THEM} ended their turn.`,
    '',
    T(2, ME),
    `${ME} drew ${c[11]}.`,
    `${ME}'s ${c[1]} used Attack on ${THEM}'s Drakloak for 200 damage.`,
    `${THEM}'s Drakloak was Knocked Out!`,
    `${ME} took 2 Prize cards.`,
    `- 2 cards were added to ${ME}'s hand.`,
    `   • ${c[12]}, ${c[13]}`,
    `${THEM}'s Duskull is now in the Active Spot.`,
    '',
    T(2, THEM),
    `${THEM} drew a card.`,
    `${THEM} played Mr. Mime to the Bench.`,
    `${THEM}'s Duskull used Come and Get You on ${ME}'s ${c[1]} for 10 damage.`,
    `${THEM} took a Prize card.`,
    `${ME}'s ${c[2]} was Knocked Out!`,
    `A card was added to ${THEM}'s hand.`,
    '',
    T(3, ME),
    `${ME} drew ${c[14]}.`,
    `${ME}'s ${c[1]} used Attack on ${THEM}'s Duskull for 200 damage.`,
    `${THEM}'s Duskull was Knocked Out!`,
    `${ME} took a Prize card.`,
    `${c[15]} was added to ${ME}'s hand.`,
    '',
    T(3, THEM),
    `${THEM} drew a card.`,
    `${THEM} ended their turn.`,
    '',
    T(4, ME),
    `${ME} drew ${c[16]}.`,
    `${ME}'s ${c[1]} used Attack on ${THEM}'s Mr. Mime for 300 damage.`,
    `${THEM}'s Mr. Mime was Knocked Out!`,
    `${ME} took 3 Prize cards.`,
    `- 3 cards were added to ${ME}'s hand.`,
    `   • ${c[17]}, ${c[18]}, ${c[19]}`,
    `Opponent took all of their Prize cards. ${ME} wins.`,
  ].join('\n');
}
/** A short game the opponent wins after I go second, where my cards are not named (a spectator's copy). */
const logB = () => [
  `${ME} chose tails for the opening coin flip.`, `${THEM} won the coin toss.`, `${THEM} decided to go first.`,
  `${ME} drew 7 cards for the opening hand.`, '- 7 drawn cards.', `${THEM} drew 7 cards for the opening hand.`, '- 7 drawn cards.',
  `${ME} played Pikachu to the Active Spot.`, `${THEM} played Lunatone to the Active Spot.`,
  `${THEM}'s Turn`, `${THEM} drew a card.`, `${THEM} ended their turn.`,
  `${ME}'s Turn`, `${ME} drew a card.`, `${ME} conceded.`, `${THEM} wins.`,
].join('\n');
const spanish = [
  'Preparación', 'jugador1 eligió cruz para el lanzamiento de moneda inicial.', 'jugador1 robó 7 cartas de la mano inicial.',
  '- 7 cartas robadas.', 'jugador2 robó 7 cartas de la mano inicial.', 'jugador1 puso en juego a Miraidon en el Puesto Activo.',
  'Turn # 1 - Turno de jugador2', 'jugador2 robó una carta.', 'jugador2 jugó Super Ball.', 'Turn # 1 - Turno de jugador1', 'jugador1 robó una carta.',
].join('\n');

// ── The reader on its own ──
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(read('js/v99-battle-log.js') + '\n;globalThis.__ = { bl99Read, bl99Facts, bl99Missing, bl99Summary, bl99Clean };', ctx);
const B = ctx.__;
const CARDS = Array.from({ length: 20 }, (_, i) => ['Lumi Card', 'Strong ex', 'Pip', 'Nest Ball', 'Arven', 'Iono', 'Basic Fire Energy'][i] || 'Card ' + String.fromCharCode(65 + i));
for (const style of ['old', 'new', 'joined']) {
  const r = B.bl99Read(logA(CARDS, style));
  ok(r.ok && r.me === 0 && r.names.join('|') === ME + '|' + THEM, `${style}: read, the two players found, mine is the one with named cards`);
  if (!r.ok) continue;
  const f = B.bl99Facts(r, r.me);
  ok(f.res === 'W' && f.first === 'first' && f.taken === 6 && f.given === 2, `${style}: win, went first, Prizes 6 to 2: ` + JSON.stringify({ res: f.res, first: f.first, taken: f.taken, given: f.given }));
  ok(f.turns === 7 && f.end === 'prizes' && f.mull[0] === 0 && f.mull[1] === 1, `${style}: 7 turns, ended on Prize cards, 1 mulligan for them: ` + JSON.stringify({ turns: f.turns, end: f.end, mull: f.mull }));
  ok(JSON.stringify(f.race.map(x => [x.t, x.w, x.ko.map(k => k.s + ':' + k.n).join('+'), x.l.join('/')])) ===
    JSON.stringify([[1, 'them', 'you:Lumi Card', '6/5'], [2, 'you', 'them:Drakloak', '4/5'], [2, 'them', 'you:Pip', '4/4'], [3, 'you', 'them:Duskull', '3/4'], [4, 'you', 'them:Mr. Mime', '0/4']]),
    `${style}: the Prize race, turn by turn: ` + JSON.stringify(f.race.map(x => [x.t, x.w, x.l.join('/')])));
  ok(f.prz.join('|') === CARDS.slice(12, 14).concat(CARDS[15], CARDS.slice(17, 20)).join('|'), `${style}: the 6 Prize cards I took, by name: ` + f.prz.join(', '));
  ok(f.open.join('|') === CARDS.slice(0, 7).join('|'), `${style}: my opening hand`);
  ok(f.opp.includes('Dreepy') && f.opp.includes('Duskull') && f.opp.includes('Drakloak') && f.opp.includes('Mr. Mime') && !f.opp.includes('them') && !f.opp.includes('it'), `${style}: their Pokémon: ` + f.opp.join(', '));
  const miss = B.bl99Missing(f, CARDS.map(n => ({ name: n, count: 1 })).concat([{ name: 'Never Seen Card', count: 2 }, { name: 'Bite', count: 1 }]));
  ok(JSON.stringify(miss) === JSON.stringify([['Never Seen Card', 2], ['Bite', 1]]), `${style}: not seen in the log, with counts (an opponent's attack name is not mine): ` + JSON.stringify(miss));
  const sum = JSON.stringify(B.bl99Summary(f, { cards: [{ name: 'Lumi Card', count: 4 }] }));
  ok(!sum.includes(ME) && !sum.includes(THEM) && !/drew|played|ended their turn/.test(sum), `${style}: the summary keeps no player name and no log text`);
}
let rb = B.bl99Read(logB());
ok(rb.ok && rb.me === -1, 'no named cards on either side: I ask which player you were');
let fb = B.bl99Facts(rb, 0);
ok(fb.res === 'L' && fb.first === 'second' && fb.end === 'concede' && fb.turns === 2 && fb.race.length === 0, 'from that side: a loss, went second, conceded, 2 turns: ' + JSON.stringify({ res: fb.res, first: fb.first, end: fb.end, turns: fb.turns }));
fb = B.bl99Facts(rb, 1);
ok(fb.res === 'W' && fb.first === 'first', 'and from the other side: a win, went first');
ok(B.bl99Read(spanish).err === 'lang', 'a Spanish log: English only for now');
ok(B.bl99Read('Hello there.\nThis is a grocery list.\nMilk, eggs').err === 'notlog' && B.bl99Read('   ').err === 'empty', 'text that is not a log, and an empty box');
ok(B.bl99Read(logA(CARDS, 'old').replace(/\(?Turn # \d+ - /g, '').replace(new RegExp(THEM, 'g'), ME)).ok === false, 'one player only: not read');
// Set codes some copies put before card names are dropped.
const coded = B.bl99Read(logA(CARDS, 'old').replace(`${ME} played ${CARDS[8]}.`, `${ME} played (sv1_181) ${CARDS[8]}.`));
ok(coded.ok && B.bl99Facts(coded, 0).text.some(t => /played Card I\./.test(t)) && !B.bl99Facts(coded, 0).text.some(t => /sv1_181/.test(t)), 'set codes before card names are dropped');
const cl = B.bl99Clean({ res: 'X', taken: 99, race: [{ t: 2, w: 'evil', ko: [{ s: 'you', n: 'A'.repeat(500) }], l: [9, -3] }], prz: ['<b>x</b>'], g: 7, end: 'nope' });
ok(cl.res === '' && cl.taken === 6 && cl.race[0].w === '' && cl.race[0].ko[0].n.length === 60 && cl.race[0].l.join() === '6,0' && cl.g === null && cl.end === '', 'a summary from a backup is cleaned');

// ── The app: Log a Match, saving, the Battle Log sheet ──
const cache = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HERE, 'grade-cards.json.gz'))).toString('utf8'));
async function fakeFetch(input, init) {
  const url = new URL(typeof input === 'string' ? input : (input && input.url) || String(input), 'https://rdydeck.com/');
  if (url.hostname === 'rdydeck.com') {
    const f = path.join(ROOT, url.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response('', { status: 404 });
  }
  const hit = cache[((init && init.method) || 'GET').toUpperCase() + ' ' + url.href];
  if (hit) return new Response(hit.b, { status: hit.s, headers: { 'content-type': hit.t } });
  return new Response('', { status: /api\.(pokemontcg\.io|tcgdex\.net)/.test(url.href) ? 503 : 404 });
}
const FIXED_NOW = Date.parse('2026-12-19T12:00:00Z');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
const dom = new JSDOM(readAppHtml(), {
  url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    const RealDate = w.Date;
    let tick = 0;
    class FixedDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(FIXED_NOW + tick); } static now() { return FIXED_NOW + (tick += 7); } }
    w.Date = FixedDate;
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
    Object.defineProperty(w.navigator, 'onLine', { value: true, configurable: true, writable: true });
    try { delete w.indexedDB; } catch (_) {}
    w.requestIdleCallback = fn => setTimeout(fn, 0);
    w.addEventListener('error', e => errors.push('error: ' + (e.message || e.error)));
    w.addEventListener('unhandledrejection', e => errors.push('unhandled rejection: ' + (e.reason && e.reason.message || e.reason)));
  },
});
const w = dom.window, d = w.document;
await sleep(3500);
ok(w.eval('typeof bl99Read') === 'function' && w.eval('typeof bl99Open') === 'function', 'the battle log file loaded');

await w.loadStarterDeck(w.eval('STARTER_DECKS[0].id'));
const deck = w.eval('state.decks[state.decks.length - 1]');
deck.id = 'bl-deck';
const G0 = w.gradeDeck(deck).overall;
const names = [...new Set(deck.cards.map(c => c.name))];
const mine = names.concat(Array.from({ length: 20 }, (_, i) => 'Spare ' + i)).slice(0, 20);
const log = () => w.eval('state.tlog') || [];
const msg = () => (d.getElementById('bl99-msg') || {}).textContent || '';
const paste = t => { d.querySelector('#bl99-box .bl99-paste').click(); d.getElementById('bl99-text').value = t; [...d.querySelectorAll('#bl99-box button')].find(b => b.textContent === 'Read Log').click(); };

// One game.
w._tlogDeck = '';
w.openTlogForm();
ok(!!d.getElementById('bl99-box') && /Paste a Battle Log/.test(d.getElementById('bl99-box').textContent), 'Log a Match has Paste a Battle Log');
w.tlSet('result', 'L'); w.tlSet('taken', 0);
d.getElementById('tl-deck').value = 'bl-deck';
paste(spanish);
ok(/English only/.test(msg()) && !!d.getElementById('bl99-text'), 'a Spanish log: the message, and the box stays open');
d.getElementById('bl99-text').value = logA(mine, 'new');
[...d.querySelectorAll('#bl99-box button')].find(b => b.textContent === 'Read Log').click();
const form = () => w.eval('({ r: _tlForm.result, t: _tlForm.taken, g: _tlForm.given, turn: _tl28 && _tl28.turn })');
ok(JSON.stringify(form()) === JSON.stringify({ r: 'W', t: 6, g: 2, turn: 'first' }), 'the form is filled in: ' + JSON.stringify(form()));
ok(d.querySelector('#tl-result .mode-opt.active').dataset.val === 'W' && d.querySelector('#tl-turn .mode-opt.active').dataset.val === 'first', 'the buttons show it');
ok(/Battle log attached/.test(d.getElementById('bl99-box').textContent) && /Check it before you save/.test(msg()), 'the box says a log is attached: ' + msg());
const guess = d.getElementById('tl-opp').value;
ok(!guess || w.eval('mu60Data') && w.eval('mu60Data').decks.some(x => x.name === guess), 'the opponent box is empty or holds a deck type: ' + (guess || '(empty)'));
d.getElementById('tl-opp').value = 'Dragapult ex';
await w.saveTlog('');
let e1 = log()[log().length - 1];
const b1 = e1 && e1.blogs && e1.blogs[0];
ok(b1 && b1.res === 'W' && b1.taken === 6 && b1.given === 2 && b1.first === 'first' && b1.race.length === 5 && b1.prz.length === 6 && b1.open.length === 7, 'saved: the summary on the match');
ok(e1.result === 'W' && e1.taken === 6 && e1.given === 2 && e1.turn === 'first', 'saved: the match itself');
ok(Array.isArray(b1.miss) && b1.miss.every(m => names.includes(m[0])), 'saved: the cards of the deck the log never shows: ' + b1.miss.map(m => m[0] + ' x' + m[1]).join(', '));
const stored = w.localStorage.getItem(w.eval('STORAGE_KEY')) || '';
ok(/"blogs":\[/.test(stored) && !stored.includes(ME) && !stored.includes(THEM) && !/ended their turn|opening coin flip/.test(stored), 'on the device: the summary, with no player name or log text');

// The Battle Log button and sheet.
w.openTlog('bl-deck');
const row = [...d.querySelectorAll('#tlog-body .tl-row')].find(r => (r.querySelector('button[onclick^="openTlogForm"]') || { getAttribute: () => '' }).getAttribute('onclick').includes(e1.id));
const btn = row && row.querySelector('.bl99-row');
ok(!!btn && btn.textContent === 'Battle Log', 'the match row has a Battle Log button');
if (btn) btn.click();
const sheet = () => (d.querySelector('#x-modal .bl99-sheet') || { textContent: '' }).textContent.replace(/\s+/g, ' ');
const s1 = sheet();
ok(/Win/.test(s1) && /First/.test(s1) && /7 turns/.test(s1) && /All Prize Cards Taken/.test(s1) && /Prizes 6 to 2/.test(s1) && /Mulligans: you 0, them 1/.test(s1), 'the sheet: result, who went first, turns, how it ended, mulligans');
ok(/Prize Race/.test(s1) && d.querySelectorAll('#x-modal .bl99-race tbody tr').length === 5 && /Prize Cards You Took/.test(s1) && /Your Opening Hand/.test(s1) && /Their Pokémon/.test(s1) && /Mr\. Mime/.test(s1), 'the sheet: Prize race, Prize cards taken, opening hand, their Pokémon');
ok(!d.querySelector('#x-modal ins.adsbygoogle, #x-modal [data-ad-slot], #x-modal .ads32'), 'no ad in the sheet');
w.closeSheet();

// Editing keeps it, Remove takes it off.
w.openTlogForm(e1.id);
ok(/Battle log attached/.test(d.getElementById('bl99-box').textContent), 'editing: the log is still attached');
await w.saveTlog(e1.id);
e1 = log().find(x => x.id === e1.id);
ok(e1.blogs && e1.blogs.length === 1 && JSON.stringify(e1.blogs[0].race) === JSON.stringify(b1.race), 'saved again without changes: the same summary');
w.openTlogForm(e1.id);
[...d.querySelectorAll('#bl99-box button')].find(b => b.textContent === 'Remove').click();
await w.saveTlog(e1.id);
e1 = log().find(x => x.id === e1.id);
ok(!('blogs' in e1), 'removed and saved: no summary');

// Which player were you.
w.openTlogForm();
paste(logB());
const pick = [...d.querySelectorAll('#bl99-box .bl99-pick button')];
ok(/Which player were you\?/.test(d.getElementById('bl99-box').textContent) && pick.map(b => b.textContent).join('|') === ME + '|' + THEM, 'a log with no named cards: Which player were you?');
pick[1].click();
ok(JSON.stringify(form()) === JSON.stringify({ r: 'W', t: 0, g: 0, turn: 'first' }), 'picked the second player: a win going first');
w.closeSheet();

// Best of three: each log fills the next game.
w.openTlogForm();
w.tl28Set('tl-bo', '3');
d.getElementById('tl-deck').value = 'bl-deck';
paste(logA(mine, 'old'));
ok(/Paste the Next Game/.test(d.getElementById('bl99-box').textContent), 'best of three: Paste the Next Game');
d.querySelector('#bl99-box .bl99-paste').click(); d.getElementById('bl99-text').value = logB();
[...d.querySelectorAll('#bl99-box button')].find(b => b.textContent === 'Read Log').click();
d.querySelectorAll('#bl99-box .bl99-pick button')[0].click();
const games = () => w.eval('JSON.stringify(_tl28.games.map(g => [g.r, g.t, g.pt, g.pg]))');
ok(games() === JSON.stringify([['W', 'first', '6', '2'], ['L', 'second', '0', '0'], ['', '', '', '']]), 'games 1 and 2 filled in: ' + games());
d.getElementById('tl-opp').value = 'Dragapult ex';
await w.saveTlog('');
const e3 = log()[log().length - 1];
ok(e3.bo === 3 && e3.blogs && e3.blogs.length === 2 && e3.blogs[0].g === 0 && e3.blogs[1].g === 1, 'saved: one summary a game');
w.bl99Open(e3.id);
ok(/Game 1/.test(sheet()) && /Game 2/.test(sheet()) && /They Conceded|You Conceded/.test(sheet()), 'the sheet has both games');
w.closeSheet();

// Backup: Save and Open Decks carries the summaries.
ok(/"blogs":\[/.test(JSON.stringify(w.eval('state.tlog'))), 'the log entries hold the summaries the backup copies');
ok(w.gradeDeck(w.eval(`state.decks.find(d => d.id === 'bl-deck')`)).overall === G0, 'grade unchanged');

// ── The 5 other languages ──
const keys = [];
const src = read('js/v99-battle-log.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ [^'"\n]*$/gm, '');
for (const m of src.matchAll(/'([A-Z][^'\n$]{1,200}?)'|"([A-Z][^"\n$]{1,200}?)"/g)) {
  const s = m[1] || m[2];
  if (/^[A-Z][a-z]/.test(s) && /\s|^(?:Win|Loss|Tie|First|Second|Result|Turn|You|Them|Yours|Theirs|None|Remove|Cancel|Done)$/.test(s) && !/^(?:Turn #|Mr\.|Mrs\.|A card|Opponent)/.test(s) && !/[(){}\\]/.test(s)) keys.push(s);
}
// Text between tags and in placeholder and aria-label attributes of the HTML the file writes.
for (const m of src.matchAll(/>([A-Z][^<>${}`'"\n]{1,200}?)</g)) keys.push(m[1].trim());
for (const m of src.matchAll(/(?:placeholder|aria-label)="([A-Z][^"${}]{1,200})"/g)) keys.push(m[1]);
const core = read('js/core.js');
// 3.8.5: an older version's list holds short lines only, once it moves down to the history.
const wn = /version: 'v3\.8\.4'[\s\S]*?items: \[([\s\S]*?)\n  \]/.exec(core);
const wnl = wn ? [...wn[1].matchAll(/'([^'\n]+)'|"([^"\n]+)"/g)].map(m => m[1] || m[2]) : [];
ok(wnl.some(s => /Battle Log/.test(s)), "What's New for 3.8.4");
keys.push(...wnl);
const want = [...new Set(keys)];
const ictx = {};
vm.createContext(ictx);
const run = f => { try { vm.runInContext(read(f).replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ictx); } catch (e) { /* page code after the dictionaries */ } };
run('js/i18n.js');
ictx.I18N_MORE = ictx.I18N_MORE || {};
for (const l of ['fr', 'de', 'it']) run(`js/i18n-${l}.js`);
const dicts = { es: ictx.I18N_ES, pt: ictx.I18N_PT, fr: ictx.I18N_MORE.fr && ictx.I18N_MORE.fr.dict, de: ictx.I18N_MORE.de && ictx.I18N_MORE.de.dict, it: ictx.I18N_MORE.it && ictx.I18N_MORE.it.dict };
const DASH = /[\u2012\u2013\u2014\u2015]| - /;
let missing = 0;
for (const s of want) {
  if (DASH.test(s)) { ok(false, 'dash in English: ' + s); continue; }
  for (const l in dicts) {
    const dd = dicts[l];
    if (!dd || !(s in dd)) { missing++; ok(false, `${l} is missing: ${s}`); }
    else if (DASH.test(dd[s])) ok(false, `dash in ${l}: ${dd[s]}`);
  }
}
ok(!missing && want.length > 40, `${want.length} strings in 5 languages`);
const pats = { es: ictx.I18N_PAT, fr: ictx.I18N_MORE.fr.pat, de: ictx.I18N_MORE.de.pat, it: ictx.I18N_MORE.it.pat };
for (const t of ['Prizes 6 to 2', '7 turns', 'Mulligans: you 0, them 1', 'Game 2']) for (const l in pats) ok(pats[l].some(p => p[0].test(t)), `${l} has a pattern for "${t}"`);

ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
console.log(fails ? `Battle log check failed: ${fails} problem${fails > 1 ? 's' : ''}.` : 'Battle log check passed: no grade moved.');
process.exit(fails ? 1 : 0);

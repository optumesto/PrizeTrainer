// Top list grades check: node tests/top-list-grades-check.mjs
// 3.9.0. A tournament list takes the results of the deck its event recorded it as. This fails if:
//   1. a list in top-lists.json is matched to any other deck in matchups.json, or to none;
//   2. a top list added to Your Decks moves to another deck after one card is swapped, or stays
//      that deck after the Pokemon it is built on are gone;
//   3. a deck picked under Against the Meta no longer wins over the known deck;
//   4. a list that never placed is called known.
// No card data is needed: matching reads card names and counts only. Needs jsdom, as grade-check.mjs does.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const { JSDOM, VirtualConsole } = createRequire(path.join(HERE, 'package.json'))('jsdom');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
let bad = 0;
const fail = m => { bad++; console.log('FAIL ' + m); };

const dom = new JSDOM(readAppHtml(), {
  url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
  beforeParse(w) {
    w.fetch = async () => new Response('', { status: 404 });
    w.Response = Response; w.Request = Request; w.Headers = Headers;
    w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
    w.AbortSignal.timeout = () => new AbortController().signal;
    w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
    w.IntersectionObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLCanvasElement.prototype.getContext = () => null;
    try { delete w.indexedDB; } catch (_) {}
  },
});
const w = dom.window;
await new Promise(r => setTimeout(r, 1500));
w.__mu = read('matchups.json');
if (!w.eval('!!(mu60Data = mu60Validate(JSON.parse(window.__mu)))')) { console.error('matchups.json did not load.'); process.exit(2); }
const arch = w.eval(`(function (text, extra) {
  const deck = Object.assign({ id: 'tl-check', name: 'x', cards: parseDeckList(text), format: 'standard' }, extra || {});
  const m = g68Arch(deck, mu60Data);
  return m ? { id: m.deck.id, known: !!m.known } : null;
})`);
const lists = JSON.parse(read('top-lists.json')).decks;
const rows = new Set(JSON.parse(read('matchups.json')).decks.map(d => d.id));

// 1. Every top list is its own deck.
let n = 0;
for (const [id, t] of Object.entries(lists)) {
  if (!rows.has(id)) continue;
  n++;
  const a = arch(t.list);
  if (!a || a.id !== id) fail(`${t.name}: the top list is matched to ${a ? a.id : 'no deck'}.`);
}
// 2. An added copy: one Energy swapped for another card keeps the deck, and taking its Pokemon out does not.
const swap = l => l.replace(/^(\d+) (Ultra Ball|Lillie's Determination|Boss's Orders|Poké Pad|Buddy-Buddy Poffin)(.*)$/m, (_, q, c, r) => `${q - 1 ? `${q - 1} ${c}${r}\n` : ''}1 Zzz Test Card`);
let swapped = 0;
for (const [id, t] of Object.entries(lists)) {
  const s = swap(t.list);
  if (!rows.has(id) || s === t.list) continue;
  const a = arch(s, { topList: id }), plays = w.eval('(function (text, id) { return g68Plays({ cards: parseDeckList(text) })(mu60Data.decks.find(d => d.id === id)); })')(s, id);
  if (!plays) continue;   // named for Pokemon its lists do not all play, so an edited copy is matched by its cards
  swapped++;
  if (!a || a.id !== id) fail(`${t.name}: swapping one card moved an added top list to ${a ? a.id : 'no deck'}.`);
}
const drag = lists['dragapult-ex'], crus = lists['crustle-dri'];
if (drag && crus) {
  const a = arch(swap(drag.list), { topList: 'crustle-dri' });
  if (a && a.id === 'crustle-dri') fail('a list with no Crustle was still called Crustle.');
  // 3. The player's own pick wins.
  w.eval(`mu60Picks = () => ({ 'tl-check': 'crustle-dri' })`);
  const p = arch(drag.list);
  if (!p || p.id !== 'crustle-dri') fail('the deck picked under Against the Meta did not win.');
  w.eval('mu60Picks = () => ({})');
  // 4. A list that never placed is matched by its cards.
  const u = arch(swap(drag.list));
  if (u && u.known) fail('a list that never placed was called known.');
}
if (n < 50 || swapped < 30) fail(`too few lists checked (${n} and ${swapped}).`);

console.log(`${n} top lists matched to their own deck, ${swapped} added copies with one card swapped.`);
console.log(bad ? `${bad} failed.` : 'All top list grade checks pass.');
process.exit(bad ? 1 : 0);

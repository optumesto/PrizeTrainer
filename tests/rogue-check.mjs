// Rogue Decks check: node tests/rogue-check.mjs
//   The pick (rogue-lists.mjs): a deck at or over the share line, in Other, outside the window, below Top 8 or only
//     placed at a small event never counts, and the best finish is the highest place, then the bigger event.
//   rogue-lists.json: every deck keeps the rule, holds 60 cards, has its finish, a grade this build agrees with, and
//     carries no player names.
//   The screen: opens from the home tile and #rogue, draws a row per deck, sorts both ways, keeps names
//     untranslated, opens the list in a sheet, says so when the file does not load, and leaves no English in the
//     5 other languages.
// No em or en dashes. Needs jsdom, as grade-check.mjs does.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { rogueDecks, ROGUE_SHARE, ROGUE_PLAYERS, ROGUE_DAYS } from '../rogue-lists.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const { JSDOM, VirtualConsole, ResourceLoader } = createRequire(path.join(HERE, 'package.json'))('jsdom');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const tick = ms => new Promise(r => setTimeout(r, ms));
const DASH = /[\u2013\u2014]/;

// ─── The pick ───
const D = (name, lists, tops) => ({ name, lists, tops: tops || [], pl: [lists, 0, 0, (tops || []).filter(t => t[1] <= 8).length, 0, 0] });
const R = rogueDecks([
  { id: 'a', date: '2026-12-20', players: 100, name: 'A', decks: { big: D('Big', 990, [['x', 1]]), tiny: D('Tiny', 4, [['t', 3], ['t2', 9]]), line: D('Line', 10, [['l', 2]]), other: D('Other', 3, [['o', 4]]) } },
  { id: 'b', date: '2026-12-10', players: 200, name: 'B', decks: { big: D('Big', 990), tiny: D('Tiny', 1, [['t', 3]]) } },
  { id: 'c', date: '2026-12-12', players: 40, name: 'C', decks: { small: D('Small', 1, [['s', 1]]) } },
  { id: 'd', date: '2026-11-22', players: 300, name: 'D', decks: { old: D('Old', 1, [['z', 1]]) } },
  { id: 'e', date: '2026-12-20', skip: true },
]);
ok(R.until === '2026-12-20' && R.since === '2026-11-23', `the window is ${ROGUE_DAYS} days`);
ok(R.decks.map(d => d.id).join() === 'tiny', 'only the rarely played deck with a Top 8 at a big enough event in the window counts');
ok(R.decks[0].fin.length === 2 && R.decks[0].fin[0].players === 200, 'its finishes are Top 8s only, and a tie on place goes to the bigger event');
ok(R.field.rogue[1] === 2 && R.field.rest[1] === 2 && R.field.rest[0] === 1990, 'both Top 8 rates count big events only, without Other');

// ─── The file ───
const J = JSON.parse(read('rogue-lists.json'));
ok(J.decks.length >= 5, `rogue-lists.json has ${J.decks.length} decks`);
const bad = J.decks.filter(d => !(d.share < ROGUE_SHARE + 1e-4) || !(d.players >= ROGUE_PLAYERS) || !(d.place >= 1 && d.place <= 8) || d.date < J.since || d.date > J.until || d.id === 'other' ||
  d.list.split('\n').reduce((a, l) => a + (Number((/^(\d+) /.exec(l) || [])[1]) || 0), 0) !== 60);
ok(!bad.length, 'every deck keeps the rule and holds 60 cards' + (bad.length ? ': ' + bad.map(d => d.name).join(', ') : ''));
ok(J.decks.every(d => !('by' in d) && !('player' in d)), 'no player names in the file');
// The build that last moved grades. Raise it with a release that moves them, then run tests/rogue-grades.mjs.
const MOVED = 245;
const old = J.decks.filter(d => d.g && !(d.g.b >= MOVED)), none = J.decks.filter(d => !d.g);
ok(!old.length, 'every stored grade is from a build that grades as this one does' + (old.length ? ': ' + old.map(d => d.name + ' ' + d.g.b).join(', ') : ''));
ok(none.length <= J.decks.length / 2, `${J.decks.length - none.length} of ${J.decks.length} decks have a stored grade`);
ok(!DASH.test(read('rogue-lists.json') + read('js/v100-rogue.js') + read('rogue-lists.mjs') + read('tests/rogue-grades.mjs')), 'no em or en dashes');

// ─── The screen ───
let net = true;
const errors = [], vc = new VirtualConsole();
vc.on('jsdomError', e => { if (!/Not implemented/.test(String(e && e.message))) errors.push(String(e && e.message || e)); });
// The app's files come from this folder, nothing from the network.
class Local extends ResourceLoader {
  fetch(url) { const u = new URL(url), f = path.join(ROOT, u.pathname); return Promise.resolve(u.host === 'rdydeck.com' && fs.existsSync(f) ? fs.readFileSync(f) : Buffer.from('')); }
}
async function app(hash, lang) {
  const dom = new JSDOM(read('index.html'), {
    url: 'https://rdydeck.com/' + (hash || ''), runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = async input => {
        const u = new URL(String((input && input.url) || input), 'https://rdydeck.com/');
        if (u.pathname === '/rogue-lists.json' && !net) throw new TypeError('Failed to fetch');
        const f = path.join(ROOT, u.pathname);
        return u.host === 'rdydeck.com' && fs.existsSync(f) && fs.statSync(f).isFile() ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 });
      };
      w.Response = Response; w.Request = Request; w.Headers = Headers; w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.AbortSignal.timeout = () => new AbortController().signal;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null;
      if (lang) w.localStorage.setItem('rd_lang', lang);
      try { delete w.indexedDB; } catch (_) {}
    },
  });
  await tick(2500);
  if (dom.window.rdI18n) await dom.window.rdI18n.ready;
  return dom.window;
}
const w = await app(), d = w.document;
ok(w.eval('rg100') === null, 'nothing is read before the screen opens');
const tiles = [...d.querySelectorAll('.home-action')].filter(b => /openRogueDecks/.test(b.getAttribute('onclick') || ''));
ok(tiles.length === 2, 'home has the tile in the phone and the computer menu');
tiles[0].click(); await tick(300);
const body = () => d.getElementById('rogue-body'), names = () => [...body().querySelectorAll('.td90-nm')].map(x => x.textContent);
ok(d.getElementById('screen-rogue').classList.contains('active') && names().length === J.decks.length, `the screen opens with ${names().length} rows`);
ok(names().join() === J.decks.map(x => x.name).join(), 'best finish first');
w.eval("rg100SetSort('new')");
const dates = names().map(n => J.decks.find(x => x.name === n).date);
ok(dates.every((x, i) => !i || x <= dates[i - 1]), 'Newest puts the latest finish first');
w.eval("rg100SetSort('best')");
ok([...body().querySelectorAll('.td90-nm')].every(x => x.hasAttribute('data-no-tr')), 'deck names are never translated');
ok(!body().querySelector('[class*="ad32"], ins'), 'no ad on the screen');
body().querySelector('.td91-open').click(); await tick(1200);
const sheet = d.getElementById('x-modal-inner');
ok(sheet.textContent.includes(J.decks[0].name) && sheet.querySelectorAll('.td91-grps li').length > 10 && /Add to your decks/.test(sheet.textContent), 'a tap opens the list with its cards and Add to your decks');
w.eval(`rg100Add('${J.decks[0].id}')`); await tick(600);
const mine = JSON.parse(w.eval("JSON.stringify(state.decks[state.decks.length - 1] || null)"));
ok(mine && mine.name.startsWith(J.decks[0].name) && mine.topList === J.decks[0].id && mine.cards.reduce((a, c) => a + c.count, 0) === 60, 'Add to your decks saves the 60 cards as that deck');
w.eval(`rg100Show('${J.decks[0].id}')`); await tick(500);
ok(/Open my copy/.test(sheet.textContent), 'the sheet then opens my copy instead of adding twice');
w.eval('closeSheet()');

// Every string, in every language: whatever shows in English and in the other language must be a name, a number or the same word.
const text = w => { const out = [], d = w.document, it = d.createTreeWalker(d.body, w.NodeFilter.SHOW_TEXT); for (let n; (n = it.nextNode());) { const p = n.parentElement; if (!p.closest('#screen-rogue, #x-modal-inner') || p.closest('[data-no-tr], script, style')) continue; const s = n.textContent.trim().replace(/\s+/g, ' '); if (/[a-z]/i.test(s)) out.push(s); } return out; };
const id0 = J.decks.find(x => x.more.length).id;
const SAME = /^(\d+ Top 8|Pokémon|Trainer|N\/A)$/;
w.eval(`rg100Show('${id0}')`); await tick(500);
const en = new Set(text(w));
await Promise.all(['es', 'pt', 'fr', 'de', 'it'].map(async l => {
  const x = await app('', l);
  x.eval('openRogueDecks()'); await tick(500); x.eval(`rg100Show('${id0}')`); await tick(700);
  const all = text(x), left = [...new Set(all)].filter(s => en.has(s) && !SAME.test(s));
  ok(x.document.documentElement.lang.slice(0, 2) === l && all.length > 60 && !left.length, `${l}: no English left in ${all.length} texts` + (left.length ? ': ' + left.slice(0, 6).join(' | ') : ''));
  if (process.argv.includes('--show')) console.log([...new Set(all)].filter(s => !/^\d+$/.test(s)).join(' | '));
  x.close();
}));
// No network: it says so.
net = false;
const w2 = await app('#rogue'); await tick(600);
ok(w2.document.getElementById('screen-rogue').classList.contains('active'), '#rogue opens the screen');
ok(/did not load/.test(w2.document.getElementById('rogue-body').textContent), 'with no file it says so');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors[0] : ''));
console.log(fails ? `${fails} failed.` : 'Rogue Decks check passed.');
process.exit(fails ? 1 : 0);

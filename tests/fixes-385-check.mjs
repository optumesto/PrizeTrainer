// 3.8.5 check: what I added or changed in this release, on the app itself in jsdom (no network, card data from the repo's
// files and the grade check's saved cards).
//   - Import: names get legal printings, the Cancel beside the automatic grade, and a countdown that survives the card
//     name files arriving (redrawing the preview line used to stop it).
//   - Copy Counts: Most Wins only ever names a count with 20 or more matches.
//   - Goldfish: Next Turn after an attack. Opponent Prize Read: recent decks first, and the search box.
//   - Prize Map and Deck Compare mode cards follow the switch. The Install App button in all 6 languages.
//   - One date on the three legal pages.
// node tests/fixes-385-check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml, staleStamps } from '../app-file.mjs';
import { savedDecks } from '../opponent/test/saved.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
const require = createRequire(path.join(HERE, 'package.json'));
const { JSDOM, VirtualConsole } = require('jsdom');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
ok(!staleStamps().length, 'file stamps are current');

let slow = 0; // ms the name files take to arrive
const errors = [];
async function open(lang, dir = '') {
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Not implemented/.test(String(e && e.message))) errors.push(String(e && e.message || e)); });
  const dom = new JSDOM(readAppHtml(), {
    url: 'https://rdydeck.com/' + dir, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = async input => {
        const u = new URL(typeof input === 'string' ? input : input.url, 'https://rdydeck.com/'), f = path.join(ROOT, u.pathname);
        if (u.hostname === 'rdydeck.com' && fs.existsSync(f) && fs.statSync(f).isFile()) {
          if (slow && /meta-cards|prints|cards\.json/.test(u.pathname)) await sleep(slow);
          return new Response(fs.readFileSync(f), { status: 200 });
        }
        return new Response('', { status: 404 });
      };
      w.Response = Response; w.Request = Request; w.Headers = Headers; w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.AbortSignal.timeout = () => new AbortController().signal;
      w.matchMedia = () => ({ matches: false, media: '', addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.scrollBy = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
      w.HTMLCanvasElement.prototype.getContext = () => null;
      try { delete w.indexedDB; } catch (_) {}
      w.requestIdleCallback = fn => setTimeout(fn, 0);
      w.localStorage.setItem('pt_tour_v24', 'done');
      if (lang) w.localStorage.setItem('rd_lang', lang);
    },
  });
  await sleep(1500);
  return dom.window;
}
const paste = (w, text) => {
  const ta = w.document.getElementById('import-list'); ta.value = text;
  const e = new w.Event('input'); Object.defineProperty(e, 'inputType', { value: 'insertFromPaste' }); ta.dispatchEvent(e);
};
const lists = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/grade-lists.json'), 'utf8'));
const L = lists.find(x => x.deck === 'dragapult-ex');
const LIST = L.cards.map(c => `${c.count} ${c.name} ${c.set} ${c.number}`).join('\n'), BARE = L.cards.map(c => `${c.count} ${c.name}`).join('\n');

// ── Import ──
slow = 600;
let w = await open(), d = w.document;
const pv = () => d.getElementById('parse-preview');
w.eval('window._n = 0; importDeck = async function () { ez265Stop(); window._n++; }');
w.openImportModal(); paste(w, LIST); await sleep(50);
ok(!!d.getElementById('ez265-no') && /Grading it in a moment/.test(pv().textContent), 'a pasted list shows the line and a Cancel');
await sleep(1200);
ok(w.eval('!!tl82Names') && w.eval('!!_ez265Timer') && !!d.getElementById('ez265-no'), 'the countdown goes on after the card name files arrive');
d.getElementById('ez265-no').click();
ok(!w.eval('_ez265Timer') && /60 total\. 60 cards, ready\./.test(pv().textContent) && !d.getElementById('ez265-no'), 'Cancel stops it and the usual line is back');
await sleep(2800);
ok(w._n === 0 && d.getElementById('import-list').value === LIST, 'nothing is imported after Cancel, and the list stays');
paste(w, LIST); await sleep(2800);
ok(w._n === 1, 'without Cancel the list still grades itself');
const cards = w.parseDeckList(BARE); await w.rs3712Apply(cards);
const LEGAL = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'cards.json'), 'utf8')).cards.map(c => c.n));
const bare = cards.filter(c => !c.set && !/Energy$/.test(c.name) && LEGAL.has(c.name));
ok(cards.length > 10 && !bare.length, 'names alone get a legal printing' + (bare.length ? ': none for ' + bare.map(c => c.name).join(', ') : ''));
paste(w, BARE.replace(/^4 .+$/m, '4 Not A Real Card')); await sleep(50);
ok(!w.eval('_ez265Timer') && /no Standard legal card named Not A Real Card/.test(pv().textContent), 'a name with no legal printing is named, and nothing starts');
w.closeImportModal(); slow = 0;

// ── Copy Counts ──
w.eval(`md94Set('expert'); openMetaStats('copies')`);
for (let i = 0; i < 60 && !w.eval('mv92MC'); i++) await sleep(100);
{
  const MC = w.eval('mv92MC'), min = MC.copyMin || 20;
  let seen = 0, thin = 0;
  for (const dk of MC.decks.filter(x => x.copyEvents)) {
    w.eval(`cc94Deck = ${JSON.stringify(dk.id)}; ms94Render()`);
    d.querySelectorAll('#stats-body .cc92-k.on').forEach(k => { seen++; if (+k.querySelector('small').textContent.replace(/\D/g, '') < min) thin++; });
  }
  ok(seen > 50 && thin === 0, `Most Wins never names a count under ${min} matches (${seen} cards checked)`);
}

// ── Opponent Prize Read ──
w.eval(`state.decks = Array.from({ length: 12 }, (_, i) => ({ id: 'd' + i, name: 'Deck ' + i, format: 'standard', history: [], cards: parseDeckList(${JSON.stringify(LIST)}) })); state.activeDeckId = 'd0'`);
w.openReview('d4'); await sleep(5); w.openReview('d7'); await sleep(5); w.openReview('d0'); w.showReviewTab('drills'); await sleep(50);
const src = () => [...d.querySelectorAll('#opp-src option')].map(o => o.textContent);
ok(src().slice(0, 4).join() === 'Deck 0,Deck 7,Deck 4,Deck 11' && src().at(-1) === 'Paste their list', 'decks opened last come first, then the newest saved: ' + src().slice(0, 5).join(', '));
ok(d.getElementById('opp-src').value === 'd:d7', 'the pick is the last deck opened that is not this one');
{
  const q = d.getElementById('opp-find'); q.value = 'deck 1'; q.dispatchEvent(new w.Event('input'));
  ok(src().join() === 'Deck 7,Deck 11,Deck 10,Deck 1,Paste their list', 'search keeps matches, the picked deck and Paste: ' + src().join(', '));
  q.value = 'zzz'; q.dispatchEvent(new w.Event('input'));
  ok(d.getElementById('opp-none').style.display === '' && d.getElementById('opp-src').value === 'd:d7', 'no match says so and keeps the pick');
}

// ── Goldfish ──
{
  const deck = savedDecks()[0];
  w.eval(`state.decks = [${JSON.stringify({ id: 'g1', name: 'Goldfish', format: 'standard', history: [], cards: deck.cards })}]; state.activeDeckId = 'g1'`);
  w.openReview('g1'); w.showReviewTab('hand'); w.eval(`handMode = 'gold'; gfDeal(true); renderGoldfish()`);
  const label = o => { w.eval(o + '; renderGoldfish()'); const el = d.getElementById('gf-next'); return el && el.textContent; };
  const a = label('0'), b = label('gf.turn = 1; gf.needActive = false; gf.turnOver = false'), c = label('gf.turnOver = true');
  ok(a === 'Start turn 1' && b === 'End turn 1' && c === 'Next Turn', `Goldfish button: ${a}, ${b}, then ${c} once an attack ended the turn`);
  w.eval('gfEndTurn()');
  ok(w.eval('gf.turn') === 2 && !w.eval('gf.turnOver'), 'Next Turn starts turn 2');
}

// ── Mode cards ──
{
  const host = d.createElement('div'); d.body.appendChild(host);
  host.innerHTML = `<div class="md94-card" data-cas="C" data-exp="E"><span class="md94-h">Casual Mode</span><p class="md94-p">C</p></div>`;
  w.md94Set('expert'); ok(/Expert Mode/.test(host.textContent) && /E$/.test(host.textContent), 'a mode card follows the switch to Expert');
  w.md94Set('casual'); ok(/Casual Mode/.test(host.textContent) && /C$/.test(host.textContent), 'and back to Casual');
  host.remove();
}
// (left open: a card data read may still be running in it)

// ── Search boxes ──
for (const c of ['gtd-find', 'opp-find']) {
  const x = d.createElement('input'); x.type = 'search'; x.className = c; d.body.appendChild(x);
  const g = w.getComputedStyle(x);
  ok(/var\(--text\)|rgb/.test(g.color) && g.color !== 'rgb(0, 0, 0)' && !!g.backgroundColor + !!g.background && g.minHeight === '44px', `${c} takes the app's colors: ${g.color}`);
  x.remove();
}

// ── Install App in every language ──
for (const [l, want] of [['es', 'Instalar la app'], ['pt', 'Instalar o app'], ['fr', "Installer l'appli"], ['de', 'App installieren'], ['it', "Installa l'app"]]) {
  const x = await open('en');
  if (/fr|de|it/.test(l)) { x.eval(fs.readFileSync(path.join(ROOT, `js/i18n-${l}.js`), 'utf8')); x.rdI18n.add(l); }
  x.rdI18n.set(l, false);
  await sleep(300); x.dispatchEvent(new x.Event('beforeinstallprompt')); await sleep(100);
  const b = x.document.getElementById('pwa-install-btn');
  ok(b && b.textContent.trim() === want, `Install App in ${l}: ${b && b.textContent.trim()}`);
  for (const s of ['Next Turn', 'Take it back', 'Cancel', 'The hits every attack needs are showing.']) ok(x.rdI18n.t(s) !== s, `${l}: ${s} = ${x.rdI18n.t(s)}`);
  x.close();
}

// ── Legal pages ──
{
  const first = f => (/Effective ([A-Z][a-z]+ \d+, \d{4})/.exec(fs.readFileSync(path.join(ROOT, f), 'utf8')) || [])[1];
  const a = ['privacy.html', 'terms.html', 'delete-data.html'].map(first);
  ok(a[0] && a.every(x => x === a[0]), 'one date on the three legal pages: ' + a.join(' | '));
  ok((fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8').match(/<p><strong>[^<]*Creator|<p><strong>Kit/g) || []).length === 6, 'the Creator Kit paragraph is in all 6 languages');
}
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 4).join(' | ') : ''));
console.log(fails ? `\n${fails} failed` : '\nAll 3.8.5 checks passed.');
process.exit(fails ? 1 : 0);

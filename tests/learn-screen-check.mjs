// Lessons screen check (js/v101-learn.js in the whole app): node tests/learn-screen-check.mjs
//   The screen: opens from both home tiles and #learn-joker, plays every lesson of two decks to a score, keeps the best
//     one, draws no ad, and Clear All Data removes the scores.
//   The languages: the same lessons in the 5 other languages leave no English but names and card text.
//   The daily games: Prize Check, Quickest Win and Strategy Scout each end with a link to their lesson.
//   No network: it says so.
// tests/learn-check.mjs checks the answers. No em or en dashes. Needs jsdom, as grade-check.mjs does.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const { JSDOM, VirtualConsole, ResourceLoader } = createRequire(path.join(HERE, 'package.json'))('jsdom');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const tick = ms => new Promise(r => setTimeout(r, ms));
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
        if (!net && /top-lists|learn-/.test(u.pathname)) throw new TypeError('Failed to fetch');
        const f = path.join(ROOT, u.pathname);
        return u.host === 'rdydeck.com' && fs.existsSync(f) && fs.statSync(f).isFile() ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 });
      };
      w.Response = Response; w.Request = Request; w.Headers = Headers; w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.AbortSignal.timeout = () => new AbortController().signal;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null;
      w.console.warn = (...m) => { if (/\[learn\]/.test(m[0])) errors.push('learn: ' + m.join(' ')); };
      w.localStorage.setItem('rd_learn', JSON.stringify({ deck: 'n-zoroark', best: {} }));
      if (lang) w.localStorage.setItem('rd_lang', lang);
      try { delete w.indexedDB; } catch (_) {}
    },
  });
  await tick(2500);
  if (dom.window.rdI18n) await dom.window.rdI18n.ready;
  return dom.window;
}

const ANSWER = `(() => { const R = ln101.run, q = R.qs[R.i];
  if (q.t === 'pick') ln101Tap(q.a);
  else { if (q.t === 'order') q.steps.slice().sort((a, b) => a.i - b.i).forEach(s => ln101Tap(s.i));
    else if (q.t === 'route') { let s = 0; q.vals.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).forEach(([v, i]) => { if (s < q.need) { s += v; ln101Tap(i); } }); }
    else if (!q.best) ln101Tap('n'); else { ln101Tap('a' + q.best.i); q.best.on.forEach(i => ln101Tap('b' + i)); }
    ln101Check(); } })()`;
const body = w => w.document.getElementById('learn-body');
/** The words on the lessons screen, without names, card text and guide notes. */
function words(w) {
  const out = [], it = w.document.createTreeWalker(body(w), w.NodeFilter.SHOW_TEXT);
  for (let n; (n = it.nextNode());) { const p = n.parentElement, t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t && /[a-z]{2}/i.test(t) && !p.closest('.ln-cn, .ln-src p, h2[data-no-tr], .ln-card') && !(p.closest('.ln-vs') && p.matches('p:not(.ln-note)'))) out.push(t); }
  return out;
}
/** Play every lesson of a deck; returns the words seen and the scores. */
function play(w, deck, rounds) {
  const seen = new Set(), scores = [], see = () => words(w).forEach(t => seen.add(t));
  w.eval(`ln101Use('${deck}')`); see();
  const ids = JSON.parse(w.eval('JSON.stringify(ln101For(ln101.deck, ln101.ctx).map(l => l.id))'));
  for (const id of ids) for (let r = 0; r < rounds; r++) {
    w.eval(`ln101Start('${id}')`);
    for (let i = 0; i < 6 && w.eval('ln101.run.score == null'); i++) { see(); w.eval(ANSWER); see(); w.document.getElementById('ln-go').click(); }
    see(); scores.push(w.eval('ln101.run.score')); w.eval('ln101Back()');
  }
  see(); return { seen, scores, ids };
}
const w = await app(), d = w.document;
const tiles = [...d.querySelectorAll('.home-action')].filter(b => /openLearn/.test(b.getAttribute('onclick') || ''));
ok(tiles.length === 2, 'home has the tile in the phone and the computer menu');
tiles[0].click(); await tick(800);
ok(d.getElementById('screen-learn').classList.contains('active') && /N's Zoroark/.test(body(w).textContent), 'the screen opens on the deck picked last');
const zo = play(w, 'n-zoroark', 1), hs = play(w, 'dhelmise-pbl', 1);
ok(zo.ids.length === 6 && hs.ids.length === 6, `6 lessons each: ${zo.ids} and ${hs.ids}`);
ok(zo.scores.concat(hs.scores).every(s => s === 10), 'right answers score 10 in every lesson');
const st = JSON.parse(w.localStorage.getItem('rd_learn'));
ok(st.deck === 'dhelmise-pbl' && Object.values(st.best['n-zoroark']).length === 6, 'best scores are kept on the device');
ok(!body(w).querySelector('[class*="ad32"], ins'), 'no ad on the screen');
w.eval('ln101Choose()'); await tick(100);
w.eval("ln101Find('hide')"); ok(d.querySelectorAll('#ln-rows .ln-row').length === 1, "a search for hide finds Dhelmise"); w.eval('closeSheet()');
for (const [name, html] of [['Prize Check', `(() => { document.getElementById('daily-banner')?.remove(); return ln101More('daily'); })()`], ['Quickest Win', "ln101More('puzzle')"], ['Strategy Scout', "ln101More('scout')"]]) ok(/openLearn\('(prizes|turn|read)'\)/.test(w.eval(html)), `${name} has a lesson link`);
// A finished Prize Check draws the link in the page.
w.eval('startDaily()'); await tick(500);
w.eval(`(() => { state.activeDeckId = DAILY_ID; try { dailyAfterReveal(6, 42); } catch (e) { window.__e = String(e); } })()`);
ok(d.querySelector('#daily-banner .ln-more button'), 'a finished Prize Check shows it' + (w.__e ? ': ' + w.__e : ''));
d.querySelector('#daily-banner .ln-more button')?.click(); await tick(500);
ok(d.getElementById('screen-learn').classList.contains('active') && w.eval("ln101.run && ln101.run.lesson.id") === 'prizes', 'and the link opens Find Your Prizes');
await w.eval('clearAllStorage()'); ok(!w.localStorage.getItem('rd_learn'), 'Clear All Data removes the scores');

const names = new Set(Object.values(w.eval('RdyOppDecks.cards')).flatMap(c => [c.name].concat((c.attacks || []).map(a => a.name))).concat(Object.values(JSON.parse(read('top-lists.json')).decks).map(x => x.name)));
const en = new Set([...play(w, 'n-zoroark', 4).seen, ...play(w, 'dhelmise-pbl', 4).seen]);
await Promise.all(['es', 'pt', 'fr', 'de', 'it'].map(async l => {
  const x = await app('#learn-joker', l); await tick(1200);
  ok(x.eval("ln101.run && ln101.run.lesson.id") === 'joker', `${l}: #learn-joker opens that lesson`);
  const a = play(x, 'n-zoroark', 2), b = play(x, 'dhelmise-pbl', 2), all = new Set([...a.seen, ...b.seen]);
  const left = [...all].filter(t => (en.has(t) || /\b(the|your|you|Prize cards?|attack|with|Pokémon on)\b/.test(t)) && !names.has(t) && !/^(\d+ K\.?O\.?|No|Hide 'n' Sneak|\d Supporters)$/.test(t));
  ok(all.size > 150 && !left.length, `${l}: no English left in ${all.size} lines` + (left.length ? ': ' + left.slice(0, 5).join(' | ') : ''));
  const more = x.document.createElement('div'); more.innerHTML = x.eval("ln101More('daily')"); x.document.getElementById('screen-learn').appendChild(more); await tick(50);
  const head = x.document.querySelector('#screen-learn .ws-header').textContent + more.textContent;
  ok(!/Learn|Lessons|Would|Play the/.test(head), `${l}: ${head.replace(/\s+/g, ' ').trim()}`);
  if (process.argv.includes('--show')) console.log([...all].join('\n'));
  x.close();
}));
net = false;
const n = await app('#learn'); await tick(900);
ok(/did not load/.test(body(n).textContent), 'with no connection it says so');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 2).join(' / ') : ''));
console.log(fails ? `${fails} failed.` : 'Lessons screen check passed.');
process.exit(fails ? 1 : 0);

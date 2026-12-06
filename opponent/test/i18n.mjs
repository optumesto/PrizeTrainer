// Sparring in every language: loads the page (opponent/play.html) in jsdom with js/i18n.js and the
// language files, plays games in Spanish, Portuguese, French, German and Italian through the page's own
// buttons, and lists any app text still showing in English. Card, attack and Ability names stay English
// and are not counted. Fails (exit 1) when any English app text is left.
// node opponent/test/i18n.mjs [games per language] [--lang=xx]
// Needs jsdom: npm install --prefix tests.
// OWN=1: your saved decks switched on (?mine), and the menu's notes about them checked in every language too.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const dir = dirname(fileURLToPath(import.meta.url)), root = join(dir, '..', '..');
const require = createRequire(join(root, 'tests', 'package.json'));
const { JSDOM } = require('jsdom');
const args = process.argv.slice(2);
const N = +(args.find(a => /^\d+$/.test(a)) || 3);
const ONLY = (args.find(a => a.startsWith('--lang=')) || '').slice(7);
const LANGS = ONLY ? [ONLY] : ['es', 'pt', 'fr', 'de', 'it'];

const html = readFileSync(join(root, 'opponent', 'play.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<template[\s\S]*?<\/template>/g, '');
const SAVED = process.env.OWN ? await import('./saved.mjs') : null; // before the page, so its DOMContentLoaded comes after the scripts
const dom = new JSDOM(html, { url: 'https://rdydeck.com/opponent/play.html?try' + (process.env.OWN ? '&mine' : ''), runScripts: 'dangerously', pretendToBeVisual: true });
const w = dom.window;
let OWNDECKS = null;
if (process.env.OWN) {
  OWNDECKS = SAVED.savedDecks().slice(0, 4);
  OWNDECKS.push({ id: 'short', name: 'Short deck', cards: OWNDECKS[0].cards.map((c, i) => i ? c : Object.assign({}, c, { count: c.count - 2 })) });
  OWNDECKS.push({ id: 'nodata', name: 'No data deck', cards: OWNDECKS[0].cards.map((c, i) => i ? c : Object.assign({}, c, { count: c.count - 1 })).concat([{ name: 'Mystery Card', count: 1 }]) });
  OWNDECKS.push({ id: 'nobasic', name: 'No Basic deck', cards: [Object.assign({}, OWNDECKS[0].cards.find(c => c.supertype === 'Trainer'), { count: 60 })] });
  OWNDECKS.push({ id: 'odd', name: 'Odd deck', cards: OWNDECKS[1].cards.map(c => c.supertype === 'Trainer' && c.ttype === 'item' ? Object.assign({}, c, { name: 'Odd ' + c.name, rtext: 'Do something no card has ever done before.' })
    : c.supertype === 'Energy' && /^(fire|water|grass|lightning|psychic|fighting|darkness|metal) energy$/i.test(c.name) ? Object.assign({}, c, { name: 'Odd Energy', etext: 'This card is very strange.', sub: ['special'] }) : c) });
  w.localStorage.setItem('ptcg_prize_trainer_v2', JSON.stringify({ decks: OWNDECKS, activeDeckId: 'odd' }));
}
let timers = [];
w.scrollTo = () => {}; // jsdom has no scrolling
w.setTimeout = f => { timers.push(f); return timers.length; };
const files = ['puzzle/text.js', 'puzzle/engine.js', 'opponent/game.js', 'opponent/effects.js', 'opponent/ai.js', 'opponent/decks.js', 'opponent/own.js', 'opponent/drills.js', 'opponent/play.js',
  'js/i18n.js', 'js/i18n-fr.js', 'js/i18n-de.js', 'js/i18n-it.js'];
for (const f of files) { const sc = w.document.createElement('script'); sc.textContent = readFileSync(join(root, f), 'utf8') + '\n//# sourceURL=' + f; w.document.head.appendChild(sc); }
w.eval("['fr','de','it'].forEach(l => rdI18n.add(l)); rdI18n.addCardNames(Object.keys(RdyOppDecks.cards));");
// jsdom fires its own DOMContentLoaded a moment later, which would put the menu back over the first game
if (w.document.readyState !== 'complete') await new Promise(res => w.addEventListener('load', res));
const run = () => { let n = 0; while (timers.length && n++ < 100000) timers.shift()(); };

// Every card, attack and Ability name in the decks, longest first, to mask before looking for English.
const D = w.RdyOppDecks, names = new Set();
Object.values(D.cards).forEach(c => { names.add(c.name); (c.attacks || []).forEach(a => names.add(a.name)); (c.abil || []).forEach(a => names.add(a[0])); });
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAMES = new RegExp('(' + [...names].sort((a, b) => b.length - a.length).map(esc).join('|') + ')', 'g');
const KEEP = /^(RdyDeck|5turn|Sparring|Pokémon|ex|OK|No|Tool)$/;
const SKIP = w.eval('I18N_SKIP');

function english(lang, found) {
  w.rdI18n.walk(w.document.body);
  const tw = w.document.createTreeWalker(w.document.body, 4);
  while (tw.nextNode()) {
    const n = tw.currentNode, el = n.parentElement;
    if (!el || el.closest(SKIP) || el.closest('[data-no-tr]')) continue;
    const t = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (!/[A-Za-z]/.test(t)) continue;
    const o = w.rdI18n.orig(n).replace(/\s+/g, ' ').trim();
    if (o !== t) { // translated: still look for English joining words left inside it, like "Cambiar a your X"
      const half = t.replace(NAMES, '').match(/\b(your|their|the|from|with|and|of|is|turn)\b/i);
      if (half) { const k = '(half) ' + t.replace(NAMES, '{C}').replace(/\d+/g, '#'); if (!found.has(k)) found.set(k, { n: 0, ex: t + ' <= ' + o }); found.get(k).n++; }
      continue;
    }
    const left = t.replace(NAMES, '').replace(/\b(x\d+|HP)\b/g, '');
    const words = (left.match(/[A-Za-z]{2,}/g) || []).filter(x => !KEEP.test(x));
    if (!words.length) continue;
    if (w.rdI18n.lookup(t, lang) != null) continue;
    const k = t.replace(NAMES, '{C}').replace(/\d+/g, '#');
    if (!found.has(k)) found.set(k, { n: 0, ex: t }); found.get(k).n++;
  }
}

// A drill's first solving line, as action indexes (a small search, like opponent/test/drills.mjs).
function drillPath(d) {
  const G = w.RdyGame, R = w.RdyDrills;
  const go = (s, path) => {
    if (R.turnDone(G, s)) return R.score(s, d).solved ? path : null;
    if (path.length > 12) return null;
    const X = G.next(s);
    for (let i = 0; i < X.actions.length; i++) { const got = go(G.step(s, X.actions[i]), path.concat(i)); if (got) return got; }
    return null;
  };
  return go(R.build(G, w.RdyOppDecks.cards, d), []);
}
let rnd = 11; const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
let total = 0, errors = 0, sheets = 0;
for (const lang of LANGS) {
  w.rdI18n.set(lang, false);
  const found = new Map();
  w.RdyPlay.menu(); english(lang, found);
  if (OWNDECKS) { // each kind of note about a saved deck, on both sides
    await new Promise(res => setTimeout(res, 20));
    const sel = id => w.document.getElementById(id), n = OWNDECKS.length;
    if (!/<optgroup/.test(sel('m-a').innerHTML)) { errors++; console.log(lang, 'no saved decks in the menu'); }
    [...sel('m-a').querySelectorAll('optgroup')].forEach(o => { const k = 'optgroup ' + o.label; if (/^(Your Decks|Tournament Decks)$/.test(o.label)) { if (!found.has(k)) found.set(k, { n: 0, ex: o.label }); found.get(k).n++; } });
    for (let i = 0; i < n; i++) for (const b of ['m1', 'o0']) {
      sel('m-a').value = 'o' + i; sel('m-b').value = b; sel('m-b').dispatchEvent(new w.Event('change'));
      await new Promise(res => setImmediate(res)); english(lang, found);
    }
    sel('m-a').value = 'o' + (n - 1); sel('m-b').value = 'm1'; sel('m-a').dispatchEvent(new w.Event('change'));
    if (process.env.DEBUG) console.log(lang, sel('m-note').textContent);
    sel('m-go').click(); run(); await new Promise(res => setImmediate(res)); english(lang, found);
    if (!/RdyPlay\.su\(/.test(sel('app').innerHTML)) { errors++; console.log(lang, 'saved deck did not start'); }
  }
  for (let g = 0; g < N; g++) {
    const level = ['easy', 'contested', 'aggressive'][g % 3];
    w.RdyPlay.start({ mode: '5turn', level, deckA: D.decks[(g * 3 + LANGS.indexOf(lang)) % D.decks.length], deckB: D.decks[(g * 5 + 7) % D.decks.length] }); run();
    for (let presses = 0; presses < 3000; presses++) {
      await new Promise(res => setImmediate(res)); // lets the page's MutationObserver run, so its records don't pile up
      english(lang, found);
      const app = w.document.getElementById('app'), h = app.innerHTML;
      // the Game log is folded; open it so its lines are looked at too
      app.querySelectorAll('details').forEach(d => d.setAttribute('open', ''));
      if (/class="result"/.test(h)) { if (process.env.DEBUG) console.log("result at", presses); break; }
      if (process.env.DUMP && presses === +process.env.DUMP) { const a = app.cloneNode(true); a.querySelectorAll('div,li,p,button,summary').forEach(e => e.append('\n')); console.log(a.textContent.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').slice(0, 5000)); }
      const on = re => [...h.matchAll(re)].map(m => m[1]);
      // now and then open a card's sheet (a Pokémon in play, a card in hand, the Stadium) and look at its text too
      if (presses % 4 === 0) {
        const cards = [...h.matchAll(/RdyPlay\.card\('([mhc])',(\d+)\)/g)];
        if (cards.length) { const c = cards[Math.floor(r() * cards.length)]; w.RdyPlay.card(c[1], +c[2]); await new Promise(res => setImmediate(res)); english(lang, found); sheets++; w.RdyPlay.shut(); }
        if (/RdyPlay\.pile\(/.test(h)) { w.RdyPlay.pile(presses % 8 === 0 ? 0 : 1); await new Promise(res => setImmediate(res)); english(lang, found); sheets++; w.RdyPlay.shut(); }
      }
      try {
        if (/RdyPlay\.go\(\)/.test(h)) { w.RdyPlay.go(); run(); continue; }
        if (/RdyPlay\.su\(/.test(h)) {
          const su = on(/RdyPlay\.su\((\d+)\)/g);
          if (!/RdyPlay\.sgo\(\)/.test(h)) { w.RdyPlay.su(+su[Math.floor(r() * su.length)]); continue; }
          on(/RdyPlay\.sb\((\d+)\)/g).forEach(u => { if (r() < 0.6) w.RdyPlay.sb(+u); });
          english(lang, found); w.RdyPlay.sgo(); run(); continue;
        }
        if (/RdyPlay\.tog\(/.test(h)) {
          const chips = [...h.matchAll(/RdyPlay\.tog\(&quot;(.*?)&quot;\)/g)].map(m => JSON.parse('"' + m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'") + '"'));
          w.RdyPlay.tog(chips[Math.floor(r() * chips.length)]); english(lang, found);
          const h2 = app.innerHTML, take = h2.match(/RdyPlay\.do\((\d+)\)/);
          if (take) { w.RdyPlay.do(+take[1]); run(); } else { w.RdyPlay.tog(chips[0]); }
          continue;
        }
        const btn = on(/RdyPlay\.do\((\d+)\)/g).map(Number);
        if (!btn.length) { if (process.env.DEBUG) console.log("no buttons at", presses, h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 600)); break; }
        const atk = btn.filter(i => /primary/.test(h.split(`RdyPlay.do(${i})`)[0].slice(-40)));
        const pick = atk.length && r() < 0.7 ? atk[0] : btn.length > 1 && r() < 0.85 ? btn[Math.floor(r() * (btn.length - 1))] : btn[btn.length - 1];
        w.RdyPlay.do(pick); run();
      } catch (e) { errors++; console.log(lang, 'ERROR', e.stack.split('\n').slice(0, 3).join(' | ')); break; }
    }
  }
  // 3.7.4: every drill, played to its result twice: once the plain way (attack at once), once the solving way.
  for (const d of w.RdyDrills.DRILLS) for (const way of ['plain', 'solve']) {
    if (!w.RdyPlay.drill(d.id)) { errors++; console.log(lang, 'drill did not open', d.id); continue; }
    english(lang, found);
    const path = way === 'solve' ? drillPath(d) : null;
    if (way === 'solve' && !path) { errors++; console.log(lang, 'no solving line for', d.id); continue; }
    for (let k = 0; k < 40; k++) {
      await new Promise(res => setImmediate(res));
      const app = w.document.getElementById('app'); app.querySelectorAll('details').forEach(x => x.setAttribute('open', '')); english(lang, found);
      if (/class="result"/.test(app.innerHTML)) {
        const solved = /RdyPlay\.drill/.test(app.innerHTML) && w.RdyDrills.score(w.RdyPlay._s(), d).solved;
        if (solved !== (way === 'solve')) { errors++; console.log(lang, d.id, way, 'scored', solved); }
        break;
      }
      const X = w.RdyGame.next(w.RdyPlay._s());
      const atk = X.actions.findIndex(a => a.t === 'attack'), i = path ? path[k] : atk >= 0 ? atk : X.actions.findIndex(a => a.t === 'end');
      if (i == null) { errors++; console.log(lang, d.id, 'line ran out'); break; }
      w.RdyPlay.do(i);
    }
  }
  w.RdyPlay.menu(); english(lang, found);
  const list = [...found].sort((a, b) => b[1].n - a[1].n);
  total += list.length;
  console.log(`${lang}: ${list.length} English text${list.length === 1 ? '' : 's'} left`);
  list.slice(0, process.env.ALL ? 1000 : 40).forEach(([k, v]) => console.log(`  ${v.n}\t${k}\t|| ${v.ex}`));
}
w.rdI18n.set('en', false);
if (total || errors) { console.log(`FAIL: ${total} English texts, ${errors} errors`); process.exit(1); }
console.log('OK: no English app text left in ' + LANGS.join(', ') + ` (${sheets} card sheets looked at)`);

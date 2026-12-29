// i18n check: loads index.html in jsdom (like tests/grade-check.mjs and puzzle/test/screen.cjs),
// switches to Spanish, Portuguese, French, German and Italian in turn, draws the screens in SCREENS
// and a graded starter deck, and
//   - fails when a JS error is thrown, in any language,
//   - fails when a dictionary key in js/i18n.js is a card, attack, Ability, set or deck name,
//   - fails when a text node that shows a card or deck name got changed,
//   - fails when switching back to English leaves any translated text behind,
//   - fails when a screen still shows English app text. English that is card data stays: a text
//     made only of card, attack and Ability names (with counts, "x2", "vs"), the proper names in
//     KEEP_NAMES, and text inside the CARD_TEXT blocks that names a card, attack or Ability.
//     Elements marked data-no-tr or listed in I18N_SKIP are never looked at.
//   - fails when a number on screen keeps the English form (51.8, 5,885, or 52% where the
//     language writes 52 %).
//
//   node tests/i18n-check.mjs              the check (es, pt, fr, de, it), with a short report per screen
//   node tests/i18n-check.mjs --dump       every English string still showing, per screen, kept ones marked
//   node tests/i18n-check.mjs --lang=es    one language only
//   node tests/i18n-check.mjs --show=grade every text a screen shows (screens whose name starts with it)
//
// Needs jsdom: npm install --prefix tests.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { staleStamps } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(path.join(HERE, 'package.json'));
const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');

const args = process.argv.slice(2);
const DUMP = args.includes('--dump');
const ONLY = (args.find(a => a.startsWith('--lang=')) || '').slice(7);
const LANGS = ONLY ? [ONLY] : ['es', 'pt', 'fr', 'de', 'it'];
// 3.0.2: the html lang each language sets, and how Ask the odds says Open (the opening hand).
const HTML_LANG = { es: 'es', pt: 'pt-BR', fr: 'fr', de: 'de', it: 'it' };
const OPEN_WORD = { es: 'Mano', pt: 'Mão', fr: 'Main', de: 'Hand', it: 'Mano' };
const SHOW = (args.find(a => a.startsWith('--show=')) || '').slice(7);   // print what a screen shows, to read it over
const FIXED_NOW = Date.parse('2026-11-12T15:00:00Z');

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const stale = staleStamps();
if (stale.length) { console.error('Stale stamps (run node app-file.mjs --stamp): ' + stale.join(', ')); process.exit(1); }

// ── every name that must never be translated ──
const norm = s => String(s).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const names = new Set();
const grab = (o, deep) => {
  if (Array.isArray(o)) {
    if (o.length >= 4 && typeof o[0] === 'string' && typeof o[1] === 'string' && /^[A-Z0-9]{2,5}$/.test(o[1]) && /^[PTE]$/.test(o[3])) names.add(norm(o[0]));   // builder rows: [name, set, number, part, ...]
    o.forEach(x => grab(x, deep));
  } else if (o && typeof o === 'object') {
    for (const k in o) {
      if (k === 'src') continue;   // a source's label ("CardJinx, 25 Oct 2026") is app text, not a card
      if ((k === 'name' || k === 'n' || k === 'opp' || k === 'archetype') && typeof o[k] === 'string') names.add(norm(o[k]));
      grab(o[k], deep);
    }
  }
};
for (const f of ['cards.json', 'builder.json', 'meta-cards.json', 'data.json', 'matchups.json', 'puzzle/daily.json', 'puzzle/test/cards.json']) {
  try { grab(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'))); } catch (_) {}
}
try { for (const k in JSON.parse(fs.readFileSync(path.join(HERE, 'card-text.json'), 'utf8')).cards) names.add(norm(k)); } catch (_) {}
const cardCache = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HERE, 'grade-cards.json.gz'))).toString('utf8'));
for (const k in cardCache) { try { grab(JSON.parse(cardCache[k].b)); } catch (_) {} }
// matchups.json keys its decks by name too.
try { const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'matchups.json'), 'utf8')); Object.keys(m.decks || {}).forEach(k => names.add(norm(k))); } catch (_) {}
names.delete('');

// ── English that may stay on screen (card data, not app text) ──
// Proper names: the data sources and the font in Credits, the results site under Against the meta.
const KEEP_NAMES = new Set(['Limitless TCG', 'TCGdex', 'Pokémon TCG API', '(pokemontcg.io)', 'Saira']);
// Blocks whose text is built from card text. A string here stays English only when it names a card,
// attack or Ability; a sentence there with no card name in it is app text and must be translated.
const CARD_TEXT = [
  ['#grade-body p, #grade-body .gt, #grade-body .t68-here', 'Grade tab findings and How it plays paragraphs, built from card text'],
  ['.bld-sub', 'deck builder sub-lines: stage, HP, attack and Ability names'],
  ['#pz-act, .pz-btns', 'puzzle actions: each names a card, an attack or an Ability'],
];
const EN_GLUE = /\b(?:the|and|your|you|with|this|that|is|it|its|of|to|for|from|when|while|cannot|than|each|every|has|have|are|be|or|which|they|their)\b/;
const NAMES_BY_LEN = [...names].filter(n => n.length >= 3).sort((a, b) => b.length - a.length);
const isLetter = c => !!c && /[\p{L}\p{N}]/u.test(c);
/** The text with every card, attack and Ability name in it blanked out, and whether it had one. */
function stripNames(s) {
  let r = norm(s), hit = false;
  for (const n of NAMES_BY_LEN) {
    let i = r.indexOf(n);
    while (i >= 0) {
      if (!isLetter(r[i - 1]) && !isLetter(r[i + n.length])) { r = r.slice(0, i) + ' '.repeat(n.length) + r.slice(i + n.length); hit = true; }
      i = r.indexOf(n, i + 1);
    }
  }
  return { rest: r, hit };
}
/** Why an English string may stay, or '' when it is app text that should be translated. */
function keepWhy(s, el) {
  if (KEEP_NAMES.has(s)) return 'proper name';
  const { rest, hit } = stripNames(s);
  if (hit && !/[a-z]{2}/.test(rest.replace(/\b(?:vs|x\d+|ex|v|vstar|vmax)\b/g, ''))) return 'card names only';
  // Muse s6 M1: a sentence in those blocks stays English only when, with the names blanked, it has none
  // of the little words that make an English sentence; "Mew's Restart: can use the attacks of ..." does.
  if (hit && !EN_GLUE.test(rest)) for (const [sel, why] of CARD_TEXT) if (el.closest(sel)) return why;
  return '';
}

// ── load the app ──
class Local extends ResourceLoader {
  fetch(url) {
    const u = new URL(url);
    if (u.hostname === 'rdydeck.com') { const f = path.join(ROOT, u.pathname); if (fs.existsSync(f)) return Promise.resolve(fs.readFileSync(f)); }
    return Promise.resolve(Buffer.from(''));
  }
}
const CARD_HOSTS = /^https:\/\/(api\.pokemontcg\.io|api\.tcgdex\.net)\//;
async function fakeFetch(input, init) {
  const url = String(input && input.url || input);
  const u = new URL(url, 'https://rdydeck.com/');
  if (u.hostname === 'rdydeck.com') {
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response('', { status: 404 });
  }
  if (CARD_HOSTS.test(u.href)) {
    const hit = cardCache[((init && init.method) || 'GET').toUpperCase() + ' ' + u.href];
    if (hit) return new Response(hit.b, { status: hit.s, headers: { 'content-type': hit.t } });
    return new Response('', { status: 503 });
  }
  return new Response('', { status: 404 });
}

async function load(lang) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
  const dom = new JSDOM(html, {
    url: 'https://rdydeck.com/', runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      const RealDate = w.Date;
      class FixedDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(FIXED_NOW); } static now() { return FIXED_NOW; } }
      w.Date = FixedDate;
      // Shuffles are seeded, so every run deals the same hands and shows the same text.
      let seed = 20261112;
      w.Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      w.fetch = fakeFetch;
      w.Response = Response; w.Request = Request; w.Headers = Headers; w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.AbortSignal.timeout = () => new AbortController().signal;
      w.matchMedia = () => ({ matches: false, media: '', addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.scrollBy = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.confirm = () => true; w.alert = () => {};
      try { delete w.indexedDB; } catch (_) {}
      w.requestIdleCallback = fn => setTimeout(fn, 0);
      if (lang) w.localStorage.setItem('rd_lang', lang);
      // 3.7: every stat shows, so the screens above check them all; Casual has its own screens below.
      w.localStorage.setItem('rd_mode94', 'expert');
    },
  });
  await new Promise(r => setTimeout(r, 3000));
  // 3.0.2: French, German and Italian download when picked.
  if (dom.window.rdI18n) await dom.window.rdI18n.ready;
  return { dom, w: dom.window, d: dom.window.document, errors };
}
const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));

// ── what is still English, and what changed that must not ──
function scan(w, roots) {
  const d = w.document, I = w.rdI18n, left = new Map(), badCards = [];
  const hidden = el => !!el.closest('[style*="display:none"], [style*="display: none"], [hidden]');
  for (const root of roots) {
    if (!root) continue;
    const tw = d.createTreeWalker(root, 4);
    while (tw.nextNode()) {
      const n = tw.currentNode, p = n.parentElement;
      if (!p) continue;
      const o = I.orig(n), now = n.nodeValue, k = norm(o);
      const sc = I.scoped[o.replace(/\s+/g, ' ').trim()];
      if (now !== o && names.has(k) && !(sc && p.matches(sc[0]))) badCards.push(o.trim());
      if (now !== o || !/[A-Za-z]{2}/.test(o) || I.lookup(o) != null) continue;
      if (p.closest(I.skip) || hidden(p)) continue;
      if (names.has(k)) continue;              // card data, left English on purpose
      if (/^(rdydeck|rdy|deck|ok|hp|ex|vstar|vmax|ace spec)$/i.test(o.trim()) || /^[A-Z0-9]{2,6} [\w-]+$/.test(o.trim())) continue;   // set code and number
      const key = o.replace(/\s+/g, ' ').trim();
      if (!left.has(key)) left.set(key, { tag: (p.getAttribute('class') || '').split(' ')[0] || p.tagName.toLowerCase(), keep: keepWhy(key, p) });
    }
  }
  return { left, badCards };
}
function roots(d) {
  return [d.querySelector('.screen.active'), ...d.querySelectorAll('.modal-overlay.active'), d.getElementById('toast')];
}

// A top list the saved card data covers, so the Grade tab reads like a real one.
const LIST = JSON.parse(fs.readFileSync(path.join(HERE, 'grade-lists.json'), 'utf8'))[0];
const LIST_TEXT = ['pokemon', 'trainer', 'energy'].map(part => {
  const rows = LIST.cards.filter(c => c.part === part);
  const label = { pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' }[part];
  return rows.length ? label + ': ' + rows.reduce((a, c) => a + c.count, 0) + '\n' + rows.map(c => [c.count, c.name, c.set, c.number].filter(Boolean).join(' ')).join('\n') : '';
}).filter(Boolean).join('\n\n');
// Muse s6 M1: a second, messier list: the main attacker at one copy, many singletons and a toolbox of
// support Pokemon, so the Grade tab writes the sentences a clean top list never needs.
const LIST2 = (() => {
  const l = JSON.parse(fs.readFileSync(path.join(HERE, 'grade-lists.json'), 'utf8')).find(x => x.deckName === 'Mega Excadrill');
  const cards = l.cards.map(c => Object.assign({}, c));
  const main = cards.find(c => c.name === 'Mega Excadrill ex'), base = cards.find(c => c.name === 'Drilbur');
  main.count -= 1; base.count += 1;
  return { deckName: l.deckName, cards };
})();
const listText = L => ['pokemon', 'trainer', 'energy'].map(part => {
  const rows = L.cards.filter(c => c.part === part);
  const label = { pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' }[part];
  return rows.length ? label + ': ' + rows.reduce((a, c) => a + c.count, 0) + '\n' + rows.map(c => [c.count, c.name, c.set, c.number].filter(Boolean).join(' ')).join('\n') : '';
}).filter(Boolean).join('\n\n');
const shut = w => w.document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
const id0 = w => w.eval('String(state.decks[0].id)');
/** Put earlier entries in front of the deck's one real grade history entry. `first` is how far the
 *  first grade sits below the real one (negative: above), `mids` the entries in between, oldest
 *  first, and `last` what the real entry is marked as. Days apart: `gap` (in days, from today back). */
function ghLog(w, first, mids, last, gap = 1) {
  const deck = w.eval('state.decks[0]'), log = deck.gradeLog, real = Object.assign({}, log.e[log.e.length - 1]);
  const day = 86400000, n = mids.length + 2, now = FIXED_NOW;
  const g = i => Math.round((real.g - first + first * i / (n - 1)) * 10) / 10;
  const at = i => now - (n - 1 - i) * gap * day;
  const e = [{ t: at(0), g: g(0), s: real.s, p: real.p, k: 'old', w: 's' }];
  mids.forEach((m, i) => e.push(Object.assign({ t: at(i + 1), g: g(i + 1), s: real.s, p: real.p, k: 'old' + i }, m)));
  e.push(Object.assign(real, last, { t: real.t }));
  log.e = e;
}
/** Ask the odds: two cards each (and), plus one card on its own, by turn `turn`. */
function olAsk(w, turn) {
  w.eval(`(() => { const deck = findDeck(state.activeDeckId), gs = olGroups(deck).filter(g => g.kind !== 'pokemon' && !g.ace && g.qty >= 2);
    _olState = { deckId: deck.id, rows: [{ keys: [gs[0].key, gs[1].key], k: 1, all: true }, { keys: [gs[2].key], k: 2 }], turn: ${turn} }; olRender(); })()`);
}
/** An earlier version of the list: two fewer of one card and two more of another. */
function oldVersion(w) {
  w.eval(`(() => { const deck = findDeck(state.activeDeckId), v = ensureVersions(deck), cs = snapCards(deck.cards);
    const a = cs.find(c => c.count >= 3), b = cs.find(c => c !== a && c.count >= 1 && c.count <= 2);
    a.count -= 2; b.count += 2;
    v.unshift({ ts: Date.now() - 5 * 86400000, kind: 'import', cards: cs }); _cmpSel = ''; })()`);
}
const SCREENS = [
  ['home (empty)', async w => { w.showScreen('home'); w.renderHome(); }],
  ['settings', async w => { w.openSettings(); }],
  ['help', async w => { shut(w); w.openHelpSheet(); }],
  ["what's new", async w => { shut(w); w.openWhatsNew(); }],
  ["what's next", async w => { shut(w); w.openWhatsNext(); }],
  ['how to play', async w => { shut(w); w.openHowToPlay(); }],
  ['shortcuts', async w => { shut(w); w.openShortcuts(); }],
  ['credits', async w => { shut(w); w.openCredits(); }],
  ['feedback', async w => { shut(w); w.openFeedback(); }],
  ['starter decks', async w => { shut(w); w.openStarterPicker(); }],
  ['daily list', async w => { shut(w); w.openDailyList(); await tick(200); }],
  ['import', async w => { shut(w); w.openImportModal(); }],
  ['save and open decks', async w => { shut(w); w.openBackupModal(); }],
  ['import a list', async w => {
    shut(w); w.openImportModal();
    w.document.getElementById('import-name').value = LIST.deckName;
    const t = w.document.getElementById('import-list'); t.value = LIST_TEXT; t.dispatchEvent(new w.Event('input'));
    w.setImportFormat('standard');
    await w.importDeck(); await tick(1500); shut(w);
    w.showScreen('home'); w.renderHome();
  }],
  ['deck menu', async w => { w.dm38Open(id0(w)); }],
  ['cards tab', async w => { shut(w); await w.openReview(id0(w)); await tick(800); w.showReviewTab('cards'); }],
  ['cards tab: mark owned', async w => { w.op30MarkMode(); await tick(100); }],
  ['grade tab', async w => { w.op30MarkMode(); w.showReviewTab('grade'); await tick(1500); }],
  // Grade history: the first grade is kept by the screen above. These put earlier entries in front of
  // it, one of each kind the history can show. The last entry stays the real one, so no grade moves.
  ['grade history', async w => { ghLog(w, 0.3, [{ w: 'e', d: [[1, 'Ultra Ball'], [-1, 'Nest Ball']] }], { w: 'r', m: '2026-11-15' }); w.renderGrade(); await tick(300); }],
  ['grade history: every note', async w => {
    ghLog(w, -0.4, [{ w: 'e', d: [[2, 'Ultra Ball'], [-1, 'Nest Ball'], [-1, 'Switch']], r: 1 }, { w: 'e', d: [] }, { w: 'u', u: 'no-such-deck' }, { w: 'u', u: '' },
      { w: 'f' }, { w: 'k', ak: 'toolbox' }, { w: 'k', ak: 'x', akn: 'mega rayquaza ex' }, { w: 'k', ak: '' }, { w: 'r', m: '2026-11-01' }, { w: 'r' },
      { w: 'a' }, { w: 'l', n: 1 }, { w: 'l', n: 0 }, { w: 'c' }, { w: 'q' }], { w: 'a' }, 2);
    w.renderGrade(); await tick(300);
  }],
  ['grade history: holding', async w => { ghLog(w, 0, [], { w: 'c' }, 400); w.renderGrade(); await tick(300); }],
  ['grade looks off', async w => { w.gf80Open(); await tick(60); }],
  ['grade looks off sent', async w => { await w.gf80Send('too-high'); await tick(60); }],
  // 3.2.7: a grade read from part of the list (marked Not final, with the card data note), then one
  // still waiting on the card read. The last step puts the deck back as it was.
  ['grade: not final', async w => {
    shut(w); w.showReviewTab('grade');
    w.eval(`(() => { const d = state.decks[0]; window.__cov327 = d.coverage; _dataTried.add(d.id);
      d.coverage = { total: 20, resolved: 19, unresolved: 1, pct: 95, partial: true };
      renderCoverageNote(d); renderGrade(); })()`); await tick(300);
  }],
  ['grade: card data note, misspelled', async w => {
    w.eval(`(() => { const d = state.decks[0]; d.coverage = { total: 20, resolved: 19, unresolved: 1, pct: 95, missing: ['Ultra Bal'] };
      renderCoverageNote(d); })()`); await tick(100);
  }],
  ['grade: reading the cards', async w => {
    w.eval(`(() => { const d = state.decks[0]; _dataBusy.add(d.id); _g71Late.delete(d.id); _g71Since.delete(d.id); renderGrade(); })()`); await tick(300);
  }],
  ['grade: settled again', async w => {
    w.eval(`(() => { const d = state.decks[0]; _dataBusy.delete(d.id); d.coverage = window.__cov327; _g71Since.delete(d.id);
      renderCoverageNote(d); renderGrade(); })()`); await tick(300);
  }],
  ['grade: expanded deck', async w => {
    w.eval(`(() => { const d = state.decks[0]; window.__fmt327 = d.format; d.format = 'expanded'; renderGrade(); })()`); await tick(300);
  }],
  ['cards tab: not legal in Standard', async w => {
    w.eval(`(() => { const d = state.decks[0]; d.format = window.__fmt327; renderGrade(); })()`);
    w.showReviewTab('cards'); await tick(300);
    w.eval(`(() => { const d = state.decks[0]; rot35Out(d, document.getElementById('review-body'), new Set(d.cards.slice(0, 2).map(c => r29Key(c.name)))); })()`); await tick(100);
  }],
  ['odds tab', async w => { w.showReviewTab('odds'); await tick(300); }],
  ['odds tab: casual', async w => { w.md94Set('casual'); w.renderOdds(); await tick(200); }],
  ['grade tab: casual', async w => { w.showReviewTab('grade'); await tick(800); }],
  ['settings: casual', async w => { w.openSettings(); await tick(60); }],
  ['odds tab: expert again', async w => { shut(w); w.md94Set('expert'); w.showReviewTab('odds'); await tick(300); }],
  // Ask the odds with two rows: "and at least ... of each", and a one-card row for the copies tuner.
  ['odds tab: ask the odds', async w => { olAsk(w, 1); await tick(300); }],
  ['odds tab: opening hand', async w => { olAsk(w, 0); await tick(300); }],
  ['practice tab', async w => { w.showReviewTab('practice'); await tick(300); }],
  ['hand', async w => { w.showReviewTab('hand'); await tick(300); }],
  // 3.8.0: How to Play This Hand, under the odds once a line is locked in.
  ['hand: locked in', async w => { w.eval('handState.pick = 0; lockHandLine()'); await tick(300); }],
  ['goldfish', async w => { w.setHandMode('gold'); await tick(300); }],
  ['drills', async w => { w.showReviewTab('drills'); await tick(300); }],
  ['resource drill', async w => { w.newResDrill(); await tick(300); }],
  ['resource drill: checked', async w => { w.resCheck(); await tick(100); }],
  ['resource drill: 2 rounds', async w => { w.newResDrill(); w.resCheck(); await tick(100); }],
  ['prize read drill', async w => { w.setOppSrc('d:' + id0(w)); w.newReadDrill(); await tick(100); }],
  ['prize read drill: checked', async w => { w.eval('readDrill.rows.filter(r => r.listed > r.shown).slice(0, 6).forEach(r => r.guess = 1); readDrill.rows.filter(r => r.listed > r.shown).slice(6).forEach(r => r.guess = 0)'); w.readCheck(); await tick(100); }],
  ['notes', async w => { w.showReviewTab('notes'); await tick(300); }],
  // An older version with other counts, so Compare lists has card changes and "All ... prized" rows.
  ['notes: compare', async w => { oldVersion(w); w.showReviewTab('notes'); await tick(300); }],
  ['more menu', async w => { w.dd65Menu(); }],
  ['share deck', async w => { shut(w); await w.openDeckShare(); await tick(200); }],
  ['edit list', async w => { shut(w); w.openEditModal(id0(w)); }],
  ['cover card', async w => { shut(w); w.openThumbPicker(id0(w)); }],
  ['matchup note', async w => { shut(w); w.openMatchupForm(id0(w)); }],
  ['game modes', async w => { shut(w); w.openModeModal(id0(w)); }],
  ['prize game', async w => { shut(w); w.startGameDefault(id0(w)); await tick(500); }],
  ['prize results', async w => { await w.revealPrizes(true); await tick(500); }],
  ['progress', async w => { shut(w); w.openWeakSpots(id0(w)); await tick(200); }],
  ['tournament log', async w => { shut(w); w.showScreen('home'); w.openTlog(); await tick(300); }],
  ['tournament log: one deck', async w => { shut(w); w.openTlog(id0(w)); await tick(300); }],
  ['log a match', async w => { w.openTlogForm(); await tick(100); }],
  // 3.8.4: Paste a Battle Log: the open box, a short log read into the form, and the match's Battle Log sheet.
  ['log a match: paste a battle log', async w => { w.bl99Toggle(true); await tick(50); }],
  ['log a match: battle log read', async w => {
    w.eval(`(() => { const c = [...new Set(state.decks[0].cards.map(x => x.name))]; const A = 'QqPlayerOne', B = 'ZzRivalTwo';
      document.getElementById('bl99-text').value = [A + ' decided to go first.', A + ' drew 7 cards for the opening hand.', '- 7 drawn cards.', '- ' + c.slice(0, 7).join(', '),
        B + ' drew 7 cards for the opening hand.', '- 7 drawn cards.', B + ' took a mulligan.', A + ' played ' + c[0] + ' to the Active Spot.', B + ' played Dreepy to the Active Spot.',
        A + "'s Turn", A + ' drew ' + c[1] + '.', A + ' ended their turn.', B + "'s Turn", B + ' drew a card.', A + "'s " + c[0] + ' was Knocked Out!', B + ' took a Prize card.', 'A card was added to ' + B + "'s hand.",
        A + "'s Turn", A + ' drew ' + c[2] + '.', B + "'s Dreepy was Knocked Out!", A + ' took a Prize card.', c[3] + ' was added to ' + A + "'s hand.", 'Opponent conceded. ' + A + ' wins.'].join('\\n');
      bl99Go(); })()`);
    await tick(100);
  }],
  ['battle log sheet', async w => { w.eval(`document.getElementById('tl-deck').value = String(state.decks[0].id)`); await w.saveTlog(''); await tick(100); w.eval('bl99Open(state.tlog[state.tlog.length - 1].id)'); await tick(100); }],
  ['log a match: which player', async w => {
    shut(w); w.openTlogForm(); await tick(50); w.bl99Toggle(true);
    w.eval(`document.getElementById('bl99-text').value = ['QqPlayerOne decided to go first.', 'QqPlayerOne drew 7 cards for the opening hand.', 'ZzRivalTwo drew 7 cards for the opening hand.', "QqPlayerOne's Turn", 'QqPlayerOne drew a card.', 'QqPlayerOne ended their turn.', "ZzRivalTwo's Turn", 'ZzRivalTwo drew a card.', 'ZzRivalTwo wins.'].join('\\n'); bl99Go();`);
    await tick(50);
  }],
  // 3.7: Your Results on the Grade tab (matches logged against tournament decks, one typed without
  // "ex", one rogue deck), then the Tier List Maker: empty, with decks placed and one picked, every deck,
  // a shared link, and the words its toasts, questions and picture use.
  ['grade: your results', async w => {
    shut(w);
    w.eval(`(() => { const deck = state.decks[0], ds = mu60Data.decks.filter(d => d.id !== 'other');
      const mk = (opp, result, turn, n) => ({ id: 'mt93' + n, ts: Date.now() - n * 864e5, day: '2026-11-0' + n, event: 'League Cup', round: n, deckId: deck.id, deckName: deck.name, opp, result, bo: 1, turn, games: [] });
      window.__tlog93 = state.tlog; state.tlog = [mk(ds[0].name, 'W', 'first', 1), mk(ds[0].name, 'L', 'second', 2), mk(ds[1].name.replace(/ ex\b/, ''), 'W', 'first', 3), mk(ds[2].name, 'T', 'second', 4), mk('Rogue Box', 'L', 'first', 5)]; })()`);
    await w.openReview(id0(w)); await tick(800); w.showReviewTab('grade'); await tick(1200);
    w.eval(`document.getElementById('mt93-sec').open = true`);
  }],
  ['grade: your results, one match', async w => { w.eval(`(() => { state.tlog = state.tlog.slice(0, 1); renderGrade(); document.getElementById('mt93-sec').open = true; })()`); await tick(200); }],
  ['log a match: tournament decks', async w => { w.mt93Log(id0(w)); await tick(100); w.eval('state.tlog = window.__tlog93 || []'); }],
  ['tier list maker', async w => { shut(w); w.showScreen('home'); w.openTierList(); await tick(300); }],
  ['tier list: placed', async w => { w.eval(`(() => { const ds = tl93Decks(); tl93Move(ds[0].id, 'S'); tl93Move(ds[1].id, 'A'); tl93Move(ds[2].id, 'A', 0); tl93SetName('League Night'); tl93Pick = ds[3].id; tl93Render(); })()`); await tick(100); }],
  ['tier list: every deck', async w => { w.eval('tl93Pick = null; tl93All = true; tl93Render()'); await tick(100); }],
  ['tier list: shared link', async w => { w.eval('tl93All = false'); w.history.replaceState(null, '', '/#tiers=' + w.eval('tl93Code(tl93Load())')); w.eval('tl93Hash()'); await tick(200); }],
  ['tier list: shared, no name', async w => { w.eval(`(() => { tl93View = tl93Clean({ name: '', t: tl93Load().t }); tl93Render(); })()`); await tick(100); }],
  ['tier list: words', async w => {
    const L = ['Tier List', 'Tier list link copied.', 'Picture saved.', 'The picture could not be made on this device.', 'That tier list link is not complete.', 'Copied. Make it your own.',
      'Start over?', 'This clears your tier list and its name.', 'Start Over', 'Replace your tier list?', 'Your own tier list is swapped for a copy of this one.', 'Replace',
      'Loading tournament decks…', 'Tournament decks did not load. Check your connection.', 'Every deck is placed.', 'Move here: S', 'Show Fewer Decks', 'A Pokémon TCG tier list made with RdyDeck.',
      'Mirror matches are left out of You, like the tournament numbers.', 'A few matches are a small sample, so your rate can swing a lot.', 'No close tournament deck', 'Unknown deck', 'Your results by opponent', 'My Tier List', '3-1-0 in 4 matches'];
    w.openSheet(L.map(x => '<div class="modal-hint">' + w.esc(x) + '</div>').join('')); await tick(100);
    w.eval('tl93View = null; tl93 = tl93Blank(); tl93Save()');
  }],
  // 3.7: Meta Stats (matchup grid, trends, copy counts, bracket) and Casual or Expert.
  ['meta stats: grid', async w => { shut(w); w.showScreen('home'); w.openMetaStats('grid'); await tick(400); }],
  ['meta stats: grid, a square', async w => { w.eval('gr94Cell = [ms94.ids[0], ms94.ids[1]]; ms94Render()'); await tick(100); }],
  ['meta stats: grid, too few', async w => { w.eval(`(() => { for (const a of ms94.ids) for (const b of ms94.ids) { const r = a !== b && ms94Sum((ms94.pairs[a] || {})[b]); if (r && r[0] + r[1] + r[2] < MS94_FEW) { gr94Cell = [a, b]; break; } } ms94Render(); })()`); await tick(100); }],
  // 3.8.0: Top 8 Rate, both windows and both sorts.
  ['meta stats: top 8 rate', async w => { w.eval('gr94Cell = null; t898.win = "cur"; t898.sort = "rate"'); w.ms94SetTab('top8'); await tick(300); }],
  ['meta stats: top 8 rate, last two sets by play', async w => { w.t898Set('win', 'all'); w.t898Set('sort', 'play'); await tick(100); }],
  ['meta stats: trends', async w => { w.eval('gr94Cell = null'); w.ms94SetTab('trend'); await tick(200); }],
  ['meta stats: trends, no lines', async w => { w.eval('tr94Sel = []; ms94Render()'); await tick(100); w.eval('tr94Sel = null; safeLocalSet(TR94_KEY, "null"); ms94Render()'); }],
  ['meta stats: copy counts', async w => { w.ms94SetTab('copies'); await tick(400); }],
  ['meta stats: bracket', async w => { w.ms94SetTab('bracket'); await tick(200); }],
  ['meta stats: bracket, played out', async w => { w.eval('br94Top(); br94Run()'); await tick(300); }],
  ['meta stats: top 16', async w => { w.eval('br94Size(16); br94Draw(); br94Run()'); await tick(300); }],
  // 3.7.2: Deck Compare, empty, two top lists (Expert, then Casual), the picker's three tabs and the words not drawn above.
  ['deck compare: empty', async w => { shut(w); w.showScreen('home'); w.openDeckCompare(); w.eval("cp95.a = ''; cp95.b = ''; cp95Render()"); await tick(100); }],
  ['deck compare: two top lists', async w => { w.eval(`openDeckCompare('t:' + ms94.ids[0], 't:' + ms94.ids[1])`); await tick(4000); }],
  ['deck compare: casual', async w => { w.md94Set('casual'); w.eval('cp95Render()'); await tick(100); w.md94Set('expert'); }],
  ['deck compare: a saved deck', async w => { w.eval(`openDeckCompare('t:' + ms94.ids[0], 'd:' + state.decks[0].id)`); await tick(3000); }],
  // Two saved decks grade in full here (the test card data has their cards, not the top lists'): odds, scenarios, Against the Meta.
  ['deck compare: two saved decks', async w => { w.eval(`openDeckCompare('d:' + state.decks[0].id, 'd:' + state.decks[state.decks.length - 1].id)`); await tick(3000); }],
  // A pasted list the same as a saved deck (graded as that deck, since the test has no card data for a paste): the same deck type.
  ['deck compare: pasted list, same deck type', async w => {
    w.eval(`(() => { cp95Pastes.push({ name: 'Test Paste', text: deckListText(state.decks[0].cards) }); const t = 'p:' + (cp95Pastes.length - 1); cp95Res.set(t, Object.assign({}, cp95Res.get('d:' + state.decks[0].id), { name: 'Test Paste', sub: 'Pasted List' })); openDeckCompare('d:' + state.decks[0].id, t); })()`); await tick(1500); }],
  ['deck compare: pick your decks', async w => { w.eval("cp95Tab = 'mine'; cp95Pick('b')"); await tick(100); }],
  ['deck compare: pick top lists', async w => { w.cp95SetTab('top'); await tick(300); w.cp95Find('zzqq'); await tick(50); w.cp95Find(''); await tick(50); }],
  ['deck compare: paste a list', async w => { w.cp95SetTab('paste'); await tick(100); }],
  ['deck compare: notes link', async w => { shut(w); await w.openReview(w.eval('state.decks[0].id')); await tick(500); w.showReviewTab('notes'); await tick(300); }],
  ['deck compare: words', async w => {
    const L = ['Grading both lists…', 'Something went wrong reading one of the lists.', 'One of the lists is gone. Pick another.', 'Something went wrong drawing the comparison.',
      'This list is gone.', 'Your Deck', 'Pasted List', 'Guide Deck', 'Top List', 'Both grade the same overall.', 'A grade shows once card data loads. Check your connection.',
      'No tournament record for these two. A list needs to match a meta deck type.', 'Both lists are the same deck type, so tournaments have no record between them.',
      'No tournament matches between these deck types yet.', 'Only 1 match between these deck types. Too few to trust.', 'Only 12 matches between these deck types. Too few to trust.',
      'is favored against', 'is slightly favored against', 'is even with', 'is slightly unfavored against', 'is unfavored against', 'Same cards and counts in both lists.',
      'The odds show once card data loads for both lists.', 'No saved decks yet. Pick a top list or paste a list.', 'Top lists did not load. Check your connection.',
      'No deck matches that search.', 'No cards found in that list.', 'This list has 52 cards, not 60. Compared as it is.', 'Pick Deck A'];
    w.openSheet(L.map(x => '<div class="modal-hint">' + w.esc(x) + '</div>').join('')); await tick(100);
  }],
  // 3.7.4: Event Day Kit: today, a date after the next rotation, an Expanded deck, no saved decks, and the words not drawn above.
  ['event day kit', async w => { shut(w); w.showScreen('home'); w.openEventKit(w.eval('state.decks[0].id')); await tick(1500); }],
  ['event day kit: after rotation', async w => { w.ek96SetDate('2027-06-01'); await tick(300); }],
  ['event day kit: ticked', async w => { w.eval("ek96.date = ek96Today(); ek96Save()"); w.ek96Tick(0, true); w.ek96Tick(3, true); w.ek96Render(); await tick(100); }],
  ['event day kit: expanded', async w => { w.ek96Clear(); w.eval(`(() => { const d = state.decks[0]; window.__fmt96 = d.format; d.format = 'expanded'; ek96Render(); })()`); await tick(100); }],
  ['event day kit: no decks', async w => { w.eval('state.decks[0].format = window.__fmt96; window.__ds96 = state.decks; state.decks = []; ek96.deck = ""; ek96Render()'); await tick(100); }],
  ['event day kit: back', async w => { w.eval('state.decks = window.__ds96; openEventKit()'); await tick(300); }],
  ['event day kit: words', async w => {
    const L = ['Not Legal on This Date', 'Fix the cards below before the event.', 'Check Before You Go', 'Nothing here is out for sure, but some cards need a look.',
      'Legal on This Date', 'Every card the data could read is legal in Standard on your event date.', 'Not Legal', 'Check', 'Legal', 'Deck Rules',
      'Not legal in Standard now', 'Legal from', 'Rotates before this date', 'May rotate before this date, not announced yet', 'Could not be read from the card database',
      'Mark not confirmed, so check this card by hand', 'Banned in Standard', 'Banned cards are from Pokémon\'s banned card list when this update came out. Check it again before your event.', 'Reading the cards', 'Open the deck once with a connection so its card data loads, then come back.',
      'Next Rotation', 'Expected', 'Pokémon has not announced the next rotation yet, so a date after it is checked as if it had happened.',
      'Printing is not available here. Try Save as Picture.', 'The picture could not be made on this device.'];
    w.openSheet(L.map(x => '<div class="modal-hint">' + w.esc(x) + '</div>').join('')); await tick(100);
  }],
  ['meta stats: words', async w => {
    const L = ['Up to 6 decks at a time.', 'Pick a deck for every seed first.', 'Card data did not load. Check your connection.', 'Tournament data did not load. Check your connection.',
      'Something went wrong drawing this tab.', 'No deck rose much.', 'No deck fell much.', 'Pick a deck below to draw its line.', 'No card in this deck changes count often enough to compare yet.',
      'Few games between these two, so this leans toward even.', 'Pick a Deck', 'Seed 3', 'Remove Dragapult from the chart', 'Only 1 match. Too few to trust.', 'From 1,234 matches.',
      'From local in-person tournaments, {a} to {b}. Updated weekly.', 'From online tournaments, {a} to {b}. Updated weekly.', 'Share of lists by week', 'Mirror', 'Win rates by copy count show once RdyDeck has read enough events.'];
    w.openSheet(L.map(x => '<div class="modal-hint">' + w.esc(x) + '</div>').join('')); await tick(100);
    w.eval('br94 = null; safeLocalSet(BR94_KEY, "null"); br94Out = null');
  }],
  // 3.7.0: Mega Rayquaza ex's Main Attacker paragraph came out half English ("Energy de the top 4 cards"), because the
  // puzzle line rule matched the whole paragraph. Shown outside the card text blocks, so any English left fails.
  ['grade notes: main attacker paragraph', async w => {
    const L = ["Mega Rayquaza ex does the attacking. The list plays as Mega Rayquaza, a deck named for it. Its Storm Emerald counts Fire and Lightning Energy attached to all your Pokemon, so every one you attach anywhere on your board adds 50. Its Ruler's Roar attaches a Basic Energy from the top 4 cards of your deck to itself when you play it onto your Bench."];
    w.openSheet(L.map(x => '<div class="modal-hint">' + w.esc(x) + '</div>').join('')); await tick(100);
  }],
  ['daily challenge', async w => { shut(w); w.showScreen('home'); await w.startDaily(); await tick(500); }],
  // 3.4.23: the daily games' new look (js/dg-look.js)
  ['daily challenge: prizes face down', async w => { await w.dailyBegin(); await tick(500); await w.revealPrizes(true); await tick(600); }],
  ['daily challenge: share picture', async w => { await w.shareDaily(); await tick(200); }],
  ['puzzle', async w => { shut(w); await w.openPuzzle(); await tick(300); }],
  // 3.10.1: lines that show only on some days or for some decks.
  ['puzzle: one or more Prize cards left', async w => {
    w.openSheet(['Prize card', '1 Prize card', '3 Prize cards'].map(x => `<div class="modal-hint">Take your last ${x} before your turn ends. Tap any card to read it.</div>`).join('')); await tick(50);
  }],
  ['prize check: start box', async w => { shut(w); w.history.replaceState(null, '', '#daily'); w.handleDailyHash(); await tick(100); }],
  ['puzzle: winning line', async w => {
    w.eval(`(() => { pzS.line = ['Bench', 'Evolve', 'Energy', 'Tool', 'Stadium', 'Trainer', 'Ability', 'Retreat', 'Attack'].map(x => ({ c: { name: 'Pikachu', img: '' }, w: x })); })()`);
    w.openSheet(w.dgPzLine()); await tick(100);
  }],
  ['daily games: picture words', async w => {
    // The English lines the share pictures draw, so the walker's own translation of them is what is checked (the canvas runs them through rdI18n.t).
    const L = ['of 6 prizes', 'in 2:05', '3 day streak', 'Same deck and shuffle for everyone today. Can you find them all?', 'Prize Check #9', 'Guess the Grade #9', 'Got it in 2 of 4', 'Not this time', 'A real tournament list, the same for everyone today.', '3 days in a row', 'Cold', 'Warm', 'Hot', 'Right', "Guess the grade of today's list. Can you get it?", 'Unofficial fan tool, not affiliated with The Pokémon Company or Nintendo.'];
    w.openSheet(L.map(x => '<div class="modal-hint">' + w.esc(x) + '</div>').join('')); await tick(100);
  }],
  ['puzzle: prizes taken', async w => { w.openSheet('<div class="pz-zone mt-handw">' + w.pzHandHTML([{ card: { cat: 'hidden' } }, { card: { cat: 'hidden' } }]) + w.pzHandHTML([{ card: { cat: 'hidden' } }]) + '</div>'); await tick(100); }],
  // Rare Pull: the rules, a prompt with search hits, a fit, a pick that is not that kind of card, a pass, the score, home after.
  ['rare pull: rules', async w => { shut(w); w.showScreen('home'); await w.rpOpen(); await tick(300); }],
  ['rare pull: prompt', async w => { w.rpStart(); await tick(200); w.rpFind('ball'); await tick(100); }],
  // 3.4.22: the list offers only fits; a real card that does not fit says why, and a slip of a letter gets the closest fit.
  ['rare pull: not that kind', async w => { w.eval(`(() => { const p = rpG.prompts[0], t = RP_CATS[p.cat][1]; const x = rpData.list.find(y => { const c = rpData.kind.get(y.k); return c && !t(c) && y.n.length > 5; }); rpFind(x.n); })()`); await tick(100); }],
  ['rare pull: a slip', async w => { w.eval(`(() => { const f = rpG.prompts[0].fits.find(x => x.n.length >= 7) || rpG.prompts[0].fits[0]; const q = f.n.slice(0, 6), i = 3; rpFind(q.slice(0, i) + (q[i] === 'x' ? 'z' : 'x') + q.slice(i + 1)); })()`); await tick(100); }],
  ['rare pull: no such card', async w => { w.rpFind('qqzzqq'); await tick(100); }],
  ['rare pull: a fit', async w => { w.eval(`(() => { const p = rpG.prompts[0], f = p.fits[p.fits.length - 1]; rpG.hits = [{ k: f.k, n: f.n }]; rpPick(0); })()`); await tick(200); }],
  ['rare pull: not a fit', async w => { w.rpNext(); await tick(100); w.eval(`(() => { const p = rpG.prompts[1], t = RP_CATS[p.cat][1]; const x = rpData.list.find(y => { const c = rpData.kind.get(y.k); return c && !t(c); }); rpG.hits = [x]; rpPick(0); })()`); await tick(200); }],
  ['rare pull: passed', async w => { w.rpNext(); await tick(100); w.rpPick(null); await tick(200); }],
  ['rare pull: score', async w => { for (let i = 3; i < 7; i++) { w.rpNext(); w.rpPick(null, i === 6); } w.rpEnd(); await tick(200); }],
  ['rare pull: replay rules', async w => { await w.rpOpen(); await tick(300); }],
  ['home: rare pull played', async w => {
    shut(w); w.rpQuit();
    w.eval(`(() => { const R = rpStore().results; R[dailyKey(Date.now() - 86400000)] = { score: 300, p: [10, 20, 30, 40, 50, 60, 90], ts: 1 }; })()`);
    w.renderHome(); await tick(100);
  }],
  ['deck builder', async w => { shut(w); w.showScreen('home'); await w.openBuilder(); await tick(800); }],
  ['builder: meta deck', async w => { w.bldStartMeta(); await tick(400); }],
  ['builder: a list', async w => { w.eval('bldSheetActs[0]()'); await tick(400); shut(w); await tick(600); }],
  ['prerelease', async w => { shut(w); w.showScreen('home'); try { await w.openPre47(); } catch (_) {} await tick(400); }],
  // Home with puzzles played on earlier days and a deck with cards missing art.
  ['home: puzzle and missing art', async w => {
    shut(w); w.showScreen('home');
    w.eval(`(() => { const R = puzzleStore().results, day = 86400000;
      R[dailyKey(Date.now() - day)] = { won: true, moves: 3, num: 3, ts: Date.now() - day };
      R[dailyKey(Date.now() - 2 * day)] = { won: false, moves: 5, num: 2, ts: Date.now() - 2 * day };
      R[dailyKey(Date.now() - 6 * day)] = { won: true, moves: 2, num: 1, ts: Date.now() - 6 * day }; })()`);
    const deck = w.eval('state.decks[0]');
    w._i18nArt = deck.cards.map(c => c.imageUrl);
    deck.cards.slice(0, 22).forEach(c => { c.imageUrl = ''; });
    w.renderHome(); await tick(100);
  }],
  ['home: 1 missing art', async w => {
    const deck = w.eval('state.decks[0]');
    deck.cards.forEach((c, i) => { c.imageUrl = i === 0 ? '' : w._i18nArt[i]; });
    w.eval(`(() => { const R = puzzleStore().results; for (const k in R) delete R[k]; R[dailyKey(Date.now() - 4 * 86400000)] = { won: true, moves: 3, num: 1, ts: 1 }; })()`);
    w.renderHome(); await tick(100);
    deck.cards.forEach((c, i) => { c.imageUrl = w._i18nArt[i]; });
  }],
  ['home: puzzle won today', async w => {
    w.eval(`(() => { const R = puzzleStore().results; R[dailyKey()] = { won: true, moves: 2, num: 2, ts: Date.now() }; R[dailyKey(Date.now() - 86400000)] = { won: true, moves: 4, num: 1, ts: 1 }; })()`);
    w.renderHome(); await tick(100);
  }],
  ['home: puzzle lost today', async w => {
    w.eval(`(() => { const R = puzzleStore().results; R[dailyKey()] = { won: false, moves: 5, num: 2, ts: Date.now() }; })()`);
    w.renderHome(); await tick(100);
  }],
  // 3.4.20: Guess the Grade, from the shared link's sheet through a won and a lost game.
  ['guess the grade: shared link', async w => { shut(w); w.history.replaceState(null, '', '/#guess'); w.handleGtgHash(); await tick(100); }],
  // The card data saved for this check does not cover every list, so today's answer is set here; tests/gtg-check.mjs checks the real one.
  ['guess the grade', async w => { shut(w); w.eval('state.gtg = { results: { [dailyKey()]: { ans: 8.4, g: [], ts: 1 } } }'); await w.openGtg(); await tick(300); }],
  ['guess the grade: cold and warm', async w => {
    w.eval(`(() => { const r = gtgStore().results[dailyKey()], a = r.ans, f = v => Math.round(v * 10) / 10;
      gtgSet(a >= 9 ? f(a - 1) : f(a + 1)); gtgGuess(); gtgSet(a >= 9 ? f(a - 0.3) : f(a + 0.3)); gtgGuess(); })()`);
    await tick(100);
  }],
  ['guess the grade: hot', async w => { w.eval(`(() => { const a = gtgStore().results[dailyKey()].ans; gtgSet(Math.round(a * 10 + (a >= 9 ? -1 : 1)) / 10); gtgGuess(); })()`); await tick(100); }],
  ['home: guess the grade 3 guesses', async w => { shut(w); w.showScreen('home'); w.renderHome(); await tick(100); }],
  ['guess the grade: won', async w => {
    w.eval(`(() => { const R = gtgStore().results; R[dailyKey(Date.now() - 86400000)] = { ans: 8.1, g: [8.1], done: true, won: true, ts: 1 }; })()`);
    await w.openGtg(); await tick(200);
    w.eval(`(() => { gtgSet(gtgStore().results[dailyKey()].ans); gtgGuess(); })()`); await tick(100);
  }],
  ['guess the grade: share text', async w => {
    // The English line, so the walker's own translation of it is what is checked (gtgShareText runs the same patterns through rdI18n.t).
    w.openSheet('<div class="modal-hint">' + w.esc(w.eval('(() => { const t = rdI18n.t; rdI18n.t = s => s; try { return gtgShareText(gtgStore().results[dailyKey()], dailyKey()); } finally { rdI18n.t = t; } })()').split('\n')[0]) + '</div>'); await tick(100);
  }],
  ['guess the grade: share picture', async w => { await w.shareGtg(); await tick(200); }],
  ['home: guess the grade won', async w => { shut(w); w.showScreen('home'); w.renderHome(); await tick(100); }],
  ['guess the grade: lost', async w => {
    w.eval(`(() => { const R = gtgStore().results; delete R[dailyKey(Date.now() - 86400000)]; R[dailyKey()] = { ans: 7.0, g: [], ts: 1 }; })()`);
    await w.openGtg(); await tick(200);
    w.eval(`(() => { for (const v of [9.0, 8.0, 7.5, 6.8]) { gtgSet(v); gtgGuess(); } })()`); await tick(100);
  }],
  ['guess the grade: lost share text', async w => {
    // The English line, so the walker's own translation of it is what is checked (gtgShareText runs the same patterns through rdI18n.t).
    w.openSheet('<div class="modal-hint">' + w.esc(w.eval('(() => { const t = rdI18n.t; rdI18n.t = s => s; try { return gtgShareText(gtgStore().results[dailyKey()], dailyKey()); } finally { rdI18n.t = t; } })()').split('\n')[0]) + '</div>'); await tick(100);
  }],
  ['home: guess the grade lost', async w => { shut(w); w.showScreen('home'); w.renderHome(); await tick(100); w.eval('delete state.gtg'); }],
  // 3.8.4: Strategy Scout, worked out from this folder's top-lists.json and meta-stats.json.
  ['guess the deck', async w => { shut(w); w.eval('delete state.gtd'); await w.openGtd(); await tick(300); }],
  ['guess the deck: a skip, a wrong guess and a search', async w => {
    w.eval(`(() => { const r = gtdStore().results[dailyKey()]; gtdGo(''); const o = r.p.opts.find(x => x.id !== r.p.id); gtdChoose(o.id); gtdGo(o.id); gtdFindSet('zzzz'); })()`); await tick(100);
  }],
  ['guess the deck: won', async w => {
    w.eval(`(() => { const r = gtdStore().results[dailyKey()]; gtdFindSet(''); gtdChoose(r.p.id); gtdGo(r.p.id); })()`); await tick(100);
  }],
  ['guess the deck: share line won', async w => {
    w.openSheet('<div class="modal-hint">' + w.esc(w.eval('(() => { const t = rdI18n.t; rdI18n.t = s => s; try { return gtdShareText(gtdStore().results[dailyKey()], dailyKey()); } finally { rdI18n.t = t; } })()').split('\n')[0]) + '</div>'); await tick(100);
  }],
  ['guess the deck: lost', async w => {
    shut(w); w.eval('delete state.gtd'); await w.openGtd(); await tick(200);
    w.eval(`(() => { const r = gtdStore().results[dailyKey()]; r.p.opts.filter(x => x.id !== r.p.id).slice(0, 5).forEach(o => gtdGo(o.id)); })()`); await tick(100);
  }],
  ['guess the deck: share line lost', async w => {
    w.openSheet('<div class="modal-hint">' + w.esc(w.eval('(() => { const t = rdI18n.t; rdI18n.t = s => s; try { return gtdShareText(gtdStore().results[dailyKey()], dailyKey()); } finally { rdI18n.t = t; } })()').split('\n')[0]) + '</div>'); await tick(100);
  }],
  ['home: guess the deck lost', async w => { shut(w); w.showScreen('home'); w.renderHome(); await tick(100); w.eval('delete state.gtd'); }],
  // 3.4.21: the Daily games heading, with none, some and all of today's games played.
  ['home: daily games none played', async w => {
    shut(w); w.eval('(() => { const k = dailyKey(); [state.daily, state.puzzle, state.gtg].forEach(st => { if (st && st.results) delete st.results[k]; }); delete rpStore().results[k]; dailyStore().results[dailyKey(Date.now() - 864e5)] = { score: 6, time: 75, ts: 1 }; dailyStore().results[dailyKey(Date.now() - 2 * 864e5)] = { score: 4, time: 90, ts: 1 }; })()');
    w.showScreen('home'); w.renderHome(); await tick(100);
  }],
  ['home: daily games 2 played', async w => {
    shut(w); w.eval('(() => { const k = dailyKey(); dailyStore().results[k] = { score: 5, time: 42, ts: Date.now() }; rpStore().results[k] = { score: 320, p: [40, 60], ts: Date.now() }; })()');
    w.showScreen('home'); w.renderHome(); await tick(100);
  }],
  ['home: daily games all played', async w => {
    shut(w); w.eval('(() => { const k = dailyKey(); puzzleStore().results[k] = { won: true, moves: 3, num: 1, ts: Date.now() }; gtgStore().results[k] = { ans: 8.1, g: [8.1], done: true, won: true, ts: 1 }; gtdStore().results[k] = { g: ["x"], done: true, won: true, ts: 1 }; })()');
    w.showScreen('home'); w.renderHome(); await tick(100);
    w.eval('(() => { const k = dailyKey(); [k, dailyKey(Date.now() - 864e5), dailyKey(Date.now() - 2 * 864e5)].forEach(d => delete dailyStore().results[d]); delete rpStore().results[k]; delete puzzleStore().results[k]; delete state.gtg; delete state.gtd; })()');
  }],
  ['home: daily games 1 day streak', async w => {
    shut(w); w.eval('(() => { const k = dailyKey(); delete state.gtg; [state.daily, state.puzzle, rpStore()].forEach(st => { if (st && st.results) for (const d in st.results) delete st.results[d]; }); rpStore().results[k] = { score: 210, p: [30], ts: Date.now() }; })()');
    w.showScreen('home'); w.renderHome(); await tick(100);
    w.eval('delete rpStore().results[dailyKey()]');
  }],
  // Muse s6 M1: the messy list, imported on its own, then its Grade and Cards tabs.
  ['import a messy list', async w => {
    shut(w); w.showScreen('home'); w._i18nIds = w.eval('state.decks.map(d => String(d.id))');
    w.openImportModal();
    w.document.getElementById('import-name').value = LIST2.deckName;
    const t = w.document.getElementById('import-list'); t.value = listText(LIST2); t.dispatchEvent(new w.Event('input'));
    w.setImportFormat('standard');
    await w.importDeck(); await tick(1500); shut(w);
    w._i18nMessy = w.eval('state.decks.map(d => String(d.id))').find(id => !w._i18nIds.includes(id));
    w.showScreen('home'); w.renderHome();
  }],
  ['messy deck: grade tab', async w => { shut(w); await w.openReview(w._i18nMessy); await tick(800); w.showReviewTab('grade'); await tick(1500); }],
  ['messy deck: cards tab', async w => { w.showReviewTab('cards'); await tick(300); }],
  ["what's new card", async w => { shut(w); w.localStorage.setItem('rd_seen_version', 'v2.0.0'); w.showScreen('home'); w.renderHome(); await tick(100); }],
  ['tour', async w => { shut(w); w.showScreen('home'); w.startTour(true); await tick(300); }],
];

const report = {};
for (const lang of LANGS) {
  console.log(`\n== ${lang} ==`);
  const { w, d, errors } = await load(lang);
  ok(d.documentElement.lang === HTML_LANG[lang], `html lang is ${d.documentElement.lang}`);
  ok(!!w.rdI18n.dict[lang], `${lang} is loaded and offered in Settings`);
  // Dictionary keys must not be card data.
  const dict = w.rdI18n.dict[lang] || {};
  const coll = Object.keys(dict).filter(k => names.has(norm(k)));
  const sc = Object.keys(w.rdI18n.scoped).filter(k => names.has(norm(k)));
  console.log(`     scoped words that are also card data (translated only in their own buttons): ${sc.join(', ') || 'none'}`);
  ok(!coll.length, `${Object.keys(dict).length} strings, ${w.rdI18n.pat[lang].length} patterns, no key is a card, attack, set or deck name${coll.length ? ': ' + coll.join(', ') : ''}`);
  const bad = [], english = [], engNums = [];
  let numsSeen = 0;
  // An English-form number left on screen: 51.8 (a decimal point), 5,885 (comma thousands), or 52%
  // with no space where the language puts one. Versions (v3.3, License 1.1) are not numbers.
  const VER = w.eval('I18N_NUM_VER'), group4 = /\D/.test(new Intl.NumberFormat(HTML_LANG[lang]).format(3023)), pctSpace = /\s/.test(new Intl.NumberFormat(HTML_LANG[lang], { style: 'percent' }).format(0.5));
  const engForm = v => {
    for (const m of v.matchAll(/(?<![\w.,$])(\d+\.\d{1,2}|\d{1,3}(?:,\d{3})+)(?![\w]|[.,:]\d)/g)) if (!VER.test(v.slice(Math.max(0, m.index - 9), m.index))) return true;
    if (pctSpace && /\d%/.test(v)) return true;
    // 3.3.3: a count of 1000 or more with no grouping (3023 wins). Years (1990 to 2099) stay.
    for (const m of v.matchAll(group4 ? /(?<![\w.,:\/#$\u00a0\u202f-]|\d[\u00a0\u202f])\d{4,}(?![\w.,:\/]?\d|[\u00a0\u202f]\d)/g : /(?<![\w.,:\/#$\u00a0\u202f-]|\d[\u00a0\u202f])\d{5,}(?![\w.,:\/]?\d|[\u00a0\u202f]\d)/g)) if (!w.i18nIsYear(m[0], v.slice(0, m.index), v.slice(m.index + m[0].length), lang) && !VER.test(v.slice(Math.max(0, m.index - 9), m.index)) && !/(?:build |n°|nº|Nr\. |n\. )$/i.test(v.slice(Math.max(0, m.index - 7), m.index))) return true;
    return false;
  };
  let totalLeft = 0, totalKept = 0;
  let openWord = '';
  for (const [name, fn] of SCREENS) {
    const before = errors.length;
    try { await fn(w); } catch (e) { errors.push(name + ': ' + (e && e.stack || e)); }
    await tick(60);
    const { left, badCards } = scan(w, roots(d));
    bad.push(...badCards.map(b => name + ': ' + b));
    // 3.3.2: every number in the language's own form (51,8 % in French), none left as 51.8%.
    for (const r of roots(d)) {
      if (!r) continue;
      const tn = d.createTreeWalker(r, 4);
      while (tn.nextNode()) {
        const n = tn.currentNode, v = n.nodeValue, pe = n.parentElement;
        if (!/\d/.test(v) || !pe || pe.closest(w.rdI18n.skip) || names.has(norm(v))) continue;
        if (engForm(v)) engNums.push(name + ': ' + v.replace(/\s+/g, ' ').trim().slice(0, 90));
        else if (/\d,\d|\d\.\d{3}\b|\d[\u00a0\u202f]\d/.test(v)) numsSeen++;
      }
    }
    const ui = [...left].filter(([, v]) => !v.keep);
    english.push(...ui.map(([k]) => name + ': ' + k));
    totalLeft += ui.length; totalKept += left.size - ui.length;
    (report[name] = report[name] || {})[lang] = ui.length + (left.size > ui.length ? ' (+' + (left.size - ui.length) + ' card data)' : '');
    if (SHOW && name.startsWith(SHOW)) {
      const out = [];
      for (const r of roots(d)) { if (!r) continue; const tw = d.createTreeWalker(r, 4); while (tw.nextNode()) { const t = tw.currentNode.nodeValue.replace(/\s+/g, ' ').trim(); if (t && !tw.currentNode.parentElement.closest('style,script')) out.push(t); } }
      console.log(`-- ${name} (${lang}):\n` + out.join(' | '));
    }
    if (DUMP) {
      console.log(`-- ${name}: ${ui.length} still English, ${left.size - ui.length} card data`);
      for (const [s, c] of left) console.log(`   ${c.keep ? 'kept ' : 'LEFT '}[${c.tag}] ${s}${c.keep ? '   (' + c.keep + ')' : ''}`);
    }
    if (name === 'odds tab: ask the odds') {
      const o = d.querySelector('.ol-turn .mode-opt[data-t="0"]');
      openWord = o ? o.textContent.trim() : '(missing)';
    }
    if (errors.length > before) console.log('   errors on ' + name + ': ' + errors.slice(before).join(' | ').slice(0, 600));
  }
  ok(openWord === OPEN_WORD[lang], `Ask the odds: Open (the opening hand) reads ${openWord}, not the verb`);
  ok(!english.length, `no English app text left on any of ${SCREENS.length} screens (${totalKept} card data strings kept)` + (english.length ? ':\n       ' + english.slice(0, 40).join('\n       ') + (english.length > 40 ? `\n       and ${english.length - 40} more` : '') : ''));
  // 3.3.3: a count is grouped by what it is, not its size: 2045 games is a count, April 2027 a year.
  {
    const want = new Intl.NumberFormat(HTML_LANG[lang]).format(2045), y = w.i18nNums;
    const mon = (w.eval('I18N_MON')[lang] || (w.i18nMore(lang) || {}).mon)[3];   // April in the language
    const cases = [[y('2045 x', lang), want + ' x'], [y('51.4% / 2045 x', lang).endsWith(want + ' x'), true], [y(mon + ' 2027', lang), mon + ' 2027'],
      [y('16 Nov 2026', lang), '16 Nov 2026'], [y('Nov 16, 2026', lang), 'Nov 16, 2026'], [y('11/12/2026', lang), '11/12/2026'], [y('E 2024, F 2025', lang), 'E 2024, F 2025'], [y('build 1210', lang), 'build 1210']];
    const badCase = cases.filter(([a, b]) => a !== b);
    ok(!badCase.length, `2045 games reads ${y('2045', lang)} games, years stay years` + (badCase.length ? ': ' + badCase.map(c => JSON.stringify(c)).join(' ') : ''));
  }
  // 3.3.3 (Muse 3.3.2 retest): the Upgrades block and the Top fixes line, whose swaps the screens here may not reach
  // (no network for the cards to try). Each piece is translated, with card and deck names kept.
  {
    const UPS = ['These raise Synergy or Power. The grade itself stays the same, because Synergy lowers the grade only when a list fits loosely. Each number comes from grading the list with that swap made.',
      'Each number comes from grading the list with that swap made.', 'Synergy 8.4 to 8.9.', 'Power 8.8 to 9.0.', 'Synergy 8.4 to 8.9, Power 8.8 to 9.0.',
      '100% of Dragapult Dudunsparce top lists run Dunsparce.', '74% of top lists run Night Stretcher.', 'Right now nothing in the list finds Pokemon.', 'Right now only 3 cards draw.',
      'grade 8.5 to 8.6', 'Synergy 8.4 to 8.9', 'Power 8.8 to 9.0', 'Best 3 swaps together', "Switch for Night Stretcher, Team Rocket's Watchtower for Dunsparce.",
      'Suggest cards I own first', 'Cheapest first', 'Top fix', 'Top two fixes', 'Upgrades',
      // 3.3.3: Gengar's second life, in its finding and in Why Power is.
      'That second life comes together in about 90% of games, since Gengar has to reach play or your discard pile first and is in your prizes in about 1 game in 10.',
      'Power counts it as 90% of a second copy.', 'Gengar coming back with Netherworld Gate, in about 90% of games, adds 0.8 to Damage.',
      'Gengar coming back with Netherworld Gate, in about 90% of games, adds less than 0.1 to Damage, since other attackers in the list already cover a Knock Out.'];
    if (process.env.I18N_SHOW_UP) UPS.slice(-4).forEach(x => console.log('     ' + w.rdI18n.t(x)));
    const words = x => x.replace(/[^A-Za-z]+/g, ' ').trim();
    const keep = ['Dragapult Dudunsparce', 'Dunsparce', 'Night Stretcher', "Team Rocket's Watchtower", 'Switch', 'Gengar', 'Netherworld Gate'];
    const left = UPS.filter(x => { const r = w.rdI18n.t(x); return words(r) === words(x) || !keep.filter(k => x.includes(k)).every(k => r.includes(k)); });
    ok(!left.length, `Upgrades and Top fixes read in ${lang} (${UPS.length} pieces)` + (left.length ? ':\n       ' + left.join('\n       ') : ''));
  }
  ok(!engNums.length && numsSeen > 0, `every number in ${lang} form (${numsSeen} shown)` + (engNums.length ? ':\n       ' + [...new Set(engNums)].slice(0, 30).join('\n       ') : ''));
  ok(!bad.length, 'no card or deck name changed' + (bad.length ? ': ' + [...new Set(bad)].slice(0, 20).join('; ') : ''));
  // Back to English: nothing translated stays.
  w.showScreen('home'); w.renderHome(); w.openSettings();
  w.i18nPick('en');
  await tick(60);
  let stuck = 0;
  const tw = d.createTreeWalker(d.body, 4);
  while (tw.nextNode()) if (w.rdI18n.orig(tw.currentNode) !== tw.currentNode.nodeValue) stuck++;
  ok(stuck === 0 && d.documentElement.lang === 'en', `switching back to English restores every string (${stuck} left)`);
  w.i18nPick(lang); await tick(60);
  ok(w.localStorage.getItem('rd_lang') === lang && w.rdI18n.lang === lang, 'choice saved as rd_lang=' + lang);
  ok(!errors.length, 'no JS errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ').slice(0, 1500) : ''));
  console.log(`     ${totalLeft} English strings still showing over ${SCREENS.length} screens (repeats counted per screen)`);
  w.close();
}
// English still loads without errors, and the browser language picks the default.
{
  const { w, errors } = await load('');
  ok(w.rdI18n.lang === 'en' && !w.localStorage.getItem('rd_lang'), 'default is English with no choice saved');
  ok(!errors.length, 'no JS errors in English' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  w.close();
}
if (!DUMP) {
  console.log('\nEnglish app text left per screen (' + LANGS.join(' / ') + '), card data kept in brackets:');
  for (const k in report) console.log('  ' + k.padEnd(30) + LANGS.map(l => String(report[k][l] ?? '-')).join(' / '));
}
console.log(fails ? `\ni18n check failed: ${fails} problem(s).` : '\ni18n check passed.');
process.exit(fails ? 1 : 0);

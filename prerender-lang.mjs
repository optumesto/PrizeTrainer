// 3.7.11: the language home pages (/es/, /pt/, /fr/, /de/, /it/) carry their own text in the HTML.
// Before this, each copy held the English text of index.html and js/i18n.js translated it in the
// browser, so a crawler that reads the HTML without running scripts (or before they run) saw five
// English pages that said they were Spanish, Portuguese, French, German and Italian.
//
// This translates, at build time and with the same dictionaries js/i18n.js uses, the text a visitor
// sees first: the home screen (#screen-home) and the <noscript> note. Anything the dictionaries do
// not know stays English and js/i18n.js translates it in the browser as before. Skipped like in the
// browser: card names, I18N_SKIP elements, words that change with where they stand (I18N_SCOPED).
//
// Each page also gets <script type="application/json" id="i18n-pre"> with the English of every text
// it translated, so js/i18n.js knows the English behind it (switching to English, rdI18n.orig).
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

/** Load js/i18n.js and the downloaded language files in a small sandbox; return a translator. */
export function loadI18n(root) {
  const el = { closest: () => null, matches: () => false, appendChild() {}, setAttribute() {}, hasAttribute: () => false, querySelectorAll: () => [], insertAdjacentHTML() {} };
  const document = {
    body: el, head: el, documentElement: { lang: 'en', hasAttribute: () => false, classList: { add() {} } },
    createTreeWalker: () => ({ nextNode: () => false }), querySelectorAll: () => [], getElementById: () => null,
    querySelector: () => null, createElement: () => ({ ...el }), addEventListener() {},
  };
  const store = {};
  const ctx = { document, console, navigator: { language: 'en' }, location: { search: '', pathname: '/', hostname: 'localhost' },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, URLSearchParams, URL, setTimeout, clearTimeout };
  ctx.window = ctx;
  vm.createContext(ctx);
  const tail = '\n;globalThis.__r = rdI18n; globalThis.__s = I18N_SCOPED; globalThis.__k = I18N_SKIP;';
  vm.runInContext(readFileSync(root + '/js/i18n.js', 'utf8') + tail, ctx, { filename: 'js/i18n.js' });
  for (const l of ['fr', 'de', 'it']) vm.runInContext(readFileSync(root + `/js/i18n-${l}.js`, 'utf8'), ctx, { filename: `js/i18n-${l}.js` });
  const r = ctx.__r;
  const cards = JSON.parse(readFileSync(root + '/cards.json', 'utf8'));
  r.addCardNames((cards.cards || []).map(c => c && c.n));
  return {
    norm: r.norm, scoped: ctx.__s, skip: String(ctx.__k).split(','),
    use(l) { if (l !== 'es' && l !== 'pt') r.add(l); r.set(l, false); if (r.lang !== l) throw new Error('i18n: could not switch to ' + l); },
    t: s => r.t(s),
  };
}

// The <noscript> note is never seen by js/i18n.js, so its words are not in the dictionaries.
// Link names reuse the app's own names (alias), the sentence has its own translation here.
const NOSCRIPT = {
  'is a free Pokémon TCG deck grader. The app needs JavaScript to rate a deck. Turn it on, or read the guides:': {
    es: 'es un calificador gratuito de barajas de Pokémon TCG. La app necesita JavaScript para calificar una baraja. Actívalo o lee las guías:',
    pt: 'é um avaliador gratuito de decks de Pokémon TCG. O app precisa de JavaScript para avaliar um deck. Ative-o ou leia os guias:',
    fr: "est un outil gratuit pour noter les decks du JCC Pokémon. L'application a besoin de JavaScript pour noter un deck. Activez-le ou lisez les guides :",
    de: 'bewertet kostenlos Decks für das Pokémon TCG. Die App braucht JavaScript, um ein Deck zu bewerten. Schalte es ein oder lies die Guides:',
    it: "è un valutatore gratuito di mazzi del GCC Pokémon. L'app ha bisogno di JavaScript per valutare un mazzo. Attivalo o leggi le guide:",
  },
};
const NOSCRIPT_ALIAS = { 'Opening Hand Odds': 'Opening Odds', 'How to Goldfish a Deck': 'Goldfish Guide', 'Rotation Check': 'Rotation Checker', 'Rules and Rulings': 'Rules' };

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'template', 'textarea']);
const TOKEN = /<!--[\s\S]*?-->|<\/?([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;
const ATTR = /([^\s=/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (a, e) => {
  const k = e.toLowerCase();
  if (k[0] === '#') return String.fromCodePoint(k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10));
  return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[k];
});
const encode = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ /g, '&nbsp;');

function attrs(s) {
  const o = {};
  for (const m of s.matchAll(ATTR)) o[m[1].toLowerCase()] = m[2] == null ? '' : m[2].replace(/^["']|["']$/g, '');
  return o;
}
/** The I18N_SKIP selectors are all simple: tag, #id, .class, [attr] or [attr="value"]. */
function matcher(sel) {
  sel = sel.trim();
  let m;
  if ((m = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(sel))) return e => m[1] in e.a && (m[2] == null || e.a[m[1]] === m[2]);
  if ((m = /^#([\w-]+)$/.exec(sel))) return e => e.a.id === m[1];
  if ((m = /^\.([\w-]+)$/.exec(sel))) return e => (' ' + (e.a.class || '') + ' ').includes(' ' + m[1] + ' ');
  if ((m = /^([a-z][\w-]*)$/.exec(sel))) return e => e.tag === m[1];
  throw new Error('prerender-lang: unsupported I18N_SKIP selector ' + sel);
}

/** Translate the home screen and <noscript> text of a page made from index.html. */
export function prerender(html, lang, tr) {
  tr.use(lang);
  const skip = tr.skip.map(matcher);
  const scopedKeys = new Set(Object.keys(tr.scoped).map(tr.norm));
  const b0 = html.indexOf('<body>');
  if (b0 < 0) throw new Error('prerender-lang: no <body>');
  const head = html.slice(0, b0), body = html.slice(b0);
  const stack = [], out = [], pre = {};
  let raw = null, homeDone = false, nText = 0;
  for (const m of body.matchAll(TOKEN)) {
    const tok = m[0];
    if (raw) {                                        // inside <script>, <style>, <template>, <textarea>
      if (m[1] && tok[1] === '/' && m[1].toLowerCase() === raw) { raw = null; stack.pop(); }
      out.push(tok); continue;
    }
    if (tok.startsWith('<!--')) { out.push(tok); continue; }
    if (m[1]) {
      const tag = m[1].toLowerCase();
      if (tok[1] === '/') {
        const i = stack.map(e => e.tag).lastIndexOf(tag);
        if (i >= 0) {
          if (stack.slice(i).some(e => e.a.id === 'screen-home')) homeDone = true;
          stack.length = i;
        }
      } else if (!VOID.has(tag) && !/\/>$/.test(tok)) {
        stack.push({ tag, a: attrs(m[2] || '') });
        if (RAW.has(tag)) raw = tag;
      }
      out.push(tok); continue;
    }
    // Text.
    const inHome = stack.some(e => e.a.id === 'screen-home'), inNs = stack.some(e => e.tag === 'noscript');
    if (!(inHome || inNs) || !tok.trim() || tok === '<' || stack.some(e => skip.some(f => f(e)))) { out.push(tok); continue; }
    const en = decode(tok), key = tr.norm(en);
    if (scopedKeys.has(key)) { out.push(tok); continue; }
    let t;
    if (inNs && !inHome && (NOSCRIPT[key] || NOSCRIPT_ALIAS[key])) {
      const [lead, trail] = [en.match(/^\s*/)[0], en.match(/\s*$/)[0]];
      t = lead + (NOSCRIPT[key] ? NOSCRIPT[key][lang] : tr.norm(tr.t(NOSCRIPT_ALIAS[key]))) + trail;
    } else t = tr.t(en);
    if (t === en || typeof t !== 'string') { out.push(tok); continue; }
    out.push(encode(t));
    if (inNs) { nText++; continue; }               // never a text node in the browser, so no English to keep
    pre[tr.norm(t)] = key;
    nText++;
  }
  if (!homeDone) throw new Error('prerender-lang: #screen-home did not close');
  if (!nText) throw new Error('prerender-lang: nothing translated for ' + lang);
  const json = JSON.stringify({ lang, en: pre }).replace(/</g, '\\u003c');
  let b = out.join('');
  b = b.replace(/<script src="\/js\/i18n\.js/, `<script type="application/json" id="i18n-pre">${json}</script>\n$&`);
  if (!b.includes('id="i18n-pre"')) throw new Error('prerender-lang: no i18n.js script tag');
  return { html: head + b, count: nText };
}

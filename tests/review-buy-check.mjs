// After Event Review and Buy List check (3.7.4): loads the app in jsdom with a starter deck.
//   After Event Review (js/v96-event-review.js): the review chips show only for a loss or a tie (best
//     of three too), save on the Tournament Log entry, leave old entries working, drop on a win, show on
//     the log's rows, add up in Your Results (counts only under 3 reviewed, pointers from 3), go into the
//     CSV export and the backup, and never move the grade.
//   Buy List (js/v96-buy-list.js): the cards not marked as owned, priced from the stubbed TCGdex prices
//     to the cent, "No price" never as $0, nothing priced with prices off, the plain text copy, and the
//     deck builder's menu.
//
//   node tests/review-buy-check.mjs
//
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
const { JSDOM, VirtualConsole } = require('jsdom');

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const stale = staleStamps();
if (stale.length) { console.error('Stamps out of date (node app-file.mjs --stamp): ' + stale.join(', ')); process.exit(1); }

const cache = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HERE, 'grade-cards.json.gz'))).toString('utf8'));
// Made-up TCGdex pricing (as in owned-check.mjs): one id in four has no TCGplayer price.
const hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
function fakePricing(id) {
  const h = hash(id);
  if (h % 4 === 0) return { id };
  return { id, pricing: { tcgplayer: { updated: '2026-11-10T20:00:00.000Z', unit: 'USD', normal: { marketPrice: 0.25 + (h % 400) / 100 } } } };
}
const expectPrice = id => { const p = fakePricing(id).pricing; return p ? p.tcgplayer.normal.marketPrice : null; };

async function fakeFetch(input, init) {
  const url = new URL(typeof input === 'string' ? input : (input && input.url) || String(input), 'https://rdydeck.com/');
  if (url.hostname === 'rdydeck.com') {
    const f = path.join(ROOT, url.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response('', { status: 404 });
  }
  if (url.hostname === 'api.tcgdex.net' && /^\/v2\/en\/cards\/[^/?]+$/.test(url.pathname) && !url.search && /op30Fetch/.test(new Error().stack || '')) {
    await sleep(2);
    return new Response(JSON.stringify(fakePricing(decodeURIComponent(url.pathname.split('/').pop()))), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  const hit = cache[((init && init.method) || 'GET').toUpperCase() + ' ' + url.href];
  if (hit) return new Response(hit.b, { status: hit.s, headers: { 'content-type': hit.t } });
  return new Response('', { status: /api\.(pokemontcg\.io|tcgdex\.net)/.test(url.href) ? 503 : 404 });
}

const FIXED_NOW = Date.parse('2026-11-11T12:00:00Z');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
let clip = null, blob = null;
const dom = new JSDOM(readAppHtml(), {
  url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    const RealDate = w.Date;
    let tick = 0;   // each new Date() a little later, so log entries get their own ids and times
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
    Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async t => { clip = t; } }, configurable: true });
    const RealBlob = w.Blob;
    w.Blob = class extends RealBlob { constructor(parts, o) { super(parts, o); this._t = (parts || []).join(''); } };
    w.URL.createObjectURL = b => { blob = b; return 'blob:test'; };
    w.URL.revokeObjectURL = () => {};
    try { delete w.indexedDB; } catch (_) {}
    w.requestIdleCallback = fn => setTimeout(fn, 0);
    w.addEventListener('error', e => errors.push('error: ' + (e.message || e.error)));
    w.addEventListener('unhandledrejection', e => errors.push('unhandled rejection: ' + (e.reason && e.reason.message || e.reason)));
  },
});
const w = dom.window, d = w.document;
await sleep(3500);
ok(w.eval('typeof er96Summary') === 'function' && w.eval('typeof bl96Open') === 'function', 'both feature files loaded');

const starter = w.eval('STARTER_DECKS[0].id');
await w.loadStarterDeck(starter);
const deck = w.eval('state.decks[state.decks.length - 1]');
ok(!!deck && deck.cards.reduce((a, c) => a + c.count, 0) === 60, 'starter deck loaded: ' + (deck && deck.name));
deck.id = 'rb-deck';
w.openReview(deck.id);
const G0 = w.gradeDeck(deck).overall;

// ── After Event Review: the form ──
const box = () => d.getElementById('er96-box');
const shown = () => !!box() && box().style.display !== 'none';
w.openTlogForm();
ok(!!box(), 'Log a Match has the review box');
ok(!shown(), 'hidden for a win (the default result)');
w.tlSet('result', 'L');
ok(shown(), 'shown for a loss');
w.tlSet('result', 'T');
ok(shown(), 'shown for a tie');
w.tlSet('result', 'W');
ok(!shown(), 'hidden again for a win');
w.tlSet('result', 'L');
const chips = [...d.querySelectorAll('#er96-box .er96-chip')].map(b => b.textContent);
ok(chips.join('|') === 'Brick Hand|Key Card Prized|Bad Matchup|Misplay|Opponent Drew Well|Other', 'six chips: ' + chips.join(', '));
d.querySelector('#er96-box [data-why="brick"]').click();
d.querySelector('#er96-box [data-why="misplay"]').click();
d.querySelector('#er96-box [data-why="other"]').click();
d.querySelector('#er96-box [data-why="other"]').click();
ok(d.querySelector('#er96-box [data-why="brick"]').getAttribute('aria-pressed') === 'true' && d.querySelector('#er96-box [data-why="other"]').getAttribute('aria-pressed') === 'false', 'chips toggle on and off');
d.getElementById('tl-opp').value = 'Gardevoir ex';
d.getElementById('er96-note').value = '  Dead drew   twice ';
await w.saveTlog('');
const log = () => w.eval('state.tlog');
let e1 = log()[log().length - 1];
ok(e1 && e1.result === 'L' && JSON.stringify(e1.why) === '["brick","misplay"]' && e1.whyNote === 'Dead drew twice', 'saved on the log entry: ' + JSON.stringify({ why: e1 && e1.why, whyNote: e1 && e1.whyNote }));
ok(/"why":\["brick","misplay"\]/.test(w.localStorage.getItem(w.eval('STORAGE_KEY')) || ''), 'saved on the device with the log');

// A loss with no review, and an old entry saved before 3.7.4.
w.openTlogForm(); w.tlSet('result', 'L'); d.getElementById('tl-opp').value = 'Dragapult ex';
await w.saveTlog('');
const e2 = log()[log().length - 1];
ok(e2 && e2.result === 'L' && !('why' in e2) && !('whyNote' in e2), 'a loss saved with no review has no review fields');
w.eval(`state.tlog.push({ id: 'old1', ts: Date.now(), day: '2026-10-01', event: 'Cup', deckId: 'rb-deck', deckName: 'x', deckVer: 1, opp: 'Old Deck', result: 'L', taken: 2, given: 6, notes: '' })`);
w.openTlog('rb-deck');
const rows = [...d.querySelectorAll('#tlog-body .tl-row')];
const rowOf = id => rows.find(r => (r.querySelector('button[onclick^="openTlogForm"]') || { getAttribute: () => '' }).getAttribute('onclick').includes(id));
ok(/Brick Hand/.test(rowOf(e1.id).textContent) && /Misplay/.test(rowOf(e1.id).textContent) && /Dead drew twice/.test(rowOf(e1.id).textContent), 'the log row shows the reasons and note');
ok(/Add a Review/.test(rowOf(e2.id).textContent) && /Add a Review/.test(rowOf('old1').textContent), 'unreviewed losses (new and old) offer Add a Review');

// Editing: the chips come back, and a win drops the review.
w.openTlogForm(e1.id);
ok(shown() && d.querySelector('#er96-box [data-why="brick"]').getAttribute('aria-pressed') === 'true' && d.getElementById('er96-note').value === 'Dead drew twice', 'editing shows the saved review');
w.tlSet('result', 'W');
await w.saveTlog(e1.id);
e1 = log().find(x => x.id === e1.id);
ok(e1.result === 'W' && !('why' in e1) && !('whyNote' in e1), 'saved as a win, the review is dropped');

// Best of three: the result comes from the games.
w.openTlogForm();
w.tl28Set('tl-bo', '3');
ok(!shown(), 'best of three with no games: hidden');
w.tl28Set('tl-g0r', 'L'); w.tl28Set('tl-g1r', 'W');
ok(shown(), 'best of three at 1-1: a tie, shown');
w.tl28Set('tl-g2r', 'W');
ok(!shown(), 'best of three won 2-1: hidden');
w.tl28Set('tl-g2r', 'L');
d.querySelector('#er96-box [data-why="prized"]').click();
d.getElementById('tl-opp').value = 'Charizard ex';
await w.saveTlog('');
const e3 = log()[log().length - 1];
ok(e3.bo === 3 && e3.result === 'L' && JSON.stringify(e3.why) === '["prized"]', 'best of three loss saved with its review');

// ── Your Results: Why You Lost ──
const sec = () => w.mt93Section(w.eval(`state.decks.find(d => d.id === 'rb-deck')`)) || '';
const txt = h => { const t = d.createElement('div'); t.innerHTML = h; return t.textContent.replace(/\s+/g, ' '); };
let s = txt(sec());
ok(/Why You Lost/.test(s) && /1 of 3 losses and ties reviewed\./.test(s), 'Why You Lost: 1 of 3 reviewed');
ok(/Review a few more losses to see a pattern\./.test(s) && !/er96-tip/.test(sec()), 'under 3 reviewed: counts, no pointers');
// Review the two others: brick on the plain loss, brick and drew on the old one.
w.openTlogForm(e2.id); d.querySelector('#er96-box [data-why="brick"]').click(); await w.saveTlog(e2.id);
w.openTlogForm('old1'); d.querySelector('#er96-box [data-why="brick"]').click(); d.querySelector('#er96-box [data-why="drew"]').click(); await w.saveTlog('old1');
s = txt(sec());
ok(/3 of 3 losses and ties reviewed\./.test(s), '3 of 3 reviewed');
const html = sec();
const cnt = k => { const m = new RegExp(`<span class="er96-k">${k}</span><span class="er96-n">(\\d+)</span>`).exec(html); return m ? +m[1] : 0; };
ok(cnt('Brick Hand') === 2 && cnt('Key Card Prized') === 1 && cnt('Opponent Drew Well') === 1 && cnt('Misplay') === 0, 'counts: Brick Hand 2, Key Card Prized 1, Opponent Drew Well 1');
ok(html.indexOf('Brick Hand') < html.indexOf('Key Card Prized'), 'most common reason first');
ok(/Brick Hand on the Odds tab/.test(s) && /the prize odds on the Odds tab/.test(s) && /Nothing to fix there/.test(s) && !/Review a few more/.test(s), 'from 3 reviewed: one pointer per reason');
ok(!/%|win rate/i.test(s.split('Why You Lost')[1]), 'no rates in Why You Lost, counts only');
w.renderGrade();
ok(!!d.querySelector('#grade-body #mt93-sec #er96-sum'), 'shown inside Your Results on the Grade tab');
ok(w.gradeDeck(w.eval(`state.decks.find(d => d.id === 'rb-deck')`)).overall === G0, 'grade unchanged: ' + G0);

// Damaged data from a backup made elsewhere: unknown reasons ignored, the note escaped.
w.eval(`state.tlog.push({ id: 'bad1', ts: Date.now(), day: '2026-10-02', deckId: 'rb-deck', opp: 'X', result: 'T', why: ['<img src=x onerror=alert(1)>', 'misplay'], whyNote: '<b>hi</b>' })`);
w.openTlog('rb-deck');
const bad = [...d.querySelectorAll('#tlog-body .tl-row')].find(r => r.textContent.includes('<b>hi</b>'));
ok(!!bad && !bad.querySelector('img, b') && /Misplay/.test(bad.textContent), 'unknown reasons ignored, note shown as text');

// Export and backup carry the review.
const aClick = w.HTMLAnchorElement.prototype.click;
w.HTMLAnchorElement.prototype.click = function () {};   // jsdom cannot download
w.exportTlog();
w.HTMLAnchorElement.prototype.click = aClick;
const csv = blob ? blob._t : '';
ok(/"Why","Why Note"/.test(csv) && /"Brick Hand; Opponent Drew Well"/.test(csv), 'CSV export has Why and Why Note columns');
const bk = w.bk37Text();
ok(/"why":\["brick","drew"\]/.test(bk), 'the backup carries the review');
ok(!w.bk37Parse(bk).msg, 'and opens again as a good backup');

// ── Buy List ──
w.openReview('rb-deck');
w.showReviewTab('cards');
const bar = () => (d.getElementById('op30-bar') || {}).textContent || '';
for (let i = 0; i < 80 && !/List total/.test(bar()); i++) await sleep(100);
await sleep(200);
const btn = d.getElementById('bl96-btn');
ok(!!btn && btn.textContent === 'Buy List' && d.getElementById('op30-bar').contains(btn), 'Buy List button under the owned and price lines');
btn.click();
const sheet = () => (d.getElementById('bl96') || {}).textContent || '';
ok(/Buy List/.test(d.querySelector('#x-modal-inner .modal-title').textContent), 'the sheet opens');
ok(/No cards are marked as owned yet/.test(sheet()) && /Cards you mark as owned count as every copy you need\./.test(sheet()), 'nothing owned: says it is the whole list, and the owned rule once');
ok((sheet().match(/count as every copy/g) || []).length === 1, 'the owned rule is said once');
ok(d.querySelectorAll('#bl96 .bl96-r').length === deck.cards.length, 'every card of the list is on it');
w.closeSheet();
// Own two names.
const ownNames = [deck.cards[0].name, deck.cards.find(c => w.cardCategory(c) === 'trainer').name];
ownNames.forEach(n => w.op30Set(n, '', true));
w.op30Cards(w.eval(`state.decks.find(d => d.id === 'rb-deck')`));
d.getElementById('bl96-btn').click();
let usd = 0, none = 0, copies = 0;
const buy = deck.cards.filter(c => !w.op30Has(c.name));
buy.forEach(c => { copies += c.count; const id = w.td30CardId(c.set, c.num), p = id ? expectPrice(id) : null; if (p) usd += p * c.count; else none += c.count; });
ok(d.querySelectorAll('#bl96 .bl96-r').length === buy.length && !ownNames.some(n => [...d.querySelectorAll('#bl96 .bl96-nm')].some(x => x.firstChild.textContent === n)), 'owned cards left off: ' + buy.length + ' rows');
ok(sheet().includes('Cards to buy: ' + copies), 'cards to buy: ' + copies);
ok(sheet().includes('Total to buy: $' + usd.toFixed(2)), 'total $' + usd.toFixed(2));
ok(!none || sheet().includes(none === 1 ? '1 card has no price and is not counted.' : none + ' cards have no price and are not counted.'), none + ' with no price named, not counted');
ok(!/\$0\.00/.test(sheet()) && (!none || /No price/.test(sheet())), 'no price never shows as $0');
ok(/TCGplayer market prices in US dollars, from TCGdex, as of \d+ \w{3} 2026\./.test(sheet()), 'TCGplayer source line');
ok(!d.querySelector('#x-modal-inner a[href]') && !/amazon|ebay|cardmarket|buy now/i.test(sheet()), 'no buy links or other stores');
await w.bl96Copy();
const lines = (clip || '').split('\n').filter(l => /^\d+ /.test(l));
ok(lines.length === buy.length && lines.every(l => !/\$/.test(l)) && buy.every(c => clip.includes([c.count, c.name, c.set, c.num].filter(Boolean).join(' '))), 'Copy Buy List: count, name, set and number, one card a line');
ok(!ownNames.some(n => lines.some(l => l.replace(/^\d+ /, '').startsWith(n + ' '))), 'the copy leaves owned cards off');
w.closeSheet();
// Prices off.
w.localStorage.setItem('rd_prices_show', 'off');
w.bl96Open('deck');
ok(!/\$|Total to buy|TCGplayer|No price/.test(sheet()) && d.querySelectorAll('#bl96 .bl96-r').length === buy.length, 'prices off: the list with no prices');
w.closeSheet();
w.localStorage.removeItem('rd_prices_show');
ok(w.gradeDeck(w.eval(`state.decks.find(d => d.id === 'rb-deck')`)).overall === G0, 'grade unchanged after the Buy List');

// Deck builder: This List menu.
w.openBuilder();
w.eval(`bld.rows = state.decks.find(d => d.id === 'rb-deck').cards.map(c => ({ name: c.name, set: c.set, num: c.num, count: c.count }))`);
w.bldMenu();
const bb = d.getElementById('bl96-bld');
ok(!!bb && !bb.disabled, 'the builder menu has Buy List');
bb.click();
ok(d.querySelectorAll('#bl96 .bl96-r').length === buy.length, 'builder Buy List has the same rows');
w.closeSheet();

ok(!/[\u2013\u2014]/.test(txt(sec()) + txt(w.eval('bl96Html()'))), 'no em or en dashes in the new text');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
console.log(fails ? `Review and Buy List check failed: ${fails} problem${fails > 1 ? 's' : ''}.` : 'Review and Buy List check passed: no grade moved.');
process.exit(fails ? 1 : 0);

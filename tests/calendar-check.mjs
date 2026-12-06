// 3.7.4: checks the Event Calendar (js/v96-calendar.js, calendar.json) in jsdom, and the Watch Real Games
// data in deck-guides.json (rendered by build-pages.mjs).
//   calendar.json: every item has a kind, a name, an official https source on pokemon.com and the day it was
//     checked; dates are real; no item with a date is guessed (start null means not announced).
//   The screen: opens from openEventCalendar(), groups by month, shows a countdown or Not announced yet,
//     folds past items, keeps names untranslated, links sources with rel noopener, filters Sets and Events,
//     and still draws from this device's copy when the network fails.
//   Watch Real Games: YouTube watch links only (no embeds), each with opponent, event, date and channel.
// No em or en dashes anywhere. Needs jsdom from the grade check: cd tests && npm ci.
// Then: node tests/calendar-check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml } from '../app-file.mjs';

const require = createRequire(import.meta.url);
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const tick = ms => new Promise(r => setTimeout(r, ms));
const DASH = /[\u2013\u2014]/;
const DAY = /^\d{4}-\d\d-\d\d$/;

// ─── calendar.json ───
const cal = JSON.parse(fs.readFileSync(path.join(ROOT, 'calendar.json'), 'utf8'));
ok(DAY.test(cal.asOf) && typeof cal.note === 'string' && Array.isArray(cal.items) && cal.items.length > 10, 'calendar.json has asOf, note and items');
const bad = cal.items.filter(x => !['set', 'legal', 'rotation', 'event'].includes(x.kind) || !x.name || !DAY.test(x.checked || '') ||
  !/^https:\/\/([a-z0-9-]+\.)*pokemon\.com\//.test(x.source || '') || !(x.start === null || DAY.test(x.start)) || (x.end && (!DAY.test(x.end) || x.end < x.start)));
ok(!bad.length, 'every calendar item has a kind, a name, real dates, an official source and a checked day' + (bad.length ? ': ' + bad.map(x => x.name).join(', ') : ''));
ok(!DASH.test(JSON.stringify(cal)), 'calendar.json has no em or en dashes');
const rot = cal.items.find(x => x.kind === 'rotation');
ok(rot && rot.start === null, 'the next rotation reads as not announced (no official date found)');

// ─── deck-guides.json watch data ───
const guides = JSON.parse(fs.readFileSync(path.join(ROOT, 'deck-guides.json'), 'utf8'));
const vids = [...guides.decks.flatMap(g => (g.watch || []).map(v => [g.slug, v])), ...Object.entries(guides.watchLists || {}).flatMap(([s, L]) => L.map(v => [s, v]))];
ok(vids.length >= 20, `Watch Real Games has ${vids.length} game links`);
const badV = vids.filter(([, v]) => !/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(&t=\d+s)?$/.test(v.url) || !v.opp || !v.event || !v.channel || !v.round ||
  !DAY.test(v.date) || !DAY.test(v.checked) || !Array.isArray(v.players) || v.players.length !== 2 || !/^https:\/\/limitlesstcg\.com\/tournaments\/\d+$/.test(v.decks));
ok(!badV.length, 'every game link is a YouTube watch link with opponent, event, date, players, channel and its deck source' + (badV.length ? ': ' + badV.map(x => x[0]).join(', ') : ''));
ok(!DASH.test(JSON.stringify(vids)), 'game links have no em or en dashes');
const page = fs.readFileSync(path.join(ROOT, 'deck-dragapult.html'), 'utf8');
ok(/<h2>Watch Real Games<\/h2>/.test(page) && !/youtube\.com\/embed|<iframe/i.test(page), 'deck pages link games and embed nothing');
ok([...page.matchAll(/<a href="https:\/\/www\.youtube\.com[^"]*"([^>]*)>/g)].every(m => /rel="noopener"/.test(m[1])), 'game links carry rel noopener');

// ─── The screen ───
let net = true;
const errors = []; const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
const dom = new JSDOM(readAppHtml(), {
  url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    w.fetch = async input => {
      const u = new URL(String(input && input.url || input), 'https://rdydeck.com/');
      if (u.pathname === '/calendar.json' && !net) throw new TypeError('Failed to fetch');
      const f = path.join(ROOT, u.pathname); if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200 });
      return new Response('', { status: 404 });
    };
    w.Response = Response;
    w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
    w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
    w.HTMLCanvasElement.prototype.getContext = () => null;
    try { delete w.indexedDB; } catch (_) {}
    w.requestIdleCallback = fn => setTimeout(fn, 0);
  },
});
const w = dom.window, d = w.document;
await tick(3500);
ok(errors.length === 0, 'app starts with no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
w.openEventCalendar(); await tick(300);
const body = () => d.getElementById('calendar-body');
ok(d.getElementById('screen-calendar').classList.contains('active'), 'Event Calendar opens its screen');
const rows = () => [...body().querySelectorAll('.ca96-row')];
const today = new Date(); const tN = Math.round(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 864e5);
const N = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const upcoming = cal.items.filter(x => x.start && N(x.end || x.start) >= tN), tba = cal.items.filter(x => !x.start), past = cal.items.filter(x => x.start && N(x.end || x.start) < tN);
ok(rows().length === cal.items.length, `every item is drawn (${rows().length} of ${cal.items.length})`);
ok(body().querySelectorAll('.ca96-past .ca96-row').length === past.length, `past items fold under Past Events (${past.length})`);
ok(body().querySelectorAll('.ca96-tba').length === tba.length, `items with no date read Not announced yet (${tba.length})`);
const pills = [...body().querySelectorAll('.ca96-m .ca96-pill:not(.ca96-tba)')].map(e => e.textContent);
ok(pills.length === upcoming.length && pills.every(t => /^(Today|Tomorrow|On Now|In \d+ days)$/.test(t)), 'each coming item has a countdown');
const first = upcoming.slice().sort((a, b) => a.start.localeCompare(b.start))[0];
if (first) {
  const dd = N(first.start) - tN, want = dd <= 0 ? (first.end && first.end !== first.start ? 'On Now' : 'Today') : dd === 1 ? 'Tomorrow' : `In ${dd} days`;
  ok(pills[0] === want, `the next item counts down right (${first.name}: ${want})`);
}
ok(body().querySelectorAll('.ca96-mh[data-no-tr]').length >= 2, 'items are grouped by month');
ok(rows().every(r => { const n = r.querySelector('.ca96-nm'); return n && (n.hasAttribute('data-no-tr') || r.classList.contains('ca96-rotation')); }), 'event and set names stay untranslated');
ok([...body().querySelectorAll('a.ca96-src')].every(a => /^https:\/\/([a-z0-9-]+\.)*pokemon\.com\//.test(a.href) && /noopener/.test(a.rel)), 'every source links an official page with rel noopener');
ok(!DASH.test(body().textContent), 'the screen has no em or en dashes');
w.ca96SetF('events'); await tick(20);
ok(rows().length === cal.items.filter(x => x.kind === 'event').length && !body().querySelector('.ca96-set'), 'Events shows events only');
w.ca96SetF('sets'); await tick(20);
ok(rows().length === cal.items.filter(x => x.kind !== 'event').length && !body().querySelector('.ca96-event'), 'Sets shows sets, legal dates and rotation only');
w.ca96SetF('all');
// Offline: a new visit with no network draws from this device's copy.
net = false;
w.eval('ca96 = null; ca96Tried = false; ca96Busy = false;');
w.openEventCalendar(); await tick(300);
ok(rows().length === cal.items.length, 'with no network the calendar draws from this device');
w.eval(`localStorage.removeItem('rd_cal96'); ca96 = null; ca96Tried = false;`);
w.openEventCalendar(); await tick(300);
ok(/did not load/.test(body().textContent), 'with no network and no copy it says it did not load');

console.log(fails ? `\n${fails} check(s) failed.` : '\nCalendar check passed.');
process.exit(fails ? 1 : 0);

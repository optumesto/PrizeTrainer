// Adds each list's grade to rogue-lists.json (Rogue Decks, 3.9.0): node tests/rogue-grades.mjs [rogue-lists.json]
// Run weekly by .github/workflows/refresh-data.yml after rogue-lists.mjs. I grade every list with the app's own
// code and this week's matchups.json, builder.json and meta-cards.json, so a row shows the number the sheet works
// out on a player's device. Card data comes from the same card APIs the app reads, at a gentle pace.
//   --from=<module>  read cards from a local stand-in (a module exporting fakeFetch(url)) where the APIs are blocked
// A list that cannot be read keeps the grade it had, or shows N/A. This never fails the refresh.
// Needs jsdom, as grade-check.mjs does.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const { JSDOM, VirtualConsole } = createRequire(path.join(HERE, 'package.json'))('jsdom');
const args = process.argv.slice(2);
const FILE = path.resolve(args.find(a => !a.startsWith('--')) || path.join(ROOT, 'rogue-lists.json'));
const FROM = (args.find(a => a.startsWith('--from=')) || '').slice(7);
const upstream = FROM ? (await import(path.resolve(FROM))).fakeFetch : null;
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const saved = new Map();
let line = Promise.resolve(), asked = 0;
/** One card API answer, asked once a run: pokemontcg.io allows about 30 requests a minute without a key. */
function cardFetch(url) {
  if (!saved.has(url)) saved.set(url, (line = line.then(async () => {
    if (upstream) { const r = await upstream(url); return { s: r.status, b: await r.text() }; }
    for (let i = 0; i < 3; i++) {
      await new Promise(r => setTimeout(r, /pokemontcg/.test(url) ? 2100 : 150));
      asked++;
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (r.status !== 429 && r.status < 500) return { s: r.status, b: await r.text() };
      } catch (_) {}
      await new Promise(r => setTimeout(r, 8000 * (i + 1)));
    }
    return { s: 503, b: '' };
  })));
  return saved.get(url);
}
const dom = new JSDOM(readAppHtml(), {
  url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
  beforeParse(w) {
    w.fetch = async input => {
      const url = typeof input === 'string' ? input : input.url;
      if (!/^https:\/\/(api\.pokemontcg\.io|api\.tcgdex\.net)\//.test(url)) return new Response('', { status: 404 });
      const r = await cardFetch(url);
      return new Response(r.b, { status: r.s, headers: { 'content-type': 'application/json' } });
    };
    w.Response = Response; w.Request = Request; w.Headers = Headers;
    w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
    w.AbortSignal.timeout = () => new AbortController().signal;
    w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
    w.IntersectionObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLCanvasElement.prototype.getContext = () => null;
    Object.defineProperty(w.navigator, 'onLine', { value: true, configurable: true });
    try { delete w.indexedDB; } catch (_) {}
  },
});
const w = dom.window;
await new Promise(r => setTimeout(r, 2500));
w.__f = { mu: read('matchups.json'), b: read('builder.json'), mc: read('meta-cards.json') };
if (!w.eval('!!(mu60Data = mu60Validate(JSON.parse(window.__f.mu)))')) { console.log('rogue grades: matchups.json did not load, grades kept'); process.exit(0); }
w.eval('mu60Tried = true; g76Set(JSON.parse(window.__f.b)); g88Set(JSON.parse(window.__f.mc));');
const grade = w.eval('td91GradeList'), build = w.eval('PT_BUILD');
let done = 0;
const missed = [];
for (const d of data.decks) {
  let g = null;
  try { g = await grade('rg-' + d.id, d.name, d.list, d.id); } catch (_) {}
  if (g && g !== 'x' && Number.isFinite(g.o)) { d.g = { o: g.o, c: g.c, t: g.t, b: build }; done++; } else missed.push(d.name);
}
fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + '\n');
console.log(`rogue grades: ${done} of ${data.decks.length} lists graded${asked ? `, ${asked} card requests` : ''}${missed.length ? ', not read: ' + missed.join(', ') : ''}`);
process.exit(0);

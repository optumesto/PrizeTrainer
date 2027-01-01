// Screen check: opens the app in real browsers, walks through its main screens and keeps a picture of each,
// on phone, tablet and computer sizes, dark and light, in all six languages, in Chrome and in Safari's
// engine (WebKit). It also fails on what a machine can see: a page error, a file that is not there, a
// screen that does not open, or a page wider than the screen. English left in another language, and text
// cut off in a button, are listed for a person to read, because some of it is meant to be there.
//
// Usage: node tests/screens/shoot.mjs [--out=dir] [--only=en-phone-dark,...] [--screens=home,grade,...] [--offline]
// --offline opens nothing outside the site, for a machine that cannot reach the card picture hosts.
// Needs playwright (or playwright-core with PW_EXE set to a Chromium). Card data comes from
// tests/grade-cards.json.gz, as in the grade check, so the grades on the pictures do not move by themselves.
// Run by .github/workflows/screen-check.yml, which keeps the pictures on the screen-shots branch.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..');
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const OFFLINE = process.argv.includes('--offline');
const OUT = path.resolve(arg('out') || 'screen-shots');
const ONLY = arg('only').split(',').filter(Boolean), SCREENS = arg('screens').split(',').filter(Boolean);
const need = createRequire(path.join(process.env.PW_DIR || HERE, 'x.js'));
let pw; try { pw = need('playwright'); } catch (_) { pw = need('playwright-core'); }

// ── what to open ─────────────────────────────────────────────────────────
const SIZE = {
  phone: { width: 360, height: 780, mobile: true },
  iphone: { width: 393, height: 852, mobile: true, engine: 'webkit' },
  tablet: { width: 800, height: 1280, mobile: true },
  computer: { width: 1280, height: 900 },
};
const RUNS = [
  ['en', 'phone', 'dark'], ['en', 'phone', 'light'],
  ['es', 'phone', 'light'], ['pt', 'phone', 'dark'], ['fr', 'phone', 'light'], ['de', 'phone', 'dark'], ['it', 'phone', 'light'],
  ['en', 'iphone', 'dark'], ['de', 'iphone', 'light'],
  ['en', 'tablet', 'dark'],
  ['en', 'computer', 'light'], ['fr', 'computer', 'dark'],
].map(([lang, size, theme]) => ({ lang, size, theme, name: `${lang}-${size}-${theme}` })).filter(r => !ONLY.length || ONLY.includes(r.name));

const LIST = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'grade-lists.json'), 'utf8')).find(l => l.deck === 'dragapult-ex') ||
  JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'grade-lists.json'), 'utf8'))[0];
const PART = { pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' };
const TEXT = Object.keys(PART).map(p => { const c = LIST.cards.filter(x => x.part === p); return `${PART[p]}: ${c.length}\n${c.map(x => `${x.count} ${x.name} ${x.set} ${x.number}`).join('\n')}`; }).join('\n\n');

// Each step runs in the page, one after the other. ready is what must show before the picture (waited for).
// Every step after the first two starts from a fresh load of the app, so one screen cannot upset the next.
const review = tab => `openReview(state.decks[0].id); showReviewTab('${tab}')`;
const STEPS = [
  { id: 'welcome', js: '', raw: true },
  { id: 'home-empty', js: '' },
  { id: 'import', js: `openImportModal(); document.getElementById('import-name').value = ${JSON.stringify(LIST.deckName)}; { const t = document.getElementById('import-list'); t.value = ${JSON.stringify(TEXT)}; t.dispatchEvent(new Event('input')); }` },
  { id: 'grade', js: `if (!state.decks.length) { openImportModal(); document.getElementById('import-name').value = ${JSON.stringify(LIST.deckName)}; document.getElementById('import-list').value = ${JSON.stringify(TEXT)}; await importDeck(); await new Promise(r => setTimeout(r, 600)); } ${review('grade')}`, until: "document.querySelector('#screen-review.active') && /\\d[.,]\\d/.test(document.getElementById('screen-review').innerText)", wait: 2500 },
  // 3.11.0: how the grade was worked out, with this week's Weakness and the parts of Tournament Strength open.
  { id: 'grade-why', js: `${review('grade')}; await new Promise(r => setTimeout(r, 1800)); ['g36-how', 'g311-weak', 'g311-tour'].forEach(id => { const d = document.getElementById(id); if (d) d.open = true; }); document.getElementById('g36-how').scrollIntoView()`, wait: 900 },
  { id: 'home', js: '' },
  { id: 'cards', js: review('cards') },
  { id: 'odds', js: review('odds'), wait: 3000 },
  { id: 'hand', js: review('hand') },
  { id: 'prize-check-start', js: "location.hash = '#daily'; handleDailyHash()" },
  { id: 'prize-check', js: 'startDaily()', wait: 1800 },
  { id: 'quickest-win', js: 'openPuzzle()', until: "document.querySelector('#screen-puzzle.active')" },
  { id: 'strategy-scout', js: 'openGtd()', wait: 2500 },
  { id: 'meta-stats', js: 'openMetaStats()' },
  { id: 'rogue-decks', js: 'openRogueDecks()' },
  { id: 'learn', js: 'openLearn()' },
  { id: 'lesson', js: "openLearn('prizes')", wait: 1800 },
  { id: 'match-log', js: 'openTlog(state.decks[0].id)' },
  { id: 'log-a-match', js: 'openTlog(state.decks[0].id); openTlogForm()' },
  { id: 'settings', js: 'openSettings()' },
  { id: 'whats-new', js: 'openWhatsNew()' },
  { id: 'deck-grader-page', url: 'deck-grader.html' },
  { id: 'deck-guide-page', url: 'deck-dragapult-dusknoir.html' },
  { id: 'learn-page', url: 'learn.html' },
  { id: 'rulings-page', url: 'rulings.html' },
].filter(s => !SCREENS.length || SCREENS.includes(s.id) || s.id === 'grade');

// ── the site, as the Worker serves it ────────────────────────────────────
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  // /es/js/core.js is the root file in the language folder's address, as in worker/rdydeck-worker.js (langFile).
  const m = /^\/(es|pt|fr|de|it)\/(.+)$/.exec(p);
  if (m && m[2] !== 'index.html') p = '/' + m[2];
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, path.normalize(p));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('Not found'); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const saved = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'tests', 'grade-cards.json.gz'))).toString('utf8'));
// A request for many cards by id is answered card by card, because its address depends on the order of the list.
const byId = new Map();
for (const k in saved) if (k.includes('api.pokemontcg.io') && saved[k].s === 200) { try { for (const c of [].concat(JSON.parse(saved[k].b).data || [])) if (c && c.id) byId.set(c.id, c); } catch (_) {} }
function cardAnswer(url) {
  const hit = saved['GET ' + url]; if (hit) return hit;
  const ids = /pokemontcg\.io\/v2\/cards\?/.test(url) ? [...(new URL(url).searchParams.get('q') || '').matchAll(/id:"?([\w-]+)"?/g)].map(m => m[1]) : [];
  const data = ids.map(i => byId.get(i)).filter(Boolean);
  // A name search that was not saved finds nothing, so the app stops looking and drops its reading note.
  if (/tcgdex\.net\/v2\/\w+\/cards\?/.test(url)) return { s: 200, t: 'application/json', b: '[]' };
  return data.length ? { s: 200, t: 'application/json', b: JSON.stringify({ data, page: 1, pageSize: 250, count: data.length, totalCount: data.length }) } : null;
}
const CARD_API = /^https:\/\/(api\.pokemontcg\.io|api\.tcgdex\.net)\//;

// ── in the page: what a machine can see ──────────────────────────────────
const LOOK = () => {
  const shown = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; };
  const texts = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const t = w.currentNode.nodeValue.replace(/\s+/g, ' ').trim(), e = w.currentNode.parentElement; if (t && e && !/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION)$/.test(e.tagName) && !e.closest('[lang="en"]:not(html),[translate="no"]') && shown(e)) texts.push(t); }
  const cut = [...document.querySelectorAll('button, .btn, [role="tab"]')].filter(b => shown(b) && b.scrollWidth > b.clientWidth + 2 && getComputedStyle(b).overflowX !== 'visible' && b.textContent.trim()).map(b => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 60));
  return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, texts: [...new Set(texts)], cut: [...new Set(cut)] };
};

const results = [];
async function run(browser, R) {
  const S = SIZE[R.size], res = { name: R.name, errors: [], cut: [], texts: {}, shots: [] };
  results.push(res);
  const dir = path.join(OUT, R.name); fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: S.width, height: S.height }, deviceScaleFactor: 1, isMobile: !!S.mobile, hasTouch: !!S.mobile, colorScheme: R.theme, locale: { en: 'en-US', es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', it: 'it-IT' }[R.lang], timezoneId: 'America/New_York', serviceWorkers: 'block', reducedMotion: 'reduce' });
  if (OFFLINE) await ctx.route(u => !String(u).startsWith(BASE), route => route.abort());
  await ctx.route(u => CARD_API.test(String(u)), route => {
    const hit = cardAnswer(route.request().url());
    return hit ? route.fulfill({ status: hit.s, contentType: hit.t, headers: { 'Access-Control-Allow-Origin': '*' }, body: hit.b }) : route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' });
  });
  await ctx.addInitScript(([t, l]) => { try { localStorage.setItem('ptcg_theme', t); localStorage.setItem('rd_lang', l); } catch (_) {} }, [R.theme, R.lang]);
  const p = await ctx.newPage(); let at = 'start', done = false;
  p.on('pageerror', e => res.errors.push(`${at}: page error: ${String(e).slice(0, 300)}`));
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) res.errors.push(`${at}: ${r.status()} ${r.url().slice(BASE.length)}`); });
  for (const s of STEPS) {
    if (s.url && R.lang !== 'en') continue;   // the pages around the app are in English only
    at = s.id;
    try {
      if (!s.raw && !done) { await p.evaluate(() => { try { localStorage.setItem('pt_tour_v24', 'done'); } catch (_) {} }).catch(() => {}); await ctx.addInitScript(() => { try { localStorage.setItem('pt_tour_v24', 'done'); } catch (_) {} }); done = true; }
      { await p.goto(BASE + (s.url || (R.lang === 'en' ? '' : R.lang + '/')), { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(s.raw ? 2500 : 900); }
      if (s.js) await p.evaluate(`(async () => { ${s.js} })()`);
      if (s.until) await p.waitForFunction(s.until, null, { timeout: 20000 });
      await p.waitForTimeout(s.wait || 1100);
      await p.evaluate(() => document.querySelectorAll('.toast').forEach(e => e.remove()));
      const L = await p.evaluate(LOOK);
      if (L.over > 1) res.errors.push(`${s.id}: the page is ${L.over}px wider than the screen`);
      for (const c of L.cut) res.cut.push(`${s.id}: ${c}`);
      res.texts[s.id] = L.texts;
      const file = path.join(dir, `${String(STEPS.indexOf(s)).padStart(2, '0')}-${s.id}.jpg`);
      await p.screenshot({ path: file, type: 'jpeg', quality: 62 });
      res.shots.push({ id: s.id, file });
    } catch (e) { res.errors.push(`${s.id}: did not open: ${String(e && e.message || e).split('\n')[0].slice(0, 300)}`); }
  }
  await ctx.close();
}

// ── run ──────────────────────────────────────────────────────────────────
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), engines = {};
const browserFor = async n => engines[n] || (engines[n] = await pw[n].launch(n === 'chromium' && process.env.PW_EXE ? { executablePath: process.env.PW_EXE, args: ['--no-sandbox', '--disable-gpu', '--no-zygote'] } : {}));
const queue = RUNS.filter(r => !(process.env.PW_EXE && SIZE[r.size].engine));   // a single given Chromium cannot stand in for WebKit
for (const r of queue) await browserFor(SIZE[r.size].engine || 'chromium');
const jobs = +process.env.JOBS || 3;
await Promise.all(Array.from({ length: jobs }, async () => { for (let r; (r = queue.shift());) await run(engines[SIZE[r.size].engine || 'chromium'], r); }));

// English left in the other languages: a sentence that reads the same as on the English picture. Card names stay
// English on purpose, so only text with everyday English words in it counts.
const PLAIN = /\b(the|your|you|with|and|for|of|to|is|are|from|this|that|when|how|what|on|in|by|or|it|each|every|not|play|see)\b/gi;
const enTexts = {}; for (const r of results) if (/^en-/.test(r.name)) for (const k in r.texts) (enTexts[k] = enTexts[k] || new Set(), r.texts[k].forEach(t => enTexts[k].add(t)));
const cards = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'cards.json'), 'utf8')).cards.map(c => c.n));
const left = {};
for (const r of results) if (!/^en-/.test(r.name)) for (const k in r.texts) for (const t of r.texts[k])
  if (enTexts[k] && enTexts[k].has(t) && !cards.has(t) && t.split(' ').length >= 3 && (t.match(PLAIN) || []).length >= 1) (left[t] = left[t] || new Set()).add(`${r.name.slice(0, 2)} ${k}`);

// One sheet per screen, every run side by side, so a screen can be looked over in one picture.
const sheet = await (await browserFor('chromium')).newContext({ viewport: { width: 1600, height: 900 } });
const sp = await sheet.newPage(); fs.mkdirSync(path.join(OUT, 'sheets'), { recursive: true });
const order = RUNS.map(r => r.name); results.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
for (const s of STEPS) {
  const pics = results.flatMap(r => r.shots.filter(x => x.id === s.id).map(x => ({ n: r.name, d: fs.readFileSync(x.file).toString('base64') })));
  if (!pics.length) continue;
  await sp.setContent(`<style>body{margin:12px;background:#777;font:14px sans-serif;color:#fff}h1{font-size:20px;margin:0 0 8px}div{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}figure{margin:0}img{display:block;height:640px}</style><h1>${s.id}</h1><div>${pics.map(x => `<figure><figcaption>${x.n}</figcaption><img src="data:image/jpeg;base64,${x.d}"></figure>`).join('')}</div>`);
  await sp.waitForTimeout(150);
  await sp.screenshot({ path: path.join(OUT, 'sheets', `${s.id}.jpg`), type: 'jpeg', quality: 70, fullPage: true });
}
for (const n in engines) await engines[n].close();
server.close();

const bad = results.flatMap(r => [...new Set(r.errors)].map(e => `- ${r.name}, ${e}`));
const cut = results.flatMap(r => [...new Set(r.cut)].map(e => `- ${r.name}, ${e}`));
const shots = results.reduce((n, r) => n + r.shots.length, 0);
const md = [`# Screen check`, '', `${shots} pictures, ${results.length} runs, ${Math.round((Date.now() - t0) / 1000)} seconds. Start with sheets/, one picture per screen.`, '',
  `## Must fix (${bad.length})`, '', ...(bad.length ? bad : ['Nothing.']), '',
  `## Still in English in another language (${Object.keys(left).length})`, '', ...(Object.keys(left).length ? Object.keys(left).map(t => `- "${t.slice(0, 200)}" (${[...left[t]].join(', ')})`) : ['Nothing.']), '',
  `## Text cut off in a button (${cut.length})`, '', ...(cut.length ? cut : ['Nothing.']), ''].join('\n');
fs.writeFileSync(path.join(OUT, 'report.md'), md);
console.log(md);
if (bad.length || !shots) process.exitCode = 1;

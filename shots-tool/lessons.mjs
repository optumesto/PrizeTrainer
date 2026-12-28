// Temporary: pictures of the lessons for review. Never merged.
import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = process.argv[2], OUT = process.argv[3], log = [];
fs.mkdirSync(OUT + '/c', { recursive: true });
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
async function open(size, theme, mobile, hash) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, colorScheme: theme });
  await ctx.addInitScript(t => { try { localStorage.setItem('ptcg_theme', t); localStorage.setItem('pt_tour_v24', 'done'); localStorage.setItem('rd_seen_version', 'v3.9.0'); if (!localStorage.getItem('rd_learn')) localStorage.setItem('rd_learn', JSON.stringify({ deck: 'n-zoroark', best: {} })); } catch (_) {} }, theme);
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + hash, { waitUntil: 'load' }); await p.waitForTimeout(3000);
  await p.evaluate(() => document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active')));
  return p;
}
const answer = p => p.evaluate(() => { const R = ln101.run, q = R.qs[R.i];
  if (q.t === 'pick') ln101Tap(q.a);
  else if (q.t === 'order') { q.steps.slice().sort((a, b) => a.i - b.i).forEach(s => ln101Tap(s.i)); ln101Check(); }
  else if (q.t === 'route') { const o = q.vals.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]); let s = 0; for (const [v, i] of o) { if (s >= q.need) break; s += v; ln101Tap(i); } ln101Check(); }
  else { if (!q.best) ln101Tap('n'); else { ln101Tap('a' + q.best.i); q.best.on.forEach(i => ln101Tap('b' + i)); } ln101Check(); } });
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const job = async (name, size, theme, mobile, decks) => {
  const p = await open(size, theme, mobile, '#learn');
  try {
    for (const d of decks) {
      await p.evaluate(id => ln101Use(id), d); await p.waitForTimeout(1500);
      await p.screenshot({ path: `${OUT}/${name}-${d}-hub.png` }); log.push(`${name} ${d} hub overflow ${await wide(p)}`);
      const ids = await p.evaluate(() => ln101For(ln101.deck, ln101.ctx).map(l => l.id));
      for (const id of ids) {
        await p.evaluate(x => ln101Start(x), id); await p.waitForTimeout(1200);
        for (let i = 0; i < 5; i++) {
          if (i < 2) await p.screenshot({ path: `${OUT}/${name}-${d}-${id}-${i + 1}.png`, fullPage: true });
          await answer(p); await p.waitForTimeout(i < 2 ? 700 : 60);
          if (i < 2) await p.screenshot({ path: `${OUT}/${name}-${d}-${id}-${i + 1}b.png`, fullPage: true });
          const over = await wide(p); if (over > 0) log.push(`${name} ${d} ${id} q${i + 1} overflow ${over}`);
          const last = await p.evaluate(() => ln101.run.i + 1 === ln101.run.qs.length); await p.click('#ln-go'); await p.waitForTimeout(60); if (last) break;
        }
        log.push(`${name} ${d} ${id} score ${await p.evaluate(() => ln101.run.score)}`);
      }
      await p.screenshot({ path: `${OUT}/${name}-${d}-end.png`, fullPage: true });
      await p.evaluate(() => ln101Back()); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${name}-${d}-hub-after.png` });
    }
    await p.evaluate(() => ln101Choose()); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${name}-choose.png` });
  } catch (e) { log.push(`${name} STOPPED ${String(e).slice(0, 300)}`); }
  log.push(`${name} errors: ${p.errs.join(' | ') || 'none'}`);
};
const daily = async () => {
  const p = await open({ width: 390, height: 844 }, 'dark', true, '');
  try {
    await p.screenshot({ path: `${OUT}/home.png`, fullPage: true });
    await p.evaluate(async () => { await openGtd(); const r = gtdStore().results[_gtdKey]; gtdGo(r.p.id); }); await p.waitForTimeout(900);
    await p.screenshot({ path: `${OUT}/scout-done.png` });
    await p.click('.ln-more .btn'); await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/scout-to-lesson.png` });
    await p.evaluate(async () => { ln101Back(); await openPuzzle(); }); await p.waitForTimeout(1500);
    await p.evaluate(() => { pzS.s = pzS.s; pzFinish(); renderPuzzle(); }); await p.waitForTimeout(700); log.push('puzzle link ' + await p.evaluate(() => !!document.querySelector('#screen-puzzle .ln-more')));
    await p.screenshot({ path: `${OUT}/puzzle-done.png` });
  } catch (e) { log.push('daily STOPPED ' + String(e).slice(0, 300)); }
  log.push('daily errors: ' + (p.errs.join(' | ') || 'none'));
};
const hub = async () => { const p = await open({ width: 390, height: 844 }, 'light', true, 'learn.html'); await p.screenshot({ path: `${OUT}/hubpage.png`, fullPage: true }); };
// Small copies of the card pictures the preview page needs.
const art = async () => {
  const p = await open({ width: 800, height: 800 }, 'dark', false, '#learn');
  const list = await p.evaluate(() => { const m = new Map(); const add = c => { if (!m.has(c.n)) m.set(c.n, { n: c.n, s: c.s, no: c.no }); }; ln101.ctx.opps.forEach(d => d.cards.forEach(add)); LN101_TARGETS.forEach(n => add(ln101Card(null, n)));
    return [...m.values()].map(c => { const e = getEnergyImageUrl(c.n); return { n: c.n, urls: e ? [e] : getImageCandidates({ name: c.n, set: c.s, num: String(c.no) }) }; }); });
  const idx = []; let miss = [];
  const one = async (c, i) => { for (const u of c.urls) { try { const r = await fetch(u); if (!r.ok) continue; fs.writeFileSync(`${OUT}/c/${i}.png`, Buffer.from(await r.arrayBuffer())); idx[i] = c.n; return; } catch (_) {} } miss.push(c.n); };
  for (let i = 0; i < list.length; i += 12) await Promise.all(list.slice(i, i + 12).map((c, j) => one(c, i + j)));
  fs.writeFileSync(`${OUT}/c/index.json`, JSON.stringify(idx)); log.push(`art ${idx.filter(Boolean).length} of ${list.length}, missing ${miss.join(', ')}`);
};
await Promise.all([job('phone', { width: 390, height: 844 }, 'dark', true, ['n-zoroark', 'dhelmise-pbl']), job('light', { width: 360, height: 740 }, 'light', true, ['alakazam-dudunsparce']), job('desk', { width: 1280, height: 900 }, 'dark', false, ['n-zoroark']), daily(), hub(), art()]);
fs.writeFileSync(`${OUT}/log.txt`, log.join('\n')); console.log(log.join('\n')); await browser.close();

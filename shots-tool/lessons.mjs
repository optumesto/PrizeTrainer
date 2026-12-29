// Temporary: pictures of the release build for review. Never merged.
import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = process.argv[2], OUT = process.argv[3], log = [];
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const job = async (lang, size, mobile, theme) => {
  const name = lang + '-' + size.width, errs = [];
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, colorScheme: theme });
  await ctx.addInitScript(([t, l]) => { try { localStorage.setItem('ptcg_theme', t); localStorage.setItem('rd_lang', l); localStorage.setItem('pt_tour_v24', 'done'); localStorage.setItem('rd_seen_version', 'v3.9.0'); if (!localStorage.getItem('rd_learn')) localStorage.setItem('rd_learn', JSON.stringify({ deck: 'n-zoroark', best: { 'n-zoroark': { joker: 8.5, prizes: 6 } } })); } catch (_) {} }, [theme, lang]);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) errs.push(r.status() + ' ' + r.url()); });
  const wide = async w => { const n = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (n > 0) log.push(`${name} ${w} OVERFLOW ${n}`); };
  try {
    await p.goto(BASE + '#learn', { waitUntil: 'load' }); await p.waitForTimeout(4000);
    await p.evaluate(() => document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active')));
    await p.screenshot({ path: `${OUT}/${name}-hub.png`, fullPage: true }); await wide('hub');
    for (const id of ['joker', 'own', 'prizes', 'six', 'turn', 'read']) {
      await p.evaluate(x => ln101Start(x), id); await p.waitForTimeout(500);
      for (let i = 0; i < 5; i++) {
        await wide(id + i); if (i === 2) await p.screenshot({ path: `${OUT}/${name}-${id}.png`, fullPage: true });
        await p.evaluate(() => { const R = ln101.run, q = R.qs[R.i]; if (q.t === 'pick') ln101Tap(0); else { if (q.t === 'order') q.steps.forEach(s => ln101Tap(s.i)); else if (q.t === 'route') [0, 1, 2, 3].forEach(ln101Tap); else ln101Tap('a0'); ln101Check(); } });
        await wide(id + i + ' answer'); if (i === 2) await p.screenshot({ path: `${OUT}/${name}-${id}b.png`, fullPage: true });
        await p.click('#ln-go');
      }
      await p.evaluate(() => { const x = [...document.querySelectorAll('.ln-foot .btn, .ln-opt')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent); return x.join(', '); }).then(x => { if (x) log.push(`${name} ${id} button cut: ${x}`); });
      if (id === 'joker') await p.screenshot({ path: `${OUT}/${name}-end.png`, fullPage: true });
    }
    await p.evaluate(() => { ln101Back(); showScreen('home'); renderHome(); }); await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/${name}-home.png`, fullPage: true }); await wide('home');
    if (lang === 'en' || lang === 'de') { await p.evaluate(async () => { await startDaily(); }); await p.waitForTimeout(700); await p.evaluate(async () => { await dailyBegin(); }); await p.waitForTimeout(700); await p.evaluate(async () => { await revealPrizes(true); }); await p.waitForTimeout(1200);
      log.push(`${name} prize check link ${await p.evaluate(() => !!document.querySelector('#daily-banner .ln-more button'))}`); const b = await p.$('#daily-banner'); if (b) await b.screenshot({ path: `${OUT}/${name}-prizecheck.png` });
      await p.click('#daily-banner .ln-more button'); await p.waitForTimeout(800); log.push(`${name} link opens ${await p.evaluate(() => ln101.run && ln101.run.lesson.id)}`); }
  } catch (e) { log.push(`${name} STOPPED ${String(e).slice(0, 300)}`); }
  log.push(`${name} errors: ${errs.join(' | ') || 'none'}`); await ctx.close();
};
await Promise.all(['en', 'es', 'pt', 'fr', 'de', 'it'].map((l, i) => job(l, { width: 360, height: 780 }, true, i % 2 ? 'light' : 'dark')).concat(job('de', { width: 1280, height: 900 }, false, 'dark')));
fs.writeFileSync(OUT + '/log.txt', log.join('\n')); await browser.close();

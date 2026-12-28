// Temporary: pictures of the preview page for review. Never merged.
import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = process.argv[2], OUT = process.argv[3], log = [];
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
for (const [name, size, mobile, theme] of [['phone', { width: 390, height: 844 }, true, 'dark'], ['desk', { width: 1280, height: 900 }, false, 'light']]) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, colorScheme: theme });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  await p.goto(BASE + 'pv/index.html', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/pv-${name}-hub.png`, fullPage: true });
  for (const id of ['joker', 'prizes', 'turn']) {
    await p.evaluate(x => ln101Start(x), id); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/pv-${name}-${id}.png`, fullPage: true });
    log.push(`${name} ${id} overflow ${await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)}`);
  }
  await p.evaluate(() => { ln101Back(); ln101Choose(); }); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/pv-${name}-choose.png` });
  log.push(`${name} errors: ${errs.join(' | ') || 'none'}`);
}
fs.writeFileSync(OUT + '/log.txt', log.join('\n')); await browser.close();

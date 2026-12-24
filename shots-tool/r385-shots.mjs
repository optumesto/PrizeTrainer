// Temporary: pictures of the 3.8.5 screens for review. Not part of the site.
import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = process.argv[2], OUT = process.argv[3], LISTS = process.argv[4];
fs.mkdirSync(OUT, { recursive: true });
const L = JSON.parse(fs.readFileSync(LISTS, 'utf8')).find(x => x.deck === 'dragapult-ex');
const LIST = L.cards.map(c => `${c.count} ${c.name} ${c.set} ${c.number}`).join('\n');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const log = [];
async function run(name, size, theme, mobile, lang, job) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, colorScheme: theme });
  await ctx.addInitScript(([t, l]) => { try { localStorage.setItem('ptcg_theme', t); localStorage.setItem('pt_tour_v24', 'done'); localStorage.setItem('rd_seen_version', 'v3.8.5'); localStorage.setItem('rd_lang', l); } catch (_) {} }, [theme, lang]);
  const p = await ctx.newPage(), errs = [], say = s => log.push(`${name}: ${s}`), shot = (n, o = {}) => p.screenshot({ path: `${OUT}/${name}-${n}.png`, ...o });
  p.on('pageerror', e => errs.push(String(e)));
  try {
    await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(3500);
    await p.evaluate(() => document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active')));
    await job(p, shot, say);
  } catch (e) { say('STOPPED ' + String(e).slice(0, 400)); await shot('stopped').catch(() => {}); }
  say('page errors: ' + (errs.length ? errs.join(' | ') : 'none'));
  await ctx.close();
}
const footer = async (p, shot, say) => {
  await p.evaluate(() => document.querySelector('.about38').scrollIntoView({ block: 'end' })); await p.waitForTimeout(500);
  say(await p.evaluate(() => [...document.querySelectorAll('.about38 > *')].map(e => { const r = e.getBoundingClientRect(); return `${e.tagName}.${e.className}:${[r.x, r.y, r.width, r.height].map(Math.round).join(',')}`; }).join(' ')));
  await shot('footer');
};
const addDeck = async p => {
  await p.evaluate(async list => {
    const cards = parseDeckList(list); if (typeof rs3712Apply === 'function') await rs3712Apply(cards);
    state.decks = Array.from({ length: 10 }, (_, i) => ({ id: 'd' + i, name: ['Dragapult', 'Test Deck'][+(i > 0)] + (i ? ' ' + i : ''), format: 'standard', history: [], cards: cards.map(c => ({ ...c })) }));
    state.activeDeckId = 'd0'; openReview('d0');
  }, LIST);
  await p.waitForFunction(() => /Tournament Strength/i.test(document.getElementById('screen-review').textContent) && !!document.querySelector('#screen-review .td-fix, #screen-review') && !/Checking which/i.test(document.getElementById('screen-review').textContent), null, { timeout: 60000 }); await p.waitForTimeout(2500);
};
const app = async (p, shot, say) => {
  const mobile = /phone/.test(p.viewportSize().width < 600 ? 'phone' : 'desk');
  // Import with Cancel
  await p.evaluate(() => openImportModal()); await p.waitForTimeout(400);
  await p.evaluate(list => { const ta = document.getElementById('import-list'); ta.value = list; const e = new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }); ta.dispatchEvent(e); }, LIST);
  await p.waitForTimeout(500);
  await p.evaluate(() => document.getElementById('ez265-no').scrollIntoView({ block: 'center' })); await shot('import');
  await p.click('#ez265-no'); await p.waitForTimeout(3000);
  say('after Cancel: decks ' + await p.evaluate(() => state.decks.length) + ', "' + await p.evaluate(() => document.getElementById('parse-preview').textContent.trim()) + '"');
  await p.evaluate(() => document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active')));
  await addDeck(p); await shot('review');
  await p.evaluate(() => { renderHome && renderHome(); }).catch(() => {});
say('More button: ' + await p.evaluate(() => { const b = document.querySelector('.deck-more'), c = b && getComputedStyle(b); return c ? c.width + ' x ' + c.height : 'none'; }));
  // Wide grade picture
  await p.evaluate(() => { try { localStorage.setItem(GS261_KEY, 'wide'); } catch (_) {} return v45ShareGrade(); });
  await p.waitForSelector('.gs45-img', { timeout: 40000 }); await p.waitForTimeout(500); await shot('share');
  const b64 = await p.evaluate(async () => { const b = new Uint8Array(await _gs45.blob.arrayBuffer()); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); });
  fs.writeFileSync(`${OUT}/${process.env.NOW || ''}picture-${p.viewportSize().width}.png`, Buffer.from(b64, 'base64'));
  // The same picture with card art beside it (a plain gray card stands in for the art), where the label had been cut.
  const art = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 734; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, 734, 1024); const g = _gs45, out = await gs45Draw(g.deck, g.R, 'wide', g.info, { img: c }); const b = new Uint8Array(await out.arrayBuffer()); let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s); });
  fs.writeFileSync(`${OUT}/picture-art-${p.viewportSize().width}.png`, Buffer.from(art, 'base64'));
  await p.evaluate(() => closeSheet());
  // Opponent Prize Read
  await p.evaluate(() => { md94Set('expert'); const t = [...document.querySelectorAll('[onclick*="showReviewTab"]')].map(x => (/showReviewTab\('(\w+)'/.exec(x.getAttribute('onclick')) || [])[1]); window._tabs = t; });
  for (const t of await p.evaluate(() => [...new Set(window._tabs)])) { await p.evaluate(x => showReviewTab(x), t); await p.waitForTimeout(300); if (await p.$('#opp-find')) break; }
  if (await p.$('#opp-find')) {
    await p.evaluate(() => { for (let e = document.getElementById('opp-find'); e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; });
    if (!await p.isVisible('#opp-find')) await p.locator('#read-sec .g-sec-t').first().click(); await p.waitForTimeout(500);
    await p.fill('#opp-find', 'deck 3'); await p.evaluate(() => document.getElementById('opp-find').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await shot('opponent');
    say('search "luc": ' + await p.evaluate(() => [...document.querySelectorAll('#opp-src option')].slice(0, 6).map(o => o.textContent).join(' / ')));
  } else say('Opponent Prize Read not found on ' + await p.evaluate(() => window._tabs.join(',')));
  // Prize Check: pick up the middle card, tap a side card with a real tap
  await p.evaluate(() => startGameDefault('d0')); await p.waitForTimeout(2500);
  if (!await p.isVisible('#mv97-move')) { await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/^(Start|Ready|Begin)/.test(b.textContent.trim()) && b.offsetParent) { b.click(); break; } }); await p.waitForTimeout(1500); }
  await p.click('#mv97-move'); await p.waitForTimeout(600); await shot('move-1');
  const at = await p.evaluate(() => { const m = document.querySelector('#carousel-track .is-center').getBoundingClientRect(); const all = [...document.querySelectorAll('#carousel-track .card-display')].map(e => e.getBoundingClientRect()).filter(r => r.x + r.width / 2 > m.right && r.x + r.width / 2 < innerWidth); all.sort((a, b) => a.x - b.x); const r = all[0]; return r && { x: r.x + r.width * 0.7, y: r.y + r.height / 2, was: game.currentIdx, card: game._mvCard && game._mvCard.name }; });
  if (at) {
    if (mobile) await p.touchscreen.tap(at.x, at.y); else await p.mouse.click(at.x, at.y);
    await p.waitForTimeout(800); await shot('move-2');
    say(`Move: carried ${at.card} from place ${at.was + 1}; after the tap ` + await p.evaluate(() => `it is at ${game.visible.findIndex((c, i) => i === game.currentIdx) + 1} (${game.visible[game.currentIdx].name}), still carrying: ${!!game._mvCard}, sort says ${document.querySelector('#mv97-sort .mv97-t').textContent}`));
  } else say('Move: no side card in view');
};
const spar = async (p, shot, say) => {
  await p.goto(BASE + 'opponent/play.html', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.click('#m-go'); await p.waitForTimeout(1500);
  for (let i = 0; i < 1500 && !await p.$('#take-back'); i++) {
    const more = await p.evaluate(() => {
      const b = [...document.querySelectorAll('#app button, #app [onclick]')].filter(x => x.offsetParent && !x.disabled && /RdyPlay\.(do|su|sgo|sb|go|tog|ok|next)\(/.test(x.getAttribute('onclick') || ''));
      if (!b.length) return false; b[Math.floor(Math.random() * b.length)].click(); return true;
    });
    if (!more) { await p.waitForTimeout(150); if (i % 60 === 59 && await p.$('#m-go')) await p.click('#m-go').catch(() => {}); }
  }
  if (!await p.$('#take-back')) { say('no discard cost came up'); await shot('sparring-none'); return; }
  await p.evaluate(() => document.getElementById('take-back').scrollIntoView({ block: 'center' })); await shot('take-back');
  await p.click('#take-back'); await p.waitForTimeout(500); say('Take it back pressed, button gone: ' + !await p.$('#take-back')); await shot('taken-back');
};
const scout = async (p, shot, say) => {
  await p.evaluate(() => openGtd()); await p.waitForSelector('#gtd-find', { timeout: 60000 }); await p.fill('#gtd-find', 'lucario'); await p.waitForTimeout(500);
  await p.evaluate(() => document.getElementById('gtd-find').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await shot('scout');
};
await Promise.all([run('phone', { width: 390, height: 844 }, 'dark', true, 'en', app), run('desktop', { width: 1366, height: 900 }, 'light', false, 'en', app),
  run('scout-phone', { width: 390, height: 844 }, 'dark', true, 'en', scout), run('scout-desktop', { width: 1366, height: 900 }, 'light', false, 'en', scout)]);
fs.writeFileSync(`${OUT}/run.txt`, log.join('\n') + '\n');
console.log(log.join('\n'));
await browser.close();

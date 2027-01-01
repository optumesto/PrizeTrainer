// 3.7.4 Tournament Basics check (js/v96-basics.js): opens the app in jsdom (no browser, no network) and
// opens the guide from its home tile. Checks: six cards, each with at least one source link on an official
// Pokémon domain (pokemon.com or a subdomain of it), no em or en dashes in what is shown, no ad spot on the
// screen, the Learn row button, the #basics route, and no JS errors.
// With --strings=<path to basics.json>, also checks that every English text shown (outside data-no-tr) has
// a translation in that file, or in the app's dictionaries already.
// Needs jsdom: npm install --prefix tests. Then: node tests/basics-check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(path.join(HERE, 'package.json'));
const { JSDOM, VirtualConsole } = require('jsdom');
const stringsArg = (process.argv.find(a => a.startsWith('--strings=')) || '').slice(10);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function openApp(hash = '') {
  const errors = []; const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
  const dom = new JSDOM(readAppHtml(), {
    url: 'https://rdydeck.com/' + hash, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = async (input) => {
        const url = new URL(String(input && input.url || input), 'https://rdydeck.com/');
        if (url.hostname === 'rdydeck.com' && !url.pathname.startsWith('/api/')) {
          const f = path.join(ROOT, url.pathname);
          if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200 });
        }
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
      try { w.localStorage.setItem('pt_tour_v24', '1'); w.localStorage.setItem('rd_seen_version', 'v9.9.9'); w.localStorage.setItem('pt_age_v32', 'adult'); } catch (_) {}
      w.innerWidth = 390; w.innerHeight = 800;
    },
  });
  await wait(2500);
  return { dom, w: dom.window, d: dom.window.document, errors };
}

const OFFICIAL = /^https:\/\/([a-z0-9-]+\.)*pokemon\.com\//;
const DASH = /[\u2012\u2013\u2014\u2015]/;

{
  const { dom, w, d, errors } = await openApp();
  const tile = [...d.querySelectorAll('.home-more .home-action')].find(b => /Tournament Basics/.test(b.textContent));
  // The New label comes off on Jan 1, 2027 (TL93_NEW_END in js/v93-results-tiers.js).
  const isNew = Date.now() < w.eval('TL93_NEW_END');
  ok(!!tile && !!tile.querySelector('.new93') === isNew, 'home tile under More, ' + (isNew ? 'with' : 'without') + ' the New label');
  ok([...d.querySelectorAll('.home42 .home-action')].some(b => b.textContent.trim() === 'Tournament Basics'), 'button in the Learn row (home42)');
  tile.click(); await wait(300);
  const scr = d.getElementById('screen-basics');
  ok(scr && scr.classList.contains('active'), 'the tile opens screen-basics');
  const cards = [...scr.querySelectorAll('details.tb96-card')];
  const titles = cards.map(c => c.querySelector('summary').textContent.trim());
  ok(cards.length === 6, 'six cards: ' + titles.join(', '));
  for (const want of ['Kinds of Events', 'How Rounds Work', 'Age Divisions', 'Your Deck at an Event', 'Good Habits at the Table', 'Getting Started'])
    ok(titles.includes(want), 'card: ' + want);
  for (const c of cards) {
    const t = c.querySelector('summary').textContent.trim();
    const links = [...c.querySelectorAll('.tb96-src a')];
    ok(links.length > 0 && links.every(a => OFFICIAL.test(a.href) && a.hasAttribute('data-no-tr')), `${t}: ${links.length} source link(s), all on an official Pokémon domain, names kept English`);
    ok(c.querySelector('.tb96-rows li'), `${t}: has rows`);
  }
  const allLinks = [...scr.querySelectorAll('a[href]')];
  ok(allLinks.every(a => OFFICIAL.test(a.href)), 'every link on the screen is on an official Pokémon domain (' + allLinks.length + ')');
  ok(allLinks.some(a => /^https:\/\/events\.pokemon\.com\/EventLocator\//.test(a.href)), 'Getting Started links the official Event Locator');
  ok(!DASH.test(scr.textContent), 'no em or en dashes on the screen');
  ok(!scr.querySelector('.ad32, ins.adsbygoogle, [data-ad-slot]'), 'no ad spot on the screen');
  ok(/Rules change\. Check the linked Pokémon documents for the latest version\./.test(scr.textContent), 'the Rules change note');
  ok(/21 May 2026/.test(scr.textContent), 'says which revision was read');
  const btns = [...scr.querySelectorAll('button')].map(b => b.textContent.trim());
  ok(btns.includes('Open Event Calendar') && btns.includes('Open Table Tools'), 'buttons to the Event Calendar and Table Tools');
  ok(btns.includes('Open Event Day Kit') === (typeof w.openEventKit === 'function'), 'Open Event Day Kit shows only when the kit is in the build (' + (typeof w.openEventKit === 'function' ? 'it is' : 'it is not') + ')');
  if (typeof w.openEventKit !== 'function') {
    w.openEventKit = () => { w.__kit = 1; }; w.openTournamentBasics(); await wait(100);
    const b = [...scr.querySelectorAll('button')].find(x => x.textContent.trim() === 'Open Event Day Kit');
    ok(!!b, 'with a kit present, the button shows'); if (b) { b.click(); ok(w.__kit === 1, 'and calls openEventKit()'); }
  }
  ok(!/localStorage/.test(fs.readFileSync(path.join(ROOT, 'js/v96-basics.js'), 'utf8')), 'nothing saved on the device');

  if (stringsArg) {
    const S = JSON.parse(fs.readFileSync(stringsArg, 'utf8'));
    const seen = new Set();
    const walk = n => {
      if (n.nodeType === 1 && (n.hasAttribute('data-no-tr') || /^(SCRIPT|STYLE|svg)$/i.test(n.tagName))) return;
      if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t && /[A-Za-z]/.test(t)) seen.add(t); return; }
      n.childNodes.forEach(walk);
    };
    walk(scr);
    const dict = w.I18N_ES || {};
    const missing = [...seen].filter(t => !S[t] && !dict[t]);
    ok(missing.length === 0, `every English text shown has a translation (${seen.size} texts)` + (missing.length ? ': missing ' + JSON.stringify(missing) : ''));
    const langs = ['es', 'pt', 'fr', 'de', 'it'];
    ok(Object.values(S).every(v => langs.every(l => v[l] && !DASH.test(v[l]))), 'each string has all 5 languages, no dashes');
  }
  ok(errors.length === 0, 'no JS errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  dom.window.close();
}
{
  const { dom, d, errors } = await openApp('#basics');
  ok(d.getElementById('screen-basics').classList.contains('active'), 'rdydeck.com/#basics opens the guide');
  ok(errors.length === 0, 'no JS errors on #basics');
  dom.window.close();
}
console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);

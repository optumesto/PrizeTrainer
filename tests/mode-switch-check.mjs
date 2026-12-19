// The Casual and Expert switch at the top of the Grade and Odds tabs (js/v94-meta-stats.js, 3.8.3).
// This fails if: the switch is not put first in the Grade or Odds tab, the old mode card comes back at
// their foot, the row's CSS is missing, a string on the row or in What's New for 3.8.3 is missing from
// one of the 5 other languages, or any of that text holds a dash.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
let bad = 0;
const fail = m => { bad++; console.error('FAIL: ' + m); };

const src = read('js/v94-meta-stats.js');
if (!/const md94Bar = what =>/.test(src)) fail('md94Bar is missing.');
if (!/insertAdjacentHTML\('afterbegin', md94Bar\('grade'\)\)/.test(src)) fail('The switch is not put first in the Grade tab.');
if (!/insertAdjacentHTML\('afterbegin', md94Bar\('odds'\)\)/.test(src)) fail('The switch is not put first in the Odds tab.');
if (/md94Card\(/.test(src)) fail('The old mode card is still drawn at the foot of a tab.');
const html = read('index.html');
for (const sel of ['.md94-bar {', '.md94-bl {', '.md94-bar .st38-seg button {']) if (!html.includes(sel)) fail('CSS missing: ' + sel);

const core = read('js/core.js');
// 3.8.4 moved 3.8.3 to WHATS_PREV, which shows titles only, so its description is checked only while it is still in js/core.js.
const WN383_T = 'Changed: Casual and Expert Switch at the Top';
const WN383_D = "The Casual and Expert switch now sits at the top of each deck's Grade and Odds tabs, so it's quick to flip. The grade is the same in both.";
if (!/version: 'v3\.8\.3'/.test(core) || !core.includes(WN383_T)) fail("What's New for 3.8.3 was not found in js/core.js.");
const strs = ['Stats Mode', 'Casual', 'Expert', WN383_T].concat(core.includes(WN383_D) ? [WN383_D] : []);

const ctx = {};
vm.createContext(ctx);
const run = f => { try { vm.runInContext(read(f).replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx); } catch (e) { /* page code, after the dictionaries */ } };
run('js/i18n.js');
ctx.I18N_MORE = ctx.I18N_MORE || {};
for (const l of ['fr', 'de', 'it']) run(`js/i18n-${l}.js`);
const dicts = { es: ctx.I18N_ES, pt: ctx.I18N_PT, fr: ctx.I18N_MORE.fr && ctx.I18N_MORE.fr.dict, de: ctx.I18N_MORE.de && ctx.I18N_MORE.de.dict, it: ctx.I18N_MORE.it && ctx.I18N_MORE.it.dict };
const DASH = /[\u2012\u2013\u2014\u2015]| - /;
for (const s of strs) {
  if (DASH.test(s)) fail('Dash in English: ' + s);
  for (const l in dicts) {
    const d = dicts[l];
    if (!d) { fail(`No ${l} dictionary.`); continue; }
    if (!(s in d)) fail(`${l} is missing: ${s}`);
    else if (DASH.test(d[s])) fail(`Dash in ${l}: ${d[s]}`);
  }
}
if (bad) { console.error(`${bad} mode switch check(s) failed.`); process.exit(1); }
console.log(`${strs.length} strings in 5 languages.`);
console.log('All mode switch checks pass.');

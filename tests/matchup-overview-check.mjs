// Best and Worst Matchups check: node tests/matchup-overview-check.mjs
// The Notes tab's Best and Worst Matchups (js/v99-matchup-overview.js, 3.8.2). This fails if:
//   1. the pick keeps a mirror or a matchup under the floor, or orders or splits the lists wrong;
//   2. a string the section shows has no translation in one of the 5 other languages;
//   3. a changed file has an em or en dash.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
let bad = 0;
const fail = m => { bad++; console.log('FAIL ' + m); };

// 1. The pick, run without a page.
const src = read('js/v99-matchup-overview.js');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src.split('/** The deck type a saved list')[0].replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
const R = (id, w, l, t) => ({ id, r: [w, l, t || 0] });
{
  // 8 decks: me (mirror), one under the floor, six that count.
  const rows = [R('me', 50, 50), R('thin', 15, 2), R('a', 70, 30), R('b', 60, 40), R('c', 55, 45), R('d', 45, 55), R('e', 40, 60), R('f', 30, 70)];
  const p = ctx.mo99Pick(rows, 'me', 20, 3);
  const ids = x => x.map(y => y.id).join(',');
  if (ids(p.best) !== 'a,b,c') fail(`best should be a,b,c, got ${ids(p.best)}.`);
  if (ids(p.worst) !== 'f,e,d') fail(`worst should be f,e,d (worst first), got ${ids(p.worst)}.`);
  if (p.all !== 6) fail(`6 matchups count, got ${p.all}.`);
  if (rows.some(r => r.id === 'me' || r.id === 'thin') && [...p.best, ...p.worst].some(x => x.id === 'me' || x.id === 'thin')) fail('the mirror or a matchup under 20 matches was kept.');
  const q = ctx.mo99Pick([R('a', 12, 8), R('b', 10, 10)], 'me', 20, 3);
  if (q.all !== 2 || q.best[0].p !== 0.6) fail('exactly 20 matches should count.');
  // Fewer than 6: the lists split, no matchup in both.
  const s = ctx.mo99Pick([R('a', 70, 30), R('b', 60, 40), R('c', 40, 60)], 'me', 20, 3);
  if (ids(s.best) !== 'a,b' || ids(s.worst) !== 'c') fail(`3 matchups should split 2 best and 1 worst, got ${ids(s.best)} / ${ids(s.worst)}.`);
  const one = ctx.mo99Pick([R('a', 70, 30)], 'me', 20, 3);
  if (one.best.length !== 1 || one.worst.length) fail('one matchup should show as best only.');
  if (ctx.mo99Pick([R('other', 90, 10)], 'me', 20, 3).all !== 0) fail('the Other bucket was kept as a matchup.');
  if (ctx.mo99Pick([], 'me', 20, 3).all !== 0) fail('no rows should give nothing.');
  // Ties count as matches, not wins.
  const t = ctx.mo99Pick([R('a', 10, 10, 20)], 'me', 20, 3);
  if (t.best[0].n !== 40 || t.best[0].p !== 0.25) fail('ties should count as matches, not wins.');
}

// 2. Every English string the section shows has a translation in ES, PT, FR, DE and IT.
const strs = new Set(['Best and Worst Matchups', 'Best Matchups', 'Worst Matchups', 'Against', 'Win rate', 'Matches', 'Written for', 'Deck type:', 'Loading…', 'Deck guide notes are in English.', 'Added: Best and Worst Matchups in Notes']);
for (const m of src.matchAll(/'([A-Z][^'\\]*(?:\\.[^'\\]*)*)'/g)) {
  const s = m[1].replace(/\\'/g, "'");
  if (/[a-z]/.test(s) && / /.test(s) && !/[<>=(){}#[\]]|^\w+:/.test(s)) strs.add(s);
}
for (const m of src.matchAll(/>([A-Z][^<>${}`]*[a-z.:])</g)) if (/ /.test(m[1])) strs.add(m[1].trim());
// The source line is one text node: each source sentence with the tie sentence after it.
const TIES = ' Ties count as not won, and mirror matches are left out.';
for (const s of [...strs]) if (/^From the /.test(s) && !s.endsWith(TIES)) { strs.delete(s); strs.add(s + TIES); }
strs.delete(TIES.trim());
const core = read('js/core.js');
// 3.8.3 moved 3.8.2 to WHATS_PREV, which shows titles only, so its description is checked only while it is still in js/core.js.
const WN382 = "Each deck's Notes tab now shows its 3 best and 3 worst matchups from tournament results, with the number of matches, and a deck guide's plan where there is one.";
if (!/version: 'v3\.8\.2'/.test(core)) fail("What's New for 3.8.2 was not found in js/core.js.");
if (core.includes(WN382)) strs.add(WN382);
const dctx = {};
vm.createContext(dctx);
const run = f => { try { vm.runInContext(read(f).replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), dctx); } catch (e) { /* page code, after the dictionaries */ } };
run('js/i18n.js');
for (const l of ['fr', 'de', 'it']) run(`js/i18n-${l}.js`);
const dicts = { es: dctx.I18N_ES, pt: dctx.I18N_PT, fr: dctx.I18N_MORE.fr && dctx.I18N_MORE.fr.dict, de: dctx.I18N_MORE.de && dctx.I18N_MORE.de.dict, it: dctx.I18N_MORE.it && dctx.I18N_MORE.it.dict };
let checked = 0;
for (const s of strs) {
  for (const [l, d] of Object.entries(dicts)) {
    if (!d || !(s in d)) fail(`"${s}" has no ${l.toUpperCase()} translation.`);
    else if (d[s] === s && !/^(Matches|Matchup)/.test(s)) fail(`"${s}" is left in English in ${l.toUpperCase()}.`);
  }
  checked++;
}

// 3. No em or en dashes in the files this change touches.
for (const f of ['js/v99-matchup-overview.js', 'js/i18n.js', 'js/i18n-fr.js', 'js/i18n-de.js', 'js/i18n-it.js', 'CHANGES.md', 'tests/matchup-overview-check.mjs']) {
  if (/[\u2013\u2014]/.test(read(f))) fail(`${f} has an em or en dash.`);
}

console.log(`${checked} section strings in 5 languages.`);
console.log(bad ? `${bad} failed.` : 'All Best and Worst Matchups checks pass.');
process.exit(bad ? 1 : 0);

// Top Cut Prep check: node tests/top-cut-check.mjs
// Top Cut Prep (js/v98-top-cut.js, 3.8.0) reads top-cut.json, built from deck-guides.json by
// top-cut-data.mjs. This fails if:
//   1. top-cut.json is out of date (run node top-cut-data.mjs);
//   2. the Matchup Note lookup picks the wrong note, or misses a family note;
//   3. a string the screen shows has no translation in one of the 5 other languages;
//   4. the Tournament Rules entries in rulings.json lack a known source or attach to cards;
//   5. a changed file has an em or en dash.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
let bad = 0;
const fail = m => { bad++; console.log('FAIL ' + m); };

// 1. top-cut.json is current.
try { execFileSync('node', ['top-cut-data.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' }); }
catch (e) { fail('top-cut.json is out of date. Run node top-cut-data.mjs.'); }

// 2. The pure parts of the screen, run without a page.
const src = read('js/v98-top-cut.js');
const pure = src.split('// ─── Pure parts')[1].split('// ─── Each side')[0].replace(/^[^\n]*\n/, '');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(pure.replace(/^const /gm, 'var '), ctx);
const G = JSON.parse(read('top-cut.json'));
const mu = JSON.parse(read('matchups.json'));
const NAMES = {};
for (const a of mu.archetypes || mu.decks || []) NAMES[a.id] = a.name;
const names = id => NAMES[id] || id;
let exact = 0;
for (const [mine, g] of Object.entries(G.decks)) {
  for (const opp of Object.keys(g.vs)) {
    const r = ctx.tc98Note(G, mine, opp, names);
    if (!r || r.note !== g.vs[opp] || r.for) fail(`${mine} vs ${opp}: the exact Matchup Note was not picked.`);
    else exact++;
  }
}
// A family note: a guide note on a shorter deck type name covers a longer one that contains it.
{
  const T = { decks: { a: { vs: { b: 'note on b' } } } };
  const N = { b: 'Dragapult', c: 'Dragapult Dusknoir', d: 'Gardevoir' };
  const r = ctx.tc98Note(T, 'a', 'c', id => N[id]);
  if (!r || r.note !== 'note on b' || r.for !== 'b') fail('a family note was not picked for a deck type that contains it.');
  if (ctx.tc98Note(T, 'a', 'd', id => N[id])) fail('a family note was picked for an unrelated deck type.');
  if (ctx.tc98Note(T, 'x', 'c', id => N[id])) fail('a note was found for a deck with no guide.');
}
for (const [p, want] of [[0.6, 'favored'], [0.52, 'slightly favored'], [0.5, 'even'], [0.47, 'slightly unfavored'], [0.4, 'unfavored']]) {
  if (!ctx.tc98Call(p).includes(' ' + want + ' ')) fail(`a ${p} win rate does not read as ${want}.`);
}

// 3. Every English string the screen shows has a translation in ES, PT, FR, DE and IT.
const strs = new Set();
for (const m of src.matchAll(/'([A-Z][^'\\]*(?:\\.[^'\\]*)*)'/g)) {
  const s = m[1].replace(/\\'/g, "'");
  if (/[a-z]/.test(s) && / /.test(s) && !/[<>=(){}#]|^\w+:/.test(s)) strs.add(s);
}
for (const m of src.matchAll(/>([A-Z][^<>${}`]*[a-z.:])</g)) if (/ /.test(m[1])) strs.add(m[1].trim());
for (const s of ['Top Cut Prep', 'Your Next Opponent', 'Written for', 'Key Cards', 'Playing Tips', 'Prize Race', 'Matchup Record']) strs.add(s);
// Run the dictionary files whole; anything that needs a page fails after the dictionaries are filled.
const run = f => { try { vm.runInContext(read(f).replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx); } catch (e) { /* page code, after the dictionaries */ } };
run('js/i18n.js');
for (const l of ['fr', 'de', 'it']) run(`js/i18n-${l}.js`);
const dicts = { es: ctx.I18N_ES, pt: ctx.I18N_PT, fr: ctx.I18N_MORE.fr && ctx.I18N_MORE.fr.dict, de: ctx.I18N_MORE.de && ctx.I18N_MORE.de.dict, it: ctx.I18N_MORE.it && ctx.I18N_MORE.it.dict };
let checked = 0;
for (const s of strs) {
  for (const [l, d] of Object.entries(dicts)) {
    if (!d || !(s in d)) fail(`"${s}" has no ${l.toUpperCase()} translation.`);
    else if (d[s] === s && !/^(Top Cut|Matchup)/.test(s)) fail(`"${s}" is left in English in ${l.toUpperCase()}.`);
  }
  checked++;
}

// 4. Tournament Rules entries.
const R = JSON.parse(read('rulings.json'));
const SRC = new Set(R.sources.map(s => s.id));
const tr = R.rulings.filter(r => /^tr-/.test(r.id));
if (tr.length < 10) fail(`only ${tr.length} Tournament Rules entries in rulings.json.`);
for (const r of tr) {
  if (!SRC.has(r.src)) fail(`${r.id}: source "${r.src}" is not in rulings.json sources.`);
  if (!r.where) fail(`${r.id}: no section given.`);
  if ((r.tags || []).length) fail(`${r.id}: has card tags, so it would show on card pages.`);
  if (r.topic !== 'Tournament Rules') fail(`${r.id}: topic is "${r.topic}".`);
}
if (!src.includes('#tr-phone') || !tr.some(r => r.id === 'tr-phone')) fail('the screen links a Tournament Rules entry that does not exist.');

// 5. No em or en dashes in the files this change touches.
for (const f of ['js/v98-top-cut.js', 'top-cut-data.mjs', 'top-cut.json', 'rulings.json', 'rulings-sources.md', 'js/i18n.js', 'js/i18n-fr.js', 'js/i18n-de.js', 'js/i18n-it.js', 'tests/top-cut-check.mjs']) {
  if (/[\u2013\u2014]/.test(read(f))) fail(`${f} has an em or en dash.`);
}

console.log(`${exact} exact Matchup Notes, ${checked} screen strings in 5 languages, ${tr.length} Tournament Rules entries.`);
console.log(bad ? `${bad} failed.` : 'All Top Cut Prep checks pass.');
process.exit(bad ? 1 : 0);

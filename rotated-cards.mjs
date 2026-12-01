// Builds rotated-cards.json: the names of Pokemon TCG cards that are NOT legal in Standard now.
// tests/standard-check.mjs reads it, so no guide, mode, tip or note can name a rotated card as
// advice without the check failing (3.6.29, after Iono and Arven slipped into text more than once).
//
// Two ways to run it:
//   PT_PTCG_DIR=dir node rotated-cards.mjs   full build: every card name in a local copy of
//                                             pokemon-tcg-data (all eras), minus every name in cards.json.
//   node rotated-cards.mjs                    weekly (refresh-data.yml, after build-cards.mjs): adds the
//                                             names that just left cards.json (compared with the last
//                                             committed copy) and drops any name that is legal again.
//
// A Pokemon name is left out when a legal card carries it as a whole word ("Dragapult" stays out
// because Dragapult ex is legal), since text uses the plain name for the deck or the ex. Trainer
// and Energy names go in as they are (the game's rule: same name, same card).
//
// Usage: node rotated-cards.mjs [rotated-cards.json] [cards.json]
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const OUT = process.argv[2] || 'rotated-cards.json';
const CARDS = process.argv[3] || 'cards.json';
const DIR = process.env.PT_PTCG_DIR || '';
const BASIC = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal'];

const clean = s => String(s || '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').replace(/ ([♀♂])/g, '$1').trim();
const cards = JSON.parse(await readFile(CARDS, 'utf8'));
const legal = new Set(cards.cards.map(c => clean(c.n)));
for (const e of BASIC) { legal.add(`Basic ${e} Energy`); legal.add(`${e} Energy`); }
const legalText = [...legal].join(' | ');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const inLegal = n => new RegExp(`(?<![\\w'])${esc(n)}(?![\\w'])`).test(legalText);

let old = { names: [] };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch (_) {}
const kinds = new Map(Object.entries(old.kinds || {}));   // name -> P, T or E

if (DIR) {
  for (const f of await readdir(`${DIR}/cards/en`)) {
    if (!f.endsWith('.json')) continue;
    for (const c of JSON.parse(await readFile(`${DIR}/cards/en/${f}`, 'utf8'))) {
      const n = clean(c.name);
      if (!kinds.has(n)) kinds.set(n, c.supertype === 'Pokémon' ? 'P' : c.supertype === 'Energy' ? 'E' : 'T');
    }
  }
} else {
  let prev = null;
  try { prev = JSON.parse(execFileSync('git', ['show', `HEAD:${CARDS}`], { encoding: 'utf8', maxBuffer: 64 << 20 })); } catch (_) {}
  if (!prev) { console.log('No committed cards.json to compare with; rotated list kept.'); }
  else for (const c of prev.cards) { const n = clean(c.n); if (!legal.has(n) && !kinds.has(n)) kinds.set(n, c.k || 'T'); }
}

const names = [...kinds.keys()]
  .filter(n => !legal.has(n))
  .filter(n => kinds.get(n) !== 'P' || !inLegal(n))
  .sort((a, b) => a.localeCompare(b));
const keptKinds = Object.fromEntries(names.map(n => [n, kinds.get(n)]));
const added = names.filter(n => !(old.names || []).includes(n));
const dropped = (old.names || []).filter(n => !names.includes(n));

const out = {
  schema: 1,
  asOf: cards.asOf,
  firstLegal: cards.firstLegal,
  note: 'Card names not legal in Standard now, for tests/standard-check.mjs. Built by rotated-cards.mjs from pokemon-tcg-data and cards.json. A Pokemon name a legal card carries as a word (Dragapult, for Dragapult ex) is left out.',
  names,
  kinds: keptKinds,
};
const text = JSON.stringify(out, null, 0).replace(/,"/g, ',\n"') + '\n';
let before = '';
try { before = await readFile(OUT, 'utf8'); } catch (_) {}
if (before.replace(/"asOf":"[^"]*",?/, '') === text.replace(/"asOf":"[^"]*",?/, '')) { console.log(`rotated-cards.json unchanged (${names.length} names).`); process.exit(0); }
await writeFile(OUT, text);
console.log(`rotated-cards.json: ${names.length} names, ${added.length} added${added.length ? ' (' + added.slice(0, 20).join(', ') + (added.length > 20 ? ', ...' : '') + ')' : ''}, ${dropped.length} legal again${dropped.length ? ' (' + dropped.join(', ') + ')' : ''}.`);

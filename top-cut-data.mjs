// 3.8.0: writes top-cut.json, the guide notes Top Cut Prep (js/v98-top-cut.js) reads.
// For each deck guide in deck-guides.json: its title, lead, key cards, Playing Tips and Matchup Notes, with
// each Matchup Note keyed by the other deck's id in matchups.json. Words are copied from deck-guides.json
// unchanged (our own words). The app does not read deck-guides.json, which is much larger.
//
// Usage: node top-cut-data.mjs          writes top-cut.json
//        node top-cut-data.mjs --check  fails if top-cut.json is out of date (tests/top-cut-check.mjs runs this)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const read = f => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));

export const tcNorm = s => String(s || '').toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** top-cut.json's content from the guides and matchups. Throws when a Matchup Note names a deck it can't find. */
export function buildTopCut(guides, mu) {
  const byTitle = Object.fromEntries(guides.decks.map(d => [tcNorm(d.title), d.id]));
  const byName = Object.fromEntries((mu.decks || []).map(d => [tcNorm(d.name), d.id]));
  const decks = {};
  for (const d of guides.decks) {
    const vs = {};
    for (const [name, note] of d.vs || []) {
      const id = byTitle[tcNorm(name)] || byName[tcNorm(name)];
      if (!id) throw new Error(`${d.id}: Matchup Note for "${name}" matches no deck in deck-guides.json or matchups.json`);
      vs[id] = note;
    }
    decks[d.id] = { title: d.title, lead: d.lead || '', keys: (d.keys || []).slice(0, 6), tips: d.tips || [], vs };
  }
  return { schema: 1, note: 'Written by top-cut-data.mjs from deck-guides.json. Do not edit by hand.', decks };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const out = JSON.stringify(buildTopCut(read('deck-guides.json'), read('matchups.json'))) + '\n';
  const file = path.join(ROOT, 'top-cut.json');
  if (process.argv.includes('--check')) {
    if (!existsSync(file) || readFileSync(file, 'utf8') !== out) { console.error('top-cut.json is out of date. Run node top-cut-data.mjs'); process.exit(1); }
    console.log('top-cut.json is up to date.');
  } else { writeFileSync(file, out); console.log(`Wrote top-cut.json (${out.length.toLocaleString('en-US')} bytes).`); }
}

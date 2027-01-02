// expanded-cards.json: every Expanded legal card, for Edit Deck's Add a Card search on an Expanded deck.
// 3.6.31: Add a Card found only Standard cards (cards.json), so an Expanded deck could not search for an
// older card. This file lists each Expanded card once (reprints count once, as in cards.json), with the
// set code and number lists use (the app's SET_MAP in js/tcg-enrich.js), so a card added from it reads
// like any pasted line. Cards from sets SET_MAP does not know (McDonald's, Trainer Galleries) are left
// out; the main set print of the same card is there. Basic Energy is left out: cards.json has it.
//
// Source: pokemon-tcg-data (github.com/PokemonTCG/pokemon-tcg-data), sets/en.json and one cards file
// per Expanded set (about 110 files). Expanded only changes when a set comes out or at rotation, so run
// this after a new set or a rotation, not weekly. A new Standard set is searchable before that anyway:
// the app adds cards.json's cards to this list.
//
//   node expanded-cards.mjs [out.json]          read from raw.githubusercontent.com
//   PT_PTCG_DIR=dir node expanded-cards.mjs     read sets/en.json and cards/en/*.json from a local copy
import { readFile, writeFile } from 'node:fs/promises';

const OUT = process.argv[2] || 'expanded-cards.json';
const PTCG = 'https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master';
const DIR = process.env.PT_PTCG_DIR || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getJSON(path) {
  if (DIR) { try { return JSON.parse(await readFile(`${DIR}/${path}`, 'utf8')); } catch (_) { return null; } }
  await sleep(250);
  const r = await fetch(`${PTCG}/${path}`, { headers: { 'User-Agent': 'card-data-build/1.0' }, signal: AbortSignal.timeout(30000) });
  if (r.status === 429) throw new Error('rate limited, stopping');
  return r.ok ? r.json() : null;
}

// Set id -> set code: the set's own code (sets/en.json), else the app's map, so a card added here matches what lists write.
const enrich = await readFile(new URL('./js/tcg-enrich.js', import.meta.url), 'utf8');
const mapSrc = (enrich.match(/const SET_MAP = \{([\s\S]*?)\n\};/) || [])[1] || '';
const CODE = {};
for (const m of mapSrc.matchAll(/'?([A-Z0-9]+)'?\s*:\s*'([a-z0-9]+)'/g)) if (!CODE[m[2]]) CODE[m[2]] = m[1];
if (!Object.keys(CODE).length) throw new Error('SET_MAP not found in js/tcg-enrich.js');

const RARITY = ['Common', 'Uncommon', 'Rare', 'Double Rare', 'Rare Holo', 'Promo', 'ACE SPEC Rare', 'Ultra Rare', 'Illustration Rare', 'Shiny Rare', 'Special Illustration Rare', 'Shiny Ultra Rare', 'Hyper Rare', 'Mega Hyper Rare'];
const rank = r => { const i = RARITY.indexOf(r || ''); return i < 0 ? 9 : i; };
const clean = (s, max) => String(s == null ? '' : s).replace(/[<>`\u0000-\u001f]/g, ' ').replace(/[–—]/g, '-').replace(/\s+/g, ' ').replace(/ ([♀♂])/g, '$1').trim().slice(0, max || 80);
const TK = { Item: 'I', Supporter: 'S', Stadium: 'D', 'Pokémon Tool': 'O' };

// Lists write a promo set as SVP, SWP and so on, not TCG Live's PR- codes.
const PROMO = { 'PR-SV': 'SVP', 'PR-SW': 'SWP', 'PR-SM': 'SMP', 'PR-XY': 'XYP', 'PR-BLW': 'BWP' };
// Galleries, vaults, McDonald's and the Futsal set share a code with a main set or have none; their cards'
// main set prints are there.
const SKIP = /^(mcd\d+|fut20|sma|swsh45sv|swsh\d+tg|swsh12pt5gg|me55c)$/;
const codeOf = set => {
  if (SKIP.test(set.id)) return '';
  const p = String(set.ptcgoCode || '').toUpperCase();
  return PROMO[p] || (/^[A-Z0-9]{2,5}$/.test(p) ? p : '') || CODE[set.id] || '';
};
// pokemon-tcg-data's longer names, as lists write them: "Battle Compressor Team Flare Gear" is Battle
// Compressor, and "Professor's Research (Professor Oak)" is Professor's Research.
const listName = n => n.replace(/ Team Flare (?:Hyper )?Gear$/, '').replace(/^(Professor's Research|Boss's Orders) \(.+\)$/, '$1');

const sets = await getJSON('sets/en.json');
if (!Array.isArray(sets)) throw new Error('sets/en.json did not load');
const groups = new Map();
let read = 0;
for (const set of sets) {
  if (!set || !set.legalities || set.legalities.expanded !== 'Legal') continue;
  const code = codeOf(set);
  if (!code) continue;
  const cards = await getJSON(`cards/en/${set.id}.json`);
  if (!Array.isArray(cards)) { console.log(`No cards file for ${set.id}.`); continue; }
  read++;
  for (const c of cards) {
    if (!c || !c.name || !c.number || !c.legalities || c.legalities.expanded !== 'Legal') continue;
    const sub = c.subtypes || [];
    const k = c.supertype === 'Pokémon' ? 'P' : c.supertype === 'Trainer' ? 'T' : c.supertype === 'Energy' ? 'E' : '';
    if (!k || (k === 'E' && sub.includes('Basic'))) continue;
    const n = listName(clean(c.name, 60));
    if (/[^\x20-\x7e\u00c0-\u017f\u2640\u2642\u25c7]/.test(n)) continue;   // a name in another script
    const e = { n, k };
    if (k === 'P') {
      e.st = sub.includes('Stage 2') ? 2 : sub.includes('Stage 1') ? 1 : 0;
      if (+c.hp) e.hp = +c.hp;
      const w = [...(c.abilities || []), ...(c.attacks || [])].map(a => clean(a.name, 40)).filter(Boolean).join(', ');
      if (w) e.w = w;
    } else if (k === 'T') {
      // A "Tool" whose text never attaches it is an Item (Adventure Lantern is listed as a Tool), as in build-cards.mjs.
      const txt = (c.rules || []).join(' ').trim(), notTool = txt && !/\battach/i.test(txt);
      const t = sub.map(s => TK[s] === 'O' && notTool ? 'I' : TK[s]).find(Boolean);
      if (t) e.tk = t;
    }
    if (sub.includes('ACE SPEC')) e.ace = 1;
    // One row per card: the same name, kind and (for a Pokémon) the same HP and attacks.
    const key = [n.toLowerCase(), k, e.hp || '', (e.w || '').toLowerCase()].join('|');
    const print = { set: code, num: clean(c.number, 8), rar: rank(c.rarity), promo: /^PR-|P$/.test(code) ? 1 : 0, date: set.releaseDate || '' };
    const g = groups.get(key);
    if (g) g.prints.push(print); else groups.set(key, { e, prints: [print] });
  }
}
const out = [];
for (const { e, prints } of groups.values()) {
  // The print to show: not a promo if there is another, the plainest rarity, then the newest set.
  prints.sort((a, b) => (a.promo - b.promo) || (a.rar - b.rar) || (b.date > a.date ? 1 : b.date < a.date ? -1 : 0) || (parseInt(a.num, 10) - parseInt(b.num, 10)));
  e.s = prints[0].set; e.no = prints[0].num;
  out.push(e);
}
out.sort((a, b) => a.n.localeCompare(b.n) || (a.s + a.no).localeCompare(b.s + b.no));
if (out.length < 5000) throw new Error(`Only ${out.length} cards from ${read} sets; not writing.`);
const file = {
  schema: 1,
  asOf: new Date().toISOString().slice(0, 10),
  note: 'Expanded legal cards for Edit Deck\'s Add a Card search on an Expanded deck, one per card (reprints count once), built by expanded-cards.mjs from pokemon-tcg-data. Basic Energy is in cards.json. Keys: n name, k P/T/E, s set, no number, st stage, hp, w Ability and attack names, tk Trainer kind (I Item, S Supporter, D Stadium, O Tool), ace ACE SPEC.',
  cards: out,
};
await writeFile(OUT, '{' + Object.entries(file).filter(([k]) => k !== 'cards').map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')
  + ',\n"cards":[' + out.map(e => JSON.stringify(e)).join(',\n') + ']}\n');
console.log(`Wrote ${OUT}: ${out.length} cards from ${read} sets.`);

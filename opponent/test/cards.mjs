// Card records for the opponent tests: the pokemontcg.io responses saved in tests/grade-cards.json.gz
// and the tournament lists in tests/grade-lists.json. Nothing here goes online.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const E = require('../../puzzle/engine.js');
const TE = require('../../js/tcg-enrich.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const TYPES = { G: 'Grass', R: 'Fire', W: 'Water', L: 'Lightning', P: 'Psychic', F: 'Fighting', D: 'Darkness', M: 'Metal' };
export const normName = n => String(n).replace(/[‘’]/g, "'").replace(/^Basic \{(\w)\} Energy$/, (_, t) => TYPES[t] + ' Energy').trim();

const cache = JSON.parse(gunzipSync(readFileSync(join(root, 'tests', 'grade-cards.json.gz'))).toString());
const byName = new Map(), byId = new Map();
for (const v of Object.values(cache)) {
  if (v.s !== 200 || !v.b) continue;
  let d; try { d = JSON.parse(v.b).data; } catch (_) { continue; }
  for (const c of [].concat(d || [])) if (c && c.supertype) {
    const k = normName(c.name); if (!byName.has(k) || (c.attacks || c.rules || c.abilities)) byName.set(k, c);
    // One printing can be saved by several requests, some with fewer fields: they are the same card, so merge them.
    if (c.id) byId.set(c.id, Object.assign(byId.get(c.id) || {}, c));
  }
}
const base = n => { const s1 = byName.get(normName(n)); return s1 ? s1.evolvesFrom : null; };
const engine = (r, key) => { const c = E.cardFromApi(r, { base }); c.key = key; return c; };

// Each list names its printing (Limitless set code and number). Different printings of one name can be
// different cards (Greninja ex TWM 106 is not 30C 21), so a printing is read from its own saved record.
const LISTS = JSON.parse(readFileSync(join(root, 'tests', 'grade-lists.json'), 'utf8'));
const SETS = Object.assign({}, TE.SET_MAP);
{ // Set codes newer than SET_MAP, learned from the saved records the way the app learns them from the API.
  const votes = {};
  for (const l of LISTS) for (const e of l.cards) {
    if (!e.set || SETS[e.set]) continue;
    for (const [id, r] of byId) if (id.endsWith('-' + e.number) && normName(r.name) === normName(e.name)) { const v = votes[e.set] = votes[e.set] || {}; const sid = id.slice(0, -(String(e.number).length + 1)); v[sid] = (v[sid] || 0) + 1; }
  }
  for (const [code, v] of Object.entries(votes)) SETS[code] = Object.entries(v).sort((a, b) => b[1] - a[1])[0][0];
}
const recordOf = e => { const sid = e.set && e.number && SETS[e.set], r = sid && byId.get(sid + '-' + e.number); return r && normName(r.name) === normName(e.name) ? r : byName.get(normName(e.name)) || null; };
// What makes two printings play the same: everything the engine reads, not the picture.
const sig = c => JSON.stringify(Object.assign({}, c, { key: 0, img: 0 }));
const printKey = e => normName(e.name) + '|' + (e.set || '') + '|' + (e.number || '');
const keyOfPrint = new Map(), engineCards = new Map();
/** Each card key's printing in the lists, [set, number], so Sparring can show the card's picture. */
export const prints = new Map();
{
  const H = E.internals.HALVES, names = new Map();
  for (const l of LISTS) for (const e of l.cards) {
    const r = recordOf(e); if (!r) continue;
    const n = normName(e.name);
    // A two-half Stadium is one card by name; the engine splits its halves (engine.js HALVES).
    const v = H[n.toLowerCase()] != null ? 'halves' : sig(engine(r, n));
    const g = names.get(n) || new Map(); names.set(n, g);
    const x = g.get(v) || { copies: 0, prints: new Map() }; g.set(v, x);
    x.copies += e.count || 0;
    const pk = printKey(e), p = x.prints.get(pk) || { e, r, copies: 0 }; p.copies += e.count || 0; x.prints.set(pk, p);
  }
  for (const [n, g] of names) {
    // The most-played version keeps the plain name as its key; another version is keyed by its printing.
    const vs = [...g.values()].sort((a, b) => b.copies - a.copies);
    vs.forEach((x, i) => {
      const ps = [...x.prints.values()];
      const left = E.internals.HALVES[n.toLowerCase()];
      const top = (left != null && ps.find(p => +p.e.number === left)) || ps.slice().sort((a, b) => b.copies - a.copies)[0];
      const key = i === 0 ? n : n + ' (' + top.e.set + ' ' + top.e.number + ')';
      engineCards.set(key, engine(top.r, key));
      if (top.e.set && top.e.number) prints.set(key, [top.e.set, String(top.e.number)]);
      for (const pk of x.prints.keys()) keyOfPrint.set(pk, key);
    });
  }
}
/** The saved record a list row ({ name, set, number }) plays: its own printing's, else the one saved by name. */
export const record = recordOf;
/** A card key's list row, { name, set, number }, for reading that printing again (test/saved.mjs). */
export function rowOf(key) { const c = engineCards.get(key), p = prints.get(key); return c ? { name: c.name, set: p && p[0], number: p && p[1] } : null; }
/** The engine card a list row plays: its own printing's record. */
export function printCard(e) {
  const k = keyOfPrint.get(printKey(e));
  return k ? engineCards.get(k) : card(e.name);
}
/** The engine card by name: the most-played printing in the lists, or the saved record for a name they don't play. */
export function card(name) {
  const k = normName(name);
  if (engineCards.has(k)) return engineCards.get(k);
  const r = byName.get(k);
  if (!r) return null;
  const c = engine(r, k);
  engineCards.set(k, c);
  return c;
}
/** Tournament lists as arrays of 60 engine cards. */
export function lists() {
  const L = LISTS;
  const out = [];
  for (const l of L) {
    const cards = []; let ok = true;
    for (const e of l.cards) { const c = printCard(e); if (!c) { ok = false; break; } for (let i = 0; i < e.count; i++) cards.push(c); }
    if (ok && cards.length === 60) out.push({ deck: l.deck, name: l.deckName, place: l.place, event: l.event, cards });
  }
  return out;
}

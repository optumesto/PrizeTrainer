// Adds what each meta deck attacks with, and what its attackers are Weak to, to matchups.json ("types"), for the
// Weakness part of Card Strength (js/v102-grade-criteria.js): node tests/field-types.mjs [matchups.json]
// Run weekly by .github/workflows/refresh-data.yml after top-lists.mjs. I read each deck's best tournament list
// (top-lists.json) with the app's own code, the same way it reads a player's list, so both sides are alike.
//   --from=<module>  read cards from a local stand-in (a module exporting fakeFetch(url)) where the APIs are blocked
// A list that cannot be read keeps the types it had. This never fails the refresh.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp } from './app-window.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const FILE = path.resolve(args.find(a => !a.startsWith('--')) || path.join(ROOT, 'matchups.json'));
const FROM = (args.find(a => a.startsWith('--from=')) || '').slice(7);
const upstream = FROM ? (await import(path.resolve(FROM))).fakeFetch : null;
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const lists = JSON.parse(fs.readFileSync(path.join(ROOT, 'top-lists.json'), 'utf8')).decks;

const { w, asked } = await openApp(upstream);
const own = w.eval(`(async function (id, text) {
  const cards = await Promise.all(parseDeckList(text).map(c => fetchCardImage(c)));
  const cov = await enrichDeckCards(cards);
  if (!cov || (cov.total && cov.resolved / cov.total < 0.9)) return null;
  const deck = { id: 'ft-' + id, name: id, cards, history: [], format: 'standard', coverage: cov, enrichVer: ENRICH_VER };
  mu60Data = null;
  const R = gradeDeck(deck);
  return JSON.stringify(g311Own(deck, R.via));
})`);
const types = {}, missed = [];
for (const d of data.decks) {
  let o = null;
  if (lists[d.id]) { try { o = JSON.parse(await own(d.id, lists[d.id].list)); } catch (_) {} }
  if (o && (Object.keys(o.t).length || Object.keys(o.w).length)) types[d.id] = o;
  else { if (data.types && data.types[d.id]) types[d.id] = data.types[d.id]; if (d.id !== 'other') missed.push(d.name); }
}
data.types = types;
fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + '\n');
console.log(`field types: ${Object.keys(types).length} of ${data.decks.length} decks${asked() ? `, ${asked()} card requests` : ''}${missed.length ? ', not read this week: ' + missed.join(', ') : ''}`);
process.exit(0);

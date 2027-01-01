// Adds each list's grade to rogue-lists.json (Rogue Decks, 3.9.0): node tests/rogue-grades.mjs [rogue-lists.json]
// Run weekly by .github/workflows/refresh-data.yml after rogue-lists.mjs. I grade every list with the app's own
// code and this week's matchups.json, builder.json and meta-cards.json, so a row shows the number the sheet works
// out on a player's device. Card data comes from the same card APIs the app reads, at a gentle pace.
//   --from=<module>  read cards from a local stand-in (a module exporting fakeFetch(url)) where the APIs are blocked
// A list that cannot be read keeps the grade it had, or shows N/A. This never fails the refresh.
// Needs jsdom, as grade-check.mjs does.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp } from './app-window.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const args = process.argv.slice(2);
const FILE = path.resolve(args.find(a => !a.startsWith('--')) || path.join(ROOT, 'rogue-lists.json'));
const FROM = (args.find(a => a.startsWith('--from=')) || '').slice(7);
const upstream = FROM ? (await import(path.resolve(FROM))).fakeFetch : null;
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const { w, asked } = await openApp(upstream);
w.__f = { mu: read('matchups.json'), b: read('builder.json'), mc: read('meta-cards.json') };
if (!w.eval('!!(mu60Data = mu60Validate(JSON.parse(window.__f.mu)))')) { console.log('rogue grades: matchups.json did not load, grades kept'); process.exit(0); }
w.eval('mu60Tried = true; g76Set(JSON.parse(window.__f.b)); g88Set(JSON.parse(window.__f.mc));');
const grade = w.eval('td91GradeList'), build = w.eval('PT_BUILD');
let done = 0;
const missed = [];
for (const d of data.decks) {
  let g = null;
  try { g = await grade('rg-' + d.id, d.name, d.list, d.id); } catch (_) {}
  if (g && g !== 'x' && Number.isFinite(g.o)) { d.g = { o: g.o, c: g.c, t: g.t, b: build }; done++; } else missed.push(d.name);
}
fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + '\n');
console.log(`rogue grades: ${done} of ${data.decks.length} lists graded${asked() ? `, ${asked()} card requests` : ''}${missed.length ? ', not read: ' + missed.join(', ') : ''}`);
process.exit(0);

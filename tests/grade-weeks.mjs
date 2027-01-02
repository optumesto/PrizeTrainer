// The check behind current matchups (week-now.mjs): for each past week, from the events before it alone, does a deck's
// win rate against that week's field call the next week's win rates better than its overall record does?
//   node tests/grade-weeks.mjs     offline, from .github/matchups-cache.json, a few seconds
// Prints the rank match (1 is the exact order, 0 is no link) per week and the average. It never fails and writes nothing.
import fs from 'node:fs';
import { weekNow } from '../week-now.mjs';

const C = JSON.parse(fs.readFileSync(new URL('../.github/matchups-cache.json', import.meta.url), 'utf8'));
const E = C.events.filter(e => !e.skip && (e.src || 'online') === 'online'), DAY = 86400000;
const add = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const rank = a => { const s = a.map((v, i) => i).sort((i, j) => a[i] - a[j]), r = []; for (let i = 0; i < s.length;) { let j = i; while (j + 1 < s.length && a[s[j + 1]] === a[s[i]]) j++; for (let k = i; k <= j; k++) r[s[k]] = (i + j) / 2; i = j + 1; } return r; };
const match = (x, y) => { const a = rank(x), b = rank(y), m = (a.length - 1) / 2; let s = 0, p = 0, q = 0; a.forEach((v, i) => { s += (v - m) * (b[i] - m); p += (v - m) ** 2; q += (b[i] - m) ** 2; }); return s / Math.sqrt(p * q); };
const last = E.reduce((a, e) => (e.date > a ? e.date : a), ''), first = E.reduce((a, e) => (e.date < a ? e.date : a), last);
const rows = [];
for (let from = add(last, -6); from >= add(first, 26); from = add(from, -7)) {
  const set = (C.sets || []).map(s => s.release).filter(r => r < add(from, -3)).pop() || null;
  const N = weekNow(E, set, from), to = add(from, 7), rec = {};
  for (const e of E) if (e.date >= from && e.date < to) for (const [k, r] of Object.entries(e.pairs)) { const [a, b] = k.split('|'); if (a === b) continue;
    (rec[a] = rec[a] || [0, 0])[0] += r[0]; (rec[b] = rec[b] || [0, 0])[0] += r[1]; rec[a][1] += r[0] + r[1]; rec[b][1] += r[0] + r[1]; }
  if (!N) continue;
  const ids = Object.keys(rec).filter(id => id !== 'other' && rec[id][1] >= 60 && N.decks[id]);
  if (ids.length < 12) continue;
  const y = ids.map(id => rec[id][0] / rec[id][1]);
  rows.push({ from, n: ids.length, all: match(ids.map(id => N.decks[id].wr[1]), y), now: match(ids.map(id => N.decks[id].wr[0]), y) });
}
rows.reverse().forEach(r => console.log(`week of ${r.from}: ${r.n} decks, overall record ${r.all.toFixed(2)}, against that week's field ${r.now.toFixed(2)}`));
const avg = k => rows.reduce((a, r) => a + r[k], 0) / rows.length;
console.log(`Average over ${rows.length} weeks: overall record ${avg('all').toFixed(3)}, against the week's field ${avg('now').toFixed(3)}. Better in ${rows.filter(r => r.now > r.all).length} of ${rows.length}.`);

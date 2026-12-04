// Builds meta-stats.json for RdyDeck's Meta Stats screen (3.7): the Matchup Grid, Trend Charts and the
// Bracket Predictor read it. It comes from the same Limitless events matchups.json is built from (the
// cache .github/matchups-cache.json), so it reads nothing new and asks Limitless nothing.
//
// refresh-matchups.mjs calls buildMetaStats() right after it builds matchups.json, with the same events.
// Run by hand: node meta-stats.mjs [meta-stats.json] [.github/matchups-cache.json] [matchups.json]
// rebuilds it from the cache and the window matchups.json says it covers.
//
// The file holds:
// - weeks: the window cut into 7 day spans, newest last, each [first day, last day, events, lists].
//   The first span can be short; a span with fewer than WEEK_MIN lists is left out.
// - trend: per deck (matchups.json's rows, Other left out), its share of all lists in each span, in
//   tenths of a percent: [id, name, [share, ...]].
// - grid: the GRID decks played most since the newest set came out (Other left out), and every pair's
//   record over the whole window, the same way matchups.json counts a match: [a, b, { source: [w, l, t] }],
//   from a's side. Mirrors, byes and no-shows are already left out of the cache.
// - sets: sets that came out inside the window, [code, name, day], so a chart can mark them.
// Nothing here feeds the grade.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const DAY = 86400000;
const GRID = 16;
const WEEK_MIN = 300;
const day = t => new Date(t).toISOString().slice(0, 10);

/**
 * events: the cache's events in the window. o: { since (ms), rows: [{ id, name }] matchups.json's decks,
 * newest: day the newest set came out, sets: [{ code, name, release }] }.
 */
export function buildMetaStats(events, o) {
  const rows = (o.rows || []).filter(d => d.id !== 'other');
  const known = new Set(rows.map(d => d.id));
  if (!events.length || rows.length < 4) return null;
  const last = Math.max(...events.map(e => Date.parse(e.date)));
  // 7 day spans ending on the newest event's day, back to the start of the window.
  const spans = [];
  for (let end = last; end >= o.since; end -= 7 * DAY) spans.unshift({ from: Math.max(o.since, end - 6 * DAY), to: end, events: 0, lists: 0, by: {} });
  const now = {};
  const pairs = {};
  for (const e of events) {
    const t = Date.parse(e.date);
    const s = spans.find(x => t >= x.from && t <= x.to);
    const src = e.src || 'online';
    if (s) s.events++;
    for (const [id, d] of Object.entries(e.decks || {})) {
      if (s) { s.lists += d.lists; s.by[id] = (s.by[id] || 0) + d.lists; }
      if (o.newest && e.date >= o.newest) now[id] = (now[id] || 0) + d.lists;
    }
    for (const [k, r] of Object.entries(e.pairs || {})) {
      const [a, b] = k.split('|');
      if (a === b) continue;
      const ab = ((pairs[a] = pairs[a] || {})[b] = pairs[a][b] || {});
      const ba = ((pairs[b] = pairs[b] || {})[a] = pairs[b][a] || {});
      const x = ab[src] || (ab[src] = [0, 0, 0]), y = ba[src] || (ba[src] = [0, 0, 0]);
      x[0] += r[0]; x[1] += r[1]; x[2] += r[2];
      y[0] += r[1]; y[1] += r[0]; y[2] += r[2];
    }
  }
  const weeks = spans.filter(s => s.lists >= WEEK_MIN);
  if (weeks.length < 2) return null;
  const trend = rows.map(d => [d.id, d.name, weeks.map(w => Math.round((w.by[d.id] || 0) / w.lists * 1000))])
    .filter(t => t[2].some(v => v >= 5));
  const ids = rows.map(d => d.id).sort((a, b) => (now[b] || 0) - (now[a] || 0) || rows.findIndex(d => d.id === a) - rows.findIndex(d => d.id === b)).slice(0, GRID);
  const grid = [];
  for (const a of ids) for (const b of ids) if (a !== b && pairs[a] && pairs[a][b]) grid.push([a, b, pairs[a][b]]);
  const first = weeks[0].from;
  return {
    schema: 1,
    asOf: day(Date.now()),
    since: day(first), until: day(last),
    note: 'Meta stats for RdyDeck, built weekly with matchups.json by refresh-matchups.mjs and meta-stats.mjs from the same Limitless events. Shares are tenths of a percent of all lists in each 7 day span. Grid records are [wins, losses, ties] per source over the whole window, mirrors left out.',
    weeks: weeks.map(w => [day(w.from), day(w.to), w.events, w.lists]),
    sets: (o.sets || []).filter(s => Date.parse(s.release) > first && Date.parse(s.release) <= last).map(s => [s.code, s.name, s.release]),
    trend,
    grid: { ids: ids.filter(id => known.has(id)), names: Object.fromEntries(ids.map(id => [id, rows.find(d => d.id === id).name])), pairs: grid },
  };
}

/** Write the file when something besides the date changed. Returns a note for the run log. */
export async function writeMetaStats(file, ms) {
  if (!ms) return 'meta-stats.json: too little data, kept last copy';
  let old = null;
  try { old = JSON.parse(await readFile(file, 'utf8')); } catch (_) {}
  if (old && JSON.stringify({ ...old, asOf: null }) === JSON.stringify({ ...ms, asOf: null })) return 'meta-stats.json: no change';
  await writeFile(file, JSON.stringify(ms) + '\n');
  return `meta-stats.json: ${ms.weeks.length} weeks, ${ms.trend.length} decks, grid of ${ms.grid.ids.length}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] || 'meta-stats.json';
  const cache = JSON.parse(await readFile(process.argv[3] || '.github/matchups-cache.json', 'utf8'));
  const mu = JSON.parse(await readFile(process.argv[4] || 'matchups.json', 'utf8'));
  const since = Date.parse(mu.since);
  const use = (cache.events || []).filter(e => !e.skip && Date.parse(e.date) >= since - DAY);
  const sets = cache.sets || [];
  const ms = buildMetaStats(use, { since, rows: mu.decks, newest: sets.length ? sets[sets.length - 1].release : null, sets });
  console.log(await writeMetaStats(out, ms));
}

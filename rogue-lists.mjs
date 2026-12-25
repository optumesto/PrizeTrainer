// Builds rogue-lists.json for RdyDeck's Rogue Decks screen (js/v100-rogue.js): decks few players bring
// that still made a Top 8. Run weekly by .github/workflows/refresh-data.yml, after top-lists.mjs, from
// the events matchups.json just used.
//
// What counts as rogue, the same way every week:
//   - The window is the ROGUE_DAYS days up to the newest event read.
//   - The deck is in under ROGUE_SHARE of all lists in that window. Measured over the same window, so a
//     deck leaves the screen once it catches on, and a deck from a new set is judged on how much it is played.
//   - It made Top 8 at an event with ROGUE_PLAYERS or more players in that window.
//   - Limitless's "Other" group (lists with no named deck) is left out.
// Each deck shows its best finish: the highest place, then the bigger event, then the newer one, then the
// event id, so the pick never wobbles. That list must be 60 cards and Standard legal (list-tools.mjs). A
// deck whose best list has not been read yet waits for the next run, so a lower finish is never called its best.
//
// Requests: none in a normal week, since refresh-matchups.mjs keeps the Top 8 lists of each event it reads
// in .github/rogue-cache.json. A list missing there is looked for in .github/top-lists-cache.json, and only
// then is its event read, at most MAX_CALLS a run, PT_PAUSE_MS apart. A 429 answer stops the run.
// The grades are added afterwards by tests/rogue-grades.mjs, with the app's own code.
import { readFile, writeFile } from 'node:fs/promises';
import { clean, legalCheck, topEight } from './list-tools.mjs';

const OUT = process.argv[2] || 'rogue-lists.json';
const CACHE = process.argv[3] || '.github/rogue-cache.json';
const MCACHE = process.argv[4] || '.github/matchups-cache.json';
const TCACHE = process.argv[5] || '.github/top-lists-cache.json';
const CARDS = process.argv[6] || 'cards.json';
export const ROGUE_DAYS = 28, ROGUE_SHARE = 0.005, ROGUE_PLAYERS = 64;
const MIN_LISTS = 2000;     // fewer lists than this in the window says too little about who plays what
const FINISHES = 5;         // finishes kept per deck
const UA = 'RdyDeck-data-refresh/1.0 (+https://rdydeck.com/)';
const LIMITLESS = process.env.PT_LIMITLESS || 'https://play.limitlesstcg.com/api';
const MAX_CALLS = Number(process.env.PT_ROGUE_CALLS) > 0 ? Number(process.env.PT_ROGUE_CALLS) : 30;
const PAUSE = Number(process.env.PT_PAUSE_MS) > 0 ? Number(process.env.PT_PAUSE_MS) : 3000;
const DAY = 86400000;

const day = t => new Date(t).toISOString().slice(0, 10);
const readJSON = async (f, fb) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch (_) { return fb; } };

/** Every rogue deck in the window, best finish first, from the events in matchups-cache.json. */
export function rogueDecks(events) {
  const use = events.filter(e => e && !e.skip && e.decks);
  if (!use.length) return null;
  const until = use.reduce((a, e) => e.date > a ? e.date : a, '');
  const since = day(Date.parse(until) - (ROGUE_DAYS - 1) * DAY);
  const win = use.filter(e => e.date >= since);
  const lists = {}, names = {};
  let total = 0;
  for (const e of win) for (const [id, d] of Object.entries(e.decks)) { lists[id] = (lists[id] || 0) + d.lists; names[id] = names[id] || d.name; total += d.lists; }
  const isRogue = id => id !== 'other' && lists[id] / total < ROGUE_SHARE;
  const by = {}, field = { rogue: [0, 0], rest: [0, 0] };
  let big = 0;
  for (const e of win) {
    if (!(e.players >= ROGUE_PLAYERS)) continue;
    big++;
    for (const [id, d] of Object.entries(e.decks)) {
      if (id === 'other') continue;
      // How often each side's lists make Top 8, for the line under the list.
      if (Array.isArray(d.pl)) { const f = field[isRogue(id) ? 'rogue' : 'rest']; f[0] += d.pl[0]; f[1] += d.pl[3]; }
      if (!isRogue(id)) continue;
      for (const [, place] of d.tops || []) if (place <= 8) (by[id] || (by[id] = [])).push({ place, players: e.players, date: e.date, event: e.name, src: e.src || 'online', tid: e.id });
    }
  }
  const best = (a, b) => a.place - b.place || b.players - a.players || b.date.localeCompare(a.date) || a.tid.localeCompare(b.tid);
  const decks = Object.entries(by).map(([id, f]) => ({ id, name: names[id], share: lists[id] / total, fin: f.sort(best) }));
  decks.sort((a, b) => best(a.fin[0], b.fin[0]));
  return { since, until, total, events: big, field, decks };
}

async function main() {
  const mcache = await readJSON(MCACHE, { events: [] }), tcache = await readJSON(TCACHE, { events: {} });
  const cache = await readJSON(CACHE, { schema: 1, events: {} }), old = await readJSON(OUT, null);
  const problem = legalCheck(await readJSON(CARDS, { cards: [] }));
  const R = rogueDecks(mcache.events || []);
  if (!R || R.total < MIN_LISTS) { console.log('rogue lists: too little data, kept last copy'); return; }
  cache.events = cache.events || {};
  /** The list that finished there: '' when it is not read yet, null when the event has none that can be used. */
  const textOf = (id, f) => {
    const e = cache.events[f.tid], t = tcache.events && tcache.events[f.tid];
    const hit = e && e.tops.find(x => x[0] === id && x[1] === f.place);
    if (hit) return hit[2];
    const d = t && t.decks && t.decks[id];
    if (d && d[0] === f.place) return d[2];
    return e ? null : '';
  };
  let calls = 0;
  const notes = [], waiting = [];
  const pick = () => {
    const out = [], want = [];
    waiting.length = 0;
    for (const d of R.decks) {
      for (const f of d.fin) {
        const text = textOf(d.id, f);
        if (text === '') { want.push(f.tid); waiting.push(d.name); break; }
        const why = text === null ? 'no list' : problem(text);
        if (why) { notes.push(`rogue lists: ${d.id} ${f.tid} skipped, ${why}`); continue; }
        out.push({ d, f, text });
        break;
      }
    }
    return { out, want };
  };
  let { out, want } = pick();
  if (!process.env.PT_OFFLINE) try {
    for (let round = 0; round < 4 && want.length; round++) {
      for (const tid of new Set(want)) {
        if (calls >= MAX_CALLS) throw new Error('request budget used up');
        calls++;
        if (!process.env.PT_NO_PAUSE) await new Promise(r => setTimeout(r, PAUSE));
        const r = await fetch(`${LIMITLESS}/tournaments/${encodeURIComponent(tid)}/standings`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
        if (r.status === 429) throw new Error('rate limited, stopping for this week');
        const ev = mcache.events.find(e => e.id === tid);
        cache.events[tid] = { date: ev.date, tops: r.ok ? topEight(await r.json()) : [] };
      }
      notes.length = 0;
      ({ out, want } = pick());
    }
  } catch (e) { notes.push('Limitless: ' + e.message); }
  // Events that left the window go, with a week to spare.
  const keep = day(Date.parse(R.since) - 7 * DAY);
  for (const [id, e] of Object.entries(cache.events)) if (!e || e.date < keep) delete cache.events[id];

  const was = new Map(((old && old.decks) || []).map(d => [d.id + '|' + d.list, d.g]));
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const next = {
    schema: 1, asOf: day(Date.now()), since: R.since, until: R.until, events: R.events, lists: R.total,
    rule: { days: ROGUE_DAYS, share: ROGUE_SHARE, players: ROGUE_PLAYERS }, field: R.field,
    note: 'Rogue Decks for RdyDeck: decks in under 0.5% of lists over the last 28 days that made Top 8 at a Limitless event with 64 or more players. Built weekly by rogue-lists.mjs. Data: Limitless TCG.',
    decks: out.map(({ d, f, text }) => {
      const fin = d.fin.filter(x => x !== f);
      const row = { id: d.id, name: d.name, share: r4(d.share), n: d.fin.length, place: f.place, players: f.players, event: clean(f.event, 80), date: f.date, src: f.src, list: text,
        more: fin.slice(0, FINISHES - 1).map(x => [x.place, x.players, x.date]) };
      const g = was.get(d.id + '|' + text);
      if (g) row.g = g;
      return row;
    }),
  };
  await writeFile(CACHE, JSON.stringify(cache) + '\n');
  const strip = d => JSON.stringify(d ? { ...d, asOf: null } : null);
  if (next.decks.length && strip(next) !== strip(old)) { await writeFile(OUT, JSON.stringify(next, null, 1) + '\n'); notes.push('rogue-lists.json updated'); }
  else notes.push('rogue-lists.json: no change');
  notes.push(`rogue lists: ${next.decks.length} of ${R.decks.length} decks, ${R.events} events, ${calls} requests${waiting.length ? ', still to read: ' + waiting.join(', ') : ''}`);
  console.log(notes.join('\n'));
}
if (process.argv[1] && import.meta.url === new URL('file://' + (await import('node:path')).resolve(process.argv[1])).href) await main();

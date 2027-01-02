// How each deck does against what people play right now, for matchups.json (refresh-matchups.mjs) and the
// check behind it (tests/grade-weeks.mjs). It works on the events in .github/matchups-cache.json and reads nothing else.
const DAY = 86400000;
const day = t => new Date(t).toISOString().slice(0, 10);

// 3.11.0, current matchups: every deck's win rate if it met this week's field. The overall record says how a deck
// did against whoever it met since the window opened; this weighs its record against each deck by how much that deck
// was played over the last NOW_DAYS days of online events. Checked week by week on 11 weeks of events: it called the
// next week's win rates better than the overall record did (see tests/grade-weeks.mjs).
// - s: the deck's share of lists in those days, in tenths of a percent.
// - wr: [win rate against this week's field, win rate over all games], both in tenths of a percent. Games since the
//   newest set count three times, as in the grade. A matchup with few games leans on how strong both decks are.
// - x: up to 6 of the most played opponents, [id, their share, win rate against them, games], the same units.
const NOW_DAYS = 7, NOW_LISTS = 300, NOW_K = 20, NOW_KM = 40, NOW_X = 6;
export function weekNow(events, newest, until) {
  const on = events.filter(e => (e.src || 'online') === 'online' && (!until || e.date < until));
  if (!on.length) return null;
  const last = on.reduce((a, e) => (e.date > a ? e.date : a), '');
  const from = day(Date.parse(last) - (NOW_DAYS - 1) * DAY);
  const n = {}; let total = 0;
  for (const e of on) if (e.date >= from) for (const [id, d] of Object.entries(e.decks)) { n[id] = (n[id] || 0) + d.lists; total += d.lists; }
  if (total < NOW_LISTS) return null;
  const vs = {};
  for (const e of on) {
    const w = newest && e.date >= newest ? 3 : 1;
    for (const [k, r] of Object.entries(e.pairs)) {
      const [a, b] = k.split('|'); if (a === b) continue;
      const ab = ((vs[a] = vs[a] || {})[b] = vs[a][b] || [0, 0, 0]), ba = ((vs[b] = vs[b] || {})[a] = vs[b][a] || [0, 0, 0]);
      const g = r[0] + r[1] + r[2];
      ab[0] += w * r[0]; ab[1] += w * g; ab[2] += g; ba[0] += w * r[1]; ba[1] += w * g; ba[2] += g;
    }
  }
  const all = {};
  for (const id in vs) { let w = 0, g = 0; for (const o in vs[id]) { w += vs[id][o][0]; g += vs[id][o][1]; } all[id] = (w + NOW_KM / 2) / (g + NOW_KM); }
  const odds = p => Math.log(p / (1 - p));
  const decks = {};
  for (const id in all) {
    let sum = 0, sh = 0; const x = [];
    for (const o in n) {
      if (o === id || !all[o]) continue;
      const r = vs[id][o] || [0, 0, 0], exp = 1 / (1 + Math.exp(odds(all[o]) - odds(all[id])));
      const p = (r[0] + NOW_K * exp) / (r[1] + NOW_K);
      sum += p * n[o]; sh += n[o]; x.push([o, Math.round(1000 * n[o] / total), Math.round(1000 * p), r[2]]);
    }
    if (!sh) continue;
    decks[id] = { s: Math.round(1000 * (n[id] || 0) / total), wr: [Math.round(1000 * sum / sh), Math.round(1000 * all[id])],
      x: x.filter(v => v[0] !== 'other').sort((a, b) => b[1] - a[1]).slice(0, NOW_X) };
  }
  return { info: { from, until: last, lists: total }, decks };
}

// 3.6.33: copy counts and What's Changing in meta-cards.json, on a made up event.
// node tests/copy-count-check.mjs
import { cardDigest, buildMetaCards, COPY_VERSION } from '../meta-cards.mjs';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const list = (techN, extra) => {
  const trainer = [{ name: 'Filler', count: 60 - techN - 4 - (extra ? 1 : 0) }];
  if (techN) trainer.push({ name: 'Tech', count: techN });
  if (extra) trainer.push({ name: 'Extra', count: 1 });
  return { pokemon: [{ name: 'Mon', count: 4, set: 'ABC', number: '1' }], trainer, energy: [] };
};
// Deck a: 6 players, Tech at 0, 1, 1, 2, 2, 2. Deck b: 6 players. Mirrors are left out.
const st = [];
const techs = [0, 1, 1, 2, 2, 2];
techs.forEach((n, i) => st.push({ player: 'a' + i, placing: i + 1, deck: { id: 'deck-a' }, decklist: list(n, i === 0) }));
for (let i = 0; i < 6; i++) st.push({ player: 'b' + i, placing: 7 + i, deck: { id: 'deck-b' }, decklist: list(0) });
const pairings = [];
// a0 (0 Tech) loses twice, a1 and a2 (1 Tech) win one and lose one, a3..a5 (2 Tech) win twice.
const res = { a0: [0, 0], a1: [1, 0], a2: [1, 0], a3: [1, 1], a4: [1, 1], a5: [1, 1] };
for (const [p, r] of Object.entries(res)) r.forEach((w, j) => pairings.push({ player1: p, player2: 'b' + j, winner: w ? p : 'b' + j }));
pairings.push({ player1: 'a0', player2: 'a1', winner: 'a0' });   // a mirror: not in the copy records
const d = cardDigest({ id: 't1', date: '2026-11-20' }, st, pairings);
ok(d.qv === COPY_VERSION, 'digest marked qv');
const a = d.decks['deck-a'];
ok(JSON.stringify(a.r) === '[8,4,0]', 'deck record without the mirror: ' + JSON.stringify(a.r));
const ti = d.k.indexOf('Tech'), mi = d.k.indexOf('Mon');
const tq = a.q.find(x => x[0] === ti);
ok(tq && JSON.stringify(tq.slice(1)) === '[[1,2,2,0],[2,6,0,0]]', 'Tech by count: ' + JSON.stringify(tq));
ok(!a.q.find(x => x[0] === mi), 'a card every list runs at one count is left out');
ok(a.q.find(x => x[0] === d.k.indexOf('Filler')), 'Filler changes count, so it is kept');

const opts = { since: '2026-11-01', newest: null, cols: ['deck-a', 'deck-b'], names: { 'deck-a': 'Deck A', 'deck-b': 'Deck B' } };
const mc = buildMetaCards([d, { ...d, id: 't2' }], opts);
const da = mc.decks.find(x => x.id === 'deck-a');
const tech = da.cards.find(c => c[0] === 'Tech');
ok(tech && JSON.stringify(tech[8]) === '[[0,0,4],[1,4,8],[2,12,12]]', 'Tech copies over 2 events: ' + JSON.stringify(tech && tech[8]));
ok(!da.cards.find(c => c[0] === 'Mon')[8], 'no copies row for a card at one count');
ok(JSON.stringify(da.rec) === '[16,8,0]' && da.copyEvents === 2, 'deck record and events');
// An older digest without qv adds nothing to copy counts.
const old = JSON.parse(JSON.stringify(d)); delete old.qv; old.id = 't3';
const mc2 = buildMetaCards([d, old], opts);
ok(mc2.decks.find(x => x.id === 'deck-a').copyEvents === 1, 'older digests are not counted');
ok(mc.copyMin === 20, 'copyMin in the file');

// What's Changing: deck-b grows in the last week.
const mk = (id, date, na, nb) => {
  const s = [];
  for (let i = 0; i < na; i++) s.push({ player: 'a' + i, placing: i + 1, deck: { id: 'deck-a' }, decklist: list(1) });
  for (let i = 0; i < nb; i++) s.push({ player: 'b' + i, placing: na + i + 1, deck: { id: 'deck-b' }, decklist: list(0, true) });
  return cardDigest({ id, date }, s, []);
};
const w = buildMetaCards([mk('w1', '2026-11-10', 150, 50), mk('w2', '2026-11-18', 100, 100)], opts);
ok(w.changes && w.changes.now.since === '2026-11-12' && w.changes.before.since === '2026-11-05', 'week windows: ' + JSON.stringify(w.changes && [w.changes.before, w.changes.now]));
const db = w.changes && w.changes.decks.find(x => x[0] === 'deck-b');
ok(db && db[2] === 0.25 && db[3] === 0.5 && db[1] === 'Deck B', 'deck share moved: ' + JSON.stringify(db));
const ce = w.changes && w.changes.cards.find(x => x[0] === 'Extra');
ok(ce && ce[1] === 'T' && ce[2] === 0.25 && ce[3] === 0.5, 'card share moved: ' + JSON.stringify(ce));
ok(!w.changes.cards.find(x => x[0] === 'Mon'), 'a card every list runs does not move');
ok(buildMetaCards([mk('w1', '2026-11-10', 50, 50), mk('w2', '2026-11-18', 100, 100)], opts).changes === null, 'too few lists in a week: no changes');

console.log(fail ? fail + ' failed' : 'copy count check: all passed');
process.exit(fail ? 1 : 0);

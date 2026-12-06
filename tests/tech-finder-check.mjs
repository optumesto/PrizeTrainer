// 3.7.4: Tech Finder data. meta-cards.json's per opponent copy counts (vs), on a made up event,
// checked against a count done straight from the lists and pairings.
// node tests/tech-finder-check.mjs            (made up events)
// node tests/tech-finder-check.mjs --real     (also rebuilds meta-cards.json from .github/cards-cache.json)
import { cardDigest, buildMetaCards, COPY_VERSION } from '../meta-cards.mjs';
import { readFileSync } from 'node:fs';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const list = (cards) => {
  const trainer = Object.entries(cards).filter(([, n]) => n).map(([name, count]) => ({ name, count }));
  const used = trainer.reduce((a, c) => a + c.count, 0) + 4;
  trainer.push({ name: 'Filler', count: 60 - used });
  return { pokemon: [{ name: 'Mon', count: 4, set: 'ABC', number: '1' }], trainer, energy: [] };
};
// Deck a: Catcher at 0, 0, 1, 1, 1, 2, 2, 2 (two counts when run), Stamp at 0 or 1 (one count when run).
const A = [[0, 0], [0, 1], [1, 0], [1, 1], [1, 1], [2, 0], [2, 1], [2, 1]];
const st = [];
A.forEach(([c, s], i) => st.push({ player: 'a' + i, placing: i + 1, deck: { id: 'deck-a' }, decklist: list({ Catcher: c, Stamp: s }) }));
for (let i = 0; i < 6; i++) st.push({ player: 'b' + i, placing: 9 + i, deck: { id: 'deck-b' }, decklist: list({ Other: i % 2 + 1 }) });
for (let i = 0; i < 6; i++) st.push({ player: 'c' + i, placing: 15 + i, deck: { id: 'deck-c' }, decklist: list({}) });
// Results from a fixed sequence, with ties.
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pairings = [];
const play = (p, q) => { const x = rnd(); pairings.push({ player1: p, player2: q, winner: x < 0.08 ? '0' : x < 0.54 ? p : q }); };
for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { play('a' + i, 'b' + j); if ((i + j) % 2) play('c' + j, 'a' + i); }
for (let i = 0; i < 6; i++) play('b' + i, 'c' + i);
play('a0', 'a7'); play('a2', 'a5');   // mirrors: never counted
pairings.push({ player1: 'a1', player2: 'b0', winner: -1 });   // a double loss: left out

const d = cardDigest({ id: 't0', date: '2026-11-20' }, st, pairings);
ok(d.qv === COPY_VERSION && COPY_VERSION === 2, 'digest marked qv 2');
const da = d.decks['deck-a'], ci = d.k.indexOf('Catcher'), si = d.k.indexOf('Stamp');
ok(da.o && da.o['deck-b'] && da.o['deck-c'], 'o has both opponents');
const oc = da.o['deck-b'].find(x => x[0] === ci);
ok(oc && oc.length === 5 && oc[1] === 1, 'o keeps Catcher at 1 and leaves out 2, its highest count: ' + JSON.stringify(oc));
ok(!da.o['deck-b'].find(x => x[0] === si), 'o leaves out Stamp, run at one count');

// The count done straight from the lists: per opponent, the record at each count of a card.
const deckOf = Object.fromEntries(st.map(s => [s.player, s]));
const count = (name, n) => (s => { const c = s.decklist.trainer.find(x => x.name === name); return c ? c.count : 0; });
const direct = (name, opp, k) => {
  const m = new Map();
  for (const x of pairings) {
    if (x.winner === -1) continue;
    for (const [me, op] of [[x.player1, x.player2], [x.player2, x.player1]]) {
      if (deckOf[me].deck.id !== 'deck-a' || deckOf[op].deck.id !== opp) continue;
      const n = count(name)(deckOf[me]), r = m.get(n) || [0, 0];
      r[0] += x.winner === me ? 1 : 0; r[1]++; m.set(n, r);
    }
  }
  return [...m].sort((a, b) => a[0] - b[0]).flatMap(([n, r]) => [n, r[0] * k, r[1] * k]);
};

const opts = { since: '2026-11-01', newest: null, cols: ['deck-a', 'deck-b', 'deck-c', 'other'], names: { 'deck-a': 'Deck A', 'deck-b': 'Deck B', 'deck-c': 'Deck C' } };
const K = 10, evs = Array.from({ length: K }, (_, i) => ({ ...JSON.parse(JSON.stringify(d)), id: 't' + i }));
const mc = buildMetaCards(evs, opts);
const A2 = mc.decks.find(x => x.id === 'deck-a');
const row = (D, opp, name) => { const r = (D.vs && D.vs[opp] || []).find(x => D.cards[x[0]][0] === name); return r ? r.slice(1) : null; };
for (const opp of ['deck-b', 'deck-c']) for (const name of ['Catcher', 'Stamp']) {
  const want = direct(name, opp, K), got = row(A2, opp, name);
  ok(JSON.stringify(got) === JSON.stringify(want), `${name} against ${opp}: ${JSON.stringify(got)}, counted ${JSON.stringify(want)}`);
}
ok(A2.vsEvents === K && A2.vsFull === K, 'vsEvents ' + A2.vsEvents);
ok(!A2.vs['deck-a'] && !A2.vs.other, 'no mirror, no Other');
ok(!row(A2, 'deck-b', 'Mon'), 'a card every list runs at one count has nothing to split');
// The sum over counts is the deck's record against that opponent, as in techs.
const cb = row(A2, 'deck-b', 'Catcher'), tb = A2.techs['deck-b'].rec;
ok(cb && cb.filter((_, i) => i % 3 === 2).reduce((a, n) => a + n, 0) === tb[0] + tb[1] + tb[2], 'counts add up to the record against Deck B');
// Under copyMin: one event alone is too few, so no card is kept.
ok(!buildMetaCards([d], opts).decks.find(x => x.id === 'deck-a').vs, 'one event: too few matches, no vs');

// Events read before qv 2 (no o): Stamp still splits, Catcher (two counts) comes from qv 2 events only.
const v1 = evs.map((e, i) => { if (i < 5) return e; const x = JSON.parse(JSON.stringify(e)); x.qv = 1; for (const dd of Object.values(x.decks)) delete dd.o; return x; });
const mc1 = buildMetaCards(v1, opts), A1 = mc1.decks.find(x => x.id === 'deck-a');
ok(A1.vsEvents === K && A1.vsFull === 5, 'vsFull counts qv 2 events: ' + A1.vsFull);
ok(JSON.stringify(row(A1, 'deck-b', 'Stamp')) === JSON.stringify(direct('Stamp', 'deck-b', K)), 'Stamp from every event');
ok(JSON.stringify(row(A1, 'deck-b', 'Catcher')) === JSON.stringify(direct('Catcher', 'deck-b', 5)), 'Catcher from the 5 qv 2 events: ' + JSON.stringify(row(A1, 'deck-b', 'Catcher')));
// Older digests with no copy records add nothing.
const v0 = evs.map(e => { const x = JSON.parse(JSON.stringify(e)); delete x.qv; return x; });
ok(!buildMetaCards(v0, opts).decks.find(x => x.id === 'deck-a').vs, 'no qv: no vs');

// Every output that was there before is the same with or without o.
const strip = m => JSON.stringify({ ...m, asOf: null, decks: m.decks.map(({ vs, vsEvents, vsFull, ...r }) => r) });
ok(strip(mc) === strip(mc1) && strip(mc) === strip(buildMetaCards(evs.map(e => { const x = JSON.parse(JSON.stringify(e)); for (const dd of Object.values(x.decks)) delete dd.o; return x; }), opts)), 'other outputs unchanged by o');
const cat = A2.cards.find(c => c[0] === 'Catcher');
ok(cat && JSON.stringify(cat[8].map(r => r[0])) === '[0,1,2]', 'copy counts against every deck still there: ' + JSON.stringify(cat && cat[8]));

// --real: the committed caches rebuild the committed meta-cards.json, apart from vs.
if (process.argv.includes('--real')) {
  const R = new URL('..', import.meta.url).pathname;
  const cc = JSON.parse(readFileSync(R + '.github/cards-cache.json', 'utf8'));
  const mc0 = JSON.parse(readFileSync(R + 'meta-cards.json', 'utf8'));
  const mu = JSON.parse(readFileSync(R + 'matchups.json', 'utf8'));
  const mcache = JSON.parse(readFileSync(R + '.github/matchups-cache.json', 'utf8'));
  const names = {};
  for (const e of mcache.events) if (!e.skip && Date.parse(e.date) >= Date.parse(mc0.since) - 86400000) for (const [id, x] of Object.entries(e.decks)) if (!names[id]) names[id] = x.name;
  const re = buildMetaCards(cc.events, { since: mc0.since, newest: mc0.newest && mc0.newest.since, newestName: mc0.newest && mc0.newest.name, from: mc0.from, cols: mu.cols, names });
  ok(strip(re) === strip(mc0), 'real data: rebuilt file matches the committed one apart from vs');
  console.log(`real data: ${re.decks.filter(x => x.vs).length} decks with vs, ${JSON.stringify(re).length - JSON.stringify({ ...re, decks: re.decks.map(({ vs, vsEvents, vsFull, ...r }) => r) }).length} bytes of vs`);
}

console.log(fail ? fail + ' failed' : 'tech finder check: all passed');
process.exit(fail ? 1 : 0);

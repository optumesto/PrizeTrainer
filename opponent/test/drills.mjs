// Try It in Sparring drills (opponent/drills.js): each board loads from the Sparring card list, some line of play
// reaches its goal, and attacking straight away does not (so the drill has a play to find).
// node opponent/test/drills.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
global.RdyPuzzleText = require('../../puzzle/text.js');
const G = require('../game.js'); require('../effects.js');
const R = require('../drills.js');
const w = {}; new Function('window', readFileSync(new URL('../decks.js', import.meta.url), 'utf8'))(w);
const cards = w.RdyOppDecks.cards;
let pass = 0, fail = 0;
const ok = (c, what) => { if (c) pass++; else { fail++; console.log('FAIL ' + what); } };
const DASH = /[–—]/;

/** Every line of play in your turn, depth first, up to a node budget. Returns { solved, lines, best }. */
function explore(s0, d, budget = 40000) {
  let nodes = 0, solved = 0, leaves = 0, best = null;
  const walk = (s, path) => {
    if (++nodes > budget) return;
    if (R.turnDone(G, s)) { leaves++; const sc = R.score(s, d); if (sc.solved) { solved++; if (!best || path.length < best.length) best = path.slice(); } return; }
    if (path.length > 12) return;
    const X = G.next(s);
    X.actions.forEach((a, i) => { let t; try { t = G.step(s, a); } catch (e) { return; } path.push(a); walk(t, path); path.pop(); });
  };
  walk(s0, []);
  return { solved, leaves, best, nodes };
}
const desc = (s, a) => a.t + (a.v != null ? ':' + JSON.stringify(a.v).slice(0, 40) : '') + (a.i != null ? '#' + a.i : '') + (a.uid != null ? ' ' + ((s.players[0].hand.find(y => y.uid === a.uid) || {}).card || {}).name : '');

for (const d of R.DRILLS) {
  ok(!DASH.test(JSON.stringify(d)), d.id + ': no em or en dashes');
  let s;
  try { s = R.build(G, cards, d); } catch (e) { ok(false, d.id + ': builds (' + e.message + ')'); continue; }
  ok(G.next(s).who === 0 && s.cur === 0, d.id + ': your turn to act');
  // Attacking at once, with each attack the Active has, misses the goal.
  const atks = G.next(s).actions.filter(a => a.t === 'attack');
  let plainHit = false;
  for (const a of atks) {
    let t = G.step(s, a), n = 0;
    while (!R.turnDone(G, t) && n++ < 20) { const X = G.next(t); if (!X.actions.length) break; t = G.step(t, X.actions[0]); }
    // Spread and picks: try every first answer too, so a lucky default doesn't count as the plain play.
    if (R.score(t, d).solved) plainHit = true;
  }
  ok(!plainHit, d.id + ': attacking straight away with the first choices misses the goal');
  const r = explore(s, d);
  ok(r.solved > 0, d.id + ': some line reaches the goal (' + r.leaves + ' lines, ' + r.nodes + ' states)');
  ok(r.solved < r.leaves, d.id + ': not every line reaches it (' + r.solved + ' of ' + r.leaves + ')');
  if (r.best) { let t = s; const steps = r.best.map(a => { const x = desc(t, a); t = G.step(t, a); return x; }); console.log('  ' + d.id + ': ' + r.solved + '/' + r.leaves + ' lines solve; shortest: ' + steps.join(' > ')); }
}
console.log(`drills: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

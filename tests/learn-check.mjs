// Lessons check (js/v101-learn.js): builds every lesson for every top list many times and works each answer out again
// from the cards, without the page.
// - Each turn order question names real cards, and a deck only gets one when its list plays every card it needs.
// - Find Your Prizes: the answer is the one option short of its list count, and the counts add up to 60.
// - Count to Six: best is the fewest Knock Outs, checked against every combination.
// - Night Joker Math: best is the fewest extra cards, checked against every combination, with Weakness and Crustle.
// - Count the Discard Pile: counts come from the Abilities on the cards shown.
// - Read Their Deck: only the answer's list plays every card shown.
// - Every lesson has 5 questions (or all that fit), scores run 0 to 10, and there are no dashes in the text.
//   node tests/learn-check.mjs [--rounds=40]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ROUNDS = +((process.argv.find(a => a.startsWith('--rounds=')) || '').slice(9) || 40);
let fails = 0; const bad = m => { if (fails++ < 25) console.log('FAIL ' + m); };
const ctx = { console, Math, JSON, Object, Array, Set, Map, String, Number, safeLocalGet: () => null, safeLocalSet() {} };
ctx.window = {}; vm.createContext(ctx); vm.runInContext(read('opponent/decks.js'), ctx);
delete ctx.window.addEventListener; const spar = ctx.window.RdyOppDecks.cards; ctx.window = undefined;
vm.runInContext(read('js/v101-learn.js') + `;globalThis.X={LN101_TURNS,LN101_LESSONS,ln101Deck,ln101For,ln101Rng,ln101Mark,ln101Score,ln101Prize,ln101JokerHit,ln101TurnFor,set(c){ln101Cards=c}}`, ctx);
const X = ctx.X, cards = {}; Object.values(spar).forEach(c => { if (!cards[c.name]) cards[c.name] = c; }); X.set(cards);
const top = JSON.parse(read('top-lists.json')).decks, notes = JSON.parse(read('learn-notes.json')).vs;
const decks = Object.keys(top).map(id => X.ln101Deck(id, top[id].name, top[id].list, id)), opps = decks.slice(0, 36);
if (/[\u2013\u2014]/.test(read('js/v101-learn.js') + read('learn-notes.json'))) bad('a dash in the text');
const ids = new Set();
for (const r of X.LN101_TURNS) {
  if (ids.has(r.id)) bad('two questions named ' + r.id); ids.add(r.id);
  for (const n of [].concat(r.need, r.any || [], r.src || [], r.show || [], (r.steps || []).map(s => s[1]).filter(Boolean))) if (!cards[n]) bad(`${r.id}: no card ${n}`);
  if (!!r.steps === !!r.opts) bad(`${r.id}: steps or opts, one of them`);
  for (const n of (r.src || []).concat((r.steps || []).map(s => s[1]).filter(Boolean))) if (!r.need.concat(r.any || []).includes(n)) bad(`${r.id}: shows ${n} but doesn't need it`);
  if (!decks.some(d => X.ln101TurnFor(d, r.k).includes(r))) bad(`${r.id}: no top list gets it`);
}
const HNS = n => (cards[n] && cards[n].abil || []).some(a => /^Hide .n. Sneak$/.test(a[0]));
const subsets = n => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => i).filter(i => m >> i & 1));
const seen = {}, per = {};
for (const d of decks) {
  if (d.size !== 60) bad(`${d.name}: ${d.size} cards`);
  const x = { opps, notes: notes[d.id] || [] }, L = X.ln101For(d, x); per[d.name] = L.map(l => l.id);
  for (const l of L) for (let k = 0; k < ROUNDS; k++) {
    const qs = l.make(d, x, X.ln101Rng(k * 7919 + 13)), at = `${d.name} ${l.id} #${k}`;
    if (!qs) { bad(`${at}: no questions`); continue; }
    if (qs.length > 5 || (qs.length < 5 && !['turn', 'own'].includes(l.id))) bad(`${at}: ${qs.length} questions`);
    qs.forEach((q, i) => {
      seen[l.id] = (seen[l.id] || 0) + 1;
      if (!q.q || !q.why || /undefined|NaN|null/.test(q.q + q.why + (q.sub || ''))) bad(`${at} q${i}: text ${q.q} | ${q.why}`);
      if (q.t === 'pick') {
        if (!(q.a >= 0 && q.a < q.opts.length)) bad(`${at} q${i}: answer ${q.a} of ${q.opts.length}: ${q.q}`);
        if (new Set(q.opts.map(o => o.l)).size !== q.opts.length) bad(`${at} q${i}: two options the same`);
        if (X.ln101Mark(q, q.a) !== 1 || X.ln101Mark(q, (q.a + 1) % q.opts.length) !== 0) bad(`${at} q${i}: marking`);
      }
      if (q.view) {
        const vis = q.view.hand.concat(q.view.deck), n = c => vis.filter(y => y === c).length;
        if (vis.length !== 54) bad(`${at} q${i}: ${vis.length} cards showing`);
        if (q.opts[0].c) q.opts.forEach((o, j) => { if ((n(o.c) < o.c.c) !== (j === q.a)) bad(`${at} q${i}: ${o.l} count`); });
      }
      if (q.t === 'route') {
        q.vals.forEach((v, j) => { if (v !== (cards[q.targets[j].n] ? cards[q.targets[j].n].p : v)) bad(`${at}: Prize value of ${q.targets[j].n}`); });
        const best = Math.min(...subsets(6).filter(s => s.reduce((a, j) => a + q.vals[j], 0) >= q.need).map(s => s.length));
        if (best !== q.best) bad(`${at}: best ${q.best}, is ${best}`);
        const s = subsets(6).find(t => t.length === best && t.reduce((a, j) => a + q.vals[j], 0) >= q.need); if (X.ln101Mark(q, s) !== 1) bad(`${at}: route marking`);
        if (X.ln101Mark(q, [0, 1, 2, 3, 4, 5]) !== (best === 6 ? 1 : 0.5)) bad(`${at}: route half`);
      }
      if (q.t === 'hit') {
        const ways = []; q.atks.forEach((a, ai) => subsets(q.boosts.length).forEach(on => {
          let n = a.n; on.forEach(j => { if (!q.boosts[j].ex || q.target.p > 1) n += q.boosts[j].n; }); if (q.target.weak && q.target.weak.type === 'darkness') n *= 2; if (q.target.name === 'Crustle') n = 0;
          if (n >= q.target.hp) ways.push({ atk: ai, on, none: false, c: on.length * 10 + (a.lock ? 1 : 0) }); }));
        const m = Math.min(...ways.map(w => w.c));
        if (!!ways.length !== !!q.best || (q.best && q.best.cost !== m)) bad(`${at}: ${q.target.name} best`);
        ways.forEach(w => { if (X.ln101Mark(q, w) !== (w.c === m ? 1 : 0.5)) bad(`${at}: ${q.target.name} marking`); });
        if (X.ln101Mark(q, { none: true, atk: -1, on: [] }) !== (ways.length ? 0 : 1)) bad(`${at}: none`);
      }
      if (l.id === 'discard') {
        const n = q.show.filter(c => HNS(c.n)).length, said = q.opts[q.a].l;
        if (/right now/.test(q.q) && said !== (n >= 4 ? '170' : '30')) bad(`${at}: ${n} is ${said}`);
        if (/How many more/.test(q.q) && +said !== 4 - n) bad(`${at}: ${n} needs ${said}`);
        if (/take back/.test(q.q) && said !== (n - 1 >= 4 ? '170' : '30')) bad(`${at}: stretcher ${n} is ${said}`);
        if (/Matcha/.test(q.q) && said !== (n >= 6 ? '40' : '0')) bad(`${at}: Matcha ${n} is ${said}`);
      }
      if (l.id === 'read') { const all = q.opts.map(o => opps.find(y => y.name === o.l)).map(y => q.show.every(c => y.has(c.n))); if (all.filter(Boolean).length !== 1 || !all[q.a]) bad(`${at} q${i}: ${q.opts[q.a].l}`); }
    });
    const sc = X.ln101Score(qs.map(() => 1)); if (sc !== 10) bad(`${at}: full marks ${sc}`);
  }
}
// The decks that turn a habit around never get the habit as a question.
const zo = decks.find(d => d.id === 'n-zoroark'), hs = decks.find(d => d.id === 'dhelmise-pbl');
if (!per[zo.name].includes('joker') || !per[zo.name].includes('own')) bad("N's Zoroark lessons: " + per[zo.name]);
if (!per[hs.name].includes('discard') || !per[hs.name].includes('own')) bad("Hide 'n' Sneak lessons: " + per[hs.name]);
if (per[zo.name].includes('discard') || per[hs.name].includes('joker')) bad('a deck got the other deck\'s lesson');
console.log(`${decks.length} decks, ${Object.entries(seen).map(([k, v]) => k + ' ' + v).join(', ')} questions. With a lesson of their own: ${Object.values(per).filter(l => l.some(i => ['own', 'joker', 'discard'].includes(i))).length}. Fewest lessons: ${Math.min(...Object.values(per).map(l => l.length))}.`);
console.log(fails ? `${fails} problems` : 'learn: all checks passed'); process.exit(fails ? 1 : 0);

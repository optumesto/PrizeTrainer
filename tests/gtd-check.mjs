// 3.8.4 Strategy Scout check: runs the game's own code (js/gtd.js) in Node on this week's data
// (top-lists.json and meta-stats.json in this folder), for every day from #1 on.
// - Every day has a game, and its answer is one of the decks a player can name.
// - Each card shown is a card in the answer's own top list, with the set and number the list has.
// - The five cards are five different cards, and no deck but the answer plays all five, while after
//   four cards at least two decks still fit (so turn 5 is needed only when nothing before it solves it).
// - Each turn leaves fewer (or as many) decks possible than the turn before.
// - The saved "plays" marks for every deck match its own top list.
// - The answer is never a deck the day avoids (Prize Check and Guess the Grade).
// - Playing: a skip, a wrong guess with how many cards it plays, a right guess, the last turn needing a
//   guess, and the share text with no card and no deck in it.
//
//   node tests/gtd-check.mjs            120 days
//   node tests/gtd-check.mjs --days=30

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const DAYS = +((process.argv.find(a => a.startsWith('--days=')) || '').slice(7) || 120);
const top = JSON.parse(fs.readFileSync(path.join(ROOT, 'top-lists.json'), 'utf8')).decks;
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'meta-stats.json'), 'utf8'));

let fails = 0;
const bad = m => { fails++; console.log('FAIL ' + m); };

const ctx = {
  console, Date, Math, JSON, Object, Array, Set, Map, String, Number, isNaN, setTimeout, clearTimeout,
  state: {}, saveState() {}, dailyKey: () => '2026-12-22', dailyPick: () => ({ name: 'Basic Box' }), gtgPick: () => ({ name: 'Dragapult' }),
  strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  esc: s => String(s), window: { addEventListener() {} },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/gtd.js'), 'utf8') + '\n;globalThis.__x = { gtdBuild, gtdDecks, gtdCards, gtdNumber, gtdSay, gtdShareText, gtdShown, GTD_TURNS, GTD_OPTS };', ctx);
const X = ctx.__x;

// Shares as js/gtd.js reads them from meta-stats.json.
const share = {};
meta.trend.forEach(t => { const s = t[2].slice(-4); share[t[0]] = s.reduce((a, v) => a + v, 0) / s.length; });

const decks = X.gtdDecks(top, share);
if (decks.length !== Math.min(X.GTD_OPTS, Object.keys(top).length)) bad(`nameable decks: ${decks.length}`);
const byId = Object.fromEntries(decks.map(d => [d.id, d]));
const seen = new Map();
const day = i => { const d = new Date(Date.UTC(2026, 11, 22 + i)); return d.toISOString().slice(0, 10); };
for (let i = 0; i < DAYS; i++) {
  const key = day(i), avoid = i % 3 ? [] : ['Basic Box', 'Dragapult'];
  const p = X.gtdBuild(key, top, share, avoid);
  if (!p) { bad(`${key}: no game`); continue; }
  if (X.gtdNumber(key) !== i + 1) bad(`${key}: number ${X.gtdNumber(key)}`);
  const ans = byId[p.id];
  if (!ans) { bad(`${key}: answer ${p.id} is not a nameable deck`); continue; }
  if (avoid.includes(p.name)) bad(`${key}: answer ${p.name} is a deck the day avoids`);
  seen.set(p.name, (seen.get(p.name) || 0) + 1);
  if (p.cards.length !== X.GTD_TURNS) bad(`${key}: ${p.cards.length} cards`);
  const list = top[p.id].list.split('\n');
  const names = new Set();
  p.cards.forEach(c => {
    names.add(c.n);
    const line = list.find(l => l.replace(/^\d+ /, '') === `${c.n}${c.s ? ' ' + c.s + ' ' + c.no : ''}`);
    if (!line) bad(`${key} ${p.name}: ${c.n} ${c.s} ${c.no} is not a line of its top list`);
  });
  if (names.size !== X.GTD_TURNS) bad(`${key}: a card shows twice`);
  // How many nameable decks play every card shown, turn by turn.
  const norm = s => s.toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\u00e9/g, 'e').replace(/\s+/g, ' ').trim();
  const fit = n => decks.filter(d => p.cards.slice(0, n).every(c => d.cards[norm(c.n)]));
  const left = [1, 2, 3, 4, 5].map(n => fit(n).length);
  if (left[4] !== 1 || fit(5)[0].id !== p.id) bad(`${key} ${p.name}: ${left[4]} decks fit all 5 cards`);
  if (left[3] < 2) bad(`${key} ${p.name}: solved by turn 4 (${left.join(' ')})`);
  for (let t = 1; t < 5; t++) if (left[t] > left[t - 1]) bad(`${key}: more decks fit after turn ${t + 1}`);
  p.opts.forEach(o => {
    const d = byId[o.id];
    if (!d) { bad(`${key}: option ${o.id} unknown`); return; }
    p.cards.forEach((c, j) => { if (o.has[j] !== !!d.cards[norm(c.n)]) bad(`${key}: ${o.name} plays mark ${j + 1} is wrong`); });
  });
  if (i < 7) console.log(`${key} #${i + 1} ${p.name.padEnd(26)} ${p.cards.map(c => c.n).join(' | ')}   decks left ${left.join(' > ')}`);
}
console.log(`${seen.size} different answers over ${DAYS} days: ${[...seen].map(([n, c]) => `${n} ${c}`).join(', ')}`);

// Playing one game through.
{
  const p = X.gtdBuild('2026-12-23', top, share, []);
  const wrong = p.opts.find(o => o.id !== p.id && o.has[0] && !o.has[1]) || p.opts.find(o => o.id !== p.id);
  const r = { p, g: [] };
  if (X.gtdShown(r) !== 1) bad('one card shows before a guess');
  r.g.push('');
  if (X.gtdSay(r, 0) !== 'Skipped') bad('skip line: ' + X.gtdSay(r, 0));
  r.g.push(wrong.id);
  const has = wrong.has.slice(0, 2).filter(Boolean).length;
  if (X.gtdSay(r, 1) !== `Plays ${has} of the 2 cards shown`) bad('wrong guess line: ' + X.gtdSay(r, 1));
  if (X.gtdShown(r) !== 3) bad('three cards show after two turns');
  r.g.push(p.id); r.done = true; r.won = true;
  if (X.gtdSay(r, 2) !== 'Right') bad('right guess line');
  if (X.gtdShown(r) !== 5) bad('all five show once done');
  const s = X.gtdShareText(r, '2026-12-23');
  if (s !== 'RdyDeck Strategy Scout #2: Got it on turn 3 of 5\n⬜ 🟥 🟩') bad('share text: ' + JSON.stringify(s));
  if (p.cards.some(c => s.includes(c.n)) || s.includes(p.name)) bad('share text names a card or the deck');
  const one = { p, g: [wrong.id] };
  const l1 = X.gtdSay(one, 0);
  if (l1 !== (wrong.has[0] ? 'Plays the card shown' : 'Does not play the card shown')) bad('first turn line: ' + l1);
}

console.log(fails ? `${fails} problem(s)` : 'Strategy Scout check passed');
process.exit(fails ? 1 : 0);

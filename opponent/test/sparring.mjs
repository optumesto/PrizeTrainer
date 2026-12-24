// Sparring page fixes from the 3.4.6 test report, played on the page itself (opponent/play.js) with no browser:
// the 5-turn limit (H1), the verdict (H2), a reload bringing the game back (H3), the menu remembering its
// choices, the turn header (M16), the new Active chosen right after a Knock Out (M12) and the full game log.
// node opponent/test/sparring.mjs [games]
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = dirname(fileURLToPath(import.meta.url)), root = join(dir, '..', '..');
const N = +(process.argv[2] || 9);
let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.log('FAIL ' + what); } };
const disk = {}; // one localStorage for every page load, as in one browser
// o.search: the address's query; o.nav: how the page was opened ('navigate' or 'reload'); none: unknown, read as a reload.
function page(o = {}) {
  const els = {}, el = id => els[id] || (els[id] = { id, innerHTML: '', value: '', onclick: null, disabled: false });
  const timers = [];
  const ctx = { console, Math, JSON, Date, Map, Set, WeakMap, Object, Array, String, Number, Error, RegExp, Boolean, Symbol, Promise, URL, URLSearchParams,
    setTimeout: f => timers.push(f), document: { getElementById: el, addEventListener: (e, f) => { ctx._ready = f; } }, location: { search: o.search || '?try' },
    localStorage: { getItem: k => disk[k] == null ? null : disk[k], setItem: (k, v) => { disk[k] = String(v); }, removeItem: k => { delete disk[k]; } } };
  if (o.nav) ctx.performance = { getEntriesByType: () => [{ type: o.nav }] };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ['puzzle/text.js', 'puzzle/engine.js', 'opponent/game.js', 'opponent/effects.js', 'opponent/ai.js', 'opponent/decks.js', 'opponent/own.js', 'opponent/play.js'])
    vm.runInContext(readFileSync(join(root, f), 'utf8'), ctx, { filename: f });
  ctx._ready();
  const run = () => { let n = 0; while (timers.length && n++ < 100000) timers.shift()(); };
  run();
  return { ctx, el, run, html: () => el('app').innerHTML, P: ctx.RdyPlay };
}
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const logOf = h => [...(h.split('Full game log')[1] || '').matchAll(/<li>([^<]*)<\/li>/g)].map(m => m[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
const board = h => h.split('<details class="log"')[0];

let rnd = 11; const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
/** One press of the page's own buttons, as a player would. False once the game is over. */
function press(pg) {
  const h = pg.html();
  if (/class="result"/.test(h)) return false;
  if (/RdyPlay\.su\(/.test(h)) {
    const su = [...h.matchAll(/RdyPlay\.su\((\d+)\)/g)].map(m => +m[1]);
    if (!/RdyPlay\.sgo\(\)/.test(h)) { pg.P.su(su[Math.floor(r() * su.length)]); return true; }
    [...h.matchAll(/RdyPlay\.sb\((\d+)\)/g)].forEach(m => { if (r() < 0.6) pg.P.sb(+m[1]); });
    pg.P.sgo(); pg.run(); return true;
  }
  if (/RdyPlay\.go\(\)/.test(h)) { pg.P.go(); pg.run(); return true; }
  if (/RdyPlay\.tog\(/.test(h)) { const none = h.match(/RdyPlay\.do\((\d+)\)">(?:Take|Discard) nothing/); const any = h.match(/RdyPlay\.do\((\d+)\)/);
    if (none || any) { pg.P.do(+(none || any)[1]); pg.run(); return true; }
    const chips = [...h.matchAll(/RdyPlay\.tog\(&quot;(.*?)&quot;\)/g)].map(m => m[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
    pg.P.tog(JSON.parse('"' + chips[Math.floor(r() * chips.length)] + '"')); return true; }
  const btn = [...h.matchAll(/RdyPlay\.do\((\d+)\)">([^<]*)</g)].map(m => ({ i: +m[1], l: m[2] }));
  if (!btn.length) return false;
  const atk = btn.filter(b => /primary/.test(h.split(`RdyPlay.do(${b.i})`)[0].slice(-40)));
  const nonEnd = btn.filter(b => !/End your turn/.test(b.l));
  const b = atk.length && r() < 0.7 ? atk[0] : nonEnd.length && r() < 0.8 ? nonEnd[Math.floor(r() * nonEnd.length)] : btn[btn.length - 1];
  pg.P.do(b.i); pg.run(); return true;
}

const levels = ['easy', 'contested', 'aggressive'];
let reloads = 0, short = 0, promoteSeen = 0, verdicts = { win: 0, lose: 0, draw: 0, early: 0 };
for (let g = +(process.env.G0 || 0); g < N; g++) {
  for (const k in disk) delete disk[k];
  let pg = page();
  const D = pg.ctx.RdyOppDecks.decks, a = g % D.length, b = (g * 7 + 3) % D.length, level = levels[g % 3];
  // From the menu, as a player starts a game.
  pg.el('m-a').value = 'm' + a; pg.el('m-b').value = 'm' + b; pg.el('m-level').value = level; pg.el('m-mode').value = '5turn'; pg.el('m-go').onclick(); pg.run();
  ok(/Game setup/.test(pg.html()) && /coin flip/.test(text(pg.html())), `game ${g}: setup says who won the coin flip`);
  let presses = 0, reloadAt = 2 + (g * 5) % 10;
  for (;;) {
    const h = pg.html();
    ok(!/turn 0 of|turn 6 of/.test(text(h)), `game ${g}: header counts turns 1 to 5`);
    if (/Opponent's turn/.test(h) && /Choose Your New Active Pokémon/.test(h)) promoteSeen++;
    if (presses === reloadAt) {
      // A reload: a new page in the same browser shows the same board.
      const before = board(h), log0 = logOf(h);
      pg = page(); reloads++;
      const after = pg.html();
      const same = board(after) === before || (/Opponent is playing/.test(before) && !/RdyPlay\.su\(/.test(after));
      if (!same && process.env.V) { const A = text(before), B = text(board(after)); let i = 0; while (A[i] === B[i]) i++; console.log('BEFORE', A.slice(Math.max(0, i - 300), i + 400)); console.log('AFTER ', B.slice(Math.max(0, i - 300), i + 400)); }
      ok(same, `game ${g}: the board comes back after a reload`);
      ok(logOf(after).slice(0, log0.length).join('\n') === log0.join('\n'), `game ${g}: the log comes back after a reload`);
    }
    if (!press(pg)) { if (presses < reloadAt) short++; if (process.env.V) console.log('end', g, presses); break; }
    if (++presses > 4000) { ok(false, `game ${g}: too long`); if (process.env.V) console.log(text(pg.html()).slice(0, 1500)); break; }
  }
  const h = pg.html(), log = logOf(h), t = text(h);
  ok(/class="result"/.test(h), `game ${g}: ends on the result screen`);
  ok(log.filter(x => /^(You win|Your opponent wins)\.?$/.test(x)).length <= 1, `game ${g}: the log names the winner once`);
  const mine = log.filter(x => /^Your turn \d+$/.test(x)).length, theirs = log.filter(x => /^Your opponent's turn \d+$/.test(x)).length;
  ok(mine <= 5 && theirs <= 5, `game ${g}: at most 5 turns each (you ${mine}, opponent ${theirs})`);
  ok(log[0] === 'You go first' || log[0] === 'Your opponent goes first', `game ${g}: the full log starts at the first line`);
  const timeUp = /on Prize cards|a draw/.test(t);
  if (timeUp) ok(mine === 5 && theirs === 5, `game ${g}: the turn limit comes after 5 turns each (you ${mine}, opponent ${theirs})`);
  const m = t.match(/you took (\d+) Prize cards? and your opponent took (\d+)/);
  if (timeUp) {
    ok(!!m, `game ${g}: the Prize cards each side took are named`);
    const [y, o] = [+m[1], +m[2]], head = t.match(/(You are ahead on Prize cards|Your opponent is ahead on Prize cards|It's a draw)/)[1];
    ok(head === (y > o ? 'You are ahead on Prize cards' : o > y ? 'Your opponent is ahead on Prize cards' : "It's a draw"), `game ${g}: verdict ${head} for ${y} to ${o}`);
    ok(!/You win|Your opponent wins/.test(t), `game ${g}: at the turn limit the verdict does not call it a win (${y} to ${o})`);
    verdicts[y > o ? 'win' : o > y ? 'lose' : 'draw']++;
  } else { ok(/You win\.|Your opponent wins\./.test(t), `game ${g}: a game that ends early names its winner`); verdicts.early++; }
  // 3.8.5: a finished game comes back on a reload, but opened afresh Sparring starts at the menu and the game is dropped.
  if (g === +(process.env.G0 || 0)) {
    ok(/class="result"/.test(page().html()), `game ${g}: a reload shows the finished game`);
    const fresh = page({ nav: 'navigate' }).html();
    ok(!/class="result"/.test(fresh) && /class="menu"/.test(fresh) && !disk.rd_spar_game, `game ${g}: opened afresh, a finished game does not come back`);
  }
  // The menu remembers both decks and the level.
  pg.P.menu();
  ok(pg.el('m-a').value === 'm' + a && pg.el('m-b').value === 'm' + b && pg.el('m-level').value === level, `game ${g}: the menu keeps both decks and the level`);
  ok(!disk.rd_spar_game, `game ${g}: leaving for the menu ends the saved game`);
}
// 3.8.5: opened from a deck's Hand tab (?deck=<id>), only a saved game with that deck comes back (a finished
// Mega Lopunny ex game opened with Dragapult selected).
{
  for (const k in disk) delete disk[k];
  const SAVED = await import('./saved.mjs');
  const mine = SAVED.savedDecks().slice(0, 2);
  disk.ptcg_prize_trainer_v2 = JSON.stringify({ decks: mine, activeDeckId: mine[0].id });
  const tick = async pg => { for (let i = 0; i < 5; i++) { await new Promise(r => setImmediate(r)); pg.run(); } };
  let pg = page({ search: '?try&deck=' + mine[0].id, nav: 'navigate' }); await tick(pg);
  ok(pg.el('m-a').value === 'o0', 'opened from a deck, the menu picks that deck');
  pg.el('m-b').value = 'm1'; pg.el('m-level').value = 'easy'; pg.el('m-go').onclick(); pg.run();
  ok(/Game setup/.test(pg.html()) && JSON.parse(disk.rd_spar_game).a.o === mine[0].id, 'a game with your deck is saved');
  pg = page({ search: '?try&deck=' + mine[1].id, nav: 'navigate' }); await tick(pg);
  ok(!/Game setup/.test(pg.html()) && /class="menu"/.test(pg.html()) && pg.el('m-a').value === 'o1', 'opened from another deck: the menu for that deck, not the saved game');
  ok(!!disk.rd_spar_game, 'the saved game with the first deck is kept');
  pg = page({ search: '?try&deck=' + mine[0].id, nav: 'navigate' }); await tick(pg);
  ok(/Game setup/.test(pg.html()), 'opened from the same deck: the saved game comes back');
  pg = page({ search: '?try', nav: 'navigate' }); await tick(pg);
  ok(/Game setup/.test(pg.html()), 'opened with no deck named: the saved game comes back');
  // A saved game with a tournament deck as yours does not open for a deck of yours either.
  for (const k in disk) if (k !== 'ptcg_prize_trainer_v2') delete disk[k];
  pg = page(); pg.el('m-a').value = 'm0'; pg.el('m-b').value = 'm1'; pg.el('m-level').value = 'easy'; pg.el('m-go').onclick(); pg.run();
  pg = page({ search: '?try&deck=' + mine[0].id, nav: 'navigate' }); await tick(pg);
  ok(!/Game setup/.test(pg.html()) && pg.el('m-a').value === 'o0', 'a saved game with a tournament deck does not open for your deck');
}
// 3.8.5: "Needs N more Energy" counts Energy by what it provides, as the attack check does: Team Rocket's Honchkrow with
// Team Rocket's Energy (2 Energy) needs 1 more for Hammer In, not 2.
{
  for (const k in disk) delete disk[k];
  const pg = page(); pg.el('m-a').value = 'm0'; pg.el('m-b').value = 'm1'; pg.el('m-level').value = 'easy'; pg.el('m-go').onclick(); pg.run();
  for (let i = 0; i < 6 && /RdyPlay\.su\(/.test(pg.html()); i++) press(pg);
  const s = pg.P._s(), C = pg.ctx.RdyOppDecks.cards, O = s.players[1].active;
  O.stack = [{ uid: 99001, card: C["Team Rocket's Honchkrow"] }]; O.energy = [{ uid: 99002, card: C["Team Rocket's Energy"] }];
  pg.P.card('m', O.id); const sh = text(pg.el('sheet').innerHTML);
  ok(/Hammer In.{0,80}Needs 1 more Energy/.test(sh) && !/Needs 2 more Energy/.test(sh), "Honchkrow with Team Rocket's Energy: Hammer In needs 1 more Energy (" + (sh.match(/Hammer In.{0,60}/) || [''])[0] + ')');
  // "In play" counts every card on each side's board so the piles add up to 60; a Stadium counts for its owner only.
  const stad = Object.values(C).find(c => c.cat === 'trainer' && (c.sub || []).includes('stadium'));
  s.stadium = { ref: { uid: 99003, card: stad }, owner: 0 };
  pg.P.shut(); pg.P.full(); pg.P.full();
  const own = k => s.players[k], board0 = k => own(k).active ? [own(k).active].concat(own(k).bench).reduce((t, m) => t + m.stack.length + m.energy.length + (m.tool ? 1 : 0), 0) : 0;
  const shown = [...text(pg.html()).matchAll(/In play (\d+)/g)].map(m => +m[1]).sort((a, b) => a - b);
  const want = [board0(0) + 1, board0(1)].sort((a, b) => a - b);
  ok(JSON.stringify(shown) === JSON.stringify(want), 'In play counts the Stadium once, for its owner (' + shown + ' vs ' + want + ')');
  const log = logOf(pg.html());
  ok(log.some(x => /^Your Active Pokémon: /.test(x)) && log.some(x => /^Your opponent's Active Pokémon: /.test(x)), 'the log says what each side put in play at setup');
}
// 3.8.5: Take it back shows only while a card's or Ability's first cost is being asked, puts the game back as it was, holds
// through a reload, and is gone once the cost is paid.
{
  const snap = pg => { const s = pg.P._s(); return JSON.stringify([s.players.map(P => [P.hand.map(x => x.uid).sort(), P.deck.map(x => x.uid), P.discard.map(x => x.uid), P.used, P.lim, P.active && P.active.ab]), s.log, s.turn]); };
  let undone = 0, kept = 0, paid = 0, wrong = 0;
  for (let g = 0; g < 14 && undone < 6; g++) {
    for (const k in disk) delete disk[k];
    let pg = page(); pg.el('m-a').value = 'm' + (g % 7); pg.el('m-b').value = 'm1'; pg.el('m-level').value = 'easy'; pg.el('m-go').onclick(); pg.run();
    let was = null, spent = 0;
    for (let i = 0; i < 400; i++) {
      const h = pg.html(), on = /id="take-back"/.test(h), P = pg.P._s().pending;
      if (on && !(P && P.ask && P.ask.kind === 'cost')) wrong++;
      if (on && was && !spent) {
        if (undone % 2) { pg = page(); if (/id="take-back"/.test(pg.html())) kept++; }   // every other time through a reload
        const acts = JSON.parse(disk.rd_spar_game).acts.length;
        pg.P.undo(); undone++;
        ok(snap(pg) === was && !/id="take-back"/.test(pg.html()) && JSON.parse(disk.rd_spar_game).acts.length === acts - 1, `Take it back ${undone}: hand, deck, discard pile and log are as before the play`);
        was = null; spent = 1; continue;
      }
      if (on) { for (let j = 0; j < 40 && /id="take-back"/.test(pg.html()); j++) press(pg); if (!/id="take-back"/.test(pg.html())) { paid++; spent = 0; } was = null; continue; }
      was = snap(pg);
      if (!press(pg)) break;
    }
  }
  ok(undone >= 4 && kept >= 2, `Take it back was offered and used (${undone} times, ${kept} after a reload)`);
  ok(!wrong, 'it never shows outside a cost');
  ok(paid >= 1, 'once the cost is paid it is gone (' + paid + ')');
}
ok(reloads + short === N - +(process.env.G0 || 0) && reloads >= (N - +(process.env.G0 || 0)) / 2, `every game that lasted was reloaded once (${reloads} reloaded, ${short} ended first, of ${N})`);
console.log(`sparring: ${pass} passed, ${fail} failed (verdicts ${JSON.stringify(verdicts)}, new Active chosen under the opponent's turn ${promoteSeen} times)`);
process.exit(fail ? 1 : 0);

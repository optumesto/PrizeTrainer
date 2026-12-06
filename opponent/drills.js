// Try It in Sparring: drills from the deck guides (3.7.4).
// Mason, Dec 6, 2026: "Do all 3" (more guide tips, How to Practice in Casual mode, and drills). Each drill is a
// board from a Playing Tip in a deck guide, with one play that reaches the goal and simpler plays that fall short.
// You play one turn of it in Sparring (opponent/play.html?drill=<id>); the opponent doesn't move. Every drill is
// played through in Node by opponent/test/drills.mjs: the right line reaches the goal and the plain lines don't.
//
// A side: active and bench are [card name, [Energy names], damage, tool name]; hand is card names; prizes is how many
// Prize cards are left. lock names an attack the Active used last turn (Mega Brave). Cards come from the Sparring
// card list (opponent/decks.js). goal: take `prizes` Prize cards this turn, and keep `keep` in play when it is set.
// No em or en dashes in any text.
(function (root) {
'use strict';
const DRILLS = [
  { id: 'dragapult-munkidori', deck: 'Dragapult', guides: ['dragapult', 'dragapult-dudunsparce', 'dragapult-blaziken'],
    title: 'Set Up Two Knock Outs',
    ask: 'Take 2 Prize cards this turn.',
    why: "Their Drakloak needs 6 more damage counters and their Dreepy needs 3. Phantom Dive places 6, and Munkidori's Adrena-Brain moves 3 from Dragapult ex, so together they Knock Out both. Once you attack, your turn ends, so use Adrena-Brain first.",
    me: { active: ['Dragapult ex', ['Fire Energy', 'Psychic Energy'], 30], bench: [['Munkidori', ['Darkness Energy']], ['Drakloak']], prizes: 4 },
    opp: { active: ['Mega Kangaskhan ex'], bench: [['Drakloak', [], 30], ['Dreepy', [], 40]], prizes: 4 },
    goal: { prizes: 2 } },
  { id: 'lucario-reset', deck: 'Mega Lucario', guides: ['mega-lucario'],
    title: 'Mega Brave Two Turns in a Row',
    ask: 'Your Mega Lucario ex used Mega Brave last turn. Knock Out Mega Lopunny ex this turn.',
    why: "Mega Brave's lock ends when Mega Lucario ex leaves the Active Spot. Retreat it for free with Air Balloon, then play Switch to bring it back. Now Mega Brave does 270, doubled by Fighting Weakness, and Aura Jab alone would leave Mega Lopunny ex standing.",
    me: { active: ['Mega Lucario ex', ['Fighting Energy', 'Fighting Energy'], 0, 'Air Balloon'], bench: [['Solrock'], ['Riolu']], hand: ['Switch'], prizes: 3, lock: 'mega brave' },
    opp: { active: ['Mega Lopunny ex'], bench: [['Buneary']], prizes: 3 },
    goal: { prizes: 3 } },
  { id: 'lucario-math', deck: 'Mega Lucario', guides: ['mega-lucario'],
    title: 'Mega Brave Into Dragapult ex',
    ask: 'Knock Out their 320 HP Dragapult ex this turn.',
    why: 'Mega Brave does 270. Premium Power Pro adds 30 and Gravity Mountain gives Stage 2 Pokémon 30 less HP, so play both: 300 damage on a Dragapult ex with 290 HP. Either card alone falls short.',
    me: { active: ['Mega Lucario ex', ['Fighting Energy', 'Fighting Energy']], bench: [['Solrock'], ['Lunatone']], hand: ['Premium Power Pro', 'Gravity Mountain'], prizes: 4 },
    opp: { active: ['Dragapult ex', ['Fire Energy', 'Psychic Energy']], bench: [['Drakloak'], ['Dreepy']], prizes: 4 },
    goal: { prizes: 2 } },
  { id: 'lopunny-gale', deck: 'Lopunny Dudunsparce', guides: ['lopunny-dudunsparce'],
    title: 'Gale Thrust From the Bench',
    ask: 'Knock Out their Teal Mask Ogerpon ex this turn.',
    why: 'Gale Thrust does 230 only on the turn Mega Lopunny ex moves up from the Bench. Retreat Dunsparce, free with Air Balloon, into Mega Lopunny ex and attack. Spiky Hopper does only 160.',
    me: { active: ['Dunsparce', [], 0, 'Air Balloon'], bench: [['Mega Lopunny ex', ['Psychic Energy', 'Psychic Energy']], ['Buneary']], prizes: 4 },
    opp: { active: ['Teal Mask Ogerpon ex', ['Grass Energy']], bench: [['Chikorita']], prizes: 4 },
    goal: { prizes: 2 } },
  { id: 'talonflame-blast', deck: 'Talonflame Dusknoir', guides: ['talonflame-dusknoir'],
    title: 'The Smallest Blast That Finishes',
    ask: 'Knock Out their N\'s Zoroark ex and keep Dusknoir in play.',
    why: "N's Zoroark ex has 180 HP left. Talon Hunt does 150, so 30 more is enough. Use Dusclops's Cursed Blast for 50 and keep Dusknoir's 130 for a bigger target later. Both Abilities Knock Out the Pokémon that uses them, so pick the smaller one.",
    me: { active: ['Talonflame ex', ['Psychic Energy', 'Psychic Energy']], bench: [['Dusknoir'], ['Dusclops'], ['Mega Kangaskhan ex']], prizes: 4 },
    opp: { active: ["N's Zoroark ex", ['Darkness Energy', 'Darkness Energy'], 100], bench: [["N's Zorua"]], prizes: 4 },
    goal: { prizes: 2, keep: 'Dusknoir' } },
  { id: 'arboliva-split', deck: 'Ogerpon Meganium Arboliva', guides: ['ogerpon-meganium-arboliva'],
    title: 'Split Oil Salvo',
    ask: 'Take 3 Prize cards this turn.',
    why: 'Oil Salvo picks a Pokémon 6 times for 20 each. Teal Mask Ogerpon ex has 80 HP left, so 4 picks Knock it Out, and the last 2 Knock Out their 30 HP Budew: 3 Prize cards. Six picks on the Active would only take 2.',
    me: { active: ['Arboliva ex', ['Grass Energy']], bench: [['Meganium', ['Grass Energy']], ['Teal Mask Ogerpon ex', ['Grass Energy', 'Grass Energy']]], prizes: 4 },
    opp: { active: ['Teal Mask Ogerpon ex', ['Grass Energy', 'Grass Energy'], 130], bench: [['Budew'], ['Chikorita']], prizes: 4 },
    goal: { prizes: 3 } },
];

/** The drill's board as a Sparring game state, at the start of your turn. G is RdyGame with effects loaded, cards
 *  the Sparring card list by name. Throws if a card is missing. */
function build(G, cards, d) {
  const E = G.E, I = E.internals;
  const card = n => { const c = cards[n]; if (!c) throw new Error('Drill card missing: ' + n); return c; };
  const filler = Array.from({ length: 50 }, () => card('Psychic Energy')).concat(Array(10).fill(card('Dreepy')));
  let s = G.newGame([filler, filler], { seed: 7 });
  s.phase = 'play'; s.cur = 0; s.turns = [3, 3]; s.turn = 6; s.first = true; s.mods = {}; s.log = [];
  s.extraDraw = [0, 0]; s.mullDone = [true, true]; s.goal = { t: 'game' };
  const ref = n => ({ uid: ++s.uid, card: card(n) });
  const mon = (k, x) => { const m = I.newMon(s, ref(x[0]), k); m.turnIn = 0; (x[1] || []).forEach(e => m.energy.push(ref(e))); m.dmg = x[2] || 0; if (x[3]) m.tool = ref(x[3]); return m; };
  [d.me, d.opp].forEach((side, k) => {
    const P = s.players[k];
    P.hand = (side.hand || []).map(ref);
    P.deck = Array.from({ length: 20 }, () => ref(k ? 'Darkness Energy' : 'Psychic Energy'));
    P.discard = (side.discard || []).map(ref);
    P.prizes = Array.from({ length: side.prizes || 6 }, () => ref('Psychic Energy'));
    P.active = mon(k, side.active); P.bench = (side.bench || []).map(x => mon(k, x));
    P.used = { energy: false, supporter: false, stadium: false, retreat: false }; P.lim = {}; P.koLastTurn = false;
  });
  if (d.me.lock) s.players[0].active.lockAtk = { t: s.turns[0], all: false, name: d.me.lock };
  G.HOOKS_START.forEach(h => h(s));
  return s;
}
/** Has your turn ended (an attack, or ending the turn)? Then the drill is scored. */
function turnDone(G, s) { return s.cur !== 0 || G.winner(s) >= 0 || s.gameOver != null || (G.next(s).who !== 0); }
/** Prize cards you took since the drill began, and whether the goal is met. */
function score(s, d) {
  const took = (d.me.prizes || 6) - s.players[0].prizes.length;
  const E = s && s.players ? s.players[0] : null;
  const inPlay = n => !!E && [E.active].concat(E.bench).some(m => m && m.stack && m.stack[m.stack.length - 1].card.name === n);
  const keepOk = !d.goal.keep || inPlay(d.goal.keep);
  return { took, keepOk, solved: took >= d.goal.prizes && keepOk };
}
const api = { DRILLS, build, turnDone, score, byId: id => DRILLS.find(d => d.id === id) || null, forGuide: slug => DRILLS.filter(d => d.guides.includes(slug)) };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.RdyDrills = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

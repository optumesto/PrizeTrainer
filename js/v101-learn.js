// ═══════════ 3.10.0: Learn (playable lessons) ═══════════
// I ask which deck you want to learn with, then every lesson is built from that deck's own 60 cards.
//
// Two kinds of lesson:
//   Fundamentals: skills every deck uses (Prizes, Prize math, turn order, reading the other deck), played with
//     your deck as the example.
//   Deck Lessons: what one deck asks of you and most others don't, like filling the discard pile for
//     Hide 'n' Sneak. A deck lesson needs only the cards it is about, so a list that isn't card for card the
//     same still gets it, and its numbers come from the cards in your list.
//
// Keeping a lesson right for the deck: every turn order question names the cards it needs (need), and only
// shows when the list plays all of them. Some decks turn a usual habit around (Alakazam keeps its hand full,
// Festival Lead attacks twice), so those questions name the decks they leave out (not). A lesson with too few
// questions for a deck isn't shown for it. Answers come from the card text in opponent/decks.js, the rulebook
// lines in rulings.json, or counting, and each answer shows the card text it rests on.
//
// Each lesson is 5 questions, scored out of 10. Best scores stay on this device (rd_learn). No ads here.
// rdydeck.com/#learn opens it. The lessons have no pages of their own, so search engines see only learn.html.

const LN101_KEY = 'rd_learn';
const LN101_QS = 5;
let ln101Cards = null;           // card name -> Sparring card record
let ln101Guides = null;          // deck id -> matchup notes ([[deck name, note]])
let ln101 = { deck: null, run: null, find: '', busy: false };

// ─── The words, in six languages ───
// Questions are built in English. A line with a card, a deck or a number in it is made by ln101S from a template
// ("{card} has {hp} HP."), which remembers the template behind the finished line. When a line is drawn, ln101T finds
// that template in learn-text-<language>.json and fills in the same cards and numbers. Card, attack, Ability and
// deck names stay English, as printed on the cards players use. tests/learn-check.mjs fails on a line with no translation.
let ln101Text = null;            // English -> the player's language, null for English
let ln101TextLang = 'en';
const ln101Said = new Map();     // finished English line -> [template, values], or [null, lines] for several in a row
const ln101Fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => k in v ? String(v[k]) : m);
function ln101S(en, v) { const s = ln101Fill(en, v); if (!ln101Said.has(s)) ln101Said.set(s, [en, v]); return s; }
/** Several finished lines in a row. */
function ln101J() { const a = [].slice.call(arguments).filter(Boolean), s = a.join(' '); if (a.length > 1 && !ln101Said.has(s)) ln101Said.set(s, [null, a]); return s; }
function ln101T(s) {
  if (!ln101Text || s == null) return s;
  s = String(s);
  const r = ln101Said.get(s);
  if (r && r[0] === null) return r[1].map(ln101T).join(' ');
  const t = ln101Text[r ? r[0] : s];
  if (t == null) return /^[\d.,]+%?$/.test(s) ? ln101Num(s) : s;
  if (!r) return t;
  const v = {};
  for (const k in r[1]) { const x = r[1][k]; v[k] = typeof x === 'string' && (ln101Said.has(x) || Object.prototype.hasOwnProperty.call(ln101Text, x)) ? ln101T(x) : typeof x === 'string' && /^[\d.]+$/.test(x) ? ln101Num(x) : x; }
  return ln101Fill(t, v);
}
const ln101E = s => esc(ln101T(s));
/** A line that can show before the lesson words are in: the app's own dictionary has it. */
const ln101App = s => typeof rdI18n === 'object' && rdI18n.t ? rdI18n.t(s) : s;
const ln101Num = s => typeof rdI18n === 'object' && rdI18n.nums ? rdI18n.nums(String(s)) : String(s);
/** Read the words for the language the app is in. With no connection the lessons stay in English. */
async function ln101Lang() {
  try { if (typeof rdI18n === 'object' && rdI18n.ready) await rdI18n.ready; } catch (_) {}
  const l = typeof rdI18n === 'object' && rdI18n.lang || 'en';
  if (l === ln101TextLang) return;
  let t = null;
  if (l !== 'en') { t = await fetch(rdFile(`learn-text-${l}.json`), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null); if (!t) return; }
  ln101Text = t && t.text; ln101TextLang = l;
}

// ─── Small helpers (pure) ───
const ln101Norm = s => String(s || '').toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\u00e9/g, 'e').replace(/\s+/g, ' ').trim();
function ln101Shuf(a, rnd) { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }
const ln101Pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
/** Prize cards for a Knock Out: the rule box in the card's name (Mega Evolution Pokémon ex 3, Pokémon ex 2, else 1). */
const ln101Prize = n => /^Mega .+ ex$/.test(n) ? 3 : / ex$/.test(n) ? 2 : 1;
/** A list as text into cards: [{ n, s, no, c, cat }], two prints of a card as one card. */
function ln101Parse(text) {
  const out = new Map(); let cat = '';
  String(text || '').split('\n').forEach(line => {
    const l = line.trim(), head = /^(Pok[e\u00e9]mon|Trainer|Energy): \d+$/.exec(l);
    if (head) { cat = head[1].startsWith('Pok') ? 'pokemon' : head[1].toLowerCase(); return; }
    const m = /^(\d+) (.+?)(?: ([A-Z0-9-]{2,5}) ([A-Za-z0-9]{1,8}))?$/.exec(l);
    if (!m || !cat) return;
    const k = ln101Norm(m[2]);
    if (out.has(k)) out.get(k).c += +m[1]; else out.set(k, { n: m[2], s: m[3] || '', no: m[4] || '', c: +m[1], cat });
  });
  return [...out.values()];
}
/** A deck ready for lessons. */
function ln101Deck(id, name, text, arch) {
  const cards = ln101Parse(text), by = new Map(cards.map(c => [ln101Norm(c.n), c]));
  const has = n => by.has(ln101Norm(n)), get = n => by.get(ln101Norm(n)) || null;
  return { id, name, arch: arch || '', cards, has, get, size: cards.reduce((a, c) => a + c.c, 0) };
}
const ln101Is = (n, k) => { const c = ln101Cards && ln101Cards[n]; return !!c && c.kind === k; };
const ln101Card = (d, n) => (d && d.get(n)) || { n, s: (ln101Cards && ln101Cards[n] || {}).set || '', no: (ln101Cards && ln101Cards[n] || {}).num || '', c: 1 };
const ln101Pct = p => p >= 0.095 ? Math.round(p * 100) + '%' : (Math.round(p * 1000) / 10) + '%';
/** Chance that at least one of c copies is in the 6 Prize cards of a deck of n. */
function ln101Prized(c, n) { let p = 1; for (let i = 0; i < 6; i++) p *= (n - c - i) / (n - i); return 1 - p; }

// ─── Lesson: Find Your Prizes ───
function ln101Prizes(d, rnd) {
  const pool = [];
  d.cards.forEach(c => { for (let i = 0; i < c.c; i++) pool.push(c); });
  if (pool.length < 40) return null;
  const isE = c => c.cat === 'energy' && !/ /.test(c.n.replace(/ Energy$/, ''));
  const deal = () => { const p = ln101Shuf(pool, rnd); return { hand: p.slice(0, 7), prizes: p.slice(7, 13), deck: p.slice(13) }; };
  const left = (D, c) => D.hand.concat(D.deck).filter(x => x === c).length;
  const good = D => {
    const gone = d.cards.filter(c => !isE(c) && c.c <= 4 && D.prizes.includes(c)), safe = d.cards.filter(c => !isE(c) && c.c <= 4 && !D.prizes.includes(c));
    return gone.length >= 2 && safe.length >= 3 ? { gone: ln101Shuf(gone, rnd), safe: ln101Shuf(safe, rnd) } : null;
  };
  const make = () => { for (let i = 0; i < 200; i++) { const D = deal(), g = good(D); if (g) return Object.assign(D, g); } return null; };
  const A = make(), B = make();
  if (!A || !B) return null;
  const which = (D, counts, extra) => {
    const hit = D.gone[0], opts = ln101Shuf([hit].concat(D.safe.slice(0, 3)), rnd), sees = left(D, hit);
    return { t: 'pick', q: 'Which card is in your Prize cards?', sub: extra, view: D.view, opts: opts.map(c => ({ l: c.n, c, x: counts ? ln101S('Your list plays {n}', { n: c.c }) : '' })), a: opts.indexOf(hit),
      why: ln101S(hit.c - sees === 1 ? 'Your list plays {c} {card}. You can see {s}, so 1 is in your Prize cards.' : 'Your list plays {c} {card}. You can see {s}, so {n} are in your Prize cards.', { c: hit.c, card: hit.n, s: sees, n: hit.c - sees }) };
  };
  const many = (D, sub) => {
    const hit = D.gone[1], sees = left(D, hit), n = hit.c - sees;
    const nums = []; for (let i = 0; i <= Math.max(3, hit.c); i++) nums.push(i);
    return { t: 'pick', q: ln101S('How many {card} are in your Prize cards?', { card: hit.n }), sub, view: D.view, opts: nums.map(i => ({ l: String(i) })), a: n, row: true,
      why: ln101S(n === 1 ? 'Your list plays {c}. You can see {s} between your hand and your deck, so 1 is missing.' : 'Your list plays {c}. You can see {s} between your hand and your deck, so {n} are missing.', { c: hit.c, s: sees, n }) };
  };
  const order = d.cards.map(c => c);
  A.view = { hand: A.hand, deck: A.deck.slice().sort((x, y) => order.indexOf(x) - order.indexOf(y)) };
  B.view = { hand: B.hand, deck: B.deck };
  const odds = ln101Pick(d.cards.filter(c => !isE(c) && c.c <= 4), rnd), p = ln101Prized(odds.c, d.size);
  const vals = [...new Set([1, 2, 3, 4].map(c => ln101Pct(ln101Prized(c, d.size))))];
  return [
    which(A, true, 'You search your deck for the first time. Your hand and your deck are below, in list order.'),
    many(A, 'Same game. Count the ones you can see, then take that from what your list plays.'),
    which(B, false, 'A new game. Your deck is shuffled this time, and you have to know your own counts.'),
    many(B, 'Same game as the last question.'),
    { t: 'pick', q: ln101S('Your list plays {c} {card}. How often does at least 1 start in your Prize cards?', { c: odds.c, card: odds.n }), show: [odds], opts: vals.map(v => ({ l: v })), a: vals.indexOf(ln101Pct(p)), row: true,
      why: odds.c === 1 ? 'Six of your 60 cards are Prize cards, so any single card starts there in 1 game out of 10. If your plan needs it, check for it on your first search.'
        : 'More copies means one of them is in your Prize cards more often, but you rarely lose them all. That is why a card you must have is played in more than one copy.' },
  ];
}

// ─── Lesson: Count to Six ───
/** Fewest Knock Outs that reach need, and the most Prize value in play. */
function ln101Fewest(vals, need) { const v = vals.slice().sort((a, b) => b - a); let s = 0, n = 0; for (const x of v) { if (s >= need) break; s += x; n++; } return s >= need ? n : 0; }
/** A believable board from a list: its Pokémon ex and evolved Pokémon first, each no more often than the list plays it. */
function ln101Board(d, rnd) {
  const mons = d.cards.filter(c => c.cat === 'pokemon');
  const bag = [];
  mons.forEach(c => { const r = ln101Cards && ln101Cards[c.n], evo = r && r.stage && r.stage !== 'basic', cap = ln101Prize(c.n) === 3 ? 2 : / ex$/.test(c.n) || evo ? 2 : 1; for (let i = 0; i < Math.min(c.c, cap); i++) bag.push(c); });
  return ln101Shuf(bag, rnd).slice(0, 6);
}
const LN101_SPECIAL = [
  { need: ['Dusknoir'], make: () => ({ q: 'You and your opponent each have 4 Prize cards left. You use Dusknoir\'s Cursed Blast and it Knocks Out nothing. How many does your opponent have left?', a: 3, o: [2, 3, 4, 5], why: 'Cursed Blast Knocks Out the Pokémon that uses it, so your opponent takes a Prize card. Spend it when the Knock Out you get back is worth more than the one you give.', src: ['Dusknoir'], show: ['Dusknoir'] }) },
  { need: ['Legacy Energy'], make: (d, rnd) => { const c = ln101Pick(d.cards.filter(x => x.cat === 'pokemon'), rnd), v = ln101Prize(c.n); return { q: ln101S('Your {card} has Legacy Energy attached and is Knocked Out by an attack, the first time this game. How many Prize cards does your opponent take?', { card: c.n }), a: v - 1, o: [0, 1, 2, 3], why: ln101S('{card} is worth {n}, and Legacy Energy takes 1 off, once a game.', { card: c.n, n: v }), src: ['Legacy Energy'], show: [c.n, 'Legacy Energy'] }; } },
  { need: ['Briar', 'Teal Mask Ogerpon ex'], make: () => ({ q: 'Your opponent has exactly 2 Prize cards left. You play Briar, then Teal Mask Ogerpon ex\'s attack Knocks Out their Active Pokémon ex. How many Prize cards do you take?', a: 3, o: [1, 2, 3, 4], why: 'A Pokémon ex is 2, and Briar adds 1 because Teal Mask Ogerpon ex is a Tera Pokémon.', src: ['Briar'], show: ['Briar', 'Teal Mask Ogerpon ex'] }) },
  { need: ['Crustle'], make: () => ({ q: 'Every attacker your opponent has is a Pokémon ex. How many of their attacks does it take to Knock Out your Crustle with damage?', a: 3, o: ['One', 'Two', 'Three', 'They can\'t'], why: 'Mysterious Rock Inn prevents all damage from the attacks of Pokémon ex. They need a single Prize attacker, an Ability, or a way to turn yours off, so watch for those instead of racing.', src: ['Crustle'], show: ['Crustle'], idx: true }) },
];
function ln101Six(d, opps, rnd) {
  const mix = opps.filter(o => { const v = o.cards.filter(c => c.cat === 'pokemon').map(c => ln101Prize(c.n)); return new Set(v).size > 1; });
  if (!mix.length) return null;
  const route = (need, badge) => {
    for (let i = 0; i < 80; i++) {
      const o = ln101Pick(mix, rnd), b = ln101Board(o, rnd), v = b.map(c => ln101Prize(c.n)), best = ln101Fewest(v, need);
      if (b.length < 6 || best < 2 || new Set(v).size < 2) continue;
      return { t: 'route', q: ln101S('Pick the fewest Knock Outs that take {n} Prize cards.', { n: need }), sub: ln101J(ln101S("{deck}'s board. You have {n} Prize cards left.", { deck: o.name, n: need }), badge ? '' : 'No numbers this time, so read the names.'), targets: b, vals: v, need, best, badge,
        why: ln101J(ln101S('{n} Knock Outs is the fewest here.', { n: best }), 'A Mega Evolution Pokémon ex is worth 3, any other Pokémon ex is worth 2, and everything else is worth 1.', 'This counts Prize cards only: pick your route first, then work out the damage for it.') };
    }
    return null;
  };
  const vals = d.cards.filter(c => c.cat === 'pokemon').map(c => ln101Prize(c.n)), top = Math.max(...vals);
  const opp = ln101Pick(mix, rnd), big = ln101Pick(opp.cards.filter(c => c.cat === 'pokemon' && ln101Prize(c.n) > 1), rnd);
  const read = { t: 'pick', q: ln101S('You Knock Out {card}. How many Prize cards do you take?', { card: big.n }), show: [big], opts: [1, 2, 3].map(n => ({ l: String(n) })), a: ln101Prize(big.n) - 1, row: true,
    why: 'The name tells you. A Mega Evolution Pokémon ex gives 3, any other Pokémon ex gives 2, and a Pokémon with no ex gives 1.' };
  let mine = null;
  for (let i = 0; i < 60 && !mine; i++) { const b = ln101Board(d, rnd), v = b.map(c => ln101Prize(c.n)), f = ln101Fewest(v, 6); if (b.length === 6 && f) mine = { b, f }; }
  const own = mine ? { t: 'pick', q: 'Now flip it. What is the fewest Knock Outs your opponent needs against your board?', sub: 'They have 6 Prize cards left.', show: mine.b, opts: [2, 3, 4, 5, 6].map(n => ({ l: String(n) })), a: mine.f - 2, row: true,
    why: top === 1 ? 'Every Pokémon in this list is worth 1, so they need 6 Knock Outs. That is a real edge: you can lose a Pokémon each turn and still be ahead against a deck of Pokémon ex.'
      : top === 3 ? 'They go for the biggest ones first. Each Mega Evolution Pokémon ex you bench shortens their route, so only bench the ones your plan needs.'
        : 'They go for the biggest ones first. Each Pokémon ex you bench shortens their route, so only bench the ones your plan needs.' } : route(6, true);
  const sp = LN101_SPECIAL.filter(x => x.need.every(d.has));
  let last = null;
  if (sp.length) { const m = ln101Pick(sp, rnd).make(d, rnd); last = { t: 'pick', q: m.q, show: m.show.map(n => ln101Card(d, n)), opts: m.o.map(l => ({ l: String(l) })), a: m.idx ? m.a : m.o.indexOf(m.a), row: !m.idx, why: m.why, src: m.src }; }
  const qs = [read, route(6, true), own, route(4, false) || route(5, false), last || route(6, false)];
  return qs.every(Boolean) ? qs : null;
}

// ─── Lesson: Order Your Turn, and turns for one deck ───
// need: every card the list must play. any: at least one of these. not: decks that play this card leave it out.
// k: 'fund' (a habit most decks share) or 'deck' (what this deck does its own way).
// steps: the right order. opts: one right answer, the first (shown shuffled). src: whose card text settles it.
const LN101_TURNS = [
  { id: 'lillie-last', k: 'fund', need: ["Lillie's Determination"], q: "You hold Lillie's Determination, a Basic Pokémon and an Energy you want in play. What order?", steps: [['Bench the Pokémon and attach the Energy', ''], ["Play Lillie's Determination", "Lillie's Determination"]],
    why: "Lillie's Determination shuffles your hand into your deck. Anything you want on the board goes down first.", src: ["Lillie's Determination"] },
  { id: 'ultra-lillie', k: 'fund', need: ['Ultra Ball', "Lillie's Determination"], q: "You want a Basic Pokémon on your Bench this turn. You hold Ultra Ball and Lillie's Determination. What order?", steps: [['Play Ultra Ball and bench the Pokémon', 'Ultra Ball'], ["Play Lillie's Determination", "Lillie's Determination"]],
    why: "Bench the Pokémon before Lillie's Determination shuffles your hand away. The 2 cards Ultra Ball costs were about to go back into the deck too.", src: ['Ultra Ball', "Lillie's Determination"] },
  { id: 'one-supporter', k: 'fund', need: ["Boss's Orders", "Lillie's Determination"], q: "It is your second turn. You hold Boss's Orders and Lillie's Determination. How many of them can you play?", opts: ['One', 'Both', 'Both, if you go second'],
    why: "They are both Supporters, and you get one a turn. If this is a Boss's Orders turn, draw your cards some other way first.", cite: 'Pokémon TCG Rulebook, p. 12', src: [] , show: ["Boss's Orders", "Lillie's Determination"] },
  { id: 'meowth-boss', k: 'fund', need: ['Meowth ex', "Boss's Orders", "Lillie's Determination"], q: "You need Boss's Orders this turn. You hold Meowth ex and Lillie's Determination. What is the play?", opts: ["Bench Meowth ex and search for Boss's Orders", "Play Lillie's Determination and hope to draw it", 'Play Lillie\'s Determination, then bench Meowth ex'],
    why: "Last-Ditch Catch finds any Supporter, but it can't give you a second Supporter for the turn. Lillie's Determination would use up the one you get.", src: ['Meowth ex'], show: ['Meowth ex', "Boss's Orders"] },
  { id: 'stamp-fez', k: 'fund', need: ['Unfair Stamp', 'Fezandipiti ex'], q: 'Your opponent just Knocked Out one of your Pokémon. You have Fezandipiti ex in play and Unfair Stamp in hand. What order leaves you the most cards?', steps: [['Play Unfair Stamp', 'Unfair Stamp'], ['Use Flip the Script', 'Fezandipiti ex']],
    why: 'Unfair Stamp shuffles your hand away and draws 5, then Flip the Script adds 3 for 8. The other way round, the 3 you drew get shuffled back in.', src: ['Unfair Stamp', 'Fezandipiti ex'] },
  { id: 'errand-lillie', k: 'fund', need: ['Mega Kangaskhan ex', "Lillie's Determination"], q: "Mega Kangaskhan ex is Active and you hold Lillie's Determination. What order leaves you the most cards?", steps: [["Play Lillie's Determination", "Lillie's Determination"], ['Use Run Errand', 'Mega Kangaskhan ex']],
    why: "Draw with Lillie's Determination first, then Run Errand adds 2 on top. If you use Run Errand first, those 2 cards go back into the deck.", src: ['Mega Kangaskhan ex', "Lillie's Determination"] },
  { id: 'errand-two', k: 'fund', need: ['Mega Kangaskhan ex'], q: 'Mega Kangaskhan ex is in play and you draw a second one. What does benching it add to Run Errand?', opts: ['Nothing, you get 1 Run Errand a turn', '2 more cards a turn', '2 more cards, if it is Active too'],
    why: 'The Ability limits you to 1 Run Errand a turn however many you have. A second one gives your opponent another 3 Prize cards to aim at.', src: ['Mega Kangaskhan ex'] },
  { id: 'errand-retreat', k: 'fund', need: ['Mega Kangaskhan ex'], q: 'Mega Kangaskhan ex is Active, but another Pokémon will attack. What order?', steps: [['Use Run Errand', 'Mega Kangaskhan ex'], ['Retreat into your attacker', ''], ['Attack', '']],
    why: 'Run Errand only works while Mega Kangaskhan ex is in the Active Spot, and attacking ends your turn.', src: ['Mega Kangaskhan ex'] },
  { id: 'poffin-first', k: 'fund', need: ['Buddy-Buddy Poffin', "Lillie's Determination"], q: "You hold Buddy-Buddy Poffin and Lillie's Determination, with room on your Bench. What order?", steps: [['Play Buddy-Buddy Poffin', 'Buddy-Buddy Poffin'], ["Play Lillie's Determination", "Lillie's Determination"]],
    why: "Poffin does its job now, and it takes up to 2 Basic Pokémon with 70 HP or less out of the deck you are about to draw from. Left in your hand, it gets shuffled away.", src: ['Buddy-Buddy Poffin', "Lillie's Determination"] },
  { id: 'judge-last', k: 'fund', need: ['Judge'], q: 'You will play Judge this turn, and you also hold an Item you want to use. What order?', steps: [['Play the Item', ''], ['Play Judge', 'Judge']],
    why: 'Judge shuffles both hands away. Use what you want from yours before it goes.', src: ['Judge'] },
  { id: 'teal-lillie', k: 'fund', need: ['Teal Mask Ogerpon ex', "Lillie's Determination"], q: "You hold a Basic Grass Energy and Lillie's Determination, with Teal Mask Ogerpon ex in play. What order?", steps: [['Use Teal Dance', 'Teal Mask Ogerpon ex'], ["Play Lillie's Determination", "Lillie's Determination"]],
    why: 'Teal Dance needs a Basic Grass Energy in your hand. Shuffle it away first and you may not see it again this turn.', src: ['Teal Mask Ogerpon ex'] },

  // N's Zoroark
  { id: 'n-chains', k: 'deck', need: ["N's Zoroark ex", 'Pecharunt ex', 'Binding Mochi'], q: "N's Zoroark ex is on your Bench with Binding Mochi attached. How do you bring it up to attack?", opts: ['Use Subjugating Chains', 'Retreat into it', 'Either one, it does the same damage'],
    why: 'Subjugating Chains Poisons the Pokémon it brings up, and Binding Mochi only adds its 40 damage while that Pokémon is Poisoned. Retreating gets it there with no Poison and no bonus.', src: ['Pecharunt ex', 'Binding Mochi'] },
  { id: 'n-trade-pp', k: 'deck', need: ["N's Zoroark ex", "N's PP Up"], q: "You hold a Basic Darkness Energy, N's PP Up and a card you need. Your attachment for the turn is used. How do you get that Energy onto a Benched N's Pokémon?", steps: [['Use Trade and discard the Energy', "N's Zoroark ex"], ["Play N's PP Up", "N's PP Up"]],
    why: "Trade wants a discard and N's PP Up wants an Energy in the discard pile. In that order, one card does both jobs and you still draw 2.", src: ["N's Zoroark ex", "N's PP Up"] },
  { id: 'n-castle', k: 'deck', need: ["N's Zoroark ex", "N's Zekrom", "N's Castle"], q: "Your Active N's Zoroark ex copied Rampaging Thunder last turn. A second one is ready on your Bench, and N's Castle is in play. What do you do?", opts: ["Retreat for free and attack with the second one", "Attack again with the first one", "Pass, since your Zoroark can't attack"],
    why: "Rampaging Thunder stops the Pokémon that used it from attacking on your next turn. N's Castle makes the swap free, so two Zoroark take turns.", src: ["N's Zekrom", "N's Castle"] },
  { id: 'n-bench', k: 'deck', need: ["N's Zoroark ex", "N's Zekrom"], q: "N's Zoroark ex is Active with 2 Darkness Energy. You hold N's Zekrom. What has to happen before Night Joker can hit for 250?", opts: ["Bench N's Zekrom", "Bench N's Zekrom and give it 4 Energy", "Make N's Zekrom Active"],
    why: "Night Joker uses an attack from a Benched N's Pokémon. N's Zekrom needs to be on the Bench, but it needs no Energy of its own: Zoroark pays only the 2 Darkness Energy.", src: ["N's Zoroark ex", "N's Zekrom"] },
  { id: 'n-belt', k: 'deck', need: ["N's Zoroark ex", "Black Belt's Training"], q: "You are 40 short on a Knock Out. When does Black Belt's Training close the gap?", opts: ['Only when their Active Pokémon is a Pokémon ex', 'Against any Active Pokémon', "Against a Benched Pokémon too"],
    why: "Black Belt's Training adds 40 only against an Active Pokémon ex. Against a single Prize Pokémon, look to Binding Mochi instead.", src: ["Black Belt's Training"] },
  { id: 'n-trade-last', k: 'deck', need: ["N's Zoroark ex", "Lillie's Determination"], q: "You have two N's Zoroark ex in play and will play Lillie's Determination. You already have what you need to pay for Trade after it. What order leaves you the most cards?", steps: [["Play Lillie's Determination", "Lillie's Determination"], ['Use Trade with each Zoroark', "N's Zoroark ex"]],
    why: "Each Trade nets 1 card: 1 out, 2 in. Do it after Lillie's Determination and you keep them. Do it before and they get shuffled in.", src: ["N's Zoroark ex", "Lillie's Determination"] },

  { id: 'n-rage', k: 'deck', need: ["N's Zoroark ex", "N's Reshiram"], q: "Your Active N's Zoroark ex has 200 damage on it. N's Reshiram is Benched with none. How much does a copied Powerful Rage do?", opts: ['400', '0', '200'],
    why: "Zoroark uses the attack as its own, so it counts the 20 damage counters on Zoroark, at 20 each. A hurt Zoroark is a threat, so keep a Bench spot for N's Reshiram.", src: ["N's Zoroark ex", "N's Reshiram"] },
  { id: 'n-exact', k: 'deck', need: ["N's Zoroark ex", "N's Reshiram", "N's Zekrom", "Black Belt's Training", 'Binding Mochi'], q: "Mega Lucario ex (340 HP) did 130 to your Active N's Zoroark ex. Zoroark is Poisoned with Binding Mochi, and you play Black Belt's Training. Which attack takes the Knock Out?", opts: ['Powerful Rage', 'Rampaging Thunder', 'Neither one can'],
    why: "13 damage counters make Powerful Rage 260, and the two bonuses add 80 for exactly 340. Rampaging Thunder stops at 330.", src: ["N's Reshiram", "N's Zekrom", "Black Belt's Training"] },
  { id: 'n-munki', k: 'deck', need: ["N's Zoroark ex", "N's Zekrom", 'Munkidori', 'Binding Mochi'], q: "With Binding Mochi and Poison your Zoroark will do 290. Dragapult ex has 320 HP and your Supporter is used. Munkidori has Darkness Energy, and another of your Pokémon has 30 damage. What closes the gap?", steps: [['Move 3 damage counters with Adrena-Brain', 'Munkidori'], ['Copy Rampaging Thunder', "N's Zekrom"]],
    why: '30 and 290 is 320. Damage on your own side is worth something with Munkidori in play, and the Ability has to come before the attack.', src: ['Munkidori', "N's Zekrom"] },
  { id: 'n-spare', k: 'deck', need: ["N's Zoroark ex", "N's PP Up", "Lillie's Determination"], q: "You already played a Supporter this turn. You hold 2 Lillie's Determination, a Darkness Energy and N's PP Up. What do you discard to Trade first?", opts: ["One Lillie's Determination", 'The Darkness Energy', "N's PP Up"],
    why: "Neither Lillie's Determination can be played this turn, and you only need one next turn. The Energy and N's PP Up both do something now.", src: ["N's Zoroark ex"] },
  { id: 'n-deckout', k: 'deck', need: ["N's Zoroark ex"], q: "Late game. Your deck has 2 cards left, you can't win this turn, and you already hold what you need. Do you use Trade?", opts: ['No', 'Yes, always draw', 'Yes, then attack'],
    why: 'Trade would draw your last 2 cards, and a player who can\'t draw at the start of their turn loses. Count your deck before each Trade late in a game.', src: ["N's Zoroark ex"] },
  { id: 'n-froslass', k: 'deck', need: ["N's Zoroark ex"], q: "Mega Froslass ex is ready to attack, and Resentful Refrain does 50 for each card in your hand. What is the most you can hold and keep a full HP N's Zoroark ex alive?", opts: ['5 cards', '6 cards', '7 cards'],
    why: "N's Zoroark ex has 280 HP. 5 cards is 250, and 6 is 300. Remember that Prize cards you take go to your hand too.", src: [] , show: ["N's Zoroark ex"] },
  { id: 'n-shred', k: 'deck', need: ["N's Zoroark ex", "N's Zekrom"], q: "Crustle is their Active Pokémon, and its Ability prevents damage from Pokémon ex. Which copied attack still does damage?", opts: ['Shred, for 70', 'Rampaging Thunder, for 250', 'None of them'],
    why: "Shred's damage isn't affected by effects on their Active Pokémon, so it goes through. The bigger attack does 0.", src: ["N's Zekrom"] },

  // Hide 'n' Sneak
  { id: 'hs-end', k: 'deck', need: ['Spiritomb', 'Sinistcha'], q: "13 Hide 'n' Sneak Pokémon are in your discard pile. Two Matcha Spins have put 80 damage on a 320 HP Pokémon. What does Spiritual End do to it?", opts: ['Knocks it Out', 'Leaves it on 80 HP', 'Nothing, it only hits the Active Pokémon'],
    why: 'It quadruples the counters: 8 become 32, which is 320 damage. Spreading damage early is what makes Spiritomb a finisher.', src: ['Spiritomb', 'Sinistcha'] },
  { id: 'hs-two', k: 'deck', need: ['Dhelmise', 'Sinistcha'], q: "Your discard pile has 6 Hide 'n' Sneak Pokémon. Their Active Pokémon ex has 210 HP and no Weakness to Psychic. Which two turns Knock it Out?", opts: ['Matcha Spin, then Vengeful Anchor', 'Matcha Spin twice', 'Vengeful Anchor alone does it in one'],
    why: '40 and 170 is exactly 210, and Matcha Spin puts 40 on the rest of their board too.', src: ['Sinistcha', 'Dhelmise'] },
  { id: 'hs-weak', k: 'deck', need: ['Banette', "Lillie's Clefairy ex"], q: "Lillie's Clefairy ex is on your Bench. Banette's Puppet Pull does 80. How much does it do to an Active Drakloak?", opts: ['160', '80', '0'],
    why: 'Fairy Zone makes their Dragon Pokémon weak to Psychic, and Banette is Psychic. Drakloak has 90 HP, so that is a Knock Out and a card from your deck.', src: ["Lillie's Clefairy ex", 'Banette'] },
  { id: 'hs-safe', k: 'deck', need: ['Banette', 'Dhelmise'], q: "Your opponent spreads damage counters with Phantom Dive. Which of these is safe from them on your Bench?", opts: ['Banette', 'Dhelmise', 'Neither'],
    why: "Hide 'n' Sneak prevents the effects of their attacks, and placing damage counters is an effect. Dhelmise doesn't have the Ability, so don't line up more of them than you need.", src: ['Banette'] },
  { id: 'hs-stretcher', k: 'deck', need: ['Dhelmise', 'Night Stretcher'], q: "You have exactly 4 Hide 'n' Sneak Pokémon in your discard pile, and Dhelmise is ready to attack. You hold Night Stretcher. What do you do?", opts: ['Attack, and save Night Stretcher', "Take back a Hide 'n' Sneak Pokémon, then attack", "Take back a Hide 'n' Sneak Pokémon and bench it, then attack"],
    why: 'Getting a Pokémon back is good in most decks. Here it leaves 3 in the discard pile, and Vengeful Anchor drops from 170 to 30.', src: ['Dhelmise', 'Night Stretcher'] },
  { id: 'hs-ultra', k: 'deck', need: ['Dhelmise', 'Ultra Ball', 'Banette'], q: 'Early in the game you play Ultra Ball. Which 2 cards do you want to discard?', opts: ["2 Hide 'n' Sneak Pokémon", '2 Psychic Energy', "2 Supporters"],
    why: "Vengeful Anchor needs 4 of them in the discard pile. Ultra Ball's cost puts you halfway there.", src: ['Ultra Ball', 'Dhelmise'] },
  { id: 'hs-gwynn', k: 'deck', need: ['Dhelmise', 'Gwynn'], q: "You hold Gwynn and 2 Hide 'n' Sneak Pokémon. What does Gwynn do for you?", opts: ['Discards both and draws 6', 'Discards both and draws 3', 'Draws 3, with no discard'],
    why: 'Gwynn draws 3 for each Pokémon without a Rule Box you discard, up to 2. Two for the discard pile and 6 new cards from one Supporter.', src: ['Gwynn'] },
  { id: 'hs-spirit', k: 'deck', need: ['Dhelmise', 'Spiritomb', 'Banette'], q: 'Your discard pile holds 3 Banette, Dhelmise and Spiritomb. Does Vengeful Anchor do 170?', opts: ["No, only 3 of those have Hide 'n' Sneak", 'Yes, that is 5 Pokémon', 'Yes, it needs only 3'],
    why: "Dhelmise and Spiritomb count Hide 'n' Sneak Pokémon, but neither has the Ability itself. Count Abilities, not Pokémon.", src: ['Dhelmise', 'Banette', 'Spiritomb'] },
  { id: 'hs-explorer', k: 'deck', need: ['Dhelmise', "Explorer's Guidance"], q: "Explorer's Guidance shows 3 Hide 'n' Sneak Pokémon, a Psychic Energy, Gwynn and Ultra Ball. Your discard pile has 1 Hide 'n' Sneak Pokémon, and you need an Energy to attack. What do you take?", opts: ['Psychic Energy and one other card, not a Hide \'n\' Sneak Pokémon', "2 Hide 'n' Sneak Pokémon", "A Hide 'n' Sneak Pokémon and Gwynn"],
    why: 'The cards you leave get discarded. Leave all 3 and your discard pile reaches 4, so Vengeful Anchor does 170 with the Energy you took.', src: ["Explorer's Guidance", 'Dhelmise'] },

  // Dragapult
  { id: 'dp-munki', k: 'deck', need: ['Dragapult ex', 'Munkidori'], q: 'You want both Phantom Dive and Adrena-Brain this turn. What order?', steps: [['Use Adrena-Brain', 'Munkidori'], ['Attack with Phantom Dive', 'Dragapult ex']],
    why: 'Attacking ends your turn, so Abilities come first. Work out where the 6 counters will land, then move the 3 that finish the job.', src: ['Munkidori', 'Dragapult ex'] },
  { id: 'dp-sixty', k: 'deck', need: ['Dragapult ex', 'Munkidori'], q: 'Their Benched Drakloak has 90 HP and no damage. Your Munkidori has a Darkness Energy, and another of your Pokémon has 3 damage counters on it. Which plan Knocks Drakloak Out this turn?', opts: ["Move 3 counters with Adrena-Brain, then put Phantom Dive's 6 on it", "Put Phantom Dive's 6 counters on it", 'Nothing can reach it this turn'],
    why: '3 counters and 6 counters make 90 damage. Phantom Dive alone leaves it on 30 HP.', src: ['Dragapult ex', 'Munkidori'] },
  { id: 'dp-recon', k: 'deck', need: ['Drakloak', "Lillie's Determination"], q: "You have a Drakloak in play and will play Lillie's Determination. What order leaves you the most cards?", steps: [["Play Lillie's Determination", "Lillie's Determination"], ['Use Recon Directive', 'Drakloak']],
    why: "Recon Directive adds a card to your hand. Use it after Lillie's Determination, or that card gets shuffled away.", src: ['Drakloak', "Lillie's Determination"] },

  // Dusknoir
  { id: 'dk-smallest', k: 'deck', need: ['Dusknoir', 'Dusclops'], q: 'Their Benched Pokémon has 50 HP left. You have Dusclops and Dusknoir in play. Which one do you use?', opts: ['Dusclops', 'Dusknoir', 'Both'],
    why: "Dusclops's Cursed Blast puts 5 counters, which is exactly 50. Either one gives up a Prize card, so spend the smaller one and keep 130 for later.", src: ['Dusclops', 'Dusknoir'] },
  { id: 'dk-redcard', k: 'deck', need: ['Dusknoir', 'Special Red Card'], q: 'Your opponent has 4 Prize cards left. You want Special Red Card and Cursed Blast this turn. What order?', steps: [['Use Cursed Blast', 'Dusknoir'], ['Play Special Red Card', 'Special Red Card']],
    why: 'Cursed Blast Knocks Out your own Pokémon, so they take a Prize card and go to 3. That is what turns Special Red Card on.', src: ['Dusknoir', 'Special Red Card'] },

  // Alakazam
  { id: 'ak-hand', k: 'deck', need: ['Alakazam'], q: "You are about to attack with Powerful Hand. You still hold 3 Items you don't need this turn. What do you do with them?", opts: ['Keep them in your hand', 'Play them all first', 'Discard them if you can'],
    why: 'Most decks play their hand out. Powerful Hand places 2 damage counters for each card in your hand, so each card you keep is worth 20 damage.', src: ['Alakazam'] },
  { id: 'ak-math', k: 'deck', need: ['Alakazam'], q: 'Their Active Pokémon has 320 HP. How many cards do you need in hand for Powerful Hand to Knock it Out?', opts: ['16', '12', '20'],
    why: 'Each card is 20 damage, and 16 times 20 is 320.', src: ['Alakazam'] },
  { id: 'en-dud', k: 'deck', need: ['Enriching Energy', 'Dudunsparce'], q: 'You hold Enriching Energy and have a Dudunsparce in play. What order draws the most?', steps: [['Attach Enriching Energy to Dudunsparce', 'Enriching Energy'], ['Use Run Away Draw', 'Dudunsparce']],
    why: 'That is 4 cards, then 3 more. Run Away Draw shuffles Dudunsparce into your deck with the Energy on it, so you can draw it again later.', src: ['Enriching Energy', 'Dudunsparce'] },

  // Festival Lead
  { id: 'fl-twice', k: 'deck', need: ['Dipplin', 'Festival Grounds'], q: 'Festival Grounds is in play. Dipplin attacks and Knocks Out their Active Pokémon. What happens next?', opts: ['They pick a new Active Pokémon and you attack again', 'Your turn ends', 'You attack again, but only their Bench'],
    why: 'For most decks an attack ends the turn. Festival Lead lets this Pokémon use its attack twice, and the second one hits whatever comes up.', src: ['Dipplin'] },
  { id: 'fl-gladion', k: 'deck', need: ["Gladion's Final Battle"], q: "You hold Gladion's Final Battle and 2 other cards you can play. What order?", steps: [['Play the other 2 cards', ''], ["Play Gladion's Final Battle", "Gladion's Final Battle"]],
    why: 'It only works as the last card in your hand, so empty your hand first.', src: ["Gladion's Final Battle"] },

  // Slowking
  { id: 'sk-errand', k: 'deck', need: ['Slowking', 'Academy at Night', 'Mega Kangaskhan ex'], q: 'You want to put a Pokémon on top of your deck with Academy at Night, and Run Errand is still available. What order?', steps: [['Use Run Errand', 'Mega Kangaskhan ex'], ['Use Academy at Night', 'Academy at Night'], ['Attack with Seek Inspiration', 'Slowking']],
    why: 'Seek Inspiration uses the top card of your deck. Draw after you set it and you take your own attack into your hand.', src: ['Academy at Night', 'Mega Kangaskhan ex'] },
  { id: 'sk-cipher', k: 'deck', need: ['Slowking', "Ciphermaniac's Codebreaking"], q: "You just used Ciphermaniac's Codebreaking to set up Seek Inspiration. You can still draw 2 cards with an Ability. Do you?", opts: ['No, attack now', 'Yes, more cards is always better', 'Yes, but only 1 of them'],
    why: 'In most decks you draw everything you can before attacking. Here the top card is your attack, so drawing it wastes the turn you just set up.', src: ["Ciphermaniac's Codebreaking"] },

  // Mega Lucario, Lopunny, Excadrill, Crustle and more
  { id: 'lu-cycle', k: 'deck', need: ['Mega Lucario ex', 'Lunatone', 'Solrock'], q: 'You will use Lunar Cycle and Aura Jab this turn, and your discard pile has no Energy. What order?', steps: [['Use Lunar Cycle', 'Lunatone'], ['Attack with Aura Jab', 'Mega Lucario ex']],
    why: 'Lunar Cycle discards a Basic Fighting Energy, and Aura Jab puts Energy from the discard pile onto your Bench. The cost of one feeds the other.', src: ['Lunatone', 'Mega Lucario ex'] },
  { id: 'lu-power', k: 'deck', need: ['Mega Lucario ex', 'Premium Power Pro'], q: 'Mega Brave does 270. Their Active Pokémon has 330 HP, and no Weakness to Fighting. How many Premium Power Pro do you need?', opts: ['2', '1', '3'],
    why: 'Each one adds 30: 270 and 60 is 330. Play them before you attack, since they only last for the turn.', src: ['Mega Lucario ex', 'Premium Power Pro'] },
  { id: 'lo-gale', k: 'deck', need: ['Mega Lopunny ex'], q: 'Mega Lopunny ex starts your turn in the Active Spot, and you have a second one ready on your Bench. How do you get 230 from Gale Thrust?', opts: ['Move the second one up and attack with it', 'Attack with the Active one', 'Attach another Energy, then attack'],
    why: 'Gale Thrust does 60, and 170 more only if that Pokémon moved from the Bench to the Active Spot this turn. Plan your switch before you plan the attack.', src: ['Mega Lopunny ex'] },
  { id: 'mega-heal', k: 'deck', need: ["Wally's Compassion"], any: ['Mega Lopunny ex', 'Mega Lucario ex'], q: "You will heal your damaged Mega Evolution Pokémon ex with Wally's Compassion, and you haven't attached an Energy this turn. What order?", steps: [["Play Wally's Compassion", "Wally's Compassion"], ['Attach an Energy', ''], ['Attack', '']],
    why: "Wally's Compassion puts that Pokémon's Energy into your hand. Keep your attachment for after it, so you can attack for one Energy the same turn.", src: ["Wally's Compassion"] },
  { id: 'ex-metang', k: 'deck', need: ['Metang'], q: 'You have a Metang and an Energy in hand. What order?', steps: [['Use Metal Maker', 'Metang'], ['Attach the Energy from your hand', '']],
    why: 'Metal Maker looks at 4 cards and you never know what it finds. See it first, then put your own Energy where it is still needed.', src: ['Metang'] },
  { id: 'cr-cream', k: 'deck', need: ['Crustle', 'Jumbo Ice Cream'], q: 'Your Active Crustle has 100 damage and 2 Energy. You hold Jumbo Ice Cream and an Energy. What order?', steps: [['Attach the Energy', ''], ['Play Jumbo Ice Cream', 'Jumbo Ice Cream']],
    why: 'Jumbo Ice Cream only heals an Active Pokémon with 3 or more Energy.', src: ['Jumbo Ice Cream'] },
  { id: 'cr-race', k: 'deck', need: ['Crustle'], q: "Your opponent's only attackers are Pokémon ex, and your Crustle is Active. What matters most?", opts: ['Keeping Crustle Active and its Ability on', 'Taking Prize cards as fast as you can', 'Benching as many Pokémon as you can'],
    why: 'Most decks race. Mysterious Rock Inn means Pokémon ex attacks do no damage to Crustle, so time is on your side while the Ability works.', src: ['Crustle'] },
  { id: 'sh-counter', k: 'deck', need: ['Mega Sharpedo ex', 'Munkidori'], q: 'Mega Sharpedo ex has 3 damage counters on it. You will use Adrena-Brain and then Hungry Jaws. How many counters do you move off it?', opts: ['2', '3', '0, never move them'],
    why: 'Hungry Jaws does its big damage only while Sharpedo has a damage counter on it. Leave 1.', src: ['Mega Sharpedo ex', 'Munkidori'] },
  { id: 'fr-judge', k: 'deck', need: ['Mega Froslass ex', 'Judge'], q: 'Your opponent holds 7 cards and Mega Froslass ex is ready to attack. Do you play Judge first?', opts: ['No, their big hand is your damage', 'Yes, always cut their hand', 'Yes, it adds damage'],
    why: "Resentful Refrain does 50 for each card in your opponent's hand: 350 now, or 200 after Judge.", src: ['Mega Froslass ex', 'Judge'] },
  { id: 'tr-ariana', k: 'deck', need: ["Team Rocket's Ariana"], q: "You hold Team Rocket's Ariana and 3 cards you can play this turn. What order draws the most?", steps: [['Play the 3 cards', ''], ["Play Team Rocket's Ariana", "Team Rocket's Ariana"]],
    why: 'Ariana draws until you reach a hand size, so every card you play first is one more you draw.', src: ["Team Rocket's Ariana"] },
  { id: 'tr-feathers', k: 'deck', need: ["Team Rocket's Honchkrow"], q: "Team Rocket's Honchkrow attacks this turn. You hold 4 Team Rocket Supporters. What are the spare ones for?", opts: ['Damage, 60 for each one you discard', 'Playing as many as you can', 'Nothing, shuffle them back'],
    why: 'You can only play one Supporter a turn, but Rocket Feathers turns every other Team Rocket Supporter in your hand into 60 damage.', src: ["Team Rocket's Honchkrow"] },
  { id: 'ho-switch', k: 'deck', need: ["Ethan's Ho-Oh ex", 'Energy Switch', 'Mega Rayquaza ex'], q: 'You used your attachment for the turn. You hold a Basic Fire Energy and Energy Switch, and Mega Rayquaza ex needs that Fire to attack. What order?', steps: [['Use Golden Flame on Ho-Oh', "Ethan's Ho-Oh ex"], ['Play Energy Switch', 'Energy Switch'], ['Attack with Storm Emerald', 'Mega Rayquaza ex']],
    why: "Golden Flame only attaches to a Benched Ethan's Pokémon. Energy Switch is what gets the Energy to Mega Rayquaza ex.", src: ["Ethan's Ho-Oh ex", 'Energy Switch'] },
  { id: 'ta-dive', k: 'deck', need: ['Talonflame ex', 'Mega Kangaskhan ex'], q: 'You hold Talonflame ex and Mega Kangaskhan ex, and neither is in play. What order?', steps: [['Bench Mega Kangaskhan ex', 'Mega Kangaskhan ex'], ['Use Excited Dive', 'Talonflame ex']],
    why: 'Excited Dive needs a Colorless Mega Evolution Pokémon ex in play first.', src: ['Talonflame ex'] },
  { id: 'ga-gabite', k: 'deck', need: ["Cynthia's Gabite", "Cynthia's Garchomp ex"], q: "You hold Cynthia's Garchomp ex, with a Cynthia's Gabite ready to evolve. What order?", steps: [["Use Champion's Call", "Cynthia's Gabite"], ["Evolve into Cynthia's Garchomp ex", "Cynthia's Garchomp ex"]],
    why: "Champion's Call belongs to Gabite. Evolve first and you lose the search for the turn.", src: ["Cynthia's Gabite"] },
  { id: 'ok-power', k: 'deck', need: ['Okidogi', 'Lunatone', 'Solrock'], q: 'Okidogi still needs a Fighting Energy to attack, and you hold just one. Do you discard it for Lunar Cycle?', opts: ['No, attach it to Okidogi', 'Yes, 3 cards is worth more', 'Yes, then attack anyway'],
    why: 'Lunar Cycle costs a Basic Fighting Energy from your hand. Power your attacker first and pay with a spare.', src: ['Lunatone'] },
  { id: 'gr-punk', k: 'deck', need: ["Marnie's Grimmsnarl ex", 'Munkidori'], q: "You will evolve into Marnie's Grimmsnarl ex this turn and hold one Darkness Energy. Where does your attachment for the turn go?", opts: ['Munkidori', "Marnie's Grimmsnarl ex", "Marnie's Impidimp"],
    why: "Punk Up attaches up to 5 Darkness Energy from your deck, but only to Marnie's Pokémon. Munkidori has to get its Energy from you.", src: ["Marnie's Grimmsnarl ex", 'Munkidori'] },
  { id: 'ha-pull', k: 'deck', need: ['Hariyama', "Boss's Orders", 'Judge'], q: 'You want to bring up a Benched Pokémon and also cut their hand with Judge this turn. How?', opts: ['Evolve into Hariyama, then play Judge', "Play Boss's Orders, then Judge", "You can't do both in one turn"],
    why: "Heave-Ho Catcher is an Ability, so it leaves your Supporter for the turn free. Boss's Orders would use it up.", src: ['Hariyama'] },
  { id: 'hy-syrup', k: 'deck', need: ['Hydrapple ex', 'Meganium'], q: 'You have 5 Basic Grass Energy on your Pokémon and Meganium in play. How much does Syrup Storm do?', opts: ['330', '180', '150'],
    why: 'Wild Growth makes each Basic Grass Energy provide 2, so 5 count as 10. That is 30 plus 300. Without Meganium it would be 180.', src: ['Hydrapple ex', 'Meganium'] },
  { id: 'ar-split', k: 'deck', need: ['Arboliva ex'], q: 'Their Active Pokémon has 80 HP left and they have a Budew (30 HP) on the Bench. How do you split Oil Salvo\'s 6 picks?', opts: ['4 on the Active, 2 on Budew', 'All 6 on the Active', '3 and 3'],
    why: 'Each pick is 20 damage. 4 picks is 80 and 2 picks is 40, so you take both Knock Outs with nothing wasted.', src: ['Arboliva ex'] },
];
const ln101TurnFor = (d, k) => LN101_TURNS.filter(r => r.k === k && r.need.every(d.has) && (!r.any || r.any.some(d.has)) && !(r.not || []).some(d.has));
function ln101TurnQ(r, d, rnd) {
  const src = (r.src || []).filter(d.has);
  if (r.steps) {
    const tiles = r.steps.map((s, i) => ({ l: s[0], c: s[1] ? ln101Card(d, s[1]) : null, i }));
    let mixed = ln101Shuf(tiles, rnd);
    return { t: 'order', id: r.id, q: r.q, steps: mixed, why: r.why, src, cite: r.cite };
  }
  const o = ln101Shuf(r.opts.map((l, i) => ({ l, i })), rnd);
  return { t: 'pick', id: r.id, q: r.q, show: (r.show || src).slice(0, 3).map(n => ln101Card(d, n)), opts: o.map(x => ({ l: x.l })), a: o.findIndex(x => x.i === 0), why: r.why, src, cite: r.cite };
}
function ln101Turns(d, k, rnd) {
  const pool = ln101TurnFor(d, k);
  if (pool.length < (k === 'fund' ? 3 : 2)) return null;
  return ln101Shuf(pool, rnd).slice(0, LN101_QS).map(r => ln101TurnQ(r, d, rnd));
}

// ─── Lesson: Read Their Deck ───
// Under a matchup note that counts on these attacks: what their damage needs (the guide page says it once, higher up).
const LN101_PILE = "Vengeful Anchor does 170 only with 4 or more Hide 'n' Sneak Pokémon in the discard pile, and 30 without. Matcha Spin needs 6.";
function ln101Read(d, opps, notes, rnd) {
  const pool = opps.filter(o => o.id !== d.arch && ln101Norm(o.name) !== ln101Norm(d.name));
  if (pool.length < 6) return null;
  const vs = new Map((notes || []).map(x => [ln101Norm(x[0]), x[1]]));
  const first = ln101Shuf(pool.filter(o => vs.has(ln101Norm(o.name))), rnd), rest = ln101Shuf(pool.filter(o => !vs.has(ln101Norm(o.name))), rnd);
  const qs = [], used = new Set();
  for (const o of first.slice(0, 3).concat(rest)) {
    if (qs.length === LN101_QS) break;
    if (used.has(o.id)) continue;
    const words = ln101Norm(o.name).split(' ').map(w => w.replace(/'s$/, '')).filter(w => w.length > 3);
    const named = c => words.some(w => ln101Norm(c.n).includes(w)), n = qs.length < 2 ? 4 : 3;
    const near = pool.filter(x => x !== o).map(x => ({ x, same: o.cards.filter(c => x.has(c.n)).length })).sort((a, b) => b.same - a.same).slice(0, 8).map(v => v.x);
    const others = ln101Shuf(near, rnd).slice(0, 3);
    const cards = ln101Shuf(o.cards.filter(c => !named(c) && !/ Energy$/.test(c.n)), rnd);
    // The fewest cards that leave only this deck, then filled up with cards the deck plays most.
    const show = []; let left = others.slice();
    while (left.length && show.length < n) {
      const best = cards.filter(c => !show.includes(c)).map(c => ({ c, k: left.filter(x => x.has(c.n)).length })).sort((a, b) => a.k - b.k)[0];
      if (!best || best.k === left.length) break;
      show.push(best.c); left = left.filter(x => x.has(best.c.n));
    }
    if (left.length) continue;
    cards.filter(c => !show.includes(c)).sort((a, b) => b.c - a.c).slice(0, n - show.length).forEach(c => show.push(c));
    const opts = ln101Shuf([o].concat(others), rnd), key = show[0];
    const no = others.map(x => { const miss = show.filter(c => !x.has(c.n)); return miss.length ? x.name : ''; }).filter(Boolean);
    const note = vs.get(ln101Norm(o.name));
    qs.push({ t: 'pick', q: 'What deck is your opponent playing?', sub: ln101S("They play one of these decks' top lists and have shown {n} cards so far.", { n }), show: ln101Shuf(show, rnd), opts: opts.map(x => ({ l: x.name })), a: opts.indexOf(o),
      why: ln101S(others.every(x => !x.has(key.n)) ? "{card} is the giveaway: of these four, only {deck}'s top list plays it." : '{card} is the giveaway: of these four, {deck} is the only one whose top list plays every card shown.', { card: key.n, deck: o.name }), note: note ? { h: ln101S('Playing {a} into {b}', { a: d.name, b: o.name }), t: note } : null });
    used.add(o.id);
  }
  return qs.length === LN101_QS ? qs : null;
}

// ─── Deck lesson: Night Joker Math (N's Zoroark) ───
// Targets: HP, Weakness and Abilities from the card file. Night Joker does the copied attack's damage, and the
// attacker is N's Zoroark ex, a Darkness Pokémon ex, so Darkness Weakness doubles it after the bonuses.
const LN101_TARGETS = ['Dragapult ex', 'Mega Lopunny ex', 'Mega Lucario ex', 'Mega Kangaskhan ex', 'Hydrapple ex', 'Latias ex', 'Teal Mask Ogerpon ex', 'Fezandipiti ex', 'Mega Rayquaza ex', "N's Zoroark ex", 'Dhelmise', 'Alakazam', 'Crustle', 'Blaziken ex', 'Mega Froslass ex', 'Mega Starmie ex', 'Meganium', "Marnie's Grimmsnarl ex", 'Talonflame ex', 'Greninja ex'];
function ln101JokerHit(base, boosts, target) {
  if (target.name === 'Crustle') return 0;
  let n = base;
  boosts.forEach(b => { if (!b.ex || / ex$/.test(target.name)) n += b.n; });
  return target.weak && target.weak.type === 'darkness' ? n * target.weak.x : n;
}
function ln101JokerBest(atks, boosts, target) {
  let best = null;
  atks.forEach((a, i) => { for (let m = 0; m < 1 << boosts.length; m++) { const on = boosts.filter((_, j) => m >> j & 1); if (ln101JokerHit(a.n, on, target) < target.hp) continue; const cost = on.length * 10 + (a.lock ? 1 : 0); if (!best || cost < best.cost) best = { cost, i, on: on.map(b => boosts.indexOf(b)) }; } });
  return best;
}
function ln101Joker(d, rnd) {
  if (!d.has("N's Zoroark ex")) return null;
  const atks = [["N's Reshiram", 'Virtuous Flame', 170, false], ["N's Zekrom", 'Rampaging Thunder', 250, true]].filter(x => d.has(x[0])).map(x => ({ from: x[0], l: x[1], n: x[2], lock: x[3], c: ln101Card(d, x[0]) }));
  if (!atks.some(a => a.lock)) return null;
  const boosts = [];
  if (d.has('Binding Mochi') && d.has('Pecharunt ex')) boosts.push({ l: 'Binding Mochi and Poison', n: 40, c: ln101Card(d, 'Binding Mochi') });
  if (d.has("Black Belt's Training")) boosts.push({ l: "Black Belt's Training", n: 40, ex: true, c: ln101Card(d, "Black Belt's Training") });
  const all = LN101_TARGETS.map(n => ln101Cards[n]).filter(Boolean), kind = t => { const b = ln101JokerBest(atks, boosts, t); return !b ? 'no' : b.on.length === 0 ? (atks[b.i].lock ? 'big' : 'small') : 'boost' + b.on.length; };
  const by = {}; all.forEach(t => { const k = kind(t); (by[k] = by[k] || []).push(t); });
  const order = ln101Shuf(Object.keys(by), rnd), picks = [];
  for (let i = 0; picks.length < LN101_QS && i < 40; i++) { const g = by[order[i % order.length]], t = g.length ? g.splice(Math.floor(rnd() * g.length), 1)[0] : null; if (t) picks.push(t); }
  return picks.map(t => {
    const b = ln101JokerBest(atks, boosts, t), weak = t.weak && t.weak.type === 'darkness';
    const extra = b && b.on.length ? (b.on.length > 1 ? ln101S('{a} and {b}', { a: boosts[b.on[0]].l, b: boosts[b.on[1]].l }) : boosts[b.on[0]].l) : '';
    const say = b ? ln101J(
      ln101S(extra ? '{attack} ({n}) with {extra} does {d}.' : '{attack} ({n}) does {d}.', { attack: atks[b.i].l, n: atks[b.i].n, extra, d: ln101JokerHit(atks[b.i].n, b.on.map(i => boosts[i]), t) }),
      weak ? ln101S("That is doubled, because N's Zoroark ex is a Darkness Pokémon and {card} is weak to Darkness.", { card: t.name }) : '',
      ln101S('{card} has {hp} HP.', { card: t.name, hp: t.hp }),
      atks[b.i].lock ? "Zoroark can't attack next turn after copying it, so have a second one ready." : 'Zoroark can attack again next turn too.')
      : t.name === 'Crustle' ? "Mysterious Rock Inn prevents all damage from the attacks of Pokémon ex, and the attacker is N's Zoroark ex. Shred goes through it for 70, but that isn't enough for 150 HP. Look for a single Prize attacker or a way to turn the Ability off."
        : ln101S('Your biggest hit does {n}, and {card} has {hp} HP. Put damage on it first, or go for a different Pokémon this turn.', { n: ln101JokerHit(250, boosts, t), card: t.name, hp: t.hp });
    return { t: 'hit', q: ln101S('Knock Out {card} with the fewest extra cards.', { card: t.name }), sub: "N's Zoroark ex attacks with Night Joker. If two ways use the same number of extra cards, pick the attack that lets Zoroark attack again next turn.", target: t, atks, boosts, best: b, why: say, src: t.name === 'Crustle' ? ['Crustle'] : ["N's Zoroark ex"].concat(b && atks[b.i].lock ? ["N's Zekrom"] : []) };
  });
}

// ─── Deck lesson: Count the Discard Pile (Hide 'n' Sneak) ───
const LN101_HNS = ['Poltchageist', 'Sinistcha', 'Shuppet', 'Banette', 'Frillish', 'Jellicent ex'];
function ln101Discard(d, rnd) {
  if (!d.has('Dhelmise')) return null;
  const abil = n => { const c = ln101Cards[n]; return !!c && (c.abil || []).some(a => /^Hide .n. Sneak$/.test(a[0])); };
  const hs = d.cards.filter(c => c.cat === 'pokemon' && (abil(c.n) || (!ln101Cards[c.n] && LN101_HNS.includes(c.n)))), other = d.cards.filter(c => c.cat !== 'energy' && !hs.includes(c));
  if (hs.reduce((a, c) => a + c.c, 0) < 6 || other.length < 4) return null;
  const bag = (set, n) => { const p = []; set.forEach(c => { for (let i = 0; i < c.c; i++) p.push(c); }); return ln101Shuf(p, rnd).slice(0, n); };
  const mons = other.filter(c => c.cat === 'pokemon'), pile = k => ln101Shuf(bag(hs, k).concat(bag(mons, 1 + Math.floor(rnd() * 2)), bag(other.filter(c => c.cat === 'trainer'), 2 + Math.floor(rnd() * 3))), rnd);
  const dmg = k => k >= 4 ? 170 : 30, qs = [];
  const now = k => ({ t: 'pick', q: 'How much does Vengeful Anchor do right now?', sub: 'This is your discard pile.', show: pile(k), opts: ['30', '140', '170'].map(l => ({ l })), a: k >= 4 ? 2 : 0, row: true, why: ln101J(ln101S("{n} of those have Hide 'n' Sneak.", { n: k }), k >= 4 ? 'At 4 or more it adds 140 to the 30.' : "It needs 4 before it adds 140, and other Pokémon don't count."), src: ['Dhelmise', hs[0].n] });
  const ks = ln101Shuf([3, 4, 5], rnd);
  qs.push(now(ks[0]));
  const k2 = 1 + Math.floor(rnd() * 3);
  qs.push({ t: 'pick', q: 'How many more do you need before Vengeful Anchor does 170?', sub: 'This is your discard pile.', show: pile(k2), opts: [0, 1, 2, 3].map(l => ({ l: String(l) })), a: 4 - k2, row: true, why: ln101S("You have {n}, and the attack wants 4 Pokémon with Hide 'n' Sneak. Know this number before you spend a card.", { n: k2 }), src: ['Dhelmise'] });
  if (d.has('Gwynn') || d.has('Ultra Ball')) {
    const g = d.has('Gwynn') ? 'Gwynn' : 'Ultra Ball', o = [ln101S("Play {card} and discard 2 Hide 'n' Sneak Pokémon", { card: g })];
    if (d.has("Lillie's Determination")) o.push("Play Lillie's Determination");
    if (d.has('Poké Pad')) o.push("Play Poké Pad for another Hide 'n' Sneak Pokémon");
    if (d.has('Night Stretcher')) o.push('Play Night Stretcher');
    const m = ln101Shuf(o.map((l, i) => ({ l, i })), rnd);
    if (o.length > 2) qs.push({ t: 'pick', q: "Dhelmise is ready to attack, and you hold 2 Hide 'n' Sneak Pokémon. Which play gets you to 170 this turn?", sub: 'This is your discard pile.', show: pile(2), opts: m.map(x => ({ l: x.l })), a: m.findIndex(x => x.i === 0), why: ln101J('You have 2 in the discard pile, so you need 2 more there, not in your hand.', g === 'Gwynn' ? 'Gwynn puts them there and draws 6.' : "Ultra Ball's cost puts them there."), src: [g, 'Dhelmise'] });
  }
  if (d.has('Night Stretcher')) {
    const k = ln101Pick([4, 5], rnd);
    qs.push({ t: 'pick', q: "You take back a Hide 'n' Sneak Pokémon with Night Stretcher, then attack. How much does Vengeful Anchor do?", sub: 'This is your discard pile before Night Stretcher.', show: pile(k), opts: ['30', '140', '170'].map(l => ({ l })), a: dmg(k - 1) === 170 ? 2 : 0, row: true, why: ln101J(ln101S('That leaves {n}.', { n: k - 1 }), k === 4 ? 'You were right at 4, so the one you took back cost you 140 damage.' : 'You had one to spare, so it still does 170.'), src: ['Night Stretcher', 'Dhelmise'] });
  }
  if (d.has('Sinistcha')) {
    const k = ln101Pick([4, 5, 6, 7], rnd);
    qs.push({ t: 'pick', q: "How much does Sinistcha's Matcha Spin do to each of your opponent's Pokémon?", sub: 'This is your discard pile.', show: pile(k), opts: ['0', '20', '40'].map(l => ({ l })), a: k >= 6 ? 2 : 0, row: true, why: ln101J(ln101S("{n} of those have Hide 'n' Sneak, and Matcha Spin needs 6.", { n: k }), k >= 6 ? 'That is 4 damage counters on every one of their Pokémon.' : 'Below that it does nothing, so attack with something else.'), src: ['Sinistcha'] });
  }
  while (qs.length < LN101_QS) qs.push(now(ks[qs.length % 3]));
  return qs.slice(0, LN101_QS);
}

// ─── The lessons a deck gets ───
const LN101_LESSONS = [
  { id: 'prizes', k: 'fund', t: 'Find Your Prizes', d: 'Work out which cards are missing on your first search.', make: (d, x, r) => ln101Prizes(d, r), more: ['Play a full Prize Game', 'prize'] },
  { id: 'six', k: 'fund', t: 'Count to Six', d: 'Plan the fewest Knock Outs that win the game.', make: (d, x, r) => ln101Six(d, x.opps, r), more: ['Open Prize Map Planner', 'map'] },
  { id: 'turn', k: 'fund', t: 'Order Your Turn', d: 'Get more from the same cards by playing them in the right order.', make: (d, x, r) => ln101Turns(d, 'fund', r), more: ["Play today's Quickest Win", 'puzzle'] },
  { id: 'read', k: 'fund', t: 'Read Their Deck', d: 'Name the other deck from a few cards, then know your plan.', make: (d, x, r) => ln101Read(d, x.opps, x.notes, r), more: ["Play today's Strategy Scout", 'scout'] },
  { id: 'joker', k: 'deck', t: 'Night Joker Math', d: 'Find the smallest hit that gets the Knock Out.', make: (d, x, r) => ln101Joker(d, r) },
  { id: 'discard', k: 'deck', t: 'Count the Discard Pile', d: "Know what your Hide 'n' Sneak attacks do before you spend a card.", make: (d, x, r) => ln101Discard(d, r) },
  { id: 'own', k: 'deck', t: 'Turns With This Deck', d: 'The plays this deck makes that others don\'t.', make: (d, x, r) => ln101Turns(d, 'deck', r) },
];
/** The lessons that fit a deck, in order. Worked out once for each deck, since the home of the lessons and the deck list ask often. */
function ln101For(d, x) {
  if (!d.fits) d.fits = LN101_LESSONS.filter(L => { try { const q = L.make(d, x, ln101Rng(7)); return !!q && q.length >= 2; } catch (e) { return false; } });
  return d.fits;
}
function ln101Rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Points for one answer: 1, 0.5 (it works but it isn't the best), or 0. */
function ln101Mark(q, ans) {
  if (q.t === 'pick') return ans === q.a ? 1 : 0;
  if (q.t === 'order') return ans.every((s, i) => s === i) ? 1 : 0;
  if (q.t === 'route') { const s = ans.reduce((a, i) => a + q.vals[i], 0); return s < q.need ? 0 : ans.length === q.best ? 1 : 0.5; }
  if (q.t === 'hit') {
    if (ans.none) return q.best ? 0 : 1;
    if (!q.best || ans.atk < 0) return 0;
    const on = ans.on.map(i => q.boosts[i]);
    if (ln101JokerHit(q.atks[ans.atk].n, on, q.target) < q.target.hp) return 0;
    return on.length * 10 + (q.atks[ans.atk].lock ? 1 : 0) === q.best.cost ? 1 : 0.5;
  }
  return 0;
}
const ln101Score = marks => Math.round(marks.reduce((a, b) => a + b, 0) / marks.length * 100) / 10;

// ─── Saved scores (this device only) ───
function ln101Store() { try { const s = JSON.parse(safeLocalGet(LN101_KEY) || '{}'); if (s && typeof s === 'object' && s.best) return s; } catch (_) {} return { deck: '', best: {} }; }
function ln101Save(s) { try { safeLocalSet(LN101_KEY, JSON.stringify(s)); } catch (_) {} }
const ln101Best = (d, id) => { const b = ln101Store().best[d.id]; return b && typeof b[id] === 'number' ? b[id] : null; };
function ln101Keep(d, id, sc) { const s = ln101Store(); s.deck = d.id; const b = s.best[d.id] = s.best[d.id] || {}; const up = typeof b[id] !== 'number' || sc > b[id]; if (up) b[id] = sc; ln101Save(s); return up; }

// ─── Drawing ───
const ln101N = n => ln101Num(Number(n).toFixed(1).replace(/\.0$/, ''));
const ln101Plain = n => Number(n).toFixed(1).replace(/\.0$/, '');
const ln101Tile = (c, o) => { o = o || {}; return `<span class="ln-card${o.cls ? ' ' + o.cls : ''}"><span class="ln-img">${ln101Img(c)}</span>${o.badge ? `<b class="ln-bdg">${o.badge}</b>` : ''}${o.name === false ? '' : `<span class="ln-cn" data-no-tr>${esc(c.n)}</span>`}</span>`; };
function ln101Img(c) { return typeof gtdImg === 'function' ? gtdImg({ n: c.n, s: c.s, no: c.no }) : ''; }
function ln101Src(q) {
  const rows = (q.src || []).map(n => { const c = ln101Cards && ln101Cards[n]; if (!c) return ''; const t = c.rtext || (c.abil || []).map(a => `${a[0]}: ${a[1]}`).concat((c.attacks || []).filter(a => a.text).map(a => `${a.name}: ${a.text}`)).join(' '); return t ? `<p data-no-tr><b>${esc(n)}</b> ${esc(t.replace(/\s+/g, ' ').trim())}</p>` : ''; }).join('');
  const cite = q.cite ? `<p data-no-tr>${esc(q.cite)}</p>` : '';
  return rows || cite ? `<details class="ln-src"><summary>${ln101E('Read the Card Text')}</summary>${rows}${cite}</details>` : '';
}
function ln101Hub() {
  const d = ln101.deck, x = ln101.ctx, L = ln101For(d, x), rows = k => L.filter(l => l.k === k).map(l => {
    const b = ln101Best(d, l.id);
    return `<button type="button" class="ln-row" data-l="${l.id}" onclick="ln101Start('${l.id}')"><span class="ln-tx"><b>${ln101E(l.t)}</b><span>${ln101E(l.d)}</span></span><span class="ln-sc${b == null ? ' ln-new' : b >= 8 ? ' ln-hi' : ''}">${b == null ? ln101E('Play') : `<b>${ln101N(b)}</b><span>${ln101E('of 10')}</span>`}</span></button>`;
  }).join('');
  const played = L.map(l => ln101Best(d, l.id)).filter(v => v != null), avg = played.length ? played.reduce((a, b) => a + b, 0) / played.length : null, own = rows('deck');
  const face = ln101Face(d);
  return `<div class="ln-wrap">
    <section class="ln-deck"><div class="ln-face">${face.map(c => ln101Tile(c, { name: false })).join('')}</div>
      <div class="ln-dt"><span class="ln-k">${ln101E('Learning With')}</span><h2 data-no-tr>${esc(d.name)}</h2>${LN101_ALSO[d.arch] ? `<span class="ln-sub" data-no-tr>${esc(LN101_ALSO[d.arch])}</span>` : ''}<span class="ln-sub">${ln101E(ln101S('{a} of {b} lessons played', { a: played.length, b: L.length }))}</span><button type="button" class="btn btn-sm" onclick="ln101Choose()">${ln101E('Change Deck')}</button></div>
      <div class="ln-avg"><b>${avg == null ? ln101E('N/A') : ln101N(Math.round(avg * 10) / 10)}</b><span>${ln101E(avg == null ? 'No score yet' : 'of 10 average')}</span></div></section>
    ${own ? `<h3 class="ln-h">${ln101E('Lessons for This Deck')}</h3><div class="ln-list">${own}</div>` : ''}
    <h3 class="ln-h">${ln101E('Fundamentals')}</h3><div class="ln-list">${rows('fund')}</div>
    ${own ? '' : `<p class="ln-note">${ln101E('This deck has no lessons of its own yet. The fundamentals still use its cards.')}</p>`}
    <p class="ln-note">${ln101E('Up to five questions a lesson, new ones each time. Your best scores stay on this device.')}</p></div>`;
}
/** Three cards that say which deck this is: the ones its name names, then its biggest Pokémon. */
function ln101Face(d) {
  const w = ln101Norm(d.name).split(' ').map(v => v.replace(/'s$/, '')).filter(v => v.length > 3), hp = c => (ln101Cards[c.n] || {}).hp || 0;
  return d.cards.filter(c => c.cat === 'pokemon').map(c => ({ c, k: (w.some(v => ln101Norm(c.n).includes(v)) ? 1000 : 0) + hp(c) })).sort((a, b) => b.k - a.k).slice(0, 3).map(v => v.c);
}
function ln101Q() {
  const R = ln101.run, q = R.qs[R.i], done = R.shown, L = R.lesson;
  const dots = R.qs.map((_, i) => `<i class="${i < R.marks.length ? (R.marks[i] === 1 ? 'ok' : R.marks[i] ? 'half' : 'no') : i === R.i ? 'on' : ''}"></i>`).join('');
  let h = `<div class="ln-top"><span>${ln101E(L.t)}</span><span class="ln-dots" role="img" aria-label="${ln101E(ln101S('Question {a} of {b}', { a: R.i + 1, b: R.qs.length }))}">${dots}</span></div><h2 class="ln-q">${ln101E(q.q)}</h2>${q.sub ? `<p class="ln-sub">${ln101E(q.sub)}</p>` : ''}`;
  if (q.view) h += `<div class="ln-zone"><span class="ln-k">${ln101E('Your Hand')}</span><div class="ln-grid ln-hand">${q.view.hand.map(c => ln101Tile(c, { name: false })).join('')}</div></div><div class="ln-zone"><span class="ln-k">${ln101E('Your Deck')}</span><div class="ln-grid ln-lib">${q.view.deck.map(c => ln101Tile(c, { name: false })).join('')}</div></div>`;
  if (q.show && q.show.length) h += `<div class="ln-show${q.show.length > 4 ? ' ln-many' : ''}">${q.show.map(c => ln101Tile(c)).join('')}</div>`;
  if (q.t === 'pick') h += `<div class="ln-opts${q.row ? ' ln-inline' : ''}">${q.opts.map((o, i) => `<button type="button" class="ln-opt${done ? (i === q.a ? ' ok' : i === R.ans ? ' no' : '') : ''}"${done ? ' disabled' : ''} onclick="ln101Tap(${i})">${o.c ? ln101Tile(o.c, { name: false }) : ''}<span>${o.c ? esc(o.l) : ln101E(o.l)}${o.x ? `<small>${ln101E(o.x)}</small>` : ''}</span></button>`).join('')}</div>`;
  if (q.t === 'order') h += `<p class="ln-sub">${ln101E('Tap them in the order you would do them.')}</p><div class="ln-opts">${(done ? q.steps.slice().sort((a, b) => a.i - b.i) : q.steps).map(s => { const at = R.ans.indexOf(s.i); return `<button type="button" class="ln-opt ln-step${done ? ' ok' : at >= 0 ? ' on' : ''}"${done ? ' disabled' : ''} onclick="ln101Tap(${s.i})"><b class="ln-num">${done ? s.i + 1 : at >= 0 ? at + 1 : ''}</b>${s.c ? ln101Tile(s.c, { name: false }) : ''}<span>${ln101E(s.l)}</span></button>`; }).join('')}</div>`;
  if (q.t === 'route') {
    const got = R.ans.reduce((a, i) => a + q.vals[i], 0);
    h += `<div class="ln-board">${q.targets.map((c, i) => `<button type="button" class="ln-tgt${R.ans.includes(i) ? ' on' : ''}"${done ? ' disabled' : ''} aria-pressed="${R.ans.includes(i)}" onclick="ln101Tap(${i})">${ln101Tile(c, { badge: q.badge || done ? q.vals[i] : '' })}</button>`).join('')}</div>
      <div class="ln-pz" role="img" aria-label="${ln101E(ln101S('{n} Prize cards to take', { n: q.need }))}">${Array.from({ length: q.need }, (_, i) => `<i class="${(q.badge || done) && i < got ? 'on' : ''}"></i>`).join('')}<span>${ln101E(R.ans.length === 1 ? '1 Knock Out' : ln101S('{n} Knock Outs', { n: R.ans.length }))}</span></div>`;
  }
  if (q.t === 'hit') {
    const A = R.ans, on = A.on.map(i => q.boosts[i]), n = A.atk < 0 ? 0 : ln101JokerHit(q.atks[A.atk].n, on, q.target), t = q.target;
    const raw = A.atk < 0 ? 0 : q.atks[A.atk].n + on.reduce((a, b) => a + b.n, 0);
    h += `<div class="ln-duel">${ln101Tile({ n: t.name, s: t.set, no: t.num })}<div class="ln-hp"><span>${ln101E(t.weak ? ln101S('{hp} HP, weak to {type}', { hp: t.hp, type: t.weak.type.charAt(0).toUpperCase() + t.weak.type.slice(1) }) : ln101S('{hp} HP', { hp: t.hp }))}</span><div class="ln-bar"><i style="width:${done ? Math.min(100, n / t.hp * 100) : 0}%"></i></div><b>${ln101E(done ? (A.none ? 'No attack' : ln101S('{n} damage', { n })) : A.atk < 0 ? 'Pick an attack to copy' : ln101S('{n} before Weakness', { n: raw }))}</b></div></div>
      <span class="ln-k">${ln101E('Copy an Attack')}</span><div class="ln-opts ln-inline">${q.atks.map((a, i) => `<button type="button" class="ln-opt${A.atk === i ? ' on' : ''}"${done ? ' disabled' : ''} onclick="ln101Tap('a${i}')">${ln101Tile(a.c, { name: false })}<span>${esc(a.l)}<small>${ln101E(ln101S('{n} damage', { n: a.n }))}</small></span></button>`).join('')}</div>
      ${q.boosts.length ? `<span class="ln-k">${ln101E('Extra Cards')}</span><div class="ln-opts ln-inline">${q.boosts.map((b, i) => `<button type="button" class="ln-opt${A.on.includes(i) ? ' on' : ''}"${done ? ' disabled' : ''} aria-pressed="${A.on.includes(i)}" onclick="ln101Tap('b${i}')">${ln101Tile(b.c, { name: false })}<span>${ln101E(b.l)}<small>${ln101E(b.ex ? '40 more against a Pokémon ex' : '40 more')}</small></span></button>`).join('')}</div>` : ''}
      <button type="button" class="ln-opt ln-none${A.none ? ' on' : ''}"${done ? ' disabled' : ''} onclick="ln101Tap('n')"><span>${ln101E("I can't Knock it Out this turn")}</span></button>`;
  }
  if (done) {
    const m = R.marks[R.marks.length - 1];
    h += `<div class="ln-fb ${m === 1 ? 'ok' : m ? 'half' : 'no'}" id="ln-fb" tabindex="-1"><b>${ln101E(m === 1 ? 'Right' : m ? 'That works, but there is a shorter way' : 'Not this time')}</b><p>${ln101E(q.why)}</p>${q.note ? `<div class="ln-vs"><b>${ln101E(q.note.h)}</b><p>${esc(q.note.t)}</p>${/Vengeful Anchor|Matcha Spin/.test(q.note.t) ? `<p>${ln101E(LN101_PILE)}</p>` : ''}${ln101Text ? `<p class="ln-note">${ln101E('Deck guide notes are in English.')}</p>` : ''}</div>` : ''}${ln101Src(q)}</div>`;
  }
  const ready = done || q.t === 'pick' ? done : q.t === 'order' ? R.ans.length === q.steps.length : q.t === 'route' ? R.ans.length > 0 : R.ans.none || R.ans.atk >= 0;
  h += q.t === 'pick' && !done ? '' : `<div class="ln-foot"><button type="button" class="btn btn-primary" id="ln-go"${ready ? '' : ' disabled'} onclick="${done ? 'ln101Next()' : 'ln101Check()'}">${ln101E(done ? (R.i + 1 < R.qs.length ? 'Next Question' : 'See Your Score') : 'Check')}</button></div>`;
  return `<div class="ln-wrap ln-play">${h}</div>`;
}
function ln101End() {
  const R = ln101.run, sc = R.score, L = R.lesson, d = ln101.deck, miss = R.qs.filter((_, i) => R.marks[i] < 1), all = ln101For(d, ln101.ctx), nx = all.find(l => l.id !== L.id && ln101Best(d, l.id) == null) || all.find(l => l.id !== L.id && ln101Best(d, l.id) < 8);
  const word = sc >= 9 ? 'You have this one' : sc >= 7 ? 'Nearly there' : sc >= 4 ? 'Getting there' : 'Worth another round';
  return `<div class="ln-wrap ln-end"><span class="ln-k">${ln101E(L.t)}</span><div class="ln-big"><b>${ln101N(sc)}</b><span>${ln101E('of 10')}</span></div><h2>${ln101E(word)}</h2><p class="ln-sub">${ln101E(R.up ? (R.had == null ? 'Your first score for this lesson.' : ln101S('A new best. It was {n}.', { n: ln101Plain(R.had) })) : ln101S('Your best is {n}.', { n: ln101Plain(ln101Best(d, L.id)) }))}</p>
    ${miss.length ? `<h3 class="ln-h">${ln101E('Go Over These')}</h3><ul class="ln-miss">${miss.map(q => `<li><b>${ln101E(q.q)}</b><span>${ln101E(q.why)}</span></li>`).join('')}</ul>` : ''}
    <div class="ln-foot ln-two"><button type="button" class="btn" onclick="ln101Start('${L.id}')">${ln101E('Play Again')}</button>${nx ? `<button type="button" class="btn btn-primary" onclick="ln101Start('${nx.id}')">${ln101E(ln101S('Next: {lesson}', { lesson: nx.t }))}</button>` : `<button type="button" class="btn btn-primary" onclick="ln101Back()">${ln101E('All Lessons')}</button>`}</div>
    ${L.more && ln101Go(L.more[1], true) ? `<button type="button" class="btn btn-ghost ln-try" onclick="ln101Go('${L.more[1]}')">${ln101E(L.more[0])}</button>` : ''}</div>`;
}
function ln101Render(focus) {
  const el = document.getElementById('learn-body');
  if (!el) return;
  ln101Style();
  let h;
  try { h = !ln101.deck ? `<div class="ln-wrap"><p class="ln-note">${esc(ln101App(ln101.busy ? 'Loading…' : 'Lessons did not load. Check your connection.'))}</p></div>` : ln101.run ? (ln101.run.score != null ? ln101End() : ln101Q()) : ln101Hub(); }
  catch (e) { console.warn('[learn]', e); h = `<div class="ln-wrap"><p class="ln-note">${ln101E('Something went wrong drawing this lesson.')}</p></div>`; }
  el.innerHTML = h;
  if (focus) { const f = document.getElementById('ln-fb'); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
}

// ─── Playing ───
function ln101Start(id) {
  const L = LN101_LESSONS.find(l => l.id === id), d = ln101.deck;
  if (!L || !d) return;
  let qs = null; try { qs = L.make(d, ln101.ctx, Math.random); } catch (e) { console.warn('[learn]', e); }
  if (!qs || !qs.length) { ln101.run = null; ln101Render(); return; }
  ln101.run = { lesson: L, qs, i: 0, marks: [], shown: false, ans: null, score: null };
  ln101Fresh(); ln101Render(); window.scrollTo(0, 0);
}
function ln101Fresh() { const R = ln101.run, q = R.qs[R.i]; R.shown = false; R.ans = q.t === 'pick' ? -1 : q.t === 'hit' ? { atk: -1, on: [], none: false } : []; }
function ln101Tap(v) {
  const R = ln101.run, q = R && R.qs[R.i];
  if (!R || R.shown) return;
  if (q.t === 'pick') { R.ans = v; ln101Check(); return; }
  if (q.t === 'order' || q.t === 'route') { const at = R.ans.indexOf(v); if (at >= 0) R.ans.splice(at, 1); else R.ans.push(v); }
  if (q.t === 'hit') {
    const A = R.ans, i = +String(v).slice(1);
    if (v === 'n') { A.none = !A.none; if (A.none) { A.atk = -1; A.on = []; } }
    else { A.none = false; if (v[0] === 'a') A.atk = A.atk === i ? -1 : i; else A.on = A.on.includes(i) ? A.on.filter(x => x !== i) : A.on.concat(i); }
  }
  ln101Render();
}
function ln101Check() { const R = ln101.run; if (!R || R.shown) return; R.marks.push(ln101Mark(R.qs[R.i], R.ans)); R.shown = true; ln101Render(true); }
function ln101Next() {
  const R = ln101.run;
  if (!R || !R.shown) return;
  if (R.i + 1 < R.qs.length) { R.i++; ln101Fresh(); }
  else { R.score = ln101Score(R.marks); R.had = ln101Best(ln101.deck, R.lesson.id); R.up = ln101Keep(ln101.deck, R.lesson.id, R.score); }
  ln101Render(); window.scrollTo(0, 0);
}
function ln101Back() { if (ln101.run) { ln101.run = null; ln101Render(); window.scrollTo(0, 0); return; } showScreen('home'); renderHome(); }
/** Where a lesson sends you next, or (ask) whether that is in this build. */
function ln101Go(to, ask) {
  const d = ln101.deck, saved = d && d.saved;
  const f = { prize: saved && typeof startGame === 'function' ? () => startGame(saved) : null, map: typeof openPrizeMap === 'function' ? openPrizeMap : null, puzzle: typeof openPuzzle === 'function' ? openPuzzle : null, scout: typeof openGtd === 'function' ? openGtd : null }[to];
  if (ask) return !!f;
  if (f) f();
}

// ─── Choosing a deck ───
function ln101Mine() {
  const list = typeof state === 'object' && state && Array.isArray(state.decks) ? state.decks : [];
  return list.filter(d => d && d.cards && d.cards.length && !(typeof isDailyChallenge === 'function' && isDailyChallenge(d)))
    .map(d => { let a = d.topList || ''; try { if (!a && typeof mu60Match === 'function' && typeof mu60Data !== 'undefined' && mu60Data) a = (mu60Match(d, mu60Data) || {}).id || ''; } catch (_) {} const x = ln101Deck('d:' + d.id, d.name, deckListText(d.cards), a); x.saved = d.id; return x; }).filter(d => d.size >= 40);
}
function ln101Tops() { return ln101.ctx ? ln101.ctx.opps : []; }
function ln101Use(id) {
  const d = ln101Mine().concat(ln101Tops()).find(x => x.id === id);
  if (!d) return;
  ln101.deck = d; ln101.run = null; ln101.ctx.notes = (ln101Guides && ln101Guides[d.arch || d.id]) || [];
  const s = ln101Store(); s.deck = id; ln101Save(s);
  if (typeof closeSheet === 'function') closeSheet();
  ln101Render();
}
/** What players also call a deck, so a search finds it. */
const LN101_ALSO = { 'dhelmise-pbl': "Hide 'n' Sneak" };
function ln101Rows() {
  const q = ln101Norm(ln101.find), hit = d => !q || ln101Norm(d.name + ' ' + (LN101_ALSO[d.arch] || '')).includes(q);
  const row = d => { const n = ln101For(d, ln101.ctx).filter(l => l.k === 'deck').length; return `<button type="button" class="ln-row" onclick="ln101Use('${esc(d.id)}')"><span class="ln-tx"><b data-no-tr>${esc(d.name)}</b>${LN101_ALSO[d.arch] ? `<span data-no-tr>${esc(LN101_ALSO[d.arch])}</span>` : ''}${n ? `<span>${ln101E(n === 1 ? '1 lesson of its own' : ln101S('{n} lessons of its own', { n }))}</span>` : ''}</span></button>`; };
  const mine = ln101Mine().filter(hit), top = ln101Tops().filter(hit);
  return `${mine.length ? `<h3 class="ln-h">${ln101E('Your Decks')}</h3><div class="ln-list">${mine.map(row).join('')}</div>` : ''}${top.length ? `<h3 class="ln-h">${ln101E('Top Decks')}</h3><div class="ln-list">${top.map(row).join('')}</div>` : ''}${mine.length || top.length ? '' : `<p class="ln-note">${ln101E('No deck matches that search.')}</p>`}`;
}
function ln101Choose() {
  ln101.find = ''; ln101Style();
  const find = ln101E('Search decks');
  openSheet(`<div class="modal-title" data-no-tr>${ln101E('Choose a Deck to Learn With')}</div><input type="search" class="ln-find" id="ln-find" placeholder="${find}" aria-label="${find}" autocomplete="off" oninput="ln101Find(this.value)"><div id="ln-rows" class="ln-rows" data-no-tr>${ln101Rows()}</div>`);
}
function ln101Find(v) { ln101.find = v; const el = document.getElementById('ln-rows'); if (el) el.innerHTML = ln101Rows(); }

// ─── Opening it ───
async function ln101Load() {
  if (ln101.ctx) return true;
  ln101.busy = true;
  const [cards, top, g] = await Promise.all([
    typeof pm96SparLoad === 'function' ? pm96SparLoad() : null,
    typeof td91Load === 'function' ? td91Load() : null,
    fetch(rdFile('learn-notes.json'), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null)]);
  ln101.busy = false;
  if (!cards || !top || !top.decks) return false;
  ln101Cards = {}; Object.values(cards).forEach(c => { if (!ln101Cards[c.name]) ln101Cards[c.name] = c; });
  ln101Guides = (g && g.vs) || {};
  ln101.ctx = { opps: Object.keys(top.decks).slice(0, 36).map(id => ln101Deck(id, top.decks[id].name, top.decks[id].list, id)), notes: [] };
  return true;
}
/** A new language picked with the lessons open: their words come from their own file, so draw them again. */
async function ln101Relang() {
  await ln101Lang();
  const el = document.getElementById('screen-learn');
  if (ln101.deck && el && el.classList.contains('active')) ln101Render();
}
/** Open the lessons, at one lesson when a daily game sends you here. */
async function openLearn(id) {
  if (typeof closeSheet === 'function') closeSheet();
  showScreen('learn'); ln101.run = null; ln101.busy = true; ln101Render();
  const [ok] = await Promise.all([ln101Load(), ln101Lang()]);
  if (!ok) { ln101Render(); return; }
  if (!ln101.deck) {
    const s = ln101Store(), all = ln101Mine().concat(ln101Tops()), d = all.find(x => x.id === s.deck) || all[0];
    ln101.deck = d; ln101.ctx.notes = (ln101Guides[d.arch || d.id]) || [];
  } else if (ln101.deck.saved) { const again = ln101Mine().find(x => x.id === ln101.deck.id); if (again) ln101.deck = again; }
  if (id && LN101_LESSONS.some(l => l.id === id)) ln101Start(id); else ln101Render();
}
/** The link under a finished daily game. */
const LN101_DAILY = { daily: 'prizes', puzzle: 'turn', scout: 'read' };
function ln101More(game) { const id = LN101_DAILY[game]; if (id) ln101Style(); return id ? `<div class="ln-more"><span>Would you like to learn more?</span><button type="button" class="btn btn-sm" onclick="openLearn('${id}')">Play the Lesson</button></div>` : ''; }

let _ln101Css = false;
function ln101Style() {
  if (_ln101Css || typeof document === 'undefined') return;
  _ln101Css = true;
  const s = document.createElement('style'); s.id = 'ln101-css'; s.textContent = LN101_CSS; document.head.appendChild(s);
}
const LN101_CSS = `
.ln-wrap{max-width:720px;margin:0 auto;padding:1rem 1rem 3rem;display:flex;flex-direction:column;gap:.75rem}
.ln-k{font-size:var(--fs-sm);color:var(--text-2)} .ln-sub{color:var(--text-2);font-size:var(--fs-md);margin:0} .ln-note{color:var(--text-2);font-size:var(--fs-sm);margin:.25rem 0}
.ln-h{font-family:var(--display);font-size:1.05rem;margin:.75rem 0 0}
.ln-deck{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:1rem;align-items:center;background:var(--surface);border:1px solid var(--line-2);border-radius:16px;padding:1rem}
.ln-face{display:flex;width:128px} .ln-face .ln-card{width:76px;flex:none;margin-right:-50px} .ln-face .ln-card:nth-child(1){z-index:3} .ln-face .ln-card:nth-child(2){z-index:2;transform:translateY(5px)} .ln-face .ln-card:nth-child(3){z-index:1;transform:translateY(10px)}
.ln-dt{display:flex;flex-direction:column;align-items:flex-start;gap:.2rem;min-width:0} .ln-dt h2{font-family:var(--display);font-size:1.4rem;line-height:1.1;margin:0;overflow-wrap:anywhere} .ln-dt .btn{margin-top:.45rem}
.ln-avg{text-align:center;display:flex;flex-direction:column} .ln-avg b{font-family:var(--display);font-size:2.2rem;line-height:1;color:var(--accent)} .ln-avg span{font-size:var(--fs-sm);color:var(--text-2)}
.ln-list{display:flex;flex-direction:column;gap:.5rem}
.ln-row{display:flex;align-items:center;gap:.75rem;width:100%;min-height:60px;text-align:left;padding:.7rem .9rem;border-radius:12px;background:var(--surface);border:1px solid var(--line-2)} .ln-row:hover{background:var(--surface-2)}
.ln-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:.1rem} .ln-tx b{font-size:var(--fs-lg)} .ln-tx span{font-size:var(--fs-sm);color:var(--text-2)}
.ln-sc{flex:none;min-width:62px;text-align:center;display:flex;flex-direction:column;font-size:var(--fs-sm);color:var(--text-2)} .ln-sc b{font-family:var(--display);font-size:1.4rem;line-height:1;color:var(--text)} .ln-sc.ln-hi b{color:var(--success)} .ln-sc.ln-new{color:var(--accent-ink);background:var(--accent);font-weight:700;border-radius:999px;padding:.45rem .8rem}
.ln-top{display:flex;justify-content:space-between;align-items:center;font-size:var(--fs-sm);color:var(--text-2)} .ln-dots{display:flex;gap:5px} .ln-dots i{width:22px;height:6px;border-radius:3px;background:var(--surface-3)} .ln-dots .on{background:var(--text-2)} .ln-dots .ok{background:var(--success)} .ln-dots .half{background:var(--accent)} .ln-dots .no{background:var(--danger)}
.ln-q{font-family:var(--display);font-size:1.35rem;line-height:1.2;margin:0}
.ln-card{position:relative;display:flex;flex-direction:column;gap:.2rem;min-width:0} .ln-img{display:block;aspect-ratio:63/88;border-radius:5px;overflow:hidden;background:var(--surface-3)} .ln-img img{width:100%;height:100%;object-fit:cover;display:block} .ln-cn{font-size:var(--fs-xs);line-height:1.2;color:var(--text-2);text-align:center;overflow-wrap:anywhere}
.ln-bdg{position:absolute;top:-6px;right:-6px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--accent-ink);font-size:.9rem}
.ln-zone{display:flex;flex-direction:column;gap:.3rem} .ln-grid{display:grid;gap:4px} .ln-hand{grid-template-columns:repeat(7,minmax(0,1fr))} .ln-lib{grid-template-columns:repeat(8,minmax(0,1fr))} @media(min-width:640px){.ln-lib{grid-template-columns:repeat(12,minmax(0,1fr))}.ln-hand{grid-template-columns:repeat(7,minmax(0,76px))}}
.ln-show{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center} .ln-show .ln-card{width:92px} .ln-many .ln-card{width:70px}
.ln-opts{display:flex;flex-direction:column;gap:.5rem} .ln-inline{flex-direction:row;flex-wrap:wrap} .ln-inline .ln-opt{flex:1 1 76px;justify-content:center;text-align:center}
.ln-opt{display:flex;align-items:center;gap:.7rem;min-height:52px;padding:.55rem .8rem;text-align:left;border-radius:12px;border:2px solid var(--line-2);background:var(--surface);font-weight:600} .ln-opt:hover:not(:disabled){background:var(--surface-2)} .ln-opt .ln-card{width:38px;flex:none} .ln-opt small{display:block;font-weight:400;color:var(--text-2);font-size:var(--fs-sm)}
.ln-opt.on{border-color:var(--accent);background:var(--accent-soft)} .ln-opt.ok{border-color:var(--success);background:color-mix(in srgb,var(--success) 14%,transparent)} .ln-opt.no{border-color:var(--danger);background:color-mix(in srgb,var(--danger) 12%,transparent)}
.ln-num{flex:none;width:28px;height:28px;border-radius:50%;border:2px solid var(--line-2);display:grid;place-items:center} .on .ln-num,.ok .ln-num{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.ln-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem} @media(min-width:640px){.ln-board{grid-template-columns:repeat(6,minmax(0,1fr))}} .ln-tgt{padding:6px;border-radius:12px;border:2px solid transparent;min-width:0} .ln-tgt.on{border-color:var(--accent);background:var(--accent-soft)}
.ln-pz{display:flex;gap:5px;align-items:center;font-size:var(--fs-sm);color:var(--text-2)} .ln-pz i{width:20px;height:28px;border-radius:3px;border:2px solid var(--line-2)} .ln-pz .on{background:var(--accent);border-color:transparent} .ln-pz span{margin-left:auto}
.ln-duel{display:flex;gap:1rem;align-items:center} .ln-duel .ln-card{width:104px;flex:none} .ln-hp{flex:1;display:flex;flex-direction:column;gap:.4rem;color:var(--text-2)} .ln-hp b{color:var(--text);font-size:var(--fs-lg)} .ln-bar{height:14px;border-radius:7px;background:var(--surface-3);overflow:hidden} .ln-bar i{display:block;height:100%;background:var(--danger)}
.ln-fb{border-radius:12px;padding:.8rem .95rem;background:var(--surface-2);border:1px solid var(--line-2);outline:none} .ln-fb>b{font-size:var(--fs-lg)} .ln-fb.ok>b{color:var(--success)} .ln-fb.no>b{color:var(--danger)} .ln-fb p{margin:.3rem 0 0} .ln-vs{margin-top:.7rem;padding-top:.6rem;border-top:1px solid var(--line-2)}
.ln-src{margin-top:.6rem;font-size:var(--fs-sm);color:var(--text-2)} .ln-src summary{cursor:pointer;min-height:32px;display:flex;align-items:center}
.ln-foot{position:sticky;bottom:0;padding:.7rem 0 calc(.7rem + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,var(--bg) 35%)} .ln-foot .btn{width:100%;min-height:48px;justify-content:center} .ln-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem;position:static} .ln-foot .btn{white-space:normal;line-height:1.2;padding-block:.5rem} @media(max-width:460px){.ln-two{grid-template-columns:minmax(0,1fr)}}
.ln-end{align-items:stretch;text-align:center} .ln-end h2,.ln-end p{margin:0} .ln-big b{font-family:var(--display);font-size:5rem;line-height:1;color:var(--accent)} .ln-big span{color:var(--text-2);margin-left:.4rem} .ln-miss{list-style:none;margin:0;padding:0;text-align:left;display:flex;flex-direction:column;gap:.5rem} .ln-miss li{background:var(--surface);border:1px solid var(--line-2);border-radius:12px;padding:.7rem .9rem;display:flex;flex-direction:column;gap:.25rem} .ln-miss span{color:var(--text-2);font-size:var(--fs-md)}
.ln-find{width:100%;background:var(--surface-2);color:var(--text);border:1px solid var(--line-2);border-radius:8px;padding:0 .8rem;min-height:44px;font-size:16px;margin-bottom:.4rem} .ln-rows{max-height:60vh;overflow:auto}
.ln-more{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem;margin:.6rem 0;font-size:var(--fs-sm);color:var(--text-2)}
@media(max-width:460px){.ln-deck{grid-template-columns:auto minmax(0,1fr)}.ln-avg{grid-column:1/-1;flex-direction:row;align-items:baseline;gap:.4rem;justify-content:center}.ln-face{width:104px}.ln-face .ln-card{width:64px;margin-right:-44px}}
@media(prefers-reduced-motion:no-preference){.ln-bar i{transition:width .5s ease-out}}
`;

// rdydeck.com/#learn, and #learn-prizes and so on for one lesson
(function () {
  if (typeof window === 'undefined' || typeof location === 'undefined') return;
  const hash = () => {
    const m = /^#learn(?:-([a-z]+))?$/.exec(location.hash || '');
    if (!m) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
    openLearn(m[1]);
  };
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hash, 300)); else setTimeout(hash, 300);
})();

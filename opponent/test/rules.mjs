// Card rules the 5turn opponent reads for the meta lists: one small board per card, checked by its outcome.
// node opponent/test/rules.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const G = require('../game.js'); require('../effects.js');
const E = G.E, I = E.internals;
const C = await import('./cards.mjs');
let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.log('FAIL ' + what); } };

const filler = Array.from({ length: 60 }, () => C.card('Psychic Energy'));
/** A board: each side { active: [name, energy names, dmg], bench: [...], hand: [names], deck: [names], discard: [names] }. */
function board(sides, opts = {}) {
  let s = G.newGame([filler.slice(0, 50).concat(Array(10).fill(C.card('Shuppet'))), filler.slice(0, 50).concat(Array(10).fill(C.card('Shuppet')))], { seed: 3, first: 0 });
  s.phase = 'play'; s.cur = 0; s.turns = [opts.turn || 3, opts.turn || 3]; s.turn = opts.turn || 3; s.first = true; s.mods = {};
  const ref = n => ({ uid: ++s.uid, card: typeof n === 'object' ? n : C.card(n) || (() => { throw new Error('No card ' + n); })() });
  const mon = (k, x) => { const [n, en, dmg] = Array.isArray(x) ? x : [x]; const m = I.newMon(s, ref(n), k); m.turnIn = 0; (en || []).forEach(e => m.energy.push(ref(e))); m.dmg = dmg || 0; return m; };
  sides.forEach((d, k) => { const P = s.players[k]; P.hand = []; P.deck = (d.deck || []).map(ref).concat(Array.from({ length: 10 }, () => ref('Psychic Energy'))); P.discard = (d.discard || []).map(ref); P.prizes = Array.from({ length: d.prizes || 6 }, () => ref('Psychic Energy'));
    P.active = d.active ? mon(k, d.active) : null; P.bench = (d.bench || []).map(x => mon(k, x)); (d.hand || []).forEach(n => P.hand.push(ref(n))); if (d.tool) P.active.tool = ref(d.tool); });
  if (opts.stadium) s.stadium = { ref: ref(opts.stadium), owner: 0 };
  G.HOOKS_START.forEach(h => h(s));
  return s;
}
const acts = s => G.next(s).actions;
/** Play an action, then answer every question with pick(choices) (default: the first choice). */
function play(s, a, pick) { s = G.step(s, a); let n = 0; while ((s.pending || (s.promote && s.promote.length)) && n++ < 30) { const X = acts(s); if (!X.length) break; s = G.step(s, pick ? pick(X, s) || X[0] : X[0]); } return s; }
const attackNamed = (s, name) => acts(s).find(a => a.t === 'attack' && (a.via ? true : true) && atkName(s, a) === name);
function atkName(s, a) { const m = s.players[s.cur].active; if (a.via == null) return E.topOf(m).card.attacks[a.i].name;
  if (a.via.mon != null) return E.topOf(I.findMon(s, a.via.mon).m).card.attacks[a.i].name; return m.stack[a.via.stack].card.attacks[a.i].name; }
const handPlay = (s, name) => acts(s).find(a => a.t === 'trainer' && s.players[s.cur].hand.find(y => y.uid === a.uid).card.name === name);

// Dolliv's Nutrients heals 40 from 1 of your Pokemon.
{ let s = board([{ active: ['Dolliv', ['Grass Energy']], bench: [['Shuppet', [], 50]] }, { active: 'Shuppet' }]);
  s = play(s, attackNamed(s, 'Nutrients'), X => X.find(x => x.t === 'pick'));
  ok(s.players[0].bench[0].dmg === 10, 'Nutrients heals 40'); }
// Mew ex uses a Benched Pokemon's attack with its own Energy.
{ let s = board([{ active: ['Mew ex', ['Psychic Energy', 'Psychic Energy', 'Psychic Energy']], bench: ['Dusknoir'] }, { active: ['Mega Lopunny ex'] }]);
  const a = attackNamed(s, 'Shadow Bind'); ok(!!a, 'Mew ex can use Shadow Bind');
  if (a) { s = play(s, a); ok(s.players[1].active.dmg >= 150, 'Shadow Bind from Mew ex does its damage'); } }
// Relicanth: an evolved Pokemon uses its Basic's attack.
{ const s = board([{ active: ['Shuppet', ['Psychic Energy', 'Psychic Energy']], bench: ['Relicanth'] }, { active: 'Shuppet' }]);
  s.players[0].active.stack.push({ uid: 999, card: C.card('Banette') });
  ok(!!attackNamed(s, 'Hang Down'), 'Relicanth lets Banette use Hang Down'); }
// Dipplin attacks twice with Festival Grounds in play.
{ let s = board([{ active: ['Dipplin', ['Grass Energy']], bench: ['Applin', 'Applin'] }, { active: ['Shuppet'], bench: ['Shuppet'] }], { stadium: 'Festival Grounds' });
  s = play(s, attackNamed(s, 'Do the Wave'));
  ok(s.cur === 0 && !!attackNamed(s, 'Do the Wave'), 'Dipplin can attack again');
  ok(!acts(s).some(a => a.t === 'trainer' || a.t === 'retreat'), 'only the second attack or ending the turn');
  s = play(s, attackNamed(s, 'Do the Wave')); ok(s.cur === 1, 'the turn ends after the second attack'); }
// Without Festival Grounds, one attack.
{ let s = board([{ active: ['Dipplin', ['Grass Energy']], bench: ['Applin'] }, { active: ['Mega Lopunny ex'] }]);
  s = play(s, attackNamed(s, 'Do the Wave')); ok(s.cur === 1, 'Dipplin attacks once without Festival Grounds'); }
// Unown's Mysterious Signal takes 1 more Prize card.
{ let s = board([{ active: ['Unown', ['Psychic Energy', 'Psychic Energy']] }, { active: ['Shuppet', [], 20], bench: ['Shuppet'] }]);
  s = play(s, attackNamed(s, 'Mysterious Signal'));
  ok(s.players[0].prizes.length === 4, 'Mysterious Signal takes 2 Prize cards, not 1 (' + s.players[0].prizes.length + ' left)'); }
// Maractus: Knocked Out in the Active Spot, 6 damage counters on the attacker.
{ let s = board([{ active: ['Mega Lopunny ex', ['Psychic Energy', 'Psychic Energy']] }, { active: ['Maractus'], bench: ['Shuppet'] }]);
  s = play(s, attackNamed(s, 'Spiky Hopper'));
  ok(s.players[0].active.dmg === 60, 'Exploding Needles puts 6 counters on the attacker (' + s.players[0].active.dmg + ')'); }
// Hide 'n' Sneak: counters from an Ability can't go on Shuppet.
{ const s = board([{ active: ['Munkidori', ['Darkness Energy'], 30] }, { active: ['Shuppet'], bench: ['Maractus'] }]);
  const r = E.HOOKS.step.countersOn.run(s, { n: 2 }, {}, s.players[0], s.players[1]);
  ok(r.length === 1 && I.findMon(s, r[0]).m.stack[0].card.name === 'Maractus', "Hide 'n' Sneak keeps counters off Shuppet"); }
// Team Rocket's Energy pays Darkness and Colorless on a Team Rocket's Pokemon; on anything else it is discarded.
{ let s = board([{ active: ["Team Rocket's Murkrow"], bench: ['Shuppet'], hand: ["Team Rocket's Energy", "Team Rocket's Energy"] }, { active: ['Shuppet'] }]);
  const P = s.players[0], tr = acts(s).find(a => a.t === 'energy' && a.mon === P.active.id);
  s = play(s, tr); ok(!!attackNamed(s, 'Torment'), "Team Rocket's Energy pays Torment");
  s.players[0].used.energy = false; const sh = acts(s).find(a => a.t === 'energy' && a.mon === s.players[0].bench[0].id);
  s = play(s, sh); ok(s.players[0].bench[0].energy.length === 0 && s.players[0].discard.some(y => y.card.name === "Team Rocket's Energy"), "Team Rocket's Energy is discarded from Shuppet"); }
// Torment: the chosen attack can't be used next turn.
{ let s = board([{ active: ["Team Rocket's Murkrow", ['Darkness Energy', 'Darkness Energy']] }, { active: ['Mega Lopunny ex', ['Psychic Energy', 'Psychic Energy']] }]);
  s = play(s, attackNamed(s, 'Torment'), X => X.find(x => x.v === 'Spiky Hopper'));
  ok(s.cur === 1 && !attackNamed(s, 'Spiky Hopper') && !!attackNamed(s, 'Gale Thrust'), 'Torment stops Spiky Hopper only'); }
// Forest of Vitality: a Grass Basic played this turn can evolve into a Grass Pokemon.
{ let s = board([{ active: ['Shuppet'], hand: ['Smoliv', 'Dolliv'] }, { active: ['Shuppet'] }], { stadium: 'Forest of Vitality' });
  s = play(s, acts(s).find(a => a.t === 'bench'));
  ok(acts(s).some(a => a.t === 'evolve'), 'Forest of Vitality: Smoliv evolves the turn it is played'); }
// Abilities that let a Pokemon evolve early, and Rare Candy, which still cannot be used the turn a Pokemon is played.
{ const api = (name, from, ab, types) => E.cardFromApi({ name, supertype: 'Pokémon', subtypes: [from ? 'Stage 1' : 'Basic'], hp: '70', types: [types || 'Colorless'], evolvesFrom: from || undefined,
    abilities: ab ? [{ name: 'Early', type: 'Ability', text: ab }] : undefined, attacks: [{ name: 'Tackle', cost: ['Colorless'], damage: '10', text: '' }] }, { base: () => null });
  const late = 'can evolve during your first turn or the turn you play it.';
  const EV = api('Eevee', null, 'As long as this Pokémon is in the Active Spot, it ' + late), FL = api('Flareon', 'Eevee'), KA = api('Karrablast', null, 'If you have Shelmet in play, this Pokémon ' + late), ES = api('Escavalier', 'Karrablast'), SH = api('Shelmet'), E2 = api('Eevee');
  const evo = (side, foe) => acts(board([side, foe || { active: ['Shuppet'] }], { turn: 1 })).filter(a => a.t === 'evolve').length;
  ok(evo({ active: [EV], hand: [FL] }) === 1, 'Boosted Evolution: an Active Eevee evolves on the first turn');
  ok(evo({ active: ['Shuppet'], bench: [[EV]], hand: [FL] }) === 0, 'Boosted Evolution: a Benched Eevee does not');
  ok(evo({ active: [E2], hand: [FL] }) === 0, 'an Eevee without it does not');
  ok(evo({ active: [KA], bench: [[SH]], hand: [ES] }) === 1, 'Stimulated Evolution with Shelmet in play');
  ok(evo({ active: [KA], hand: [ES] }) === 0, 'Stimulated Evolution without Shelmet'); }
{ let s = board([{ active: ['Shuppet'], hand: ['Smoliv', 'Arboliva ex', 'Rare Candy'] }, { active: ['Shuppet'] }], { stadium: 'Forest of Vitality' });
  s = play(s, acts(s).find(a => a.t === 'bench'));
  ok(!acts(s).some(a => a.t === 'candy'), 'Forest of Vitality does not let Rare Candy onto a Pokémon played this turn'); }
{ let s = board([{ active: ['Shuppet'], hand: ['Applin', 'Dipplin'] }, { active: ['Shuppet'] }]);
  s = play(s, acts(s).find(a => a.t === 'bench'));
  ok(!acts(s).some(a => a.t === 'evolve'), 'without it, no evolving the turn it is played'); }
// Gladion's Final Battle: only as the last card in hand; +80 for Pokemon without a Rule Box.
{ let s = board([{ active: ['Shuppet', ['Psychic Energy']], hand: ["Gladion's Final Battle", 'Applin'] }, { active: ['Mega Lopunny ex'] }]);
  ok(!handPlay(s, "Gladion's Final Battle"), "Gladion's Final Battle needs to be the last card");
  s.players[0].hand.pop(); s = play(s, handPlay(s, "Gladion's Final Battle"));
  s = play(s, attackNamed(s, 'Hang Down')); ok(s.players[1].active.dmg === 90, 'Hang Down does 10 + 80 (' + s.players[1].active.dmg + ')'); }
// Mega Lopunny ex: Gale Thrust does 170 more after moving up from the Bench this turn.
{ let s = board([{ active: ['Shuppet', ['Psychic Energy']], bench: [['Mega Lopunny ex', ['Psychic Energy']]] }, { active: ['Dusknoir'] }]);
  s = play(s, acts(s).find(a => a.t === 'retreat')); const d = E.damageTo(s, s.players[0].active, E.readAttack(E.topOf(s.players[0].active).card.attacks[0]), s.players[1].active, true); ok(d === 230, 'Gale Thrust does 230 after retreating into the Active Spot (' + d + ')'); }
// Mega Excadrill ex: 130 more with 2 extra Energy.
{ let s = board([{ active: ['Mega Excadrill ex', Array(5).fill('Metal Energy')] }, { active: ['Dusknoir'], bench: ['Shuppet'] }]);
  const R = E.readAttack(E.topOf(s.players[0].active).card.attacks[1]); ok(E.damageTo(s, s.players[0].active, R, s.players[1].active, true) === 330, 'Maximum Drilling does 330 with 5 Energy'); }
// Pecharunt: 5 more damage counters on the opponent's Poisoned Active.
{ const s = board([{ active: ['Pecharunt'] }, { active: ['Dusknoir'] }]); s.players[1].active.poison = 1;
  G.HOOKS_END.forEach(h => h(s)); ok(s.players[1].active.dmg === 60, 'Poison does 10 + 50 with Pecharunt (' + s.players[1].active.dmg + ')'); }
// Kyurem: Trifrost for Colorless if the opponent has a Colress card in the discard pile.
{ const s = board([{ active: ['Kyurem', ['Psychic Energy']] }, { active: ['Dusknoir'], discard: ["Colress's Tenacity"] }]);
  ok(!!attackNamed(s, 'Trifrost'), 'Plasma Bane makes Trifrost cost 1 Colorless'); }
// Okidogi: +100 HP with Darkness Energy.
{ const s = board([{ active: ['Okidogi', ['Darkness Energy']] }, { active: ['Dusknoir'] }]);
  ok(E.maxHp(s, s.players[0].active) === E.topOf(s.players[0].active).card.hp + 100, 'Adrena-Power +100 HP'); }
// Full Metal Lab: Metal Pokemon take 30 less.
{ const s = board([{ active: ['Dusknoir'] }, { active: ['Mega Excadrill ex'] }], { stadium: 'Full Metal Lab' });
  const d = E.damageTo(s, s.players[0].active, { base: 100 }, s.players[1].active, true); ok(d === 70, 'Full Metal Lab: 100 becomes 70 (' + d + ')'); }
// N's Zoroark ex: Night Joker uses a Benched N's Pokemon's attack.
{ let s = board([{ active: ["N's Zoroark ex", ['Darkness Energy', 'Darkness Energy']], bench: ["N's Zorua"] }, { active: ['Dusknoir'] }]);
  s = play(s, attackNamed(s, 'Night Joker')); ok(s.players[1].active.dmg === 40, "Night Joker uses N's Zorua's Scratch, 20 doubled by Dusknoir's Darkness Weakness (" + s.players[1].active.dmg + ')'); }
// 3.7.6: Night Joker asks which Benched N's Pokemon's attack to use, one choice per attack, and the log names it.
{ const nj = () => board([{ active: ["N's Zoroark ex", ['Darkness Energy', 'Darkness Energy'], 100], bench: ["N's Zekrom", "N's Reshiram"] }, { active: ['Mega Kangaskhan ex'] }]);
  const ask = s => G.step(s, attackNamed(s, 'Night Joker'));
  const s0 = ask(nj()), ch = acts(s0).map(a => a.v);
  const nm = v => E.topOf(I.findMon(s0, v.mon).m).card.name + ': ' + E.topOf(I.findMon(s0, v.mon).m).card.attacks[v.i].name;
  ok(acts(s0).every(a => a.t === 'pick') && ch.map(nm).join(', ') === "N's Zekrom: Shred, N's Zekrom: Rampaging Thunder, N's Reshiram: Powerful Rage, N's Reshiram: Virtuous Flame",
    'Night Joker offers all 4 attacks of the Benched N\'s Pokemon (' + ch.map(nm).join(', ') + ')');
  let s = play(nj(), attackNamed(nj(), 'Night Joker'), (X, st) => X.find(x => x.t === 'pick' && E.topOf(I.findMon(st, x.v.mon).m).card.attacks[x.v.i].name === 'Powerful Rage'));
  ok(s.players[1].active.dmg === 200, "Night Joker into N's Reshiram's Powerful Rage: 20 for each of N's Zoroark ex's 10 damage counters (" + s.players[1].active.dmg + ')');
  ok(s.log.includes("Used N's Reshiram's Powerful Rage"), "The log names N's Reshiram's Powerful Rage (" + s.log.slice(-4).join(' | ') + ')');
  s = play(nj(), attackNamed(nj(), 'Night Joker'), (X, st) => X.find(x => x.t === 'pick' && E.topOf(I.findMon(st, x.v.mon).m).card.attacks[x.v.i].name === 'Rampaging Thunder'));
  ok(s.players[1].active.dmg === 250 && s.players[0].active.lockAtk && s.players[0].active.lockAtk.all, "Night Joker into Rampaging Thunder: 250, and N's Zoroark ex can't attack next turn");
  s = play(nj(), attackNamed(nj(), 'Night Joker'), (X, st) => X.find(x => x.t === 'pick' && E.topOf(I.findMon(st, x.v.mon).m).card.attacks[x.v.i].name === 'Shred'));
  ok(s.players[1].active.dmg === 70 && !s.players[0].active.lockAtk, 'Night Joker into Shred: 70, no lock');
  // The Aggressive opponent picks the attack that wins: Powerful Rage Knocks Out a 200 HP Active, Rampaging Thunder only for 250 HP.
  const AI = require('../ai.js');
  const aiPick = (def, dmg) => { let t = board([{ active: ["N's Zoroark ex", ['Darkness Energy', 'Darkness Energy'], dmg], bench: ["N's Zekrom", "N's Reshiram"] }, { active: [def] }]);
    t = G.step(t, attackNamed(t, 'Night Joker')); const P = new AI.Player('aggressive', 7), a = P.choose(t, 0); return E.topOf(I.findMon(t, a.v.mon).m).card.attacks[a.v.i].name; };
  const hp = n => C.card(n).hp;
  ok(aiPick('Mega Kangaskhan ex', 150) === 'Powerful Rage', "Aggressive opponent's Night Joker with 15 damage counters on Zoroark into a 300 HP Active picks Powerful Rage (" + aiPick('Mega Kangaskhan ex', 150) + ', HP ' + hp('Mega Kangaskhan ex') + ')');
}
// 3.7.6: Seek Inspiration asks which of the discarded Pokemon's attacks to use, and the log names whose attack it was.
{ let s = board([{ active: ['Slowking', ['Psychic Energy', 'Psychic Energy']], deck: ['Dusknoir'] }, { active: ['Mega Kangaskhan ex'] }]);
  s = play(s, attackNamed(s, 'Seek Inspiration'));
  ok(s.log.some(l => /^Used Dusknoir's /.test(l)), "Seek Inspiration's log names Dusknoir's attack (" + s.log.slice(-4).join(' | ') + ')'); }
// 3.7.6: N's Castle: N's Pokemon in play, both players', have no Retreat Cost; other Pokemon keep theirs.
{ const s = board([{ active: ["N's Zekrom"], bench: ["N's Zorua", 'Dusknoir'] }, { active: ["N's Reshiram"], bench: ['Dusknoir'] }], { stadium: "N's Castle" });
  ok(E.retreatCost(s, s.players[0].active, 0) === 0, "N's Castle: your N's Zekrom has no Retreat Cost (" + E.retreatCost(s, s.players[0].active, 0) + ')');
  ok(E.retreatCost(s, s.players[1].active, 1) === 0, "N's Castle: their N's Reshiram has no Retreat Cost too");
  ok(E.retreatCost(s, s.players[0].bench[1], 0) === E.topOf(s.players[0].bench[1]).card.retreat && E.topOf(s.players[0].bench[1]).card.retreat > 0, "N's Castle: Dusknoir keeps its Retreat Cost");
  const r = acts(s).filter(a => a.t === 'retreat');
  ok(r.length === 2 && r.every(a => a.pay && a.pay.length === 0), "N's Castle: N's Zekrom with no Energy can retreat into either Benched Pokemon (" + JSON.stringify(r) + ')');
  const t = r[0] ? play(s, r[0]) : s; ok(E.topOf(t.players[0].active).card.name !== "N's Zekrom", "N's Castle: the retreat goes through");
  const u = board([{ active: ["N's Zekrom"], bench: ["N's Zorua"] }, { active: ['Dusknoir'] }]);
  ok(E.retreatCost(u, u.players[0].active, 0) === 2 && !acts(u).some(a => a.t === 'retreat' && !a.why), "Without N's Castle, N's Zekrom with no Energy can't retreat"); }
// 3.10.2: Adventure Lantern is an Item (the card data lists it as a Pokemon Tool): played from the hand, it finds 1 Basic
// Fire and 1 Basic Lightning Energy and goes to the discard pile. It is never attached, on either side.
for (const k of [0, 1]) { const who = k ? 'the opponent' : 'you', L = [{ active: ['Shuppet'], hand: ['Adventure Lantern', "Hero's Cape"], deck: ['Fire Energy', 'Fire Energy', 'Lightning Energy'] }, { active: ['Dusknoir'] }];
  let s = board(k ? L.reverse() : L); s.cur = k;
  const nm = a => s.players[k].hand.find(y => y.uid === a.uid).card.name, names = l => l.map(y => y.card.name).sort().join(',');
  ok(acts(s).filter(a => a.t === 'tool').every(a => nm(a) === "Hero's Cape") && acts(s).some(a => a.t === 'tool'), 'Adventure Lantern is not attached (' + who + ')');
  const a = handPlay(s, 'Adventure Lantern'); ok(!!a, 'Adventure Lantern is played as an Item (' + who + ')');
  if (a) { const q = acts(G.step(s, a)).filter(x => x.t === 'pick').map(x => x.v.length);
    ok(Math.max(...q) === 2 && Math.min(...q) === 0, 'Adventure Lantern takes up to 2 (' + q + ')');
    s = play(s, a, X => X.filter(x => x.t === 'pick').sort((x, y) => y.v.length - x.v.length)[0]); const P = s.players[k];
    ok(names(P.hand) === "Fire Energy,Hero's Cape,Lightning Energy", 'Adventure Lantern finds 1 Fire and 1 Lightning Energy for ' + who + ' (' + names(P.hand) + ')');
    ok(names(P.discard) === 'Adventure Lantern' && !P.active.tool, 'Adventure Lantern goes to the discard pile (' + who + ')'); } }
// With only one of the two types left, it still takes that one.
{ let s = board([{ active: ['Shuppet'], hand: ['Adventure Lantern'], deck: ['Fire Energy', 'Fire Energy'] }, { active: ['Dusknoir'] }]);
  s = play(s, handPlay(s, 'Adventure Lantern'), X => X.filter(x => x.t === 'pick').sort((x, y) => y.v.length - x.v.length)[0]);
  ok(s.players[0].hand.map(y => y.card.name).join(',') === 'Fire Energy', 'Adventure Lantern takes one Fire Energy, not two'); }
// It is an Item for the cards that stop Items too: after Budew's Itchy Pollen it can't be played.
{ let s = board([{ active: ['Budew'] }, { active: ['Shuppet'], hand: ['Adventure Lantern'] }]); ok(!!attackNamed(s, 'Itchy Pollen'), 'Budew can use Itchy Pollen');
  s = play(s, attackNamed(s, 'Itchy Pollen')); ok(s.cur === 1 && s.players[1].hand.some(y => y.card.name === 'Adventure Lantern') && !handPlay(s, 'Adventure Lantern'), "Itchy Pollen stops Adventure Lantern"); }
// The card data's kind against each card's own text, for every Trainer in Sparring's card file: a Tool attaches, nothing
// else does. This is the slip that had Adventure Lantern attached, so a new one fails here.
{ globalThis.window = globalThis.window || {}; require('../decks.js'); const cs = Object.values(globalThis.window.RdyOppDecks.cards).filter(c => c.cat === 'trainer');
  const bad = cs.filter(c => (c.kind === 'tool') !== /card is attached to/i.test(c.rtext) || (c.kind === 'tool') !== c.sub.some(x => /tool/.test(x))).map(c => c.name + ' (' + c.kind + ')');
  ok(cs.length > 100 && !bad.length, 'Every Trainer in opponent/decks.js is the kind its text says: ' + bad.join(', ')); }
// Mega Chandelure ex: the opponent's Active retreats for 1 more.
{ const s = board([{ active: ['Shuppet'] }, { active: ['Mega Chandelure ex'] }]);
  ok(E.retreatCost(s, s.players[0].active, 0) === E.topOf(s.players[0].active).card.retreat + 1, 'Binding Flame: Retreat Cost 1 more'); }
// Acerola's Mischief: no damage from Pokemon ex next turn.
{ let s = board([{ active: ['Shuppet'], hand: ["Acerola's Mischief"] }, { active: ['Mega Lopunny ex', ['Psychic Energy', 'Psychic Energy']] }]);
  s.players[1].prizes = s.players[1].prizes.slice(0, 2);
  s = play(s, handPlay(s, "Acerola's Mischief")); s = play(s, acts(s).find(a => a.t === 'end'));
  s = play(s, attackNamed(s, 'Spiky Hopper')); ok(s.players[0].active && s.players[0].active.dmg === 0, "Acerola's Mischief stops Spiky Hopper"); }
// Terapagos ex: no Unified Beatdown on the first turn when going second.
{ const s = board([{ active: ['Terapagos ex', ['Psychic Energy', 'Psychic Energy']], bench: ['Shuppet'] }, { active: ['Dusknoir'] }], { turn: 1 }); s.first = false;
  ok(!attackNamed(s, 'Unified Beatdown'), 'Unified Beatdown waits on the first turn going second'); }
// Giratina: Chaos Crawler not two turns in a row, and no damage to it next turn.
{ let s = board([{ active: ['Giratina', ['Psychic Energy', 'Psychic Energy', 'Psychic Energy']] }, { active: ['Mega Lopunny ex', ['Psychic Energy', 'Psychic Energy']], bench: ['Shuppet'] }]);
  s = play(s, attackNamed(s, 'Chaos Crawler')); s = play(s, attackNamed(s, 'Spiky Hopper'));
  ok(s.players[0].active.dmg === 0, 'Chaos Crawler prevents damage next turn');
  ok(!attackNamed(s, 'Chaos Crawler'), 'Chaos Crawler not again the next turn'); }
// Sinistcha's Matcha Spin with 6 Hide 'n' Sneak Pokemon in the discard pile.
{ let s = board([{ active: ['Sinistcha', ['Psychic Energy']], discard: Array(6).fill('Shuppet') }, { active: ['Dusknoir'], bench: ['Mega Lopunny ex'] }]);
  s = play(s, attackNamed(s, 'Matcha Spin')); ok(s.players[1].active.dmg === 40 && s.players[1].bench[0].dmg === 40, 'Matcha Spin: 4 counters on each'); }
// Dhelmise's Vengeful Anchor: 30, or 170 with 4 Hide 'n' Sneak Pokemon in the discard pile.
for (const [n, d] of [[3, 30], [4, 170]]) { let s = board([{ active: ['Dhelmise', ['Psychic Energy']], discard: Array(n).fill('Shuppet').concat('Dhelmise') }, { active: ['Dragapult ex'] }]);
  s = play(s, attackNamed(s, 'Vengeful Anchor')); ok(s.players[1].active.dmg === d, 'Vengeful Anchor with ' + n + " Hide 'n' Sneak in the discard pile does " + d + ': ' + s.players[1].active.dmg); }

// 3.4.9: Lucky Helmet draws 2 and moves no Energy (it used to be read as Handheld Fan); Handheld Fan moves 1 Energy.
{ let s = board([{ active: ['Dragapult ex', ['Psychic Energy', 'Fire Energy']], bench: ['Shuppet'] }, { active: 'Dusknoir', tool: 'Lucky Helmet' }]);
  const h = s.players[1].hand.length; s = play(s, attackNamed(s, 'Jet Headbutt'));
  ok(s.players[0].active.energy.length === 2 && s.players[0].bench[0].energy.length === 0, 'Lucky Helmet moves no Energy');
  ok(s.log.some(t => /^Lucky Helmet on Dusknoir took effect/.test(t)) && s.players[1].hand.length >= h + 2, 'Lucky Helmet draws 2');
  ok(!s.log.some(t => /Handheld Fan/.test(t)), 'no Handheld Fan line for Lucky Helmet'); }
{ let s = board([{ active: ['Dragapult ex', ['Psychic Energy', 'Fire Energy']], bench: ['Shuppet'] }, { active: 'Dusknoir', tool: 'Handheld Fan' }]);
  s = play(s, attackNamed(s, 'Jet Headbutt'));
  ok(s.players[0].active.energy.length === 1 && s.players[0].bench[0].energy.length === 1, 'Handheld Fan moves 1 Energy to the Bench'); }
// Special Energy: Spiky, Enriching, Growing Grass, Voltaic Lightning, Magnetic Metal; Mist Energy shows as not played in full.
{ let s = board([{ active: ['Dragapult ex', ['Psychic Energy']] }, { active: ['Dusknoir', ['Spiky Energy']] }]);
  s = play(s, attackNamed(s, 'Jet Headbutt')); ok(s.players[0].active.dmg === 20, 'Spiky Energy: 2 counters on the attacker'); }
{ let s = board([{ active: ['Dusknoir'], hand: ['Enriching Energy'] }, { active: 'Shuppet' }]);
  const a = acts(s).find(x => x.t === 'energy'); s = play(s, a); ok(s.players[0].hand.length === 4, 'Enriching Energy draws 4'); }
{ const s = board([{ active: ['Teal Mask Ogerpon ex', ['Growing Grass Energy']] }, { active: 'Shuppet' }]);
  ok(E.maxHp(s, s.players[0].active) === E.topOf(s.players[0].active).card.hp + 20, 'Growing Grass Energy: +20 HP'); }
{ let a = board([{ active: ['Stunfisk', ['Voltaic Lightning Energy']] }, { active: 'Dusknoir' }]), b = board([{ active: ['Stunfisk', ['Lightning Energy']] }, { active: 'Dusknoir' }]);
  a = play(a, attackNamed(a, 'Pouncing Trap')); b = play(b, attackNamed(b, 'Pouncing Trap'));
  ok(a.players[1].active.dmg === b.players[1].active.dmg + 20, 'Voltaic Lightning Energy: 20 more'); }
{ const s = board([{ active: ['Archaludon ex', ['Magnetic Metal Energy']] }, { active: 'Shuppet' }]);
  ok(E.retreatCost(s, s.players[0].active, 0) === 0, 'Magnetic Metal Energy: no Retreat Cost'); }
// Mist Energy stops an attack's effect (here: discarding its Energy); Legacy Energy gives 1 fewer Prize once.
{ let s = board([{ active: ['Dragapult ex', ['Psychic Energy']] }, { active: ['Dusknoir', ['Mist Energy']] }]);
  ok(s.players[1].active && E.cardProblems(s, { card: C.card('Mist Energy'), uid: -1 }, true).length === 0, 'Mist Energy plays in full'); }
{ let s = board([{ active: ['Dragapult ex', ['Psychic Energy']] }, { active: ['Shuppet', ['Legacy Energy']], bench: ['Shuppet'] }]);
  const p = s.players[1].prizes.length, q = s.players[0].prizes.length; s = play(s, attackNamed(s, 'Jet Headbutt'));
  ok(s.players[0].prizes.length === q && s.players[1].legacyUsed === true, 'Legacy Energy: 1 fewer Prize card on the Knock Out'); }
{ const s = board([{ active: 'Dusknoir' }, { active: 'Shuppet' }]); I.setReal(true);
  ok(E.cardProblems(s, { card: C.card('Boomerang Energy'), uid: -1 }, true).length === 0, 'Boomerang Energy plays in full');
  ok(E.cardProblems(s, { card: C.card('Spiky Energy'), uid: -1 }, true).length === 0, 'Spiky Energy plays in full'); }

// 3.6.23: Wild Growth. Each Basic Grass Energy on its owner's Pokemon provides 2 Grass Energy (Advanced Player's
// Rulebook Ver. 3.4, B-02 and C-10), so attacks count Energy provided, not cards, and so do Retreat Costs.
{ const G = n => Array(n).fill('Grass Energy');
  const hitBy = (s, name) => { const a = attackNamed(s, name); if (!a) return -1; s = play(s, a); const l = (s.log || []).map(String).reverse().find(x => /^\d+ damage to /.test(x)); return l ? +l.match(/^(\d+)/)[1] : -1; };
  let s = board([{ active: ['Hydrapple ex', G(2)], bench: [['Meganium', G(3)]] }, { active: 'Mega Kangaskhan ex' }]);
  ok(hitBy(s, 'Syrup Storm') === 330, 'Syrup Storm with Wild Growth on 5 Basic Grass does 330');
  s = board([{ active: ['Hydrapple ex', G(2)], bench: [['Teal Mask Ogerpon ex', G(3)]] }, { active: 'Mega Kangaskhan ex' }]);
  ok(hitBy(s, 'Syrup Storm') === 180, 'Syrup Storm without Wild Growth on 5 Basic Grass does 180');
  s = board([{ active: ['Hydrapple ex', G(2)], bench: [['Meganium', G(3)], ['Meganium']] }, { active: 'Mega Kangaskhan ex' }]);
  ok(hitBy(s, 'Syrup Storm') === 330, 'Two Wild Growth do not stack');
  s = board([{ active: ['Teal Mask Ogerpon ex', G(3)], bench: ['Meganium'] }, { active: ['Mega Kangaskhan ex', ['Psychic Energy', 'Psychic Energy']] }]);
  ok(hitBy(s, 'Myriad Leaf Shower') === 270, 'Myriad Leaf Shower counts 6 from Wild Growth plus the opponent\'s 2');
  s = board([{ active: ['Teal Mask Ogerpon ex', G(3)] }, { active: ['Mega Kangaskhan ex', G(2)], bench: ['Meganium'] }]);
  ok(hitBy(s, 'Myriad Leaf Shower') === 240, 'The opponent\'s Wild Growth doubles only their own Energy (3 + 4)');
  s = board([{ active: ['Hydrapple ex', G(2)], bench: ['Meganium'] }, { active: 'Mega Kangaskhan ex' }]);
  const r = acts(s).filter(a => a.t === 'retreat');
  ok(r.length > 0 && r.every(a => a.pay.length === 2), 'Hydrapple ex retreats for 3 with 2 Basic Grass under Wild Growth');
  s = board([{ active: ['Hydrapple ex', G(2)], bench: ['Teal Mask Ogerpon ex'] }, { active: 'Mega Kangaskhan ex' }]);
  ok(!acts(s).some(a => a.t === 'retreat'), 'Without Wild Growth, 2 Basic Grass cannot pay a Retreat Cost of 3');
  s = board([{ active: ['Hydrapple ex', G(4)], bench: ['Meganium'] }, { active: 'Mega Kangaskhan ex' }]);
  ok(acts(s).filter(a => a.t === 'retreat').every(a => a.pay.length === 2), 'Wild Growth: Retreat discards only the cards it needs');
}

// Printings the Sparring lists play by set and number: Greninja ex TWM 106, Frogadier CRI 21 and the cards whose
// text came from another printing before (Chi-Yu TWM 39, Passimian SSP 111, Annihilape SSP 100, Comfey SCR 63,
// Victini SSP 21, Chandelure TWM 38).
{ const W = n => Array(n).fill('Water Energy'), pickIt = X => X.find(x => x.t === 'pick' && !(Array.isArray(x.v) && !x.v.length));
  const g = C.card('Greninja ex');
  ok(g.hp === 310 && g.attacks.map(a => a.name).join() === 'Shinobi Blade,Mirage Barrage', 'Greninja ex is TWM 106 (310 HP, Shinobi Blade, Mirage Barrage)');
  ok(C.card('Frogadier').attacks[0].name === 'Summoning Jutsu', 'Frogadier is CRI 21 (Summoning Jutsu)');
  let s = board([{ active: ['Greninja ex', W(1)], deck: ['Froakie'] }, { active: 'Greninja ex' }]);
  const h0 = s.players[0].hand.length; s = play(s, attackNamed(s, 'Shinobi Blade'), pickIt);
  ok(s.players[1].active.dmg === 170 && s.players[0].hand.length === h0 + 1, 'Shinobi Blade does 170 and puts a card from the deck into the hand');
  s = board([{ active: ['Greninja ex', W(3)] }, { active: 'Greninja ex', bench: ['Mega Kangaskhan ex'] }]);
  s = play(s, attackNamed(s, 'Mirage Barrage'), pickIt);
  ok(s.players[1].active.dmg === 120 && s.players[1].bench[0].dmg === 120 && s.players[0].active.energy.length === 1, 'Mirage Barrage: discard 2 Energy, 120 to 2 of the opponent\'s Pokemon');
  s = board([{ active: ['Frogadier', W(1)], deck: ['Froakie', 'Froakie', 'Greninja ex'] }, { active: 'Mega Kangaskhan ex' }]);
  s = play(s, attackNamed(s, 'Summoning Jutsu'), X => X.filter(x => x.t === 'pick' && Array.isArray(x.v)).sort((a, b) => b.v.length - a.v.length)[0]);
  ok(s.players[0].hand.filter(y => y.card.cat === 'pokemon').length === 3, 'Summoning Jutsu puts 3 Pokemon from the deck into the hand');
  s = board([{ active: ['Chi-Yu', ['Fire Energy', 'Fire Energy']] }, { active: 'Mega Kangaskhan ex' }], { stadium: 'Festival Grounds' });
  s = play(s, attackNamed(s, 'Ground Melter'));
  ok(s.players[1].active.dmg === 120 && !s.stadium, 'Ground Melter: 60 more with a Stadium in play, then the Stadium is discarded');
  s = board([{ active: ['Chi-Yu', ['Fire Energy', 'Fire Energy']] }, { active: 'Mega Kangaskhan ex' }]);
  s = play(s, attackNamed(s, 'Ground Melter'));
  ok(s.players[1].active.dmg === 60, 'Ground Melter with no Stadium does 60');
  s = board([{ active: ['Passimian', ['Fighting Energy', 'Fighting Energy']], bench: ['Froakie', 'Froakie', 'Frogadier'] }, { active: 'Greninja ex' }]);
  s = play(s, attackNamed(s, 'Coordinated Throwing'));
  ok(s.players[1].active.dmg === 60, 'Coordinated Throwing: 20 for each of your Basic Pokemon (3)');
  s = board([{ active: ['Annihilape', ['Fighting Energy']] }, { active: 'Greninja ex' }]);
  s = play(s, attackNamed(s, 'Tantrum'));
  ok(s.players[0].active.cond === 'confused', 'Tantrum: this Pokemon is now Confused');
  s = board([{ active: ['Annihilape', ['Fighting Energy', 'Fighting Energy']], bench: ['Froakie'] }, { active: 'Greninja ex', bench: ['Froakie'] }]);
  s = play(s, attackNamed(s, 'Destined Fight'));
  ok((s.log || []).map(String).filter(x => / is Knocked Out by the effect$/.test(x)).length === 2, 'Destined Fight: both Active Pokemon are Knocked Out');
  s = board([{ active: ['Comfey', ['Psychic Energy']] }, { active: 'Mega Kangaskhan ex' }]);
  const a0 = s.players[0].hand.length, b0 = s.players[1].hand.length; s = play(s, attackNamed(s, 'Flower Shower'));
  ok(s.players[0].hand.length === a0 + 3 && (s.log || []).map(String).includes('Your opponent drew 3 cards'), 'Flower Shower: each player draws 3 cards');
  const mind = bench => { let t = board([{ active: ['Chandelure', ['Fire Energy']], bench }, { active: 'Mega Kangaskhan ex', hand: ['Psychic Energy', 'Psychic Energy', 'Psychic Energy'] }]);
    t = play(t, attackNamed(t, 'Mind Ruler')); return t.players[1].active.dmg; };
  ok(mind([]) === 90 && mind(['Victini']) === 100, 'Victory Cheer: an Evolution Fire Pokemon\'s attack does 10 more');
  s = board([{ active: 'Chandelure' }, { active: 'Mega Kangaskhan ex' }]);
  const c0 = s.players[0].hand.length, d0 = s.players[1].hand.length, ab = acts(s).find(a => a.t === 'ability');
  ok(!!ab, 'Alluring Light can be used'); if (ab) { s = play(s, ab); ok(s.players[0].hand.length === c0 + 1 && s.players[1].hand.length === d0 + 1, 'Alluring Light: each player draws a card'); }
}

// 3.6.25: rule fixes in full games (REAL). Pokémon TCG Rulebook and the February 2026 Rule Book Updates.
{ I.setReal(true);
  const mk = o => Object.assign({ key: o.name, cat: 'pokemon', sub: ['basic'], types: ['fire'], hp: 100, stage: 'basic', from: null, p: 1, weak: null, res: null, retreat: 1, attacks: [], abil: [] }, o);
  const tr = (name, rtext) => ({ key: name, name, cat: 'trainer', kind: 'item', sub: ['item'], types: [], rtext });
  const atk = (s, name) => acts(s).find(a => a.t === 'attack' && a.via == null && E.topOf(s.players[s.cur].active).card.attacks[a.i].name === name);
  // Damage order: an effect that adds damage for a type counts before Weakness, so 100 + 30 against Weakness x2 is 260.
  { const A = mk({ name: 'Fire 100', attacks: [{ name: 'Hit', cost: [], dmg: '100', text: '' }] });
    const s = board([{ active: [A] }, { active: [mk({ name: 'Grass Wall', types: ['grass'], hp: 400, weak: { type: 'fire', x: 2 } })] }]);
    s.mods.typeBoost = { type: 'fire', n: 30 };
    ok(E.damageTo(s, s.players[0].active, E.readAttack(A.attacks[0]), s.players[1].active, true) === 260, 'A type boost counts before Weakness (260)'); }
  // Knock Outs are checked after the attack, before Checkup: a Poisoned attacker that takes its last Prize card wins.
  { const A = mk({ name: 'Toxic 100', attacks: [{ name: 'Toxic', cost: [], dmg: '100', text: "Your opponent's Active Pokémon is now Poisoned." }] });
    const s = board([{ active: [A, [], 90], prizes: 1 }, { active: [mk({ name: 'Target' })], bench: [mk({ name: 'Target Bench' })], prizes: 1 }]);
    s.players[0].active.poison = 1;
    ok(play(s, atk(s, 'Toxic')).gameOver === 0, 'The attacker takes the last Prize card before Checkup and wins'); }
  // Both players win at once: more win conditions wins; the same number is a tie, never a draw by turns.
  { let s = board([{ active: [mk({ name: 'Left' })], prizes: 1 }, { active: [mk({ name: 'Right' })], prizes: 1 }]);
    s.players[0].active.dmg = 200; s.players[1].active.dmg = 200; I.checkKOs(s);
    ok(s.gameOver === 'tie' && G.result(s).by === 'tie' && G.result(s).winner === -1, 'Two win conditions each is a tie');
    s = board([{ active: [mk({ name: 'Left' })], bench: [mk({ name: 'Left Bench' })], prizes: 1 }, { active: [mk({ name: 'Right' })], prizes: 1 }]);
    s.players[0].active.dmg = 200; s.players[1].active.dmg = 200; I.checkKOs(s);
    ok(s.gameOver === 0, 'Two win conditions beat one'); }
  // Mega Brave: this Pokemon can't use it during your next turn; going to the Bench ends that.
  { let s = board([{ active: ['Mega Lucario ex', ['Fighting Energy', 'Fighting Energy', 'Fighting Energy']], bench: ['Shuppet'] }, { active: [mk({ name: 'Wall', hp: 9999 })] }]);
    s = play(s, atk(s, 'Mega Brave')); s = play(s, acts(s).find(a => a.t === 'end'));
    ok(s.cur === 0 && !atk(s, 'Mega Brave'), 'Mega Brave is not offered the next turn');
    const P = s.players[0], b = P.bench[0]; P.bench[0] = P.active; P.active = b; G.HOOKS_STEP.forEach(h => h(s, s));
    ok(!P.bench[0].lockAtk, 'Going to the Bench ends the Mega Brave lock'); }
  // An attack's protection ends when the Pokemon goes to the Bench.
  { const s = board([{ active: [mk({ name: 'Guarded', hp: 200 })], bench: [mk({ name: 'Other', hp: 200 })] }, { active: ['Shuppet'] }]);
    const P = s.players[0]; P.active.guard = { t: 4, all: true, n: 0 };
    const b = P.bench[0]; P.bench[0] = P.active; P.active = b; G.HOOKS_STEP.forEach(h => h(s, s));
    ok(!P.bench[0].guard, 'Protection from an attack ends on the Bench'); }
  // Shuffling 0 cards into the deck is not a shuffle.
  { const s = board([{ active: ['Shuppet'], deck: Array.from({ length: 20 }, (_, i) => i % 2 ? 'Shuppet' : 'Psychic Energy') }, { active: ['Shuppet'] }]);
    s.players[0].hand = []; const before = s.players[0].deck.map(x => x.uid).join();
    s.pending = { who: 0, steps: [{ t: 'shuffleHand' }], i: 0, ctx: { drew: 0 }, ask: null }; I.go(s);
    ok(s.players[0].deck.map(x => x.uid).join() === before, 'Shuffling an empty hand leaves the deck as it is'); }
  // "Up to" on a Trainer: at least 1 when there is one to take.
  { const s = board([{ active: ['Shuppet'], hand: [tr('Up To Two', 'Put up to 2 Supporter cards from your discard pile into your hand.')], discard: [Object.assign(tr('Some Supporter', 'Draw 3 cards.'), { kind: 'supporter', sub: ['supporter'] })] }, { active: ['Shuppet'] }]);
    const t = G.step(s, acts(s).find(a => a.t === 'trainer'));
    ok(acts(t).length > 0 && !acts(t).some(x => Array.isArray(x.v) && !x.v.length), 'A Trainer that takes up to 2 cards offers no empty pick'); }
  // A Pokemon put onto the Bench by an effect was not played from the hand: no "when you play" Ability.
  { const P1 = mk({ name: 'Hopper', hp: 60, abil: [['Hop In', 'When you play this Pokémon from your hand onto your Bench during your turn, you may draw 2 cards.']] });
    const s = board([{ active: ['Shuppet'], hand: [tr('Bench Search', 'Search your deck for a Basic Pokémon and put it onto your Bench. Then, shuffle your deck.')], deck: [P1] }, { active: ['Shuppet'] }]);
    const t = play(s, acts(s).find(a => a.t === 'trainer'), X => X.find(x => x.t === 'pick' && Array.isArray(x.v) && x.v.length) || X[0]);
    ok(t.players[0].bench.length === 1 && !acts(t).some(a => a.t === 'ability'), 'A Pokemon benched by a search does not get its on-play Ability'); }
  // Mulligans: the extra cards are drawn during setup, and the player picks how many (0 is allowed).
  { const s = G.newGame([filler.slice(0, 50).concat(Array(10).fill(C.card('Shuppet'))), filler.slice(0, 50).concat(Array(10).fill(C.card('Shuppet')))], { seed: 3, first: 0 });
    s.extraDraw = [2, 0];
    ok(G.mullDraw(s, 0, 0).players[0].hand.length === 7, 'Drawing none for mulligans is allowed');
    const t = G.mullDraw(s, 0, 2); ok(t.players[0].hand.length === 9 && G.mullDraw(t, 0, 2).players[0].hand.length === 9, 'Draws 2 for mulligans, once');
    const u = G.setUp(s, 0, G.setupChoices(s, 0)[0].uid, []);
    ok(u.players[0].hand.length === 8 && u.players[0].prizes.length === 0, 'Setting up without a choice draws them all, before Prize cards'); }
  I.setReal(false); }
// 3.6.25: a saved deck may hold 4 cards with the same name (Basic Energy aside) and 1 ACE SPEC (Pokémon TCG Rulebook).
{ const { saved } = await import('./saved.mjs'); const O = require('../own.js');
  const deck = list => ({ id: 'x', name: 'x', cards: list.map(([n, c]) => saved(n, c)) });
  ok(O.build(deck([['Shuppet', 5], ['Psychic Energy', 55]])).block === 'copies', 'Five copies of one card blocks the deck');
  ok(!O.build(deck([['Shuppet', 4], ['Psychic Energy', 56]])).block, 'Any number of Basic Energy is fine');
  const a = O.build(deck([['Shuppet', 4], ['Unfair Stamp', 1], ['Secret Box', 1], ['Psychic Energy', 54]]));
  ok(a.block === 'ace' && a.aces.length === 2, 'Two ACE SPEC cards block the deck'); }

// 3.8.5: Rocket Feathers does 60 for each Team Rocket Supporter discarded from the hand; one in the discard pile does not
// count. The log names the discarded cards, and never says "base 60, minus 60".
{ const side = hand => ({ active: ["Team Rocket's Honchkrow", ["Team Rocket's Energy"]], hand, discard: ["Team Rocket's Petrel"] });
  let s = board([side(["Team Rocket's Petrel", "Team Rocket's Ariana", 'Psychic Energy']), { active: ['Mega Lopunny ex'], bench: ['Shuppet'] }]);
  let L = s.log.length; s = play(s, attackNamed(s, 'Rocket Feathers'), X => X.find(x => x.v === 2));
  let lines = s.log.slice(L);
  ok(s.players[1].active.dmg === 120, 'Rocket Feathers discarding 2 Team Rocket Supporters does 120 (' + s.players[1].active.dmg + ')');
  ok(lines.filter(x => /^Discarded Team Rocket's (Petrel|Ariana) from your hand$/.test(x)).length === 2 && !lines.some(x => /minus/.test(x)), 'Rocket Feathers logs the discards and no "minus" line: ' + lines.join(' | '));
  s = board([side(['Psychic Energy']), { active: ['Mega Lopunny ex'] }]);
  L = s.log.length; s = play(s, attackNamed(s, 'Rocket Feathers')); lines = s.log.slice(L);
  ok(s.players[1].active.dmg === 0 && lines.includes('0 damage to Mega Lopunny ex') && !lines.some(x => /minus/.test(x)), 'Rocket Feathers with no Team Rocket Supporter in hand does 0, said plainly: ' + lines.join(' | ')); }
// 3.8.5: Mega Lopunny ex's Spiky Hopper is 160 and nothing to the Bench (PFL 84: "This attack's damage isn't affected by
// any effects on your opponent's Active Pokémon.").
{ let s = board([{ active: ['Mega Lopunny ex', ['Psychic Energy', 'Psychic Energy']] }, { active: ['Mega Lopunny ex'], bench: ["Team Rocket's Murkrow"] }]);
  s = play(s, attackNamed(s, 'Spiky Hopper'));
  ok(s.players[1].active.dmg === 160 && s.players[1].bench[0].dmg === 0, 'Spiky Hopper does 160 to the Active and nothing to the Bench'); }
// "This attack also does 30 damage to 1 of your opponent's Benched Pokémon" (Marnie's Grimmsnarl ex, Shadow Bullet): with
// more than 1 Benched Pokémon the attacker chooses, and the log says where the 30 went; with 1 it goes there.
{ let s = board([{ active: ["Marnie's Grimmsnarl ex", ['Darkness Energy', 'Darkness Energy']] }, { active: ['Mega Lopunny ex'], bench: ['Shuppet', "Team Rocket's Murkrow"] }]);
  s = G.step(s, attackNamed(s, 'Shadow Bullet'));
  const X = acts(s);
  ok(s.pending && s.pending.ask.kind === 'benchHit' && X.length === 2, 'Shadow Bullet asks which Benched Pokemon takes 30');
  const L = s.log.length, pick = X.find(a => a.v === s.players[1].bench[1].id); s = G.step(s, pick);
  ok(s.players[1].bench[1].dmg === 30 && s.players[1].bench[0].dmg === 0 && s.log.slice(L).some(x => /^30 damage to Team Rocket's Murkrow/.test(x)), 'the chosen Benched Pokemon takes 30, logged: ' + s.log.slice(L).join(' | ')); }
{ let s = board([{ active: ["Marnie's Grimmsnarl ex", ['Darkness Energy', 'Darkness Energy']] }, { active: ['Mega Lopunny ex'], bench: ['Shuppet'] }]);
  s = play(s, attackNamed(s, 'Shadow Bullet'));
  ok(s.players[1].bench[0].dmg === 30, 'Shadow Bullet with 1 Benched Pokemon hits it'); }
{ // The opponent (AI) answers the same choice itself.
  const AI = require('../ai.js');
  let s = board([{ active: ["Marnie's Grimmsnarl ex", ['Darkness Energy', 'Darkness Energy']] }, { active: ['Mega Lopunny ex'], bench: ['Shuppet', "Team Rocket's Murkrow"] }]);
  s = G.step(s, attackNamed(s, 'Shadow Bullet'));
  const a = new AI.Player('aggressive', 5).choose(s, 0); s = G.step(s, a);
  ok(s.players[1].bench.reduce((t, m) => t + m.dmg, 0) === 30, 'the AI picks a Benched Pokemon for Shadow Bullet'); }

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

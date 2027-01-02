// Headless check of Goldfish damage, attacks, healing and Abilities that move damage counters, in jsdom.
// Needs jsdom: cd tests && npm ci. Then: node tests/goldfish-check.cjs
// Card text below is the printed text (pokemon-tcg-data / TCGdex), copied word for word.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { JSDOM, VirtualConsole, ResourceLoader } = require(path.join(ROOT, 'tests', 'node_modules', 'jsdom'));
class Local extends ResourceLoader {
  fetch(url) { const u = new URL(url); if (u.hostname === 'rdydeck.com') { const f = path.join(ROOT, u.pathname); if (fs.existsSync(f)) return Promise.resolve(fs.readFileSync(f)); } return Promise.resolve(Buffer.from('')); }
}
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const P = (name, o) => Object.assign({ name, count: 4, supertype: 'Pokémon', section: 'pokemon', stage: 'basic', tx: 1, types: ['psychic'] }, o);
const T = (name, kind, rtext, o) => Object.assign({ name, count: 4, supertype: 'Trainer', section: 'trainer', sub: [kind], tx: 1, rtext }, o);
const E = name => ({ name, count: 10, supertype: 'Energy', section: 'energy', tx: 1 });
const CARDS = [
  P('Shuppet', { hp: 50, attacks: [{ name: 'Hang Down', cost: ['psychic'], pd: '10', text: '' }] }),
  P('Banette', { hp: 80, stage: 'stage1', evolvesFrom: 'Shuppet', atext: [["Hide 'n' Sneak", "Prevent all effects of your opponent's Pokémon's attacks and Abilities done to this Pokémon. (Damage is not an effect.)"]],
    attacks: [{ name: 'Puppet Pull', cost: ['psychic'], pd: '80', text: 'You may search your deck for a card and put it into your hand. Then, shuffle your deck.' }] }),
  P('Munkidori', { hp: 110, atext: [['Adrena-Brain', "Once during your turn, if this Pokémon has any Darkness Energy attached, you may move up to 3 damage counters from 1 of your Pokémon to 1 of your opponent's Pokémon."]],
    attacks: [{ name: 'Mind Bend', cost: ['psychic', 'colorless'], pd: '60', text: "Your opponent's Active Pokémon is now Confused." }] }),
  P('Fletchinder', { hp: 80, types: ['fire'], stage: 'basic', attacks: [{ name: 'Heat Dive', cost: ['fire'], pd: '70', text: 'This Pokémon also does 10 damage to itself.' }] }),
  T('Risky Ruins', 'stadium', 'Whenever any player puts a Basic non-Darkness Pokémon onto their Bench during their turn, place 2 damage counters on that Pokémon.'),
  T('Pokémon Center Lady', 'supporter', 'Heal 60 damage from 1 of your Pokémon, and it recovers from all Special Conditions.'),
  T('Tasty Rice Ball', 'item', 'Heal 30 damage from your Active Pokémon. For each Tasty Rice Ball card in your discard pile, heal 30 more damage.'),
  E('Basic Psychic Energy'), E('Basic Darkness Energy'), E('Basic Fire Energy'),
  // Two-half Stadium: DLR 94 is the left half, DLR 95 the right half.
  T('Legendary Pyroduct', 'stadium', "Evolution Pokémon in play (both yours and your opponent's) have no Abilities.", { count: 2, set: 'DLR', num: '94' }),
  T('Legendary Pyroduct', 'stadium', "Evolution Pokémon in play (both yours and your opponent's) have no Abilities.", { count: 2, set: 'DLR', num: '95' }),
  // Two copies at once: Transformation Tome (CRI 83).
  T('Transformation Tome', 'item', 'You must play 2 Transformation Tome cards at once. (This effect works one time for 2 cards.)\n \nChoose a Basic Pokémon in your discard pile and switch it with 1 of your Basic Pokémon in play. Any attached cards, damage counters, Special Conditions, turns in play, and any other effects remain on the new Pokémon.', { set: 'CRI', num: '83' }),
];
(async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const errors = []; const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
  const dom = new JSDOM(html, { url: 'https://rdydeck.com/', runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = async (input) => { const url = new URL(String(input && input.url || input), 'https://rdydeck.com/');
        if (url.hostname === 'rdydeck.com') { const f = path.join(ROOT, url.pathname); if (fs.existsSync(f)) return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': 'application/json' } }); }
        return new Response('', { status: 404 }); }; w.Response = Response;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.scrollBy = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
      w.HTMLCanvasElement.prototype.getContext = () => null; try { delete w.indexedDB; } catch (_) {}
      w.requestIdleCallback = fn => setTimeout(fn, 0);
    } });
  const w = dom.window, d = w.document;
  await new Promise(r => setTimeout(r, 3500));
  w.__cards = CARDS;
  w.eval(`(() => { const deck = { id: 'gfchk', name: 'Goldfish check', cards: window.__cards, format: 'standard', enrichVer: ENRICH_VER };
    state.decks.push(deck); state.activeDeckId = 'gfchk'; showScreen('review'); showReviewTab('hand'); setHandMode('gold'); })()`);
  await new Promise(r => setTimeout(r, 300));
  const G = () => w.eval('gf'), body = () => d.getElementById('hand-body').textContent.replace(/\s+/g, ' ');
  // 3.4.6: the Hand tab's mode bar links to Sparring next to Goldfish.
  const spar = d.querySelector('.hm-seg a.hm-spar');
  ok(spar && new URL(spar.getAttribute('href'), 'https://rdydeck.com/').pathname === '/opponent/play.html' && spar.textContent.trim() === 'Sparring (5 Turns)' && /Goldfish \(3 Turns\)/.test(d.querySelector('.hm-seg').textContent), 'the Hand tab links to Sparring (5 Turns) next to Goldfish (3 Turns)');
  // Rig a board: the hand and the top of the deck are set by name.
  const rig = (hand, top) => w.eval(`(() => { const all = gf.hand.concat(gf.deck, gf.prizes); const take = n => { const i = all.findIndex(x => x.card.name === n); return all.splice(i, 1)[0]; };
    gf.hand = ${JSON.stringify(hand)}.map(take); const tp = ${JSON.stringify(top || [])}.map(take); gf.deck = tp.concat(all.slice(6)); gf.prizes = all.slice(0, 6);
    gf.active = null; gf.bench = []; gf.discard = []; gf.stadium = null; gf.turn = 0; gf.log = []; gf.turnOver = false; gf.run = null; gf.needActive = false; renderHand(); })()`);
  const uid = n => w.eval(`(gf.hand.find(x => x.card.name === ${JSON.stringify(n)}) || {}).uid`);
  const mon = n => w.eval(`gfMons().find(m => gfTop(m).card.name === ${JSON.stringify(n)})`);

  // 1. Risky Ruins puts 2 damage counters on a Basic you bench during your turn, not during setup.
  w.eval('gfDeal(false)');
  rig(['Shuppet', 'Munkidori', 'Risky Ruins', 'Shuppet', 'Basic Darkness Energy', 'Basic Psychic Energy', 'Banette'], ['Basic Psychic Energy', 'Tasty Rice Ball', 'Pokémon Center Lady']);
  w.gfPlayBasic(uid('Shuppet'), 'active');
  w.gfEndTurn(); // turn 1
  ok(G().turn === 1, 'turn 1 starts');
  w.gfStadium(uid('Risky Ruins'));
  w.gfPlayBasic(uid('Munkidori'), 'bench');
  ok(mon('Munkidori').dmg === 20, 'Risky Ruins puts 20 damage on a benched Munkidori: ' + mon('Munkidori').dmg);
  w.gfPlayBasic(uid('Shuppet'), 'bench');
  ok(G().bench.length === 2, 'a 50 HP Shuppet benched with Risky Ruins survives with 20');
  const sh2 = G().bench.find(m => m.stack[0].card.name === 'Shuppet');
  ok(sh2 && sh2.dmg === 20, 'second Shuppet took 20');
  ok(/HP/.test(body()) && d.querySelector('.mt-dmg'), 'damage shows on the board');
  // 2. Munkidori moves up to 3 counters off your own Pokémon.
  w.gfAttach(uid('Basic Darkness Energy'), mon('Munkidori').id);
  w.gfAbility(mon('Munkidori').id, 0);
  ok(G().run && G().run.wait && G().run.wait.t === 'moveOff', 'Adrena-Brain asks which Pokémon to move counters from');
  w.gfDoMoveOff(mon('Munkidori').id, 2);
  ok(mon('Munkidori').dmg === 0, 'moved 2 counters off Munkidori');
  // 3. Going second, the Active attacks on turn 1: Shuppet's Hang Down needs Psychic.
  ok(w.eval('gfAttackWhy(gf.active, gfTop(gf.active).card.attacks[0])') === 'Not enough Energy attached.', 'attack needs its Energy');
  // 4. Turn 2: evolve, attach, attack with Puppet Pull, which searches and ends the turn.
  w.gfEndTurn();
  w.gfEvolve(uid('Banette'), G().active.id);
  w.gfAttach(uid('Basic Psychic Energy'), G().active.id);
  ok(w.eval('gfAttackWhy(gf.active, gfTop(gf.active).card.attacks[0])') === '', 'Banette can use Puppet Pull');
  w.gfAttack(0);
  ok(G().run && G().run.wait && G().run.wait.t === 'search', 'Puppet Pull searches the deck');
  w.eval(`(() => { const k = gfKey(gf.deck.find(x => x.card.name === 'Pokémon Center Lady')); gfSearch.pick[k] = 1; gfSearchDone('hand'); })()`);
  ok(G().turnOver && G().hand.some(x => x.card.name === 'Pokémon Center Lady'), 'the card came to hand and the attack ended the turn');
  ok(/Puppet Pull, 80 damage/.test(G().log.map(l => l.s).join(' | ')), 'log: ' + G().log.slice(-4).map(l => l.s).join(' | '));
  // 5. Turn 3: heal with Pokémon Center Lady and Tasty Rice Ball; add counters by hand.
  w.gfEndTurn();
  const ban = G().active; w.gfManDmg(ban.id, 1); w.gfManDmg(ban.id, 1); w.gfManDmg(ban.id, 1);
  ok(ban.dmg === 30, 'three counters added by hand');
  w.gfTrainer(uid('Pokémon Center Lady'));
  ok(G().run && G().run.wait && G().run.wait.t === 'heal', 'Pokémon Center Lady asks which Pokémon to heal');
  w.gfDoHeal(ban.id);
  ok(ban.dmg === 0 && sh2.dmg === 20, 'healed Banette, Shuppet still has 20');
  if (uid('Tasty Rice Ball')) { w.gfManDmg(ban.id, 1); w.gfManDmg(ban.id, 1); w.gfManDmg(ban.id, 1); w.gfManDmg(ban.id, 1);
    w.gfTrainer(uid('Tasty Rice Ball')); ok(ban.dmg === 10, 'Tasty Rice Ball heals 30 from the Active: ' + ban.dmg); w.gfManDmg(ban.id, -1); }
  else ok(false, 'Tasty Rice Ball was not drawn');
  // 6. KO: counters by hand up to HP knock out the Benched Shuppet.
  w.gfManDmg(sh2.id, 1); w.gfManDmg(sh2.id, 1); w.gfManDmg(sh2.id, 1);
  ok(!G().bench.includes(sh2) && /Knocked Out/.test(G().log.map(l => l.s).join(' ')), 'Shuppet is Knocked Out at 50 damage');
  // 7. Tapping a hand card opens its moves.
  w.gfSelect(G().hand[0].uid);
  ok(d.getElementById('x-modal').classList.contains('active') && d.querySelector('#x-modal .gf-sheet'), 'tapping a hand card opens it with its moves');
  w.gfShut();
  // 8. Three turns (3.4.5).
  while (!G().done && G().turn < 3) w.gfEndTurn();
  ok(G().turn === 3 && /Turn 3 of 3/.test(body()), 'turn 3 of 3');
  w.gfEndTurn();
  ok(G().done && /How your 3 turns went/.test(body()), 'the game ends after turn 3');
  // 9. Self damage: Fletchinder's Heat Dive.
  w.eval('gfDeal(false)');
  rig(['Fletchinder', 'Basic Fire Energy', 'Shuppet', 'Shuppet', 'Shuppet', 'Shuppet', 'Munkidori'], []);
  w.gfPlayBasic(uid('Fletchinder'), 'active'); w.gfEndTurn();
  w.gfAttach(uid('Basic Fire Energy'), G().active.id);
  w.gfAttack(0);
  ok(G().active.dmg === 10 && G().turnOver, 'Heat Dive does 10 damage to itself and ends the turn');
  // 10. Legendary Pyroduct: "You cannot play this card by itself. You must combine 2 different Legendary Pyroduct
  // from your hand to play as 1 Stadium card." One half alone can't be played; both go in and out together.
  w.eval('gfDeal(false)');
  rig(['Shuppet', 'Shuppet', 'Shuppet', 'Shuppet', 'Munkidori', 'Basic Fire Energy', 'Basic Fire Energy'], []);
  const halfIn = h => w.eval(`(() => { const all = gf.deck.concat(gf.prizes); const i = all.findIndex(x => x.card.name === 'Legendary Pyroduct' && gfHalfOf(x) === '${h}');
    const x = all[i]; gf.deck = gf.deck.filter(y => y !== x); gf.prizes = gf.prizes.filter(y => y !== x); gf.hand.push(x); return x.uid; })()`);
  w.gfPlayBasic(uid('Shuppet'), 'active'); w.gfEndTurn();
  // The turn's draw can be a two-card play (a Pyroduct half or a Tome): put it back so each check starts with none in hand.
  w.eval(`gf.hand.filter(x => gfHalfOf(x)).forEach(x => { gf.hand.splice(gf.hand.indexOf(x), 1); gf.deck.push(x); })`);
  const L = halfIn('L');
  const offL = w.eval(`gfActions(gf.hand.find(x => x.uid === ${L})).find(a => /Stadium/.test(a.label))`);
  ok(offL && offL.off && offL.why === 'Needs both halves in hand.', 'one half of Legendary Pyroduct alone can not be played: ' + JSON.stringify(offL));
  w.gfStadium(L);
  ok(!G().stadium && G().hand.some(x => x.uid === L), 'playing one half alone does nothing');
  const R = halfIn('R');
  const onL = w.eval(`gfActions(gf.hand.find(x => x.uid === ${L})).find(a => /Stadium/.test(a.label))`);
  ok(onL && !onL.off, 'with both halves in hand it can be played');
  const n0 = G().hand.length; w.gfStadium(L);
  ok(G().stadium && G().stadiumPair && G().hand.length === n0 - 2 && !G().hand.some(x => x.uid === R), 'both halves go into play as one Stadium');
  ok(/Put Legendary Pyroduct in play/.test(G().log.map(l => l.s).join(' | ')), 'the log says Put Legendary Pyroduct in play');
  ok(w.eval('gfHalfOf(gf.stadium)') !== w.eval('gfHalfOf(gf.stadiumPair)'), 'one left half and one right half are in play');
  // 11. Transformation Tome: "You must play 2 Transformation Tome cards at once. (This effect works one time for 2 cards.)"
  const tomeIn = () => w.eval(`(() => { const all = gf.deck.concat(gf.prizes); const x = all.find(y => y.card.name === 'Transformation Tome');
    gf.deck = gf.deck.filter(y => y !== x); gf.prizes = gf.prizes.filter(y => y !== x); gf.hand.push(x); return x.uid; })()`);
  const T1 = tomeIn();
  const playOf = u => w.eval(`gfActions(gf.hand.find(x => x.uid === ${u})).find(a => /^Play/.test(a.label))`);
  const off1 = playOf(T1);
  ok(off1 && off1.off && off1.why === 'Needs 2 copies in hand.', 'one Transformation Tome alone can not be played: ' + JSON.stringify(off1));
  w.gfTrainer(T1);
  ok(G().hand.some(x => x.uid === T1), 'playing one Tome alone does nothing');
  ok(w.eval(`gfHalfOf(gf.hand.find(x => x.uid === ${T1}))`) === 'P', 'Tome is a 2 copies card, not a left or right half');
  const T2 = tomeIn();
  const on1 = playOf(T1);
  ok(on1 && !on1.off, 'with 2 Tomes in hand it can be played');
  const t0 = G().hand.length, dd = G().discard.length; w.gfTrainer(T1);
  ok(G().hand.length === t0 - 2 && !G().hand.some(x => x.uid === T1 || x.uid === T2), 'both Tomes leave the hand in one play');
  ok(G().discard.length >= dd + 1 && G().discard.some(x => x.uid === T2), 'the second Tome goes to the discard pile');
  ok(/Played 2 Transformation Tome/.test(G().log.map(l => l.s).join(' | ')), 'the log says Played 2 Transformation Tome');
  // 12. 3.7.7: Special Energy that provide more, or other types, on some Pokémon. Feedback: Talon Hunt (CC) on
  // Talonflame ex (Stage 2, benched by Excited Dive) with Neo Upper Energy showed as not enough Energy.
  const SE = (name, etext) => ({ name, supertype: 'Energy', section: 'energy', sub: ['special'], tx: 1, etext });
  const NEO = SE('Neo Upper Energy', 'As long as this card is attached to a Pokémon, it provides Colorless Energy. If this card is attached to a Stage 2 Pokémon, this card provides every type of Energy but provides only 2 Energy at a time. ACE SPEC: You can\'t have more than 1 ACE SPEC card in your deck.');
  const IGN = SE('Ignition Energy', 'If this card is attached to 1 of your Pokémon, discard it at the end of your turn. As long as this card is attached to a Pokémon, it provides Colorless Energy. If this card is attached to an Evolution Pokémon, it provides ColorlessColorlessColorless Energy instead.');
  const PRISM = SE('Prism Energy', 'As long as this card is attached to a Pokémon, it provides Colorless Energy. If this card is attached to a Basic Pokémon, this card provides every type of Energy but provides only 1 Energy at a time.');
  const LUM = SE('Luminous Energy', 'As long as this card is attached to a Pokémon, it provides every type of Energy but provides only 1 Energy at a time. If the Pokémon this card is attached to has any other Special Energy attached, this card provides Colorless Energy instead.');
  const TRE = SE("Team Rocket's Energy", "This card can only be attached to a Team Rocket's Pokémon. If this card is attached to anything other than a Team Rocket's Pokémon, discard this card. As long as this card is attached to a Pokémon, it provides 2 in any combination of Psychic Energy and Darkness Energy.");
  const TALON = P('Talonflame ex', { stage: 'stage2', evolvesFrom: 'Fletchinder', types: ['colorless'], hp: 280, sub: ['stage 2', 'ex'],
    attacks: [{ name: 'Talon Hunt', cost: ['colorless', 'colorless'], pd: '150', text: 'You may search your deck for up to 2 cards and put them into your hand. Then, shuffle your deck.' }] });
  const KANG = P('Mega Kangaskhan ex', { types: ['colorless'], hp: 300, sub: ['basic', 'mega', 'ex'] });
  const DUSCLOPS = P('Dusclops', { stage: 'stage1', evolvesFrom: 'Duskull', hp: 90 });
  const ROCKET = P("Team Rocket's Mimikyu", { hp: 70 });
  const pays = (mc, ens, cost) => w.eval(`(() => { const mk = c => ({ uid: 0, card: c }); let u = 9e6;
    const m = { id: -77, stack: [mk(${JSON.stringify(mc)})], energy: ${JSON.stringify(ens)}.map(c => ({ uid: ++u, card: c })) };
    return gfCostMet(m.energy, ${JSON.stringify(cost)}, m); })()`);
  const C2 = ['colorless', 'colorless'];
  ok(pays(TALON, [NEO], C2), 'Neo Upper Energy on a Stage 2 pays Talon Hunt (2 Colorless)');
  ok(pays(TALON, [NEO], ['psychic', 'fire']), 'Neo Upper Energy on a Stage 2 gives 2 of any type');
  ok(!pays(TALON, [NEO], ['colorless', 'colorless', 'colorless']), 'Neo Upper Energy gives only 2 at a time');
  ok(pays(KANG, [NEO], ['colorless']) && !pays(KANG, [NEO], C2) && !pays(KANG, [NEO], ['psychic']), 'Neo Upper Energy on a Basic gives 1 Colorless');
  ok(!pays(DUSCLOPS, [NEO], ['psychic']), 'Neo Upper Energy on a Stage 1 gives Colorless, not every type');
  ok(pays(TALON, [IGN], ['colorless', 'colorless', 'colorless']) && !pays(TALON, [IGN], ['colorless', 'colorless', 'colorless', 'colorless']), 'Ignition Energy on an Evolution Pokémon gives 3 Colorless');
  ok(pays(DUSCLOPS, [IGN], ['colorless', 'colorless', 'colorless']), 'Ignition Energy on a Stage 1 gives 3 Colorless');
  ok(pays(KANG, [IGN], ['colorless']) && !pays(KANG, [IGN], C2), 'Ignition Energy on a Basic gives 1 Colorless');
  ok(pays(KANG, [PRISM], ['fire']) && !pays(TALON, [PRISM], ['fire']) && pays(TALON, [PRISM], ['colorless']), 'Prism Energy gives every type on a Basic only');
  ok(pays(KANG, [LUM], ['fire']) && !pays(KANG, [LUM, IGN], ['fire']) && pays(KANG, [LUM, IGN], C2), 'Luminous Energy gives Colorless next to another Special Energy');
  ok(pays(ROCKET, [TRE], ['psychic', 'darkness']) && pays(ROCKET, [TRE], ['darkness', 'darkness']) && !pays(ROCKET, [TRE], ['fire']) && !pays(ROCKET, [TRE], ['colorless', 'colorless', 'colorless']), "Team Rocket's Energy gives 2, each Psychic or Darkness");
  // The reported board: Talonflame ex Active with Neo Upper Energy on turn 2.
  const why = w.eval(`(() => { const s = { active: gf.active, turn: gf.turn, turnOver: gf.turnOver, first: gf.first, attacked: gf.attacked };
    const m = { id: -78, stack: [{ uid: 9e7, card: ${JSON.stringify(TALON)} }], energy: [{ uid: 9e7 + 1, card: ${JSON.stringify(NEO)} }] };
    gf.active = m; gf.turn = 2; gf.turnOver = false; gf.first = true;
    const r = gfAttackWhy(m, m.stack[0].card.attacks[0]); Object.assign(gf, s); return r; })()`);
  ok(why === '', 'Talonflame ex with Neo Upper Energy can use Talon Hunt: ' + JSON.stringify(why));
  // 13. 3.8.5: Drakloak's Recon Directive (ASC 159) takes 1 of the top 2, so its sheet offers no "Take nothing", and with
  // every card fitting it does not say that cards that do not fit are dimmed. The log keeps every move of the game, and a
  // turn ended with the button says so, as an attack does.
  const DRAK = P('Drakloak', { stage: 'stage1', evolvesFrom: 'Dreepy', types: ['dragon'], hp: 90,
    atext: [['Recon Directive', 'Once during your turn, you may look at the top 2 cards of your deck and put 1 of them into your hand. Put the other card on the bottom of your deck.']] });
  w.eval('gfDeal(false)');
  rig(['Shuppet', 'Basic Psychic Energy', 'Basic Psychic Energy', 'Basic Darkness Energy', 'Basic Fire Energy', 'Tasty Rice Ball', 'Risky Ruins'], ['Basic Psychic Energy', 'Tasty Rice Ball', 'Banette']);
  w.gfPlayBasic(uid('Shuppet'), 'active');
  w.gfEndTurn(); // turn 1
  w.gfAttach(uid('Basic Psychic Energy'), G().active.id);
  w.gfEndTurn(); // turn 2
  ok(G().turn === 2 && G().log.filter(l => l.s === 'Your turn ends').length === 1, 'ending turn 1 with the button is logged: ' + G().log.map(l => l.s).join(' | '));
  w.eval(`(() => { const m = gfNewMon({ uid: 9e8, card: ${JSON.stringify(DRAK)} }); m.turnIn = 0; gf.bench.push(m); renderHand(); })()`);
  w.gfAbility(mon('Drakloak').id, 0);
  const X = d.getElementById('x-modal-inner'), sheetT = (X.querySelector('.modal-hint') || {}).textContent || '', btns = [...X.querySelectorAll('.modal-actions button')].map(b => b.textContent.trim());
  ok(/Pick 1 to put into your hand\./.test(sheetT) && !/dimmed/.test(sheetT), 'Recon Directive sheet copy fits the card: ' + JSON.stringify(sheetT));
  ok(!btns.includes('Take nothing') && btns.includes('Take'), 'Recon Directive offers no Take nothing: ' + JSON.stringify(btns));
  w.gfGridTap(w.eval('gfPickS.cards[0].uid')); w.gfGridDone(true);
  ok(G().log.length > 8 && d.querySelectorAll('#hand-body .gf-log li').length === G().log.length, 'the log shows every move so far (' + G().log.length + ')');
  ok(/^Set up Shuppet/.test(d.querySelector('#hand-body .gf-log li') ? d.querySelector('#hand-body .gf-log li').textContent.replace(/^Setup/, '') : ''), 'the log still shows setup');
  w.eval('gfShut && gfShut()');
  // 14. 3.10.2: Adventure Lantern, read from the card data that lists it as a Pokemon Tool, is played as an Item and
  // finds its two Energy.
  w.__lan = { id: 'me6-90', name: 'Adventure Lantern', supertype: 'Trainer', subtypes: ['Pokémon Tool'],
    rules: ['Search your deck for a Basic Fire Energy card and a Basic Lightning Energy card, reveal them, and put them into your hand. Then, shuffle your deck.'] };
  w.eval(`(() => { const e = TCGEnrich.enrichCard(window.__lan), sub = e.subtypes.map(x => x.toLowerCase());
    const card = { name: e.name, count: 1, supertype: e.supertype, section: 'trainer', sub, rtext: e.rtext, tx: 1 }; window.__kind = gfKind({ card });
    gf.hand.push({ uid: 91e7, card }); gf.deck.push({ uid: 92e7, card: { name: 'Lightning Energy', count: 1, supertype: 'Energy', section: 'energy', tx: 1 } }); gf.turnOver = false; renderHand(); })()`);
  ok(w.__kind === 'item', 'Goldfish reads Adventure Lantern as an Item: ' + w.__kind);
  w.gfTrainer(91e7);
  ok(G().run && G().run.wait && G().run.wait.t === 'search', 'Adventure Lantern searches the deck in Goldfish');
  const had = G().hand.length;
  w.eval(`(() => { ['Lightning Energy', 'Basic Fire Energy'].forEach(n => { const x = gf.deck.find(y => y.card.name === n); if (x) gfSearch.pick[gfKey(x)] = 1; }); gfSearchDone('hand'); })()`);
  ok(G().hand.length === had + 2 && G().hand.slice(-2).map(x => x.card.name).sort().join(',') === 'Basic Fire Energy,Lightning Energy' && G().discard.some(x => x.uid === 91e7),
    'Adventure Lantern puts 1 Fire and 1 Lightning Energy into the hand: ' + G().hand.slice(had).map(x => x.card.name).join(', '));
  w.eval('gfShut && gfShut()');
  ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' / ') : ''));
  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();

// What attacks do in Goldfish, in jsdom: the damage their text counts from your own board, and their effects on your side.
// 1. Every attack in the tournament lists (top-lists.json, rogue-lists.json) is read, apart from the few named in BY_HAND.
// 2. Attacks with each kind of effect are played, with the card text in cards-text.json.
// Needs jsdom: cd tests && npm ci. Then: node tests/attack-effects-check.cjs
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const { JSDOM, VirtualConsole, ResourceLoader } = require(path.join(ROOT, 'tests', 'node_modules', 'jsdom'));
class Local extends ResourceLoader {
  fetch(url) { const u = new URL(url); if (u.hostname === 'rdydeck.com') { const f = path.join(ROOT, u.pathname); if (fs.existsSync(f)) return Promise.resolve(fs.readFileSync(f)); } return Promise.resolve(Buffer.from('')); }
}
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// Read by the player, who finishes them by hand. Each is in a list or two; Goldfish has no Special Conditions.
const BY_HAND = new Set(['Tantrum', 'Voltaic Fist', 'Riptide', 'Take It Easy', 'Re-Brew', 'Gormandizer', 'Collapse', 'Rocket Mirror', 'Strike the Sleeper']);
const LET = { G: 'grass', R: 'fire', W: 'water', L: 'lightning', P: 'psychic', F: 'fighting', D: 'darkness', M: 'metal', C: 'colorless', N: 'dragon', Y: 'fairy' };
const text = J('cards-text.json').cards, cat = new Map(J('cards.json').cards.map(c => [c.s + ' ' + c.no, c]));
const prints = new Map(); J('prints.json').rows.forEach(r => { const al = r.p.concat(r.o || []); al.forEach(k => prints.set(r.n + '|' + k, al)); });
const attacksOf = k => (text[k] || []).filter(l => l[0] === 'K').map(l => ({ name: l[1], text: l[2], cost: [...(l[3] || '')].map(c => LET[c]).filter(Boolean), pd: l[4] || undefined, dmg: parseInt(l[4], 10) || 0 }));
/** A deck card from "PBL 39", as the app stores it. */
const ST = { basic: 'basic', 'stage 1': 'stage1', 'stage 2': 'stage2', 0: 'basic', 1: 'stage1', 2: 'stage2' };
const first = k => cat.has(k) ? k : [].concat(...[...prints].filter(([q]) => q.endsWith('|' + k)).map(([, al]) => al)).find(x => cat.has(x));
const card = (k0, count, o) => { const k = first(k0), c = cat.get(k); if (!c) throw new Error('no card ' + k0);
  return Object.assign({ name: c.n, count: count || 1, supertype: 'Pokémon', section: 'pokemon', resolved: true, stage: ST[String(c.st || 'basic').toLowerCase()] || 'basic', evolvesFrom: c.ef || null, hp: c.hp, tx: 1, set: k.split(' ')[0], num: k.split(' ')[1],
    types: [].concat(c.ty || []).map(t => LET[t] || String(t).toLowerCase()), sub: / ex$/.test(c.n) ? ['ex'] : [], atext: (text[k] || []).filter(l => l[0] === 'A').map(l => [l[1], l[2]]), attacks: attacksOf(k) }, o); };
const E = (t, n) => ({ name: 'Basic ' + t + ' Energy', count: n || 6, supertype: 'Energy', section: 'energy', tx: 1 });
(async () => {
  const errors = []; const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), { url: 'https://rdydeck.com/', runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = async (input) => { const url = new URL(String(input && input.url || input), 'https://rdydeck.com/');
        if (url.hostname === 'rdydeck.com') { const f = path.join(ROOT, url.pathname); if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': 'application/json' } }); }
        return new Response('', { status: 404 }); }; w.Response = Response;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }; w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.scrollBy = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
      w.HTMLCanvasElement.prototype.getContext = () => null; try { delete w.indexedDB; } catch (_) {}
      w.requestIdleCallback = fn => setTimeout(fn, 0);
    } });
  const w = dom.window, d = w.document;
  await new Promise(r => setTimeout(r, 3500));

  // ── 1. every attack in the lists ──
  const lists = Object.values(J('top-lists.json').decks).concat(J('rogue-lists.json').decks).map(x => x.list);
  const seen = new Map();
  for (const l of lists) for (const [, nm, set, num] of l.matchAll(/^\d+ (.+) ([A-Z0-9]{2,4}) (\S+)$/gm)) {
    const k = [set + ' ' + num].concat(prints.get(nm + '|' + set + ' ' + num) || []).find(x => text[x]);
    if (k) attacksOf(k).forEach(a => seen.set(a.name + '|' + a.text, { a, nm, k }));
  }
  const bad = [], dmg = [], silent = [];
  for (const { a, nm } of seen.values()) {
    w.__a = a; const P = JSON.parse(w.eval('(() => { const P = gfAttackPlan(__a); return JSON.stringify({ steps: P.steps, unk: !!(P.dmg && P.dmg.unk), lock: P.lock }); })()'));
    if (!P.steps && !BY_HAND.has(a.name)) bad.push(nm + ', ' + a.name + ': ' + a.text);
    if (P.unk) dmg.push(nm + ', ' + a.name + ': ' + a.text);
    // A cost or effect on your own Energy, hand or deck always leaves a step behind.
    const own = a.text.replace(/your opponent's[^.]*/g, '').match(/\b(discard|shuffle|put|move|attach|search|draw|switch)\b[^.]*\b(this Pokémon|your (?:hand|deck|discard|Benched|Pokémon))\b/i);
    if (own && P.steps && !P.steps.some(s => s.t !== 'dmg' && s.t !== 'coins')) silent.push(nm + ', ' + a.name + ': ' + a.text);
  }
  ok(seen.size > 250, seen.size + ' attacks in ' + lists.length + ' tournament lists');
  ok(!bad.length, 'every one is played, apart from the ones finished by hand' + (bad.length ? ':\n  ' + bad.join('\n  ') : ''));
  ok(!dmg.length, 'every damage text is read' + (dmg.length ? ':\n  ' + dmg.join('\n  ') : ''));
  ok(!silent.length, 'no effect on your own side is passed over without a word' + (silent.length ? ':\n  ' + silent.join('\n  ') : ''));

  // ── 2. playing them ──
  const DECK = [card('PBL 39', 4, { attacks: attacksOf('PBL 39').map(a => Object.assign(a, { dmg: 170, dmgMax: 170, early: 30 })) }), card('PBL 34', 4), card('PBL 33', 4), card('PBL 6', 4), card('PBL 5', 4), E('Psychic', 8), E('Fire', 6), E('Lightning', 6), E('Metal', 6), E('Fighting', 6)];
  w.__deck = DECK; w.__c = {};
  w.eval(`(() => { const deck = { id: 'atk', name: 'Attacks', cards: window.__deck, format: 'standard', enrichVer: ENRICH_VER };
    state.decks.push(deck); state.activeDeckId = 'atk'; showScreen('review'); showReviewTab('hand'); setHandMode('gold'); window.__u = 5e6;
    // A board set by hand: the Active, the Bench, Energy on each, the discard pile and the hand.
    window.__mk = c => ({ uid: ++__u, card: c, g: -1 });
    window.__mon = (c, en) => { const m = gfNewMon(__mk(c)); m.turnIn = 0; (en || []).forEach(e => m.energy.push(__mk(e))); return m; };
    window.__set = o => { gfDeal(false); gf.turn = 2; gf.hand = (o.hand || []).map(__mk); gf.discard = (o.discard || []).map(__mk); gf.active = __mon(o.active, o.en);
      gf.bench = (o.bench || []).map(b => __mon(b[0], b[1])); gf.stadium = o.stadium ? __mk(o.stadium) : null; gf.log = []; gf.run = null; gf.turnOver = false; gf.needActive = false; gf.lastAtk = null;
      if (o.deck) gf.deck = o.deck.map(__mk).concat(gf.deck); if (o.dmg) gf.active.dmg = o.dmg; gf.selMon = gf.active.id; renderHand(); }; })()`);
  const G = () => w.eval('gf'), log = () => G().log.map(l => l.s).join(' | '), set = o => { w.__o = o; w.eval('__set(__o)'); };
  const now = () => (d.querySelector('#hand-body .gf-now') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim();
  const coins = (list, fn) => { const r = w.Math.random; let i = 0; w.Math.random = () => list[Math.min(i++, list.length - 1)] ? 0 : 0.99; try { fn(); } finally { w.Math.random = r; } };
  const press = re => { const b = [...d.querySelectorAll('#hand-body .gf-helper button')].find(x => re.test(x.textContent)); if (b) b.click(); return !!b; };
  const use = n => { const i = w.eval(`gfTop(gf.active).card.attacks.findIndex(a => a.name === ${JSON.stringify(n)})`); if (i < 0) throw new Error('no attack ' + n); w.gfAttack(i); };
  const C = (k, o) => card(k, 1, o), P = E('Psychic', 1), R = E('Fire', 1), L = E('Lightning', 1), M = E('Metal', 1), F = E('Fighting', 1);

  // Dhelmise, the reported card: 30 until 4 Pokemon with Hide 'n' Sneak are in the discard pile. Dhelmise has no Hide 'n' Sneak itself.
  const H = [C('PBL 34'), C('PBL 33'), C('PBL 6'), C('PBL 5')], DH = C('PBL 39');
  set({ active: DH, en: [P], discard: [H[0], H[1], H[2], DH, P] });
  ok(now() === 'Its text does 30 damage right now. It needs 4 and you have 3.', 'Vengeful Anchor with 3 in the discard pile: ' + now());
  w.gfAttack(0); ok(/Dhelmise used Vengeful Anchor, 30 damage to/.test(log()) && G().turnOver, log());
  set({ active: DH, en: [P], discard: H });
  ok(now() === 'Its text does 170 damage right now. It needs 4 and you have 4.', 'and with 4: ' + now());
  w.gfAttack(0); ok(/Vengeful Anchor, 170 damage to your opponent's Active/.test(log()), log());
  // Sinistcha's Matcha Spin needs 6.
  set({ active: C('PBL 6'), en: [P], discard: H });
  ok(now() === 'It would do nothing right now. It needs 6 and you have 4.', 'Matcha Spin with 4: ' + now());
  w.gfAttack(0); ok(/did nothing\. It needs 6 and you have 4/.test(log()), log());
  // The Turn 1 Line's odds say what they leave out.
  w.eval(`handState = null; setHandMode('line')`);
  const li = w.eval(`handLineOptions(findDeck('atk'), handState.groups).findIndex(l => l.name === 'Dhelmise')`);
  ok(li >= 0, 'Dhelmise is a line'); w.eval(`pickHandLine(${li}); lockHandLine()`);
  ok(/Vengeful Anchor at full damage also needs 4 Pokémon with Hide 'n' Sneak in your discard pile, which this does not count\./.test(d.getElementById('hand-body').textContent), 'the Turn 1 Line says the odds do not count the discard pile');
  w.eval(`setHandMode('gold')`);

  // Damage from Energy, the Bench, the hand and damage counters.
  set({ active: C('DLR 84'), en: [R, L, P], bench: [[DH, [R, P]]] });
  use('Storm Emerald'); ok(/Storm Emerald, 150 damage/.test(log()), 'Storm Emerald counts Fire and Lightning on all your Pokémon: ' + log());
  set({ active: C('JTG 56'), en: [P, P], bench: [[DH], [DH], [DH]] });
  ok(/Its text does 80 damage right now\. The part that counts your opponent's side is left out\./.test(now()), 'Full Moon Rondo counts your own Bench and says the rest is left out: ' + now());
  use('Full Moon Rondo'); ok(/Full Moon Rondo, 80\+ damage/.test(log()), log());
  // Coins are flipped, and the damage comes after them.
  const MK = C('MEG 104');
  set({ active: MK, en: [P, P, P] });
  coins([1, 1, 0], () => use('Rapid-Fire Combo')); ok(/Coin flips: 2 heads \| Rapid-Fire Combo did 300 damage/.test(log()), log());
  // Discards that the damage counts.
  const RB = C('TEF 123');
  set({ active: RB, en: [L, F], bench: [[DH, [P]]] }); use('Bellowing Thunder');
  ok(press(/Discard .*Psychic.* from Dhelmise/) && press(/Discard .*Lightning.* from Raging Bolt/) && press(/^Done$/), 'Bellowing Thunder takes Energy from any of your Pokémon');
  ok(/Bellowing Thunder did 140 damage/.test(log()) && G().discard.length === 2 && G().turnOver, log());
  const ME = C('CRI 61');
  set({ active: ME, en: [M, M, M, M] }); use('Metallic Hammer'); ok(press(/Discard/) && !press(/^Skip$|^Done$/) && press(/Discard/) && press(/Discard/), 'Metallic Hammer: once you start, all 3 are discarded');
  ok(/Metallic Hammer did 300 damage/.test(log()) && G().active.energy.length === 1, log());
  set({ active: ME, en: [M, M, M, M] }); use('Metallic Hammer'); press(/^Skip$/); ok(/Metallic Hammer did 150 damage/.test(log()) && G().active.energy.length === 4, 'or none: ' + log());
  // A cost in the same sentence as the damage.
  const key = (n, atk) => [...cat.keys()].find(k => cat.get(k).n === n && attacksOf(k).some(a => a.name === atk));
  set({ active: C(key('Mega Charizard Y ex', 'Explosion Y')), en: [R, R, R, R] });
  use('Explosion Y');
  ok(G().active.energy.length === 1 && G().discard.length === 3 && /280 damage to 1 of your opponent's Pokémon/.test(log()), 'Explosion Y discards 3 Energy: ' + log());
  // Your own side of the board.
  set({ active: C('POR 62'), en: [P, P, P], bench: [[DH]] }); use('Tuck Tail');
  ok(G().needActive && G().hand.length === 4, 'Tuck Tail puts Meowth ex and its cards into your hand'); w.gfPromote(G().bench[0].id);
  ok(G().active.stack[0].card.name === 'Dhelmise' && G().turnOver, 'then a new Active is picked and the turn ends: ' + log());
  const AB = C(key('Abra', 'Teleportation Attack'));
  set({ active: AB, en: [P], bench: [[DH]] }); use('Teleportation Attack'); ok(press(/Switch in Dhelmise/) && G().active.stack[0].card.name === 'Dhelmise' && G().turnOver, 'Teleportation Attack switches: ' + log());
  const LU = C('MEG 77');
  set({ active: LU, en: [F], bench: [[DH], [AB]], discard: [F, F, F, F] }); use('Aura Jab');
  ok(press(/to Dhelmise/) && press(/to Abra/) && press(/to Dhelmise/) && G().bench[0].energy.length === 2 && G().bench[1].energy.length === 1 && G().turnOver, 'Aura Jab spreads 3 Energy over your Bench: ' + log());
  const DU = C(key('Duskull', 'Come and Get You'));
  set({ active: DU, en: [P], discard: [DU, DU, DH] }); use('Come and Get You');
  w.eval(`gfPickS.cards.filter(y => y.card.name === 'Duskull').forEach(y => gfGridTap(y.uid)); gfGridDone(true)`);
  ok(G().bench.length === 2 && G().discard.length === 1, 'Come and Get You benches Duskull from the discard pile: ' + log());
  const FL = C(key('Flareon ex', 'Burning Charge'));
  set({ active: FL, en: [R, R, R], bench: [[DH]] }); use('Burning Charge');
  w.eval(`gfSearch.pick['basic fire energy'] = 2; gfSearchDone('energy')`); press(/to Dhelmise/); press(/to Dhelmise/);
  ok(G().bench[0].energy.length === 2 && G().turnOver, 'Burning Charge attaches 2 from the deck: ' + log());
  const TH = C(key('Iron Thorns ex', 'Volt Cyclone'));
  set({ active: TH, en: [L, L, L], bench: [[DH]] }); use('Volt Cyclone'); ok(press(/^Move .* to Dhelmise/) && G().bench[0].energy.length === 1 && G().active.energy.length === 2, 'Volt Cyclone moves an Energy: ' + log());
  const DW = C(key('Dwebble', 'Ascension')), CR = C([...cat.keys()].find(k => cat.get(k).n === 'Crustle' && attacksOf(k).some(a => a.name === 'Superb Scissors')));
  set({ active: DW, en: [P], deck: [CR] }); use('Ascension'); w.eval(`gfSearch.pick['banette'] = 0; gfSearch.pick['crustle'] = 1; gfSearchDone('evolve')`);
  ok(G().active.stack.length === 2 && G().active.stack[1].card.name === 'Crustle' && G().turnOver, 'Ascension evolves Dwebble from the deck: ' + log());
  // "Can't use attacks" next turn, and attacks that need something in play.
  const NZ = C(key("N's Zekrom", 'Rampaging Thunder'));
  set({ active: NZ, en: [R, L, L, P] }); use('Rampaging Thunder'); w.gfEndTurn();
  ok(/because of the attack it used last turn/.test(w.eval('gfAttackWhy(gf.active, gfTop(gf.active).card.attacks[0])')), "Rampaging Thunder keeps N's Zekrom from attacking next turn");
  const SO = C('MEG 75'); set({ active: SO, en: [F] }); ok(now() === 'It would do nothing right now.', 'Cosmic Beam with no Lunatone: ' + now());
  w.gfAttack(0); ok(/which did nothing/.test(log()), log());
  set({ active: SO, en: [F], bench: [[C('MEG 74')]] }); w.gfAttack(0); ok(/Cosmic Beam, 70 damage/.test(log()), log());
  // Mega Lopunny ex, from the Bench this turn or not.
  const LO = C('PFL 84');
  set({ active: LO, en: [P] }); use('Gale Thrust'); ok(/Gale Thrust, 60 damage/.test(log()), log());
  set({ active: DH, en: [P, P, P], bench: [[LO, [P]]] }); w.gfSwitch(G().bench[0].id); use('Gale Thrust'); ok(/Gale Thrust, 230 damage/.test(log()), log());
  // N's Zoroark ex uses an attack of a Benched N's Pokemon.
  const ZO = C('JTG 98'), RE = C('JTG 116');
  set({ active: ZO, en: [E('Darkness', 1), E('Darkness', 1)], bench: [[RE], [DH]], dmg: 60 }); use('Night Joker');
  ok(!press(/Vengeful Anchor/) && press(/Powerful Rage/) && /Powerful Rage did 120 damage/.test(log()) && G().turnOver, 'Night Joker as Powerful Rage counts the 6 counters on Zoroark: ' + log());
  // 3.11.1: a card that attaches to each of several Benched Pokemon works again the second time it is played.
  const TR = (name, rtext) => ({ name, count: 1, supertype: 'Trainer', section: 'trainer', sub: ['item'], tx: 1, rtext });
  const GT = TR('Test Trumpet', 'Choose up to 2 of your Benched Colorless Pokémon and attach a Basic Energy card from your discard pile to each of them.');
  const KA = C('MEG 104');
  set({ active: DH, bench: [[KA]], hand: [GT, GT], discard: [R, R] });
  for (let i = 0; i < 2; i++) { w.gfTrainer(G().hand[0].uid); press(/^Attach/); }
  ok(G().bench[0].energy.length === 2, 'two Glass Trumpets in a game both attach: ' + log());

  {
  // ── 3. evolving, attaching Special Energy and playing by hand (3.11.2) ──
  const en = (n, k, o) => Object.assign({ name: n, count: 1, supertype: 'Energy', section: 'energy', tx: 1, etext: (text[k] || []).map(l => l[2]).join(' ') }, o);
  const acts = i => w.eval(`gfActions(gf.hand[${i || 0}])`), evo = () => acts().filter(a => /^Evolve /.test(a.label) && !a.off).length;
  const turn = (t, o) => { set(o); G().turn = t; if (o.fresh) w.eval('gfMons().forEach(m => m.turnIn = gf.turn)'); };
  const FL = C('PRE 14'), EX = C('PRE 75'), EV = C('PRE 74'), E2 = C('DLR 78');
  turn(2, { active: EX, hand: [FL] }); ok(evo() === 1, 'Eevee ex evolves into Flareon ex (Rainbow DNA)');
  w.eval('gfEvolve(gf.hand[0].uid, gf.active.id)'); ok(G().active.stack.length === 2 && /Evolved Eevee ex into Flareon ex/.test(log()), log());
  turn(2, { active: EX, hand: [FL], fresh: 1 }); ok(evo() === 0, 'but not the turn it came into play');
  turn(1, { active: EX, hand: [FL] }); ok(evo() === 0, 'nor on your first turn');
  turn(2, { active: EX, hand: [C('ASC 159')] }); ok(evo() === 0 && acts()[0].off, 'and not into Drakloak');
  turn(1, { active: EV, hand: [FL], fresh: 1 }); ok(evo() === 1, 'an Active Eevee with Boosted Evolution evolves on your first turn');
  turn(1, { active: DH, bench: [[EV, []]], hand: [FL], fresh: 1 }); ok(evo() === 0, 'a Benched one does not');
  turn(1, { active: E2, hand: [FL], fresh: 1 }); ok(evo() === 0, 'nor does an Eevee without that Ability');
  turn(1, { active: C('BLK 9'), bench: [[C('JTG 12'), []]], hand: [C('BLK 60')], fresh: 1 }); ok(evo() === 1, 'Karrablast evolves at once with Shelmet in play');
  turn(1, { active: C('BLK 9'), hand: [C('BLK 60')], fresh: 1 }); ok(evo() === 0, 'and not without it');
  const FV = { name: 'Forest of Vitality', count: 1, supertype: 'Trainer', section: 'trainer', subtype: 'Stadium', sub: ['Stadium'], tx: 1, rtext: (text['ASC 188'] || []).map(l => l[2]).join(' ') };
  turn(2, { active: C('MEG 8'), hand: [C('MEG 9')], stadium: FV, fresh: 1 }); ok(evo() === 1, 'Forest of Vitality lets a Grass Pokémon evolve the turn it is played');
  turn(1, { active: C('MEG 8'), hand: [C('MEG 9')], stadium: FV, fresh: 1 }); ok(evo() === 0, 'but not on your first turn');
  turn(2, { active: E2, hand: [FL], stadium: FV, fresh: 1 }); ok(evo() === 0, 'and only Grass Pokémon');

  const TP = en('Telepathic Psychic Energy', 'POR 88'), EN = en('Enriching Energy', 'SSP 191'), JE = en('Jet Energy', 'SSP 252');
  const sheet = () => d.getElementById('x-modal').classList.contains('active');
  const put = (i, id) => w.eval(`gfAttach(gf.hand[${i}].uid, ${id})`);
  turn(2, { active: C('PBL 34'), hand: [TP] }); put(0, G().active.id);
  ok(G().run && G().run.wait.t === 'search' && sheet(), 'Telepathic Psychic Energy on a Psychic Pokémon searches the deck');
  const add = [...d.querySelectorAll('#x-modal .stp-b:not([disabled])')].pop(); if (add) w.eval('(function(){' + add.getAttribute('onclick') + '})()');
  const go4 = d.querySelector('#x-modal .modal-actions .btn-primary:not([disabled])'); if (go4) w.eval('(function(){' + go4.getAttribute('onclick') + '})()');
  ok(!G().run && G().bench.length === 1, 'and the Basic Psychic Pokémon goes on the Bench: ' + log());
  turn(2, { active: C('DLR 78'), hand: [TP] }); put(0, G().active.id); ok(!G().run && G().active.energy.length === 1, 'on a Colorless Pokémon it only attaches');
  turn(2, { active: DH, hand: [EN] }); put(0, G().active.id); ok(!G().run && G().hand.length === 4, 'Enriching Energy draws 4: ' + log());
  turn(2, { active: DH, bench: [[E2, []]], hand: [JE] }); put(0, G().bench[0].id); press(/Switch it into/);
  ok(!G().run && w.eval('gfNm(gfTop(gf.active))') === 'Eevee' && G().bench.length === 1, 'Jet Energy on a Benched Pokémon switches it in: ' + log());
  turn(2, { active: DH, bench: [[E2, []]], hand: [JE] }); put(0, G().active.id); ok(!G().run, 'on the Active it only attaches');

  // The reason an attack is off names the type it lacks.
  const why = () => w.eval('gfAttackWhy(gf.active, gfTop(gf.active).card.attacks.slice(-1)[0])');
  turn(2, { active: C('DLR 84'), en: [P, P, P, P, P] }); ok(why() === 'It still needs Fire Energy attached.' || why() === 'It still needs Lightning Energy attached.', 'with the wrong type attached: ' + why());
  turn(2, { active: C('DLR 84'), en: [] }); ok(why() === 'Not enough Energy attached.', 'with none: ' + why());

  // A card the app cannot follow: Energy and the Active Spot can be done by hand.
  turn(2, { active: DH, bench: [[E2, []]], hand: [P, P] });
  w.eval(`gfStart({ name: 'By hand', text: 'x', steps: null })`);
  ok(acts().filter(a => /^Attach to /.test(a.label)).length === 2, 'by hand, an Energy attaches to either Pokémon');
  w.eval('gfManAttach(gf.hand[0].uid, gf.bench[0].id); gfManAttach(gf.hand[0].uid, gf.bench[0].id); gfSelectMon(gf.bench[0].id)');
  const mk = [...d.querySelectorAll('#hand-body button')].find(b => b.textContent === 'Make Active'); ok(!!mk, 'a Benched Pokémon can be made Active'); if (mk) mk.click();
  w.eval('gfFinish()'); ok(G().active.energy.length === 2 && !G().used.energy && w.eval('gfNm(gfTop(gf.active))') === 'Eevee', 'and the turn goes on with your Energy for the turn left: ' + log());
  }

  // ── 4. every attack in the lists, used on a full board with any choice it offers, three times ──
  const total = () => w.eval(`(() => { const R = gf.run || {}; return gf.hand.length + gf.deck.length + gf.prizes.length + gf.discard.length + gfMons().reduce((n, m) => n + m.stack.length + m.energy.length + (m.tool ? 1 : 0), 0)
    + (gf.stadium ? 1 : 0) + (R.pool || []).length; })()`);
  const odd = []; let played = 0, seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const friends = ['PBL 39', 'PBL 34', 'JTG 116', 'MEG 104', 'MEG 75'].map(k => C(k));
  for (const { a, nm, k } of seen.values()) for (let go = 0; go < 3; go++) {
    const me = C(k), en = a.cost.map(t => E(t === 'colorless' ? 'Psychic' : t[0].toUpperCase() + t.slice(1), 1)).concat(go ? [P, R] : []);
    const same = Object.assign({}, me, { name: nm });
    set({ active: me, en, bench: go === 2 ? [] : friends.slice(go, go + 3).map(c => [c, [P, L]]), discard: [same, same, DH, H[0], P, F, E('Water', 1)], hand: [same, P, DH], stadium: go ? { name: 'Battle Cage', count: 1, supertype: 'Trainer', section: 'trainer', sub: ['stadium'], tx: 1, rtext: '' } : null, dmg: go * 10 });
    const n0 = total(); let why = '';
    try {
      use(a.name); played++;
      for (let i = 0; i < 40 && (G().run || G().needActive); i++) {
        const X = d.getElementById('x-modal'), open = X.classList.contains('active');
        const all = open ? [...X.querySelectorAll('.modal-actions button:not([disabled]), .gf-card:not([disabled]), .stp-b:not([disabled])')] : [...d.querySelectorAll('#hand-body .gf-helper button:not([disabled])')];
        if (!all.length) { why = 'nothing to press'; break; }
        const b = all[rnd(all.length)]; w.eval('(function(){' + b.getAttribute('onclick') + '})()');
      }
      if (G().run || G().needActive) why = why || 'never ends';
      else if (!G().turnOver) why = 'the turn goes on';
      if (total() !== n0) why = 'cards went from ' + n0 + ' to ' + total();
      if (/NaN|undefined|null|\[object/.test(log())) why = log();
      if (G().active && G().bench.includes(G().active)) why = 'Active and Benched at once';
    } catch (e) { why = e.message; }
    if (why) odd.push(nm + ', ' + a.name + ' (' + go + '): ' + why + ' | ' + log());
  }
  ok(played === seen.size * 3 && !odd.length, played + ' attacks played to the end, with every card still there' + (odd.length ? ':\n  ' + odd.slice(0, 30).join('\n  ') : ''));
  ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' / ') : ''));
  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

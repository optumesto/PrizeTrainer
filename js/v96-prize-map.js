// ═══════════ 3.7.4: Prize Map Planner ═══════════
// 6 Dec 2026. Mason's gap map ask: a planner that sets your deck against a top deck and maps the Prize race
// from the cards alone. For each side it lists every Pokémon with its HP, its Prize value (1, 2 for a Pokémon
// ex, 3 for a Mega Evolution Pokémon ex, as the card's rule box says), each attack's printed damage and Energy
// cost, and its Weakness and Resistance. Then, for each player:
//   Knock Outs by Target: for each of the other deck's Pokémon, the attack that Knocks it Out in the fewest
//     hits (fewest Energy on a tie), from the printed damage with Weakness (x2 as printed) and Resistance
//     (as printed) applied, Weakness first. An attack whose text says its damage isn't affected by Weakness or
//     Resistance skips both.
//   Cheapest Prize Trade: the Knock Out that takes the most Prize cards for each hit.
//   Turns to Take 6 Prize Cards: the fewest attacks that add up to 6 Prize cards, each target used no more
//     times than the other deck plays it, one attack a turn, counted from the first attack.
// Printed damage only: "200+", "60x" and damage that hangs on text (coin flips, counters, Energy attached)
// count their printed number and are marked Varies. Abilities, Tools, Stadiums, Special Conditions,
// Bench damage and every other effect are left out, and the screen says so. Opening hands and setup are out
// of scope. Nothing here reads win rates, and nothing here changes Card Strength, Tournament Strength or any
// grade. Display only: nothing here changes a grade. Nothing is stored. No ads on this screen.
//
// Where each card's numbers come from, in order:
//   1. Sparring's card file (opponent/decks.js, every card of the meta tournament lists as the Sparring
//      engine reads it, with Weakness and Resistance), when it holds that exact printing, or for a saved deck
//      the same name with the same HP and attack names (as opponent/own.js matches them).
//   2. The card text the app saves when a card is tapped (js/card-details.js, TCGdex), that printing only.
//      Read for the missing cards when there is a signal, and saved on the device for next time.
//   3. A saved deck's own card data (js/core.js, after js/tcg-enrich.js): HP, Weakness type, Prize value and
//      printed damage, but no Resistance, so those Pokémon say Resistance not read and count none.
// A Pokémon with none of these is left out and named.
//
// Ways in: the home tile, Deck Compare (one button), the deck's Odds tab (one button), and
// rdydeck.com/#prizemap=<top list id> (with the deck on screen as yours).

const pm96 = { me: '', them: '' };            // a source token per side: d:<deck id> or t:<top list id>
const pm96Res = new Map();                    // token -> resolved side, for this visit
let pm96Slot = 'me', pm96Tab = 'top', pm96Q = '';
let pm96Spar = null, _pm96SparP = null;
const PM96_TYPE = /^(grass|fire|water|lightning|psychic|fighting|darkness|metal|fairy|dragon|colorless)$/;

// ─── Card numbers (pure, also run by tests/prize-map-check.mjs) ───

/** Printed damage: its number, and whether the printed number is not the whole story. */
function pm96Dmg(raw, text) {
  const s = String(raw == null ? '' : raw).trim();
  const t = String(text || '');
  const base = parseInt(s, 10) || 0;
  const mark = /[+x×\-]$/i.test(s);
  // Damage the text changes or can cancel: coin flips, "more damage", "for each", "does nothing".
  const words = /flip (?:a|\d+) coins?|more damage|less damage|for each|does nothing/i.test(t);
  return { raw: s, base, varies: base > 0 && (mark || words), noWR: /isn[’']t affected by Weakness or Resistance/i.test(t) };
}

/** Prize cards for a Knock Out: the card's own value when known, else from the name's rule box. */
function pm96Prize(name, given) {
  if (+given >= 1 && +given <= 3) return +given;
  const n = String(name || '');
  if (/^Mega .+ ex$/.test(n)) return 3;
  if (/ ex$/.test(n)) return 2;
  return 1;
}

const pm96Low = a => (Array.isArray(a) ? a : []).map(x => String(x).toLowerCase()).filter(x => x && x !== 'free');
function pm96Atk(name, cost, raw, text) {
  const d = pm96Dmg(raw, text);
  return { name: String(name || ''), cost: pm96Low(cost), raw: d.raw, base: d.base, varies: d.varies, noWR: d.noWR };
}

/** A Sparring engine card record (opponent/decks.js) as a side's Pokémon. */
function pm96FromSpar(r, n, row) {
  return {
    name: r.name, n, set: (row && row.set) || r.set || '', num: (row && row.num) || r.num || '',
    hp: +r.hp || 0, p: pm96Prize(r.name, r.p), types: pm96Low(r.types),
    weak: r.weak && PM96_TYPE.test(String(r.weak.type).toLowerCase()) ? { type: String(r.weak.type).toLowerCase(), x: +r.weak.x || 2 } : null,
    res: r.res && PM96_TYPE.test(String(r.res.type).toLowerCase()) ? { type: String(r.res.type).toLowerCase(), n: Math.abs(+r.res.n) || 30 } : null,
    resQ: false, src: 'spar',
    atks: (r.attacks || []).map(a => pm96Atk(a.name, a.cost, a.dmg, a.text)),
  };
}

/** Card text the app saved from TCGdex (js/card-details.js cd31Trim) as a side's Pokémon. */
function pm96FromTd(f, n, row) {
  const wr = (a, mul) => {
    const w = (Array.isArray(a) ? a : [])[0];
    if (!w || !PM96_TYPE.test(String(w.type).toLowerCase())) return null;
    const v = parseInt(String(w.value || '').replace(/[^\d]/g, ''), 10);
    return mul ? { type: String(w.type).toLowerCase(), x: v || 2 } : { type: String(w.type).toLowerCase(), n: v || 30 };
  };
  const name = (row && row.name) || f.name;
  return {
    name, n, set: (row && row.set) || '', num: (row && row.num) || '',
    hp: +f.hp || 0, p: pm96Prize(name, row && row.prizeValue), types: pm96Low(f.types),
    weak: wr(f.weak, true), res: wr(f.res, false), resQ: false, src: 'text',
    atks: (f.attacks || []).map(a => pm96Atk(a.name, a.cost, a.dmg, a.text)),
  };
}

/** A saved deck's own card data (js/core.js shape). It keeps the Weakness type but no Resistance. */
function pm96FromSaved(c, n) {
  const w = typeof c.weak === 'string' ? c.weak.toLowerCase() : c.weak && c.weak.type ? String(c.weak.type).toLowerCase() : '';
  // Since 3.4 a saved attack keeps its printed damage (pd); left out when nothing is printed. Older saves keep the read number.
  const printed = a => a.pd != null ? String(a.pd) : typeof a.text === 'string' ? '' : a.dmg ? String(a.dmg) : '';
  return {
    name: c.name, n, set: c.set || '', num: c.num || '',
    hp: +c.hp || 0, p: pm96Prize(c.name, c.prizeValue), types: pm96Low(c.types),
    // Every card in today's sets doubles its Weakness.
    weak: PM96_TYPE.test(w) ? { type: w, x: 2 } : null, res: null, resQ: true, src: 'saved',
    atks: (c.attacks || []).map(a => pm96Atk(a.name, a.cost, printed(a), a.text)),
  };
}

/** The damage one attack does to a target in the Active Spot, from the printed number. */
function pm96Hit(atk, by, t) {
  let d = atk.base, w = false, r = false;
  if (d > 0 && !atk.noWR) {
    if (t.weak && by.types.includes(t.weak.type)) { d *= t.weak.x; w = true; }
    if (t.res && by.types.includes(t.res.type)) { d = Math.max(0, d - t.res.n); r = true; }
  }
  return { dmg: d, hits: d > 0 && t.hp > 0 ? Math.ceil(t.hp / d) : Infinity, w, r };
}

/** The attack that Knocks Out this target in the fewest hits: fewest Energy, then most damage, on a tie. */
function pm96Best(attackers, t) {
  let best = null;
  attackers.forEach(a => a.atks.forEach(atk => {
    if (!(atk.base > 0)) return;
    const h = pm96Hit(atk, a, t);
    if (!isFinite(h.hits)) return;
    const x = Object.assign({ by: a, atk }, h);
    if (!best || x.hits < best.hits || (x.hits === best.hits && (atk.cost.length < best.atk.cost.length
      || (atk.cost.length === best.atk.cost.length && x.dmg > best.dmg)))) best = x;
  }));
  return best;
}

/** One player's side of the race: attackers from one deck, targets from the other. */
function pm96Race(attackers, targets) {
  const trades = targets.filter(t => t.hp > 0).map((t, i) => ({ t, i, best: pm96Best(attackers, t) }));
  const rate = x => x.best ? x.t.p / x.best.hits : -1;
  trades.sort((a, b) => rate(b) - rate(a) || (a.best && b.best ? a.best.hits - b.best.hits : 0) || b.t.p - a.t.p || a.i - b.i);
  // The fewest attacks that add up to 6 Prize cards, each target no more times than its deck plays it.
  const items = [];
  trades.forEach(x => { if (x.best) for (let k = 0; k < x.t.n; k++) items.push(x); });
  let dp = [{ turns: 0, kos: 0, pick: [] }, null, null, null, null, null, null];
  items.forEach(x => {
    const nx = dp.slice();
    for (let s = 0; s < 6; s++) {
      const cur = dp[s];
      if (!cur) continue;
      const ns = Math.min(6, s + x.t.p), c = { turns: cur.turns + x.best.hits, kos: cur.kos + 1, pick: cur.pick.concat([x]) };
      const o = nx[ns];
      if (!o || c.turns < o.turns || (c.turns === o.turns && c.kos < o.kos)) nx[ns] = c;
    }
    dp = nx;
  });
  let plan = null;
  if (dp[6]) {
    const steps = [];
    dp[6].pick.forEach(x => { const s = steps.find(y => y.x === x); if (s) s.n++; else steps.push({ x, n: 1 }); });
    plan = { turns: dp[6].turns, kos: dp[6].kos, prizes: dp[6].pick.reduce((a, x) => a + x.t.p, 0), steps };
  }
  const cheap = trades.find(x => x.best) || null;
  return { trades, plan, cheap };
}

if (typeof module === 'object' && module.exports) {
  module.exports = { pm96Dmg, pm96Prize, pm96FromSpar, pm96FromTd, pm96FromSaved, pm96Hit, pm96Best, pm96Race };
}

// ─── Reading a deck ───

/** Sparring's card file, loaded once (opponent/decks.js sets window.RdyOppDecks). */
function pm96SparLoad() {
  if (pm96Spar) return Promise.resolve(pm96Spar);
  if (typeof window !== 'undefined' && window.RdyOppDecks && window.RdyOppDecks.cards) return Promise.resolve(pm96Spar = window.RdyOppDecks.cards);
  if (_pm96SparP) return _pm96SparP;
  _pm96SparP = new Promise(res => {
    let done = false;
    const end = () => { if (done) return; done = true; pm96Spar = (window.RdyOppDecks && window.RdyOppDecks.cards) || null; res(pm96Spar); };
    try {
      const s = document.createElement('script');
      s.src = typeof rdFile === 'function' ? rdFile('opponent/decks.js') : 'opponent/decks.js';
      s.onload = end; s.onerror = end;
      document.head.appendChild(s);
      setTimeout(end, 9000);
    } catch (_) { end(); }
  }).finally(() => { _pm96SparP = null; });
  return _pm96SparP;
}

const pm96Names = a => (a || []).map(x => x && x.name).join('|');
/** The Sparring record for one list row, when it is that same card. */
function pm96SparFor(row, K, saved) {
  if (!K) return null;
  const k = K[row.name + ' (' + row.set + ' ' + row.num + ')'];
  if (k && k.cat === 'pokemon') return k;
  const r = K[row.name];
  if (!r || r.cat !== 'pokemon') return null;
  if (row.set && r.set === row.set && String(r.num) === String(row.num)) return r;
  // A saved deck's card with the same HP and attacks is the same card in another printing.
  if (saved && row.hp && +row.hp === +r.hp && row.attacks && row.attacks.length && pm96Names(row.attacks) === pm96Names(r.attacks)) return r;
  return null;
}

/** Each Pokémon of a list as a side's record: { recs, unread, wait }. */
async function pm96Read(rows, saved) {
  const K = await pm96SparLoad();
  const mons = rows.filter(c => c && c.count > 0 && c.name && (typeof cardCategory === 'function' ? cardCategory(c) === 'pokemon' : c.section === 'pokemon'));
  const recs = new Array(mons.length).fill(null), need = [];
  mons.forEach((c, i) => {
    const r = pm96SparFor(c, K, saved);
    if (r) { recs[i] = pm96FromSpar(r, +c.count, c); return; }
    const f = typeof cd31Saved === 'function' ? cd31Saved(c) : null;
    if (f && !f.other && f.hp) { recs[i] = pm96FromTd(f, +c.count, c); return; }
    need.push(i);
  });
  const online = !(typeof navigator !== 'undefined' && navigator.onLine === false) && typeof cd31Fetch === 'function';
  for (let k = 0; k < need.length; k += 4) {
    await Promise.all(need.slice(k, k + 4).map(async i => {
      const c = mons[i];
      let f = null;
      if (online) { try { f = await cd31Fetch(c); } catch (_) { f = null; } }
      if (f && !f.other && f.hp) recs[i] = pm96FromTd(f, +c.count, c);
      else if (saved && c.supertype && +c.hp) recs[i] = pm96FromSaved(c, +c.count);
    }));
  }
  const unread = mons.filter((c, i) => !recs[i]).map(c => c.name);
  return { recs: recs.filter(Boolean), unread, wait: unread.length > 0 && !online };
}

async function pm96Resolve(tok) {
  const m = /^([dt]):(.+)$/.exec(tok || '');
  if (!m) return { x: 'gone' };
  try {
    if (m[1] === 'd') {
      const deck = typeof findDeck === 'function' ? findDeck(m[2]) : null;
      if (!deck) return { x: 'gone' };
      return Object.assign({ name: deck.name, sub: 'Your Deck' }, await pm96Read(deck.cards || [], true));
    }
    if (typeof td91Load === 'function') await td91Load();
    const t = typeof td91Deck === 'function' ? td91Deck(m[2]) : null;
    if (!t) return { x: 'gone' };
    return Object.assign({ name: t.name, sub: 'Top List' }, await pm96Read(parseDeckList(t.list), false));
  } catch (e) { console.warn('[prize map]', e); return { x: 'err' }; }
}

// ─── The screen ───
function openPrizeMap(me, them) {
  if (me != null) pm96.me = me;
  if (them != null) pm96.them = them;
  // A saved deck may have changed since it was read here, so read it again.
  [...pm96Res.keys()].forEach(k => { if (/^d:/.test(k)) pm96Res.delete(k); });
  if (!pm96.me && state.activeDeckId && findDeck(state.activeDeckId)) pm96.me = 'd:' + state.activeDeckId;
  try { if (typeof ms94Load === 'function') ms94Load(); } catch (_) {}
  try { if (typeof td91Load === 'function') td91Load().then(() => pm96Redraw()); } catch (_) {}
  showScreen('prizemap');
  pm96Render();
  pm96Fill();
}
function pm96Redraw() {
  const s = document.getElementById('screen-prizemap');
  if (s && s.classList.contains('active')) pm96Render();
}
function pm96Fill() {
  [pm96.me, pm96.them].forEach(tok => {
    if (!tok || pm96Res.has(tok)) return;
    pm96Res.set(tok, { busy: true });
    pm96Resolve(tok).then(r => { pm96Res.set(tok, r); pm96Redraw(); });
  });
}

function pm96SlotHtml(slot) {
  const tok = pm96[slot], r = tok ? pm96Res.get(tok) : null, L = slot === 'me' ? 'Your Deck' : 'Their Deck', cls = slot === 'me' ? 'cp95-a' : 'cp95-b';
  if (!tok) return `<button type="button" class="cp95-slot ${cls} cp95-new" onclick="pm96Pick('${slot}')"><span class="cp95-k">${L}</span><span class="cp95-add"><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg><span>Pick a Deck</span></span></button>`;
  const nm = r && r.name ? `<span class="cp95-sn" data-no-tr>${esc(r.name)}</span>` : `<span class="cp95-sn">${r && r.x ? 'This list is gone.' : 'Loading…'}</span>`;
  return `<button type="button" class="cp95-slot ${cls}" onclick="pm96Pick('${slot}')" aria-label="${L}"><span class="cp95-k">${L}</span>${nm}
    ${r && r.sub ? `<span class="cp95-sub">${esc(r.sub)}</span>` : ''}<span class="cp95-chg">Change</span></button>`;
}
function pm96Render() {
  const el = document.getElementById('prizemap-body');
  if (!el) return;
  const top = `<div class="cp95-slots">${pm96SlotHtml('me')}<button type="button" class="icon-btn cp95-swap" onclick="pm96Swap()" aria-label="Swap" title="Swap"><svg class="ic"><use href="#i-compare"/></svg></button>${pm96SlotHtml('them')}</div>`;
  const A = pm96.me && pm96Res.get(pm96.me), B = pm96.them && pm96Res.get(pm96.them);
  let body = '';
  if (!pm96.me || !pm96.them) body = `<p class="ms94-lead">Pick your deck and a top deck. See which Pokémon each side Knocks Out in the fewest hits, and how many turns each side needs to take all 6 Prize cards.</p>`;
  else if (!A || !B || A.busy || B.busy) body = `<p class="ms94-note" aria-live="polite">Reading card data…</p>`;
  else if (A.x || B.x) body = `<p class="ms94-note">${A.x === 'err' || B.x === 'err' ? 'Something went wrong reading one of the lists.' : 'One of the lists is gone. Pick another.'}</p>`;
  else {
    try { body = pm96Body(A, B); } catch (e) { console.warn('[prize map]', e); body = `<p class="ms94-note">Something went wrong drawing the plan.</p>`; }
  }
  el.innerHTML = `<div class="ms94-wrap cp95-wrap pm96">${top}${body}</div>`;
}
function pm96Swap() { const t = pm96.me; pm96.me = pm96.them; pm96.them = t; pm96Render(); pm96Fill(); }

// ─── Picking a deck ───
const PM96_TABS = [['mine', 'Your Decks'], ['top', 'Top Decks']];
function pm96Pick(slot) {
  pm96Slot = slot === 'them' ? 'them' : 'me';
  pm96Tab = pm96Slot === 'me' && state.decks.length ? 'mine' : 'top';
  pm96Q = '';
  openSheet(pm96SheetHtml());
  if (pm96Tab === 'top' && typeof td91Data !== 'undefined' && !td91Data) td91Load().then(() => pm96SheetDraw());
}
function pm96SheetDraw() {
  const m = document.getElementById('x-modal');
  const box = m && m.classList.contains('active') && document.getElementById('pm96-sheet');
  if (box) box.outerHTML = pm96SheetHtml();
}
function pm96SetTab(t) {
  pm96Tab = t === 'mine' ? 'mine' : 'top';
  pm96SheetDraw();
  if (pm96Tab === 'top' && !td91Data) td91Load().then(() => pm96SheetDraw());
}
const pm96Row = (tok, nameHtml, other) => `<li><button type="button" class="cp95-opt${tok === other ? ' cp95-dim' : ''}" onclick="pm96Use('${esc(tok)}')">${nameHtml}</button></li>`;
const pm96Norm = s => (typeof mu60Norm === 'function' ? mu60Norm(s) : String(s || '').toLowerCase());
function pm96TopRows(ids, other) {
  if (!ids.length) return `<li class="cp95-empty">No deck matches that search.</li>`;
  return ids.map(id => pm96Row('t:' + id, `<span class="cp95-nm" data-no-tr>${esc(td91Data.decks[id].name)}</span>`, other)).join('');
}
function pm96SheetHtml() {
  const other = pm96Slot === 'me' ? pm96.them : pm96.me;
  const tabs = `<div class="td90-tabs cp95-tabs" role="group" aria-label="Pick a Deck">${PM96_TABS.map(([k, n]) => `<button type="button" aria-pressed="${k === pm96Tab}" onclick="pm96SetTab('${k}')">${n}</button>`).join('')}</div>`;
  let body = '';
  if (pm96Tab === 'mine') {
    body = !state.decks.length ? `<p class="cp95-empty">No saved decks yet. Pick a top deck.</p>`
      : `<ul class="cp95-opts">${state.decks.map(d => pm96Row('d:' + d.id, `<span class="cp95-nm" data-no-tr>${esc(d.name)}</span>`, other)).join('')}</ul>`;
  } else if (!td91Data) {
    body = `<p class="cp95-empty">${typeof _td91Load !== 'undefined' && !_td91Load ? 'Top lists did not load. Check your connection.' : 'Loading…'}</p>`;
  } else {
    // The decks played most (meta-stats.json, in the Matchup Grid's order) first, as a grid.
    const most = (typeof ms94 !== 'undefined' && ms94 && Array.isArray(ms94.ids) ? ms94.ids : []).filter(id => td91Data.decks[id]);
    const grid = most.length ? `<div class="pm96-gh">Played Most</div><div class="pm96-grid">${most.map(id => `<button type="button" class="pm96-tile${'t:' + id === other ? ' cp95-dim' : ''}" onclick="pm96Use('t:${esc(id)}')" data-no-tr>${esc(td91Data.decks[id].name)}</button>`).join('')}</div>` : '';
    const q = pm96Norm(pm96Q);
    const ids = Object.keys(td91Data.decks).filter(id => !q || pm96Norm(td91Data.decks[id].name).includes(q));
    body = `${grid}<div class="pm96-gh">All Top Decks</div><input type="text" enterkeyhint="search" class="cp95-q" id="pm96-q" placeholder="Search Decks" aria-label="Search Decks" value="${esc(pm96Q)}" oninput="pm96Find(this.value)">
      <ul class="cp95-opts" id="pm96-top">${pm96TopRows(ids, other)}</ul>`;
  }
  return `<div id="pm96-sheet"><div class="modal-title">${pm96Slot === 'me' ? 'Pick Your Deck' : 'Pick Their Deck'}</div>${tabs}<div class="cp95-pick">${body}</div></div>`;
}
function pm96Find(v) {
  pm96Q = String(v || '').slice(0, 40);
  const ul = document.getElementById('pm96-top');
  if (!ul || !td91Data) return;
  const q = pm96Norm(pm96Q), other = pm96Slot === 'me' ? pm96.them : pm96.me;
  ul.innerHTML = pm96TopRows(Object.keys(td91Data.decks).filter(id => !q || pm96Norm(td91Data.decks[id].name).includes(q)), other);
}
function pm96Use(tok) {
  if (!/^[dt]:./.test(tok || '')) return;
  pm96[pm96Slot] = tok;
  try { closeSheet(); } catch (_) {}
  const s = document.getElementById('screen-prizemap');
  if (!s || !s.classList.contains('active')) showScreen('prizemap');
  pm96Render();
  pm96Fill();
}

// ─── Drawing the plan ───
const PM96_CSS = { grass: 'grass', fire: 'fire', water: 'water', lightning: 'electric', psychic: 'psychic', fighting: 'fighting', darkness: 'dark', metal: 'metal', dragon: 'dragon', fairy: 'fairy' };
const pm96Cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
const pm96Dot = t => { const v = PM96_CSS[t]; return `<i class="cd31-e${v ? '' : ' c'}"${v ? ` style="--t:var(--${v})"` : ''} title="${esc(pm96Cap(t))}"></i>`; };
const pm96Cost = cost => cost.length ? `<span class="cd31-cost" data-no-tr role="img" aria-label="${esc(cost.map(pm96Cap).join(', '))}">${cost.map(pm96Dot).join('')}</span>` : '<span class="pm96-free">Free</span>';
const pm96Nm = r => `<b data-no-tr>${esc(r.name)}</b>`;
const pm96Hits = n => `<b>${n}</b> <span>${n === 1 ? 'hit' : 'hits'}</span>`;
const pm96Pz = n => `<b>${n}</b> <span>${n === 1 ? 'Prize card' : 'Prize cards'}</span>`;
const pm96Atn = x => `<span class="pm96-atk"><span data-no-tr>${esc(x.by.name)}</span>: <span data-no-tr>${esc(x.atk.name)}</span></span>`;
const PM96_SEP = '<span class="pm96-sep" aria-hidden="true">·</span>';

function pm96Body(A, B) {
  const me = pm96Race(A.recs, B.recs), them = pm96Race(B.recs, A.recs);
  let h = '';
  // Turns to take 6 Prize cards, side by side.
  const big = (R, who, cls) => `<div class="pm96-big ${cls}"><span class="cp95-k">${who}</span>
    ${R.plan ? `<b class="pm96-n">${R.plan.turns}</b><span class="pm96-u">${R.plan.turns === 1 ? 'turn' : 'turns'}</span>` : `<b class="pm96-n pm96-na">N/A</b><span class="pm96-u">Not with printed damage</span>`}</div>`;
  let say = '';
  if (me.plan && them.plan) say = me.plan.turns === them.plan.turns ? 'Even: both sides need the same number of turns.' : me.plan.turns < them.plan.turns ? 'You are faster.' : 'They are faster.';
  h += `<section class="cp95-sec"><h3 class="cp95-h">Turns to Take 6 Prize Cards</h3>
    <div class="pm96-bigs">${big(me, 'You', 'cp95-a')}${big(them, 'Them', 'cp95-b')}</div>
    ${say ? `<p class="cp95-say">${say}</p>` : ''}
    <p class="ms94-note">Counts printed damage only. Abilities, Tools, Stadiums and other effects are left out.</p>
    <p class="ms94-note">Turns are counted from the first attack, one attack a turn. Opening hands and setup are not counted. Best case: each target is in play and can be brought to the Active Spot.</p></section>`;

  // The cheapest Prize trade and the plan, for each side.
  const plan = (R, cls, title) => {
    let s = `<div class="pm96-col ${cls}"><h4 class="pm96-h4">${title}</h4>`;
    if (R.cheap) {
      const c = R.cheap.best;
      s += `<div class="pm96-cheap"><span class="pm96-ck">Cheapest Prize Trade</span>
        <span class="pm96-ct">${pm96Atn(c)} <span class="pm96-to" aria-hidden="true">→</span> ${pm96Nm(R.cheap.t)}</span>
        <span class="pm96-cn">${pm96Hits(c.hits)} ${PM96_SEP} ${pm96Pz(R.cheap.t.p)}</span></div>`;
    }
    if (!R.plan) s += `<p class="cp95-say">Printed damage alone can't take all 6 Prize cards.</p>`;
    else {
      s += `<div class="o-table-wrap"><table class="o-table pm96-t"><thead><tr><th>Knock Out</th><th>Hits</th><th>Prizes</th></tr></thead><tbody>
        ${R.plan.steps.map(st => `<tr><td>${st.n > 1 ? `<span class="pm96-x">${st.n}x</span> ` : ''}${pm96Nm(st.x.t)}<span class="o-sub">${pm96Atn(st.x.best)}</span></td>
          <td>${st.n * st.x.best.hits}</td><td>${st.n * st.x.t.p}</td></tr>`).join('')}
        <tr class="pm96-tot"><td>Total</td><td>${R.plan.turns}</td><td>${R.plan.prizes}</td></tr></tbody></table></div>`;
    }
    return s + '</div>';
  };
  h += `<section class="cp95-sec"><h3 class="cp95-h">Best Plan</h3><div class="pm96-two">${plan(me, 'cp95-a', 'Your Plan')}${plan(them, 'cp95-b', 'Their Plan')}</div></section>`;

  // Every target: the attack that Knocks it Out in the fewest hits.
  const map = (R, cls, title) => `<div class="pm96-col ${cls}"><h4 class="pm96-h4">${title}</h4><div class="o-table-wrap"><table class="o-table pm96-t"><thead><tr><th>Target</th><th>Best Attack</th><th>Hits</th></tr></thead><tbody>
    ${R.trades.map(x => `<tr><td>${pm96Nm(x.t)}<span class="o-sub"><b>${x.t.hp}</b> <span>HP</span> ${PM96_SEP} ${pm96Pz(x.t.p)}</span></td>
      <td class="pm96-l">${x.best ? `${pm96Atn(x.best)}<span class="o-sub"><b>${x.best.dmg}</b> <span>damage</span>${x.best.w ? ' <span class="pm96-tag">Weakness</span>' : ''}${x.best.r ? ' <span class="pm96-tag">Resistance</span>' : ''}${x.best.atk.varies ? ' <span class="pm96-v">Varies</span>' : ''}</span>` : '<span class="pm96-none">No Knock Out</span>'}</td>
      <td>${x.best ? x.best.hits : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
  h += `<section class="cp95-sec"><h3 class="cp95-h">Knock Outs by Target</h3><div class="pm96-two">${map(me, 'cp95-a', 'You Attack')}${map(them, 'cp95-b', 'They Attack')}</div></section>`;

  // Each side's Pokémon.
  const wr = (v, k) => v ? `<span class="pm96-wr">${pm96Dot(v.type)}<span>${k === 'w' ? '×' + v.x : '-' + v.n}</span></span>` : '<span class="pm96-none">None</span>';
  const mons = (S, cls, title) => {
    const dup = new Set(S.recs.filter((r, i) => S.recs.findIndex(q => q.name === r.name) !== i).map(r => r.name));
    return `<div class="pm96-col ${cls}"><h4 class="pm96-h4">${title}</h4><div class="o-table-wrap"><table class="o-table pm96-t pm96-mons"><thead><tr><th>Pokémon</th><th>HP</th><th>Prizes</th><th>Weakness</th><th>Resistance</th></tr></thead><tbody>
    ${S.recs.map(r => `<tr><td><span class="pm96-x">${r.n}</span> ${pm96Nm(r)}${dup.has(r.name) && r.set ? ` <span class="pm96-set" data-no-tr>${esc(r.set + ' ' + r.num)}</span>` : ''}
      ${r.atks.map(a => `<span class="pm96-ar">${pm96Cost(a.cost)}<span class="pm96-an" data-no-tr>${esc(a.name)}</span><span class="pm96-d">${a.base > 0 ? `<b data-no-tr>${esc(a.raw)}</b>${a.varies ? ' <span class="pm96-v">Varies</span>' : ''}` : '<span class="pm96-none">Effect</span>'}</span></span>`).join('')}</td>
      <td>${r.hp}</td><td>${r.p}</td><td>${wr(r.weak, 'w')}</td><td>${r.resQ ? '<span class="pm96-none">Not read</span>' : wr(r.res, 'r')}</td></tr>`).join('')}</tbody></table></div></div>`;
  };
  h += `<section class="cp95-sec"><h3 class="cp95-h">Pokémon</h3><div class="pm96-two">${mons(A, 'cp95-a', 'Your Pokémon')}${mons(B, 'cp95-b', 'Their Pokémon')}</div>
    <p class="ms94-note">Varies: the printed number is counted, but coin flips, counters or other card text can change the damage. Weakness and Resistance as printed, Weakness first (Pokémon TCG Rulebook).</p></section>`;

  // Expert: every attack against every target.
  const grid = (atk, tgt, cls, title) => {
    const cols = tgt.recs.filter(t => t.hp > 0);
    const rows = [];
    atk.recs.forEach(a => a.atks.forEach(x => { if (x.base > 0) rows.push([a, x]); }));
    if (!rows.length || !cols.length) return `<div class="pm96-col ${cls}"><h4 class="pm96-h4">${title}</h4><p class="ms94-note">No attack with printed damage.</p></div>`;
    return `<div class="pm96-col ${cls}"><h4 class="pm96-h4">${title}</h4><div class="gr94-wrap"><table class="gr94 pm96-g"><thead><tr><th class="gr94-c0">Attacks</th>${cols.map(t => `<th class="gr94-ch"><span data-no-tr>${esc(t.name)}</span></th>`).join('')}</tr></thead><tbody>
      ${rows.map(([a, x]) => `<tr><th class="gr94-c0"><span data-no-tr>${esc(a.name)}</span><span class="o-sub"><span data-no-tr>${esc(x.name)}</span> <b data-no-tr>${esc(x.raw)}</b></span></th>${cols.map(t => {
        const k = pm96Hit(x, a, t);
        return `<td class="${k.hits === 1 ? 'pm96-k1' : k.hits === 2 ? 'pm96-k2' : ''}">${isFinite(k.hits) ? k.hits : ''}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  };
  h += `<section class="cp95-sec xp94"><h3 class="cp95-h">Hits to Knock Out, Every Attack</h3><div class="pm96-one">${grid(A, B, 'cp95-a', 'You Attack')}${grid(B, A, 'cp95-b', 'They Attack')}</div>
    <p class="ms94-note">Each cell is the hits that attack needs to Knock Out that Pokémon from full HP, from the printed damage with Weakness and Resistance. A blank cell is no Knock Out.</p></section>`;

  // What was not read.
  const notes = [];
  [[A, 'Your Deck'], [B, 'Their Deck']].forEach(([S, who]) => {
    const q = [...new Set(S.recs.filter(r => r.resQ).map(r => r.name))];
    if (q.length) notes.push(`<p class="ms94-note"><span>${who}:</span> <span>Resistance not read for</span> <span data-no-tr>${esc(q.join(', '))}</span><span>.</span> <span>Counted as none.</span></p>`);
    if (S.unread.length) notes.push(`<p class="ms94-note"><span>${who}:</span> <span>Card data not read for</span> <span data-no-tr>${esc([...new Set(S.unread)].join(', '))}</span><span>.</span> <span>Left out.</span>${S.wait ? ' <span>Connect once to read them.</span>' : ''}</p>`);
  });
  // 3.8.5: the card shows in both modes and follows the switch (md94Set), as on Deck Compare. It kept reading Casual Mode.
  if (typeof md94Expert === 'function') {
    const x = md94Expert(), cas = 'Expert Mode adds the hits every attack needs against every Pokémon.', exp = 'The hits every attack needs are showing.';
    h += `<div class="md94-card" data-cas="${esc(cas)}" data-exp="${esc(exp)}"><div class="md94-top"><span class="md94-h">${x ? 'Expert Mode' : 'Casual Mode'}</span>${md94Seg()}</div>
    <p class="md94-p">${x ? exp : cas}</p></div>`;
  }
  h += notes.join('') + `<p class="ms94-note">From card text only. Nothing here uses win rates or changes a grade. Nothing is saved.</p>`;
  return h;
}

// ─── Ways in ───
// Deck Compare: one button. A saved deck or top list in Deck A is yours, one in Deck B is theirs.
if (typeof cp95Body === 'function') {
  const _cb96 = cp95Body;
  cp95Body = function () {
    let h = _cb96.apply(this, arguments);
    try {
      const ok = t => (/^[dt]:/.test(t || '') ? `'${esc(t)}'` : 'null');
      h += `<p class="pm96-way"><button type="button" class="btn btn-sm pm96-open" onclick="openPrizeMap(${ok(cp95.a)}, ${ok(cp95.b)})"><svg class="ic" aria-hidden="true"><use href="#i-target"/></svg>Prize Map Planner</button></p>`;
    } catch (_) {}
    return h;
  };
}
// The deck's Odds tab: one button, with this deck as yours.
if (typeof renderOdds === 'function') {
  const _ro96 = renderOdds;
  renderOdds = function () {
    const r = _ro96.apply(this, arguments);
    try {
      const el = document.getElementById('odds-body');
      if (el && state.activeDeckId && el.querySelector('.o-tiles') && !el.querySelector('.pm96-open')) el.insertAdjacentHTML('beforeend',
        `<p class="pm96-way"><button type="button" class="btn btn-sm pm96-open" onclick="openPrizeMap('d:${esc(state.activeDeckId)}')"><svg class="ic" aria-hidden="true"><use href="#i-target"/></svg>Prize Map Planner</button></p>`);
    } catch (_) {}
    return r;
  };
}

// rdydeck.com/#prizemap or #prizemap=<top list id>.
function pm96Hash() {
  const m = /^#prizemap(?:=([a-z0-9-]{1,60}))?$/.exec(location.hash || '');
  if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  openPrizeMap(null, m[1] ? 't:' + m[1] : null);
}
if (typeof module === 'undefined' && typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('hashchange', pm96Hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(pm96Hash, 450));
  else setTimeout(pm96Hash, 450);
}

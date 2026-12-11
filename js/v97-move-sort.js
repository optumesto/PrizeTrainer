// 3.7.10: move and sort cards while checking prizes, and in the Quickest Win hand.
// Mason asked: "Allow cards to be moved/sorted during prize checking and mini game".
// Only the order cards are shown in changes. Scoring reads pile totals and guesses, never this order,
// and nothing here touches the Prize cards, so moving or sorting can't change a score or show an answer.

/* ═══════════ Prize game viewer (Prize Check, deck Play, drills, Table Check, tournaments) ═══════════ */

const MV97_SORTS = ['shuffled', 'list', 'alpha'];
// 3.7.12: once a card is moved by hand the label says Custom Order; the next tap starts over at Shuffled.
const MV97_SORT_NAME = { shuffled: 'Shuffled', list: 'Deck List', alpha: 'A to Z', custom: 'Custom Order' };

/** A new deal gives game.visible a new array, so that is when the order, sort and moving card reset. */
function mv97Sync() {
  if (typeof game === 'undefined' || !Array.isArray(game.visible)) return false;
  if (game._mvVis !== game.visible) {
    game._mvVis = game.visible;
    game._mvDealt = game.visible.slice();
    game._mvSort = 'shuffled';
    game._mvCard = null;
    game._mvTold = false;
  }
  return true;
}

function mv97Name(c) {
  const n = c && (c.apiName || c.name) || '';
  return (typeof cn23 === 'function' ? cn23(n) : n).toLowerCase();
}

/** Sorts game.visible in place, so every other reference to the array stays good. */
function mv97Apply(mode) {
  const v = game.visible, dealt = game._mvDealt || v.slice();
  const di = new Map(dealt.map((c, i) => [c, i]));
  const at = c => (di.has(c) ? di.get(c) : 1e6);
  if (mode === 'shuffled') { v.sort((a, b) => at(a) - at(b)); return; }
  if (mode === 'alpha') { v.sort((a, b) => mv97Name(a).localeCompare(mv97Name(b)) || at(a) - at(b)); return; }
  // Deck List: Pokémon, then Trainer, then Energy, each in the deck's own list order.
  const deck = typeof findDeck === 'function' && typeof state !== 'undefined' ? findDeck(state.activeDeckId) : null;
  const li = new Map();
  ((deck && deck.cards) || []).forEach((c, i) => { const k = mv97Name(c); if (!li.has(k)) li.set(k, i); });
  const cat = { pokemon: 0, trainer: 1, energy: 2 };
  const ci = c => { const k = typeof cardCategory === 'function' ? cardCategory(c) : ''; return k in cat ? cat[k] : 1; };
  const pos = c => { const k = mv97Name(c); return li.has(k) ? li.get(k) : 1e5; };
  v.sort((a, b) => ci(a) - ci(b) || pos(a) - pos(b) || at(a) - at(b));
}

function mv97Sort() {
  if (!mv97Sync() || !game.visible.length) return;
  game._mvCard = null;
  game._mvSort = MV97_SORTS[(MV97_SORTS.indexOf(game._mvSort) + 1) % MV97_SORTS.length];
  mv97Apply(game._mvSort);
  game.currentIdx = 0;
  renderCard();
}

/** Pick up the card in the middle, or put it down where it is. */
function mv97Toggle() {
  if (!mv97Sync() || !game.visible.length) return;
  if (game._mvCard) game._mvCard = null;
  else {
    game._mvCard = game.visible[game.currentIdx] || null;
    if (game._mvCard && !game._mvTold && typeof showToast === 'function') {
      game._mvTold = true;
      showToast('Tap where it goes, or swipe to carry it and tap Place.');
    }
  }
  renderCard();
}

/** While a card is picked up, it rides along to wherever the viewer moves. */
function mv97Carry() {
  const c = game._mvCard;
  if (!c) return;
  const v = game.visible, from = v.indexOf(c);
  if (from < 0) { game._mvCard = null; return; }
  const to = Math.max(0, Math.min(v.length - 1, game.currentIdx));
  if (from !== to) { v.splice(from, 1); v.splice(to, 0, c); game._mvSort = 'custom'; }
}

function mv97Paint() {
  const moving = !!game._mvCard, n = game.visible.length;
  const s = document.getElementById('mv97-sort'), m = document.getElementById('mv97-move');
  if (s) {
    const nm = MV97_SORT_NAME[game._mvSort] || 'Shuffled';
    const t = s.querySelector('.mv97-t');
    if (t && t.textContent !== nm) t.textContent = nm;
    s.setAttribute('aria-label', 'Sort: ' + nm);
    s.setAttribute('title', 'Sort: ' + nm);
    s.disabled = n < 2;
  }
  if (m) {
    const t = m.querySelector('.mv97-t'), w = moving ? 'Place' : 'Move';
    if (t && t.textContent !== w) t.textContent = w;
    m.classList.toggle('on', moving);
    m.setAttribute('aria-pressed', String(moving));
    m.setAttribute('aria-label', moving ? 'Place this card' : 'Move this card');
    m.setAttribute('title', moving ? 'Place this card' : 'Move this card');
    m.disabled = n < 2;
  }
  const mid = document.querySelector('#carousel-track .is-center');
  if (mid) mid.classList.toggle('mv97-lift', moving);
  if (moving) {
    const cc = document.getElementById('card-counter');
    if (cc) cc.textContent = `Moving Card ${game.currentIdx + 1} of ${n}`;
  }
}

(function () {
  if (typeof renderCard !== 'function') return;
  const _rc = renderCard;
  renderCard = function () {
    if (mv97Sync()) mv97Carry();
    const out = _rc.apply(this, arguments);
    try { mv97Paint(); } catch (e) { console.warn('[move sort]', e); }
    return out;
  };
})();

(function () {
  const stage = document.getElementById('card-stage');
  if (!stage) return;
  let drag = null, eatClick = false;

  // A tap on a side card while one is picked up puts it down there; a tap on the lifted card puts it down.
  // 3.7.12: the side cards sit behind the track's flat plane in 3D, so some browsers send a tap on them to
  // the track. The track no longer takes taps (index.html), and the card under the pointer is looked up here too.
  const slotAt = e => {
    const t = e.target.closest && e.target.closest('.card-display');
    if (t) return t;
    if (typeof document.elementsFromPoint !== 'function' || !isFinite(e.clientX)) return null;
    return document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList && el.classList.contains('card-display') && stage.contains(el)) || null;
  };
  stage.addEventListener('click', e => {
    if (eatClick) { eatClick = false; e.stopPropagation(); e.preventDefault(); return; }
    if (!mv97Sync()) return;
    const slot = slotAt(e);
    if (!slot || !stage.contains(slot)) return;
    if (!game._mvCard) {
      // Not moving: a tap that missed the side card's own handler still steps to it.
      const off = parseInt(slot.dataset.off, 10) || 0;
      if (off && !e.target.closest('.card-display')) { e.stopPropagation(); e.preventDefault(); navigate(off); }
      return;
    }
    e.stopPropagation(); e.preventDefault();
    const off = parseInt(slot.dataset.off, 10) || 0;
    if (off) { game.currentIdx = Math.max(0, Math.min(game.visible.length - 1, game.currentIdx + off)); renderCard(); }
    game._mvCard = null;
    renderCard();
  }, true);

  // Mouse: dragging the middle card works like a swipe, one card per drag (left for the next card, right for
  // the one before), so the count always names the card in the middle. 3.7.12: a drag used to pick the card up
  // and carry it several places, which read as the count and the card coming apart.
  // While a card is picked up (Move or M), the drag carries it instead, one place for each card width.
  stage.addEventListener('dragstart', e => { if (e.target.closest('.card-display')) e.preventDefault(); });
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (!e.target.closest('.card-display.is-center') || !mv97Sync() || game.visible.length < 2) return;
    const { centerW } = typeof getCarouselMetrics === 'function' ? getCarouselMetrics() : { centerW: 190 };
    drag = { x: e.clientX, dx: 0, start: game.currentIdx, step: Math.max(24, Math.round(centerW * 0.72 * 0.75)), on: false, carry: !!game._mvCard };
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = drag.dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 6) return;
      drag.on = true;
    }
    if (!drag.carry || !game._mvCard) return;
    const to = Math.max(0, Math.min(game.visible.length - 1, drag.start + Math.round(dx / drag.step)));
    if (to !== game.currentIdx) { game.currentIdx = to; renderCard(); }
  });
  const end = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    eatClick = true;
    setTimeout(() => { eatClick = false; }, 400);
    if (!d.carry) { if (Math.abs(d.dx) > 50) navigate(d.dx < 0 ? 1 : -1); return; }
    game._mvCard = null;
    renderCard();
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);

  // M picks up or puts down; Escape puts the card down instead of asking to quit.
  window.addEventListener('keydown', e => {
    const gs = document.getElementById('screen-game');
    if (!gs || !gs.classList.contains('active') || e.ctrlKey || e.metaKey || e.altKey) return;
    const pb = document.getElementById('prize-browser-overlay'), sm = document.getElementById('shortcuts-modal');
    if ((pb && pb.classList.contains('active')) || (sm && sm.classList.contains('active'))) return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); e.stopImmediatePropagation(); mv97Toggle(); return; }
    if (e.key === 'Escape' && mv97Sync() && game._mvCard) { e.preventDefault(); e.stopImmediatePropagation(); game._mvCard = null; renderCard(); }
  }, true);
})();

/* ═══════════ Quickest Win: your hand ═══════════ */

const MV97_PZ_SORTS = ['dealt', 'poke', 'alpha'];
// 3.7.12: a hand ordered by moving cards reads Custom Order; the next tap starts over at As Dealt.
const MV97_PZ_NAME = { dealt: 'As Dealt', poke: 'Pokémon First', alpha: 'A to Z', custom: 'Custom Order' };

/** The hand's sort lives on pzS, so each new puzzle starts as dealt. */
function mv97Pz() {
  if (typeof pzS === 'undefined' || !pzS) return null;
  if (!pzS.mv) pzS.mv = { sort: 'dealt', order: null, on: false, pick: null };
  return pzS.mv;
}
function mv97PzOn() { const st = mv97Pz(); return !!(st && st.on); }

/** Orders the hand tiles: a hand order the player made by moving cards, else the chosen sort. */
function mv97PzOrder(vals) {
  const st = mv97Pz();
  if (!st) return vals;
  const base = vals.map((x, i) => ({ x, i }));
  const nm = x => String(x.c.name || '').toLowerCase();
  if (st.order) {
    const at = new Map(st.order.map((k, i) => [k, i]));
    const p = o => (at.has(o.x.c.key) ? at.get(o.x.c.key) : 1e5 + o.i);
    return base.sort((a, b) => p(a) - p(b)).map(o => o.x);
  }
  if (st.sort === 'alpha') return base.sort((a, b) => nm(a.x).localeCompare(nm(b.x)) || a.i - b.i).map(o => o.x);
  if (st.sort === 'poke') {
    const cat = { pokemon: 0, trainer: 1, energy: 2 };
    const ci = o => (o.x.c.cat in cat ? cat[o.x.c.cat] : 1);
    return base.sort((a, b) => ci(a) - ci(b) || nm(a.x).localeCompare(nm(b.x)) || a.i - b.i).map(o => o.x);
  }
  return vals;
}

/** Sort and Move beside "Your hand", only when there are two or more different cards to order. */
function mv97PzHead(P, head) {
  const st = mv97Pz();
  const keys = new Set((P.hand || []).filter(r => r.card.cat !== 'hidden').map(r => r.card.key));
  if (!st || keys.size < 2) { if (st) { st.on = false; st.pick = null; } return head; }
  const nm = MV97_PZ_NAME[st.sort] || 'As Dealt';
  return `<div class="mv97-hh">${head}
    <button type="button" class="mv97-b" onclick="mv97PzSort()" aria-label="Sort: ${nm}" title="Sort: ${nm}"><svg class="ic"><use href="#i-sort"/></svg><span class="mv97-t">${nm}</span></button>
    <button type="button" class="mv97-b${st.on ? ' on' : ''}" onclick="mv97PzMove()" aria-pressed="${st.on}" aria-label="${st.on ? 'Done' : 'Move cards'}" title="${st.on ? 'Done' : 'Move cards'}"><svg class="ic"><use href="#i-move"/></svg><span class="mv97-t">${st.on ? 'Done' : 'Move'}</span></button>
    ${st.on ? '<p class="mv97-hint">Tap a card, then tap where it goes.</p>' : ''}</div>`;
}

/** Redraws only the hand, so the rest of the board and the scroll stay put. */
function mv97PzDraw() {
  const z = document.querySelector('#pz-body .mt-handw');
  if (!z || typeof pzS === 'undefined' || !pzS || typeof pzHandInner !== 'function') return;
  z.innerHTML = pzHandInner(pzS.s.players[pzS.s.cur]);
  const st = mv97Pz();
  if (st && st.pick) {
    const t = z.querySelector(`.mt-card[data-k="${CSS.escape(st.pick)}"]`);
    if (t) t.classList.add('mv97-pick'); else st.pick = null;
  }
}

function mv97PzSort() {
  const st = mv97Pz();
  if (!st) return;
  st.sort = MV97_PZ_SORTS[(MV97_PZ_SORTS.indexOf(st.sort) + 1) % MV97_PZ_SORTS.length];
  st.order = null; st.pick = null;
  mv97PzDraw();
}
function mv97PzMove() {
  const st = mv97Pz();
  if (!st) return;
  st.on = !st.on; st.pick = null;
  mv97PzDraw();
}

/** Moves the tile with key a to where the tile with key b is. */
function mv97PzPut(hand, a, b) {
  const st = mv97Pz();
  const keys = [...hand.querySelectorAll('.mt-card[data-k]')].map(t => t.dataset.k);
  const i = keys.indexOf(a), j = keys.indexOf(b);
  if (!st || i < 0 || j < 0 || i === j) return;
  keys.splice(i, 1); keys.splice(j, 0, a);
  st.order = keys; st.pick = null; st.sort = 'custom';
  mv97PzDraw();
}

(function () {
  if (typeof renderPuzzle === 'function') {
    const _rp = renderPuzzle;
    renderPuzzle = function () { const st = mv97Pz(); if (st) st.pick = null; return _rp.apply(this, arguments); };
  }
  let drag = null, eatClick = false;

  // In Move mode a tap picks a card and the next tap puts it there, instead of opening the card.
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('#pz-body .mt-hand .mt-card[data-k]');
    if (!t) return;
    if (eatClick) { eatClick = false; e.stopPropagation(); e.preventDefault(); return; }
    const st = mv97Pz();
    if (!st || !st.on) return;
    e.stopPropagation(); e.preventDefault();
    const k = t.dataset.k;
    if (!st.pick) { st.pick = k; t.classList.add('mv97-pick'); return; }
    if (st.pick === k) { st.pick = null; t.classList.remove('mv97-pick'); return; }
    mv97PzPut(t.closest('.mt-hand'), st.pick, k);
  }, true);

  // Mouse: drag a card onto another to move it there, in or out of Move mode.
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('#pz-body .mt-hand')) e.preventDefault(); });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const t = e.target.closest && e.target.closest('#pz-body .mt-hand .mt-card[data-k]');
    if (!t || !mv97Pz()) return;
    drag = { k: t.dataset.k, el: t, x: e.clientX, y: e.clientY, on: false, over: null };
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.on = true; drag.el.classList.add('mv97-drag');
    }
    const u = document.elementFromPoint(e.clientX, e.clientY);
    const o = u && u.closest('.mt-card[data-k]');
    const over = o && o !== drag.el && o.parentNode === drag.el.parentNode ? o : null;
    if (over !== drag.over) {
      if (drag.over) drag.over.classList.remove('mv97-drop');
      if (over) over.classList.add('mv97-drop');
      drag.over = over;
    }
  });
  const end = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    eatClick = true;
    setTimeout(() => { eatClick = false; }, 400);
    d.el.classList.remove('mv97-drag');
    if (d.over) { d.over.classList.remove('mv97-drop'); mv97PzPut(d.el.closest('.mt-hand'), d.k, d.over.dataset.k); }
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();

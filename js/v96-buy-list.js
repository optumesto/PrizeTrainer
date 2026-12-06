// ═══════════ 3.7.4: Buy List ═══════════
// Mason, 6 Dec 2026 (3.7.4 gap map): for a deck, the cards in the list the player does not own yet,
// with how many copies, the TCGplayer market price of each and the total, and a plain text copy.
//   Where: a Buy List button under the owned and price lines on a deck's Cards tab (js/owned-prices.js),
//     and in the deck builder's list menu (This List). Both open the same sheet.
//   Owned: read from Cards You Own (rd_owned, js/owned-prices.js), by name like the rest of it, so owning
//     any printing counts. The owned data keeps no copy count, so a card marked as owned counts as every
//     copy the list needs, and the sheet says so once.
//   Prices: the saved TCGplayer market prices in US dollars from TCGdex that the Cards tab reads (op30Price),
//     read the same way (op30Fetch) when the sheet opens. Shown only while prices are on in Settings.
//     A card with no price shows "No price" and is left out of the total, never counted as $0; a price not
//     read yet is counted apart, the same way the Cards tab does.
//   Copy Buy List: plain text, one card a line (count, name, set, number), grouped as a TCG Live list.
// No buy links and no store names beyond the TCGplayer price source line (affiliate links are Mason's
// call, kept off). Nothing is sent anywhere and nothing new is stored. No ads.
// Display only: nothing here changes a grade.

let _bl96Src = '';   // 'deck' (the open deck) or 'bld' (the deck builder's list)

/** The cards the sheet is about, as { name, set, num, count, section }. */
function bl96Cards() {
  if (_bl96Src === 'bld') {
    if (typeof bld === 'undefined' || !bld || !Array.isArray(bld.rows)) return [];
    return bld.rows.filter(r => r && r.count > 0).map(r => ({ name: r.name, set: r.set || '', num: r.num || '', count: r.count, section: typeof bldKind === 'function' ? bldKind(r) : undefined }));
  }
  const deck = state.decks.find(d => String(d.id) === String(state.activeDeckId));
  return deck && Array.isArray(deck.cards) ? deck.cards.filter(c => c && c.count > 0) : [];
}

/** What the sheet shows for a card's price: { k: 'u', u } a price, 'none' no price, 'unread' not read yet. */
function bl96Price(c) {
  const id = op30Id(c.set, c.num);
  if (!id) return { k: 'none' };
  const p = op30Prices()[id];
  if (!p) return { k: 'unread', id };
  return p.u ? { k: 'u', u: p.u, p, id } : { k: 'none', id };
}

/** The Buy List: cards not marked as owned, with prices and totals. */
function bl96List(cards) {
  const all = (cards || []).filter(c => c && c.count > 0);
  const buy = all.filter(c => !op30Has(c.name));
  const owned = new Set(all.filter(c => op30Has(c.name)).map(c => op30Key(c.name)));
  const L = { all, buy, ownedNames: owned.size, copies: buy.reduce((a, c) => a + c.count, 0), usd: 0, any: false, none: 0, unread: 0, oldest: null, ids: [] };
  if (!op30PricesOn()) return L;
  buy.forEach(c => {
    const pr = c.pr = bl96Price(c);
    if (pr.id) L.ids.push(pr.id);
    if (pr.k === 'unread') { L.unread += c.count; return; }
    if (pr.k === 'none') { L.none += c.count; return; }
    L.usd += pr.u * c.count; L.any = true;
    const when = op30PriceWhen(pr.p);
    if (when != null && (L.oldest == null || when < L.oldest)) L.oldest = when;
  });
  return L;
}

function bl96Html() {
  const L = bl96List(bl96Cards());
  const on = op30PricesOn();
  if (!L.all.length) return '<p class="bl96-p">This list has no cards yet.</p>';
  let h = '';
  if (!L.buy.length) h += '<p class="bl96-p">You own every card in this list.</p>';
  else {
    h += `<p class="bl96-p bl96-n">Cards to buy: <b>${L.copies}</b></p>`;
    const groups = { pokemon: [], trainer: [], energy: [] };
    L.buy.forEach(c => groups[cardCategory(c)].push(c));
    const label = { pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' };
    h += `<div class="bl96-t">` + Object.keys(groups).filter(k => groups[k].length).map(k => `<div class="bl96-g">${label[k]}</div>` + groups[k].map(c => {
      const pr = c.pr;
      let v = '';
      if (on && pr) {
        if (pr.k === 'u') v = `<span class="bl96-v"><b>${op30Money(pr.u * c.count)}</b>${c.count > 1 ? `<small>${op30Money(pr.u)} each</small>` : ''}</span>`;
        else v = `<span class="bl96-v none">${pr.k === 'none' ? 'No price' : 'Not read yet'}</span>`;
      }
      const print = [c.set, c.num].filter(Boolean).join(' ');
      return `<div class="bl96-r"><span class="bl96-c">${c.count}</span><span class="bl96-nm"><span data-no-tr>${esc(c.name)}</span>${print ? ` <small data-no-tr>${esc(print)}</small>` : ''}</span>${v}</div>`;
    }).join('')).join('') + `</div>`;
    if (on) {
      const reading = L.unread > 0 && op30Online() && Date.now() >= _op30Down && L.ids.some(id => _op30Busy.has(id) || op30Todo([id]).length);
      if (L.any) {
        h += `<p class="op30-total bl96-tot">Total to buy: <b>${op30Money(L.usd)}</b></p>`;
        if (L.none) h += `<p class="bl96-p">${L.none === 1 ? '1 card has no price and is not counted.' : L.none + ' cards have no price and are not counted.'}</p>`;
        if (L.unread && reading) h += '<p class="bl96-p">Reading prices…</p>';
        else if (L.unread) h += `<p class="bl96-p">${L.unread === 1 ? 'The price of 1 card could not be read yet, so it is not counted.' : 'The prices of ' + L.unread + ' cards could not be read yet, so they are not counted.'}</p>`;
        h += L.oldest != null ? `<p class="op30-src">TCGplayer market prices in US dollars, from TCGdex, as of ${op30Date(L.oldest)}.</p>` : '<p class="op30-src">TCGplayer market prices in US dollars, from TCGdex.</p>';
      } else if (L.unread && reading) h += '<p class="op30-src">Reading prices…</p>';
      else if (L.unread && !op30Online()) h += '<p class="op30-src">Prices are read when you are back online.</p>';
      else if (L.none) h += '<p class="bl96-p">None of these cards has a price.</p>';
    }
  }
  if (!L.ownedNames) h += '<p class="bl96-p bl96-own">No cards are marked as owned yet, so this is the whole list.</p>';
  h += '<p class="bl96-p bl96-own">Cards you mark as owned count as every copy you need.</p>';
  return h;
}

function bl96Open(src) {
  _bl96Src = src === 'bld' ? 'bld' : 'deck';
  const cards = bl96Cards();
  const L = bl96List(cards);
  openSheet(`<div class="modal-title">Buy List</div><div class="bl96" id="bl96">${bl96Html()}</div>
    <div class="modal-actions"><button type="button" class="btn btn-ghost" onclick="closeSheet()">Close</button>
      <button type="button" class="btn btn-primary" id="bl96-copy" onclick="bl96Copy()"${L.buy.length ? '' : ' disabled'}>Copy Buy List</button></div>`);
  // Prices not read yet are read now, as the Cards tab reads them, and the sheet draws again.
  if (op30PricesOn() && op30Online() && L.ids.length && op30Todo(L.ids).length) {
    op30Fetch(L.ids).then(got => {
      if (got) bl96Redraw();
      try { if (got && _bl96Src === 'deck' && _op30Deck && op30Showing('review-body')) op30Cards(_op30Deck); } catch (_) {}
    }).catch(() => {});
  }
}
function bl96Redraw() {
  const el = document.getElementById('bl96');
  const m = document.getElementById('x-modal');
  if (el && m && m.classList.contains('active')) el.innerHTML = bl96Html();
}

/** The cards to buy as plain text: count, name, set and number, a line each. */
function bl96Text() {
  const L = bl96List(bl96Cards());
  return L.buy.length ? deckListText(L.buy) : '';
}
async function bl96Copy() {
  const text = bl96Text();
  if (!text) return;
  let done = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); done = true; } } catch (_) {}
  if (!done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta); ta.select(); done = document.execCommand('copy'); ta.remove();
    } catch (_) {}
  }
  if (done) { showToast('Buy List copied.'); return; }
  openSheet(`<div class="modal-title">Copy Buy List</div>
    <p class="st38-p">Your browser blocked the copy. Press and hold the list, choose Select all, then Copy.</p>
    <textarea class="bld-ta" readonly onclick="this.select()" data-no-tr>${esc(text)}</textarea>
    <div class="modal-actions"><button class="btn btn-primary" onclick="closeSheet()">Close</button></div>`);
}

(function () {
  // The Cards tab: a Buy List button under the owned and price lines.
  if (typeof op30Cards === 'function') {
    const _c = op30Cards;
    op30Cards = function (deck) {
      const r = _c.apply(this, arguments);
      try {
        const bar = document.getElementById('op30-bar');
        if (bar && deck && Array.isArray(deck.cards) && deck.cards.length && !document.getElementById('bl96-btn')) {
          const row = document.createElement('div');
          row.className = 'bl96-row';
          row.innerHTML = `<button type="button" class="btn btn-sm" id="bl96-btn" onclick="bl96Open('deck')">Buy List</button>`;
          bar.appendChild(row);
        }
      } catch (e) { console.warn('[buy list]', e); }
      return r;
    };
  }
  // The deck builder: Buy List in the This List menu.
  if (typeof bldMenu === 'function') {
    const _m = bldMenu;
    bldMenu = function () {
      const r = _m.apply(this, arguments);
      try {
        const close = [...document.querySelectorAll('#x-modal-inner .modal-actions .btn-ghost')].pop();
        if (close && !document.getElementById('bl96-bld')) {
          const b = document.createElement('button');
          b.className = 'btn'; b.id = 'bl96-bld'; b.type = 'button';
          b.textContent = 'Buy List';
          if (typeof bldTotal === 'function' && !bldTotal()) b.disabled = true;
          b.onclick = () => bl96Open('bld');
          close.before(b);
        }
      } catch (e) { console.warn('[buy list]', e); }
      return r;
    };
  }
})();

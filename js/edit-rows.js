// ═══════════ 3.6.30: Edit Deck as card rows ═══════════
// Mason, 2 Dec 2026: "we need to make editing the list easier, being faced with a wall of text is not easy
// to work with". Edit Deck now opens on Cards: the list as rows under Pokémon, Trainer and Energy, each with
// its art, minus, plus and remove, a running total against 60 (40 for Prerelease), and a search that adds
// any Standard card (cards.json, the deck builder's card list). Text keeps the plain list for pasting and
// copying; switching between the two carries the changes over. A removed row stays dimmed at 0 until the
// box closes, so plus brings it back. Save writes the rows into the text box and saves as before, so the
// edit log, the grade and the Cards tab redraw are unchanged. The view you last used opens next time.
const ER_KEY = 'rd_edit_view';
const er = { rows: [], view: 'cards', q: '' };
try { if (localStorage.getItem(ER_KEY) === 'text') er.view = 'text'; } catch (_) {}

const erWant = () => (editFormat === 'prerelease' ? 40 : 60);
const erKey = n => (typeof rules34Key === 'function' ? rules34Key(n) : String(n || '').toLowerCase());
const erIsBasicE = r => (typeof rules34IsBasicEnergy === 'function' ? rules34IsBasicEnergy(r) : /^(?:basic )?\w+ energy$/i.test(r.name));
const erTotal = () => er.rows.reduce((a, r) => a + r.count, 0);
const erNameCount = name => { const k = erKey(name); return er.rows.filter(r => erKey(r.name) === k).reduce((a, r) => a + r.count, 0); };
const erCanAdd = r => erIsBasicE(r) || erNameCount(r.name) < 4;

/** Rows from cards (a saved deck's or a parsed list's): name, print, count and the group it shows in. */
function erRowsFrom(cards) {
  return (cards || []).filter(c => c && c.name && c.count > 0).map(c => ({
    name: c.name, set: c.set || '', num: c.num || '', count: c.count, section: cardCategory(c),
    img: c.imageUrl || '', fb: Array.isArray(c.fallbackUrls) ? c.fallbackUrls : [],
  }));
}
/** The rows as list text, under section headers, leaving out removed rows. */
function erText() {
  return deckListText(er.rows.filter(r => r.count > 0).map(r => ({ name: r.name, set: r.set, num: r.num, count: r.count, section: r.section })));
}

// ── Drawing ──
function erThumb(r) {
  let url = r.img, fb = r.fb;
  if (!url && typeof fetchCardImageSync === 'function') { const a = fetchCardImageSync(r); url = a.imageUrl; fb = a.fallbackUrls; }
  const img = url ? `<img src="${esc(url)}" alt="" loading="lazy" data-fallbacks="${esc(JSON.stringify(fb || []))}" data-fallback-idx="0" onerror="reviewImgError(this)">`
    : '<div class="review-placeholder"><i class=ph-card></i></div>';
  const big = typeof bldBig === 'function' ? ` onclick="bldBig(${esc(JSON.stringify(JSON.stringify({ name: r.name, set: r.set, num: r.num })))})"` : '';
  return `<button type="button" class="bld-th" aria-label="Show ${esc(r.name)}"${big}>${img}</button>`;
}
function erRowHtml(r, i) {
  const nm = esc(r.name);
  return `<div class="bld-row er-row${r.count ? '' : ' er-off'}">${erThumb(r)}
    <div class="bld-tx"><div class="bld-nm" data-no-tr>${nm}</div>${r.set ? `<div class="er-pr" data-no-tr>${esc([r.set, r.num].filter(Boolean).join(' '))}</div>` : ''}</div>
    <div class="bld-step"><button type="button" onclick="erStep(${i},-1)" aria-label="One fewer ${nm}"${r.count ? '' : ' disabled'}>&minus;</button><b>${r.count}</b><button type="button" onclick="erStep(${i},1)" aria-label="One more ${nm}"${erCanAdd(r) ? '' : ' disabled'}>+</button></div>
    <button type="button" class="er-x" onclick="erStep(${i},0)" aria-label="Remove ${nm}"${r.count ? '' : ' disabled'}><svg class="ic ic-sm"><use href="#i-x"/></svg></button></div>`;
}
function erDrawList() {
  const box = document.getElementById('er-list');
  if (!box) return;
  const label = { pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' };
  box.innerHTML = ['pokemon', 'trainer', 'energy'].map(k => {
    const rows = er.rows.map((r, i) => [r, i]).filter(([r]) => r.section === k);
    if (!rows.length) return '';
    return `<div class="er-grp"><h3 class="er-h"><span>${label[k]}</span> <span class="er-n">${rows.reduce((a, [r]) => a + r.count, 0)}</span></h3>${rows.map(([r, i]) => erRowHtml(r, i)).join('')}</div>`;
  }).join('');
  erDrawTotal();
}
function erDrawTotal() {
  const t = erTotal(), want = erWant();
  const pill = document.getElementById('er-tot'), msg = document.getElementById('er-msg');
  if (!pill || !msg) return;
  pill.textContent = `${t}/${want}`;
  pill.className = 'bld-count er-tot' + (t === want ? ' ok' : t > want ? ' over' : '');
  const d = Math.abs(want - t);
  msg.textContent = t === want ? 'Ready to save.' : `${d} card${d === 1 ? '' : 's'} ${t < want ? 'short of' : 'over'} ${want}.`;
}

// ── Search ──
function erSearch(q) {
  if (typeof bldCat === 'undefined' || !bldCat) return [];
  const words = erKey(q).replace(/[^a-z0-9' ]/g, ' ').split(' ').filter(Boolean);
  if (!words.length) return [];
  const out = [];
  for (const e of bldCat.cards) {
    const parts = e.q.split(' ');
    if (!words.every(w => parts.some(p => p.startsWith(w)))) continue;
    const exact = e.q === words.join(' ') ? 2 : e.q.startsWith(words[0]) ? 1 : 0;
    out.push({ e, s: exact * 10 + (bldCat.use.get(e.key) || 0) * 5 - (e.meta ? 0.1 : 0) });
  }
  return out.sort((a, b) => b.s - a.s || a.e.n.localeCompare(b.e.n)).slice(0, 6).map(x => (x.e.mp ? { ...x.e, s: x.e.mp[0], no: x.e.mp[1] } : x.e));
}
let erHits = [];
function erDrawResults() {
  const box = document.getElementById('er-res');
  if (!box) return;
  const q = er.q.trim();
  if (!q) { box.innerHTML = ''; box.hidden = true; return; }
  box.hidden = false;
  if (typeof bldCat === 'undefined' || !bldCat) { box.innerHTML = '<div class="er-note">Loading the card list…</div>'; return; }
  if (!bldCat.cards.length) { box.innerHTML = '<div class="er-note">The card list did not load. Use Text to add cards.</div>'; return; }
  erHits = erSearch(q);
  if (!erHits.length) { box.innerHTML = '<div class="er-note">No Standard card by that name.</div>'; return; }
  box.innerHTML = erHits.map((e, i) => {
    const r = { name: e.n, set: e.s, num: e.no };
    const have = er.rows.filter(x => x.set === e.s && x.num === e.no && erKey(x.name) === erKey(e.n)).reduce((a, x) => a + x.count, 0);
    const facts = typeof bldFacts === 'function' ? bldFacts(e) : '';
    return `<div class="bld-row er-hit">${erThumb(r)}
      <div class="bld-tx"><div class="bld-nm" data-no-tr>${esc(e.n)} <span class="bld-pr">${esc(e.s + ' ' + e.no)}</span></div>${have ? `<div class="bld-sub er-have">${have} in your list</div>` : facts ? `<div class="bld-sub">${esc(facts)}</div>` : ''}</div>
      <button type="button" class="bld-add" onclick="erAddHit(${i})" aria-label="Add ${esc(e.n)}"${erCanAdd(r) ? '' : ' disabled'}>+</button></div>`;
  }).join('');
}
function erType(v) {
  er.q = v;
  if (v.trim() && typeof bldData === 'function') bldData().then(() => { if (er.q === v) erDrawResults(); });
  erDrawResults();
}
function erKeyDown(ev) {
  if (ev.key === 'Enter') { ev.preventDefault(); if (erHits.length) erAddHit(0); }
  if (ev.key === 'Escape' && er.q) { ev.preventDefault(); ev.stopPropagation(); ev.target.value = ''; erType(''); }
}

// ── Changes ──
function erAddHit(i) {
  const e = erHits[i];
  if (!e) return;
  const r = { name: e.n, set: e.s, num: e.no };
  if (!erCanAdd(r)) return;
  let row = er.rows.find(x => x.set === e.s && x.num === e.no && erKey(x.name) === erKey(e.n));
  if (!row) {
    row = { ...r, count: 0, section: e.k === 'P' ? 'pokemon' : e.k === 'E' ? 'energy' : 'trainer', img: '', fb: [] };
    er.rows.push(row);
  }
  row.count++;
  erDrawList();
  erDrawResults();
}
/** d: +1, -1, or 0 to remove the row (it stays dimmed at 0, so + brings it back). */
function erStep(i, d) {
  const r = er.rows[i];
  if (!r) return;
  if (d > 0 && !erCanAdd(r)) return;
  r.count = d === 0 ? 0 : Math.max(0, r.count + d);
  erDrawList();
  if (er.q.trim()) erDrawResults();
}

// ── Cards and Text ──
function erShow(view) {
  const ta = document.getElementById('edit-list');
  if (view === 'cards' && er.view === 'text' && ta) {
    const parsed = parseDeckList(ta.value);
    if (parsed.skipped) { showToast('Some lines could not be read. Fix them in Text first.'); return; }
    er.rows = erRowsFrom(parsed);
  } else if (view === 'text' && er.view === 'cards' && ta) {
    ta.value = erText();
    ta.dispatchEvent(new Event('input'));
  }
  er.view = view;
  try { localStorage.setItem(ER_KEY, view); } catch (_) {}
  erApplyView();
}
function erApplyView() {
  const m = document.getElementById('edit-modal');
  if (!m) return;
  m.classList.toggle('er-text', er.view === 'text');
  m.querySelectorAll('.er-tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === er.view)));
  if (er.view === 'cards') erDrawList();
}
function erDrawNote() {
  const n = document.getElementById('er-fmt');
  if (n) n.hidden = editFormat === 'standard';
}

/** The Cards view's parts, put into the Edit Deck box once. */
function erMount() {
  const ta = document.getElementById('edit-list');
  if (!ta || document.getElementById('er-box')) return;
  const block = ta.closest('.mb');
  const label = block.querySelector('label[for="edit-list"]');
  const head = document.createElement('div');
  head.className = 'er-top';
  label.replaceWith(head);
  head.appendChild(label);
  head.insertAdjacentHTML('beforeend', `<div class="er-tabs" role="group" aria-label="Deck list view"><button type="button" data-v="cards" onclick="erShow('cards')">Cards</button><button type="button" data-v="text" onclick="erShow('text')">Text</button></div>`);
  head.insertAdjacentHTML('afterend', `<div id="er-box">
      <div class="er-stick">
        <div class="er-bar"><span id="er-tot" class="bld-count er-tot"></span><span id="er-msg" class="er-msg"></span></div>
        <div class="bld-search er-search"><input type="search" id="er-q" placeholder="Add a card" aria-label="Add a card" autocomplete="off" enterkeyhint="done" oninput="erType(this.value)" onkeydown="erKeyDown(event)"></div>
        <div id="er-res" class="er-res" hidden></div>
        <div id="er-fmt" class="er-note" hidden>Search finds Standard cards. Use Text for any other card.</div>
      </div>
      <div id="er-list"></div>
    </div>`);
}

(function () {
  const _open = openEditModal;
  openEditModal = function (deckId) {
    const r = _open.apply(this, arguments);
    try {
      erMount();
      const deck = state.decks.find(d => d.id === deckId);
      er.rows = erRowsFrom(deck && deck.cards);
      er.q = '';
      erHits = [];
      const q = document.getElementById('er-q');
      if (q) q.value = '';
      erDrawResults();
      erDrawNote();
      erApplyView();
      const sc = document.querySelector('#edit-modal .modal');
      if (sc) sc.scrollTop = 0;
      if (typeof bldData === 'function') bldData();
    } catch (e) { console.warn('[edit rows]', e); }
    return r;
  };
  const _fmt = setEditFormat;
  setEditFormat = function () {
    const r = _fmt.apply(this, arguments);
    try { erDrawNote(); erDrawTotal(); } catch (_) {}
    return r;
  };
  const _save = saveEditDeck;
  saveEditDeck = async function () {
    if (er.view === 'cards') { const ta = document.getElementById('edit-list'); if (ta) ta.value = erText(); }
    return _save.apply(this, arguments);
  };
})();

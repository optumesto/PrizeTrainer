// ═══════════ 3.6.30: Edit Deck as card rows ═══════════
// Mason, 2 Dec 2026: "we need to make editing the list easier, being faced with a wall of text is not easy
// to work with". Edit Deck now opens on Cards: the list as rows under Pokémon, Trainer and Energy, each with
// its art, minus, plus and remove, a running total against 60 (40 for Prerelease), and a search that adds
// any Standard card (cards.json, the deck builder's card list). Text keeps the plain list for pasting and
// copying; switching between the two carries the changes over. A removed row stays dimmed at 0 until the
// box closes, so plus brings it back. Save writes the rows into the text box and saves as before, so the
// edit log, the grade and the Cards tab redraw are unchanged. The view you last used opens next time.
const ER_KEY = 'rd_edit_view';
const er = { rows: [], view: 'cards', q: '', startCards: '', startText: '', startName: '', startFmt: '', mark: new Set() };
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
  return `<div class="bld-row er-row${r.count ? '' : ' er-off'}${er.mark.has(r) ? ' er-tried' : ''}">${erThumb(r)}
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
// 3.6.31: on an Expanded deck the search reads expanded-cards.json (every Expanded card, built by
// expanded-cards.mjs), with cards.json's cards added, so a set out after that file was built is there too.
let erExp = null, erExpLoad = null;
const erIsExp = () => editFormat === 'expanded';
const erSame = e => e.k === 'P' ? [e.key, e.hp || '', String(e.w || '').toLowerCase()].join('|') : e.key;
function erExpData() {
  if (erExp) return Promise.resolve(erExp);
  if (erExpLoad) return erExpLoad;
  erExpLoad = fetch('expanded-cards.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null).then(j => {
    if (!j || !Array.isArray(j.cards) || !j.cards.length) { erExpLoad = null; return null; }
    erExp = j.cards.filter(e => e && e.n && e.s && e.no).map(e => Object.assign({}, e, { key: bldKey(e.n), q: erKey(e.n).replace(/[^a-z0-9' ]/g, ' ') }));
    return erExp;
  });
  return erExpLoad;
}
let erPool = null, erPoolOf = null;
/** The cards the search reads: Standard's, or on an Expanded deck every Expanded card. */
function erCards() {
  if (typeof bldCat === 'undefined' || !bldCat) return null;
  if (!erIsExp()) return bldCat.cards;
  if (!erExp) return null;
  if (erPoolOf !== bldCat) {
    const have = new Set(erExp.map(erSame));
    erPool = erExp.concat(bldCat.cards.filter(e => !have.has(erSame(e))));
    erPoolOf = bldCat;
  }
  return erPool;
}
function erSearch(q) {
  const pool = erCards();
  if (!pool) return [];
  const words = erKey(q).replace(/[^a-z0-9' ]/g, ' ').split(' ').filter(Boolean);
  if (!words.length) return [];
  const out = [];
  for (const e of pool) {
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
  const failed = '<div class="er-note">The card list did not load. Use Text to add cards.</div>';
  if (typeof bldCat !== 'undefined' && bldCat && !bldCat.cards.length) { box.innerHTML = failed; return; }
  if (!erCards()) { box.innerHTML = erIsExp() && !erExpLoad && typeof bldCat !== 'undefined' && bldCat ? failed : '<div class="er-note">Loading the card list…</div>'; return; }
  erHits = erSearch(q);
  if (!erHits.length) { box.innerHTML = `<div class="er-note">${erIsExp() ? 'No Expanded card by that name.' : 'No Standard card by that name.'}</div>`; return; }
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
  if (v.trim() && erIsExp()) erExpData().then(() => { if (er.q === v) erDrawResults(); });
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
  if (n) n.hidden = editFormat === 'standard' || editFormat === 'expanded';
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

// ── 3.6.31: unsaved changes ──
// Mason, 2 Dec 2026, "All 8" (quality of life fixes). Back on Android, Escape and a tap outside used to
// close Edit Deck without a word when the changes were only in the card rows (the text box, which the
// old check reads, is hidden then), so a tapped minus was lost. Now any change to the list, the name or
// the format asks first. With words in Add a Card, those three clear the search instead.
function erListNow() {
  if (er.view === 'cards') return erText().trim();
  const ta = document.getElementById('edit-list');
  return ta ? ta.value.trim() : '';
}
function erChanged() {
  const m = document.getElementById('edit-modal');
  if (!m || !m.classList.contains('active')) return false;
  const nm = document.getElementById('edit-name');
  if (nm && nm.value.trim() !== er.startName) return true;
  if (editFormat !== er.startFmt) return true;
  const now = erListNow();
  return now !== er.startCards && now !== er.startText;
}
let erAsking = false;
async function erAskClose() {
  const q = document.getElementById('er-q');
  if (q && q.value && er.view === 'cards') { q.value = ''; erType(''); q.focus({ preventScroll: true }); return; }
  if (!erChanged()) { closeEditModal(); return; }
  if (erAsking) return;
  erAsking = true;
  let go = false;
  try { go = await rdConfirm({ title: 'Discard Your Changes?', text: 'Your changes to this deck are not saved yet.', yes: 'Discard Changes', no: 'Keep Editing', danger: true }); }
  finally { erAsking = false; }
  if (go) closeEditModal();
}

// ── 3.6.31: Try It ──
// Each swap in Upgrades and Top Fixes has Try It: Edit Deck opens with that swap made (one copy out, one
// in), in the Cards view, the rows it changed marked, and nothing saved until you press Save.
function erSwapRow(s) {
  const outK = erKey(s.out), inK = erKey(s.in);
  const o = er.rows.find(r => erKey(r.name) === outK && r.count > 0);
  if (!o) return false;
  o.count--;
  er.mark.add(o);
  let r = er.rows.find(x => erKey(x.name) === inK && x.count > 0) || er.rows.find(x => erKey(x.name) === inK);
  if (!r) {
    r = { name: s.in, set: s.set || '', num: s.num || '', count: 0, section: s.cat || cardCategory({ name: s.in }), img: '', fb: [] };
    er.rows.push(r);
  }
  r.count++;
  er.mark.add(r);
  return true;
}
function erTrySwaps(btn) {
  let sw = null;
  try { sw = JSON.parse(btn.getAttribute('data-sw')); } catch (_) {}
  const deck = state.decks.find(d => String(d.id) === String(state.activeDeckId));
  if (!Array.isArray(sw) || !sw.length || !deck) return;
  openEditModal(deck.id);
  if (er.view !== 'cards') { er.view = 'cards'; erApplyView(); }   // this once; the view you picked stays saved
  const made = sw.filter(erSwapRow).length;
  erDrawList();
  const first = document.querySelector('#er-list .er-tried');
  if (first) first.scrollIntoView({ block: 'center' });
  if (made) showToast(made === 1 ? 'Swap made. Save to keep it.' : 'Swaps made. Save to keep them.');
}
/** The data a Try It button carries: each swap's card out, card in, and the card in's print and group. */
function erTryAttr(swaps) {
  return esc(JSON.stringify((swaps || []).map(s => ({ out: s.out, in: s.in, set: s.inSet || '', num: s.inNum || '', cat: s.inCat || '' }))));
}
/** A Try It button, when the open deck is saved on this device. */
function erTryBtn(swaps, cls) {
  if (!swaps || !swaps.length || typeof dd65Find !== 'function' || !dd65Find(state.activeDeckId)) return '';
  const label = swaps.length === 1 ? `Try swapping ${swaps[0].out} for ${swaps[0].in}` : 'Try these swaps';
  return `<button type="button" class="btn btn-sm er-try${cls ? ' ' + cls : ''}" data-sw="${erTryAttr(swaps)}" onclick="erTrySwaps(this)" aria-label="${esc(label)}">Try It</button>`;
}

// ── 3.6.31: the grade after Save ──
function erGradeOf(deck) {
  try { const R = deck && typeof g29Grade === 'function' ? g29Grade(deck) : null; return R && typeof R.overall === 'number' && isFinite(R.overall) ? R.overall : null; }
  catch (_) { return null; }
}

(function () {
  const _open = openEditModal;
  openEditModal = function (deckId) {
    const r = _open.apply(this, arguments);
    try {
      erMount();
      try { er.view = localStorage.getItem(ER_KEY) === 'text' ? 'text' : 'cards'; } catch (_) {}
      const deck = state.decks.find(d => d.id === deckId);
      er.rows = erRowsFrom(deck && deck.cards);
      er.mark = new Set();
      er.startCards = erText().trim();
      const ta = document.getElementById('edit-list'), nm = document.getElementById('edit-name');
      er.startText = ta ? ta.value.trim() : '';
      er.startName = nm ? nm.value.trim() : '';
      er.startFmt = editFormat;
      if (editFormat === 'expanded') erExpData();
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
    try { erDrawNote(); erDrawTotal(); if (erIsExp()) erExpData().then(() => erDrawResults()); erDrawResults(); } catch (_) {}
    return r;
  };
  const toText = () => { if (er.view === 'cards') { const ta = document.getElementById('edit-list'); if (ta) ta.value = erText(); } };
  // 3.6.31: after Save the message says how the grade moved ("Grade 8.2 to 8.4"), read from the same grade
  // the Grade tab shows, so you see what a change did without opening it.
  const _save = saveEditDeck;
  saveEditDeck = async function () {
    toText();
    const deck = state.decks.find(d => d.id === editDeckId);
    const was = erGradeOf(deck);
    const r = await _save.apply(this, arguments);
    try {
      const m = document.getElementById('edit-modal');
      if (deck && was != null && m && !m.classList.contains('active') && state.decks.includes(deck)) {
        const now = erGradeOf(deck);
        if (now != null) showToast(now.toFixed(1) === was.toFixed(1) ? `"${deck.name}" saved. Grade stays ${now.toFixed(1)}.` : `"${deck.name}" saved. Grade ${was.toFixed(1)} to ${now.toFixed(1)}.`);
      }
    } catch (_) {}
    return r;
  };
  // 3.6.31: Save as New Deck saves the list as it is in the box, edits and all (Duplicate copied the saved list).
  const _dup = duplicateDeckFromEdit;
  duplicateDeckFromEdit = function () { toText(); return _dup.apply(this, arguments); };
  // Back, Escape and a tap outside go through erAskClose (core.js v26 and js/v38-settings-home.js read these two).
  if (typeof _v26Close === 'object' && _v26Close) _v26Close['edit-modal'] = () => erAskClose();
  if (typeof _v26Dirty === 'function') {
    const _dirty = _v26Dirty;
    _v26Dirty = function (m) { return m && m.id === 'edit-modal' ? false : _dirty.apply(this, arguments); };
  }
})();

// ═══════════ 3.7.2: Deck Compare ═══════════
// Mason, 4 Dec 2026: "Lets look into doing direct deck comparisons that are not just decks that were
// uploaded". Before this, Compare Lists (Notes tab) only set a saved deck against its own versions or
// another saved deck. Deck Compare puts any two lists side by side, each picked from:
//   Your Decks: a saved deck, or one of its earlier versions.
//   Top Lists: the best tournament list of each meta deck (top-lists.json, the lists the Top Decks rows
//     and the deck guides add), marked Guide when the deck has a guide.
//   Paste a List: any list in TCG Live text. Kept in memory for this visit only, never saved.
// Each list is graded on this device the same way any list is (gradeDeck), so Overall, Card Strength and
// Tournament Strength read exactly as on the Grade tab. Card Strength and Tournament Strength stay two
// separate scores here too (Mason, 30 Nov: "we have 2 grades for a reason").
// Casual shows the three grades, how the two deck types did against each other in tournaments and the card
// differences. Expert (xp94) adds the odds, the scenarios (Best Case, Slight Deviation, Catastrophic and the
// rest), each deck type's tournament results and Against the Meta side by side.
// Head to head reads the Matchup Grid (meta-stats.json, every pair of the 16 decks played most), then
// matchups.json (each deck against the decks played most). Same source picked as Against the Meta.
// Display only: nothing here changes a grade, and nothing is stored. No ads on this screen.
// rdydeck.com/#compare opens it; #compare=<id> or #compare=<id>,<id> opens it with those top lists.

const CP95_ID = v => typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v);
const cp95 = { a: '', b: '' };              // a source token per slot
const cp95Res = new Map();                  // token -> resolved list, for this visit
const cp95Pastes = [];                      // { name, text }, this visit only
let cp95Tab = 'mine', cp95Q = '', cp95Slot = 'a';

/** A token's kind and parts: d:<deck id>, v:<deck id>:<version>, t:<top list id>, p:<paste index>. */
function cp95Parse(tok) {
  const m = /^([dvtp]):(.+)$/.exec(tok || '');
  if (!m) return null;
  if (m[1] === 'v') { const k = m[2].lastIndexOf(':'); return { k: 'v', id: m[2].slice(0, k), i: +m[2].slice(k + 1) }; }
  return { k: m[1], id: m[2] };
}

function openDeckCompare(a, b) {
  if (a != null) cp95.a = a;
  if (b != null) cp95.b = b;
  // A saved deck may have changed since it was last graded here, so grade it again.
  [...cp95Res.keys()].forEach(k => { if (/^[dv]:/.test(k)) cp95Res.delete(k); });
  // Open with the deck on screen when nothing is picked yet.
  if (!cp95.a && !cp95.b && state.activeDeckId && findDeck(state.activeDeckId)) cp95.a = 'd:' + state.activeDeckId;
  try { if (typeof ms94Load === 'function') ms94Load(); } catch (_) {}
  try { if (typeof mu60Load === 'function') mu60Load(); } catch (_) {}
  try { if (typeof td91Load === 'function') td91Load().then(() => cp95Redraw()); } catch (_) {}
  showScreen('compare');
  cp95Render();
  cp95Fill();
}
function cp95Redraw() {
  const s = document.getElementById('screen-compare');
  if (s && s.classList.contains('active')) cp95Render();
}
/** Grade each picked list that is not graded yet, then draw again. */
function cp95Fill() {
  [cp95.a, cp95.b].forEach(tok => {
    if (!tok || cp95Res.has(tok)) return;
    cp95Res.set(tok, { busy: true });
    cp95Resolve(tok).then(r => { cp95Res.set(tok, r); cp95Redraw(); });
  });
}

/** The deck type a list matches, as an id in matchups.json, or ''. */
function cp95Arch(deck, R, topId) {
  if (topId) return topId;
  try { if (R && R.res && R.res.id) return R.res.id; } catch (_) {}
  try {
    if (typeof mu60Data !== 'undefined' && mu60Data) {
      const d = typeof wo83Arch === 'function' && deck.id && findDeck(deck.id) ? wo83Arch(deck, mu60Data) : mu60Match(deck, mu60Data);
      if (d) return d.id;
    }
  } catch (_) {}
  return '';
}
const cp95Grades = R => {
  if (!R) return null;
  const S = typeof g338Split === 'function' ? g338Split(R) : null;
  const r1 = v => (typeof gR1 === 'function' ? gR1(v) : Math.round(v * 10) / 10);
  return { o: r1(R.overall), c: S ? S.deck : null, t: S ? S.tour : null };
};

async function cp95Resolve(tok) {
  const p = cp95Parse(tok);
  if (!p) return { x: 'gone' };
  try {
    if (p.k === 'd') {
      const deck = findDeck(p.id);
      if (!deck) return { x: 'gone' };
      let R = null;
      try { R = gradeDeck(deck); } catch (_) {}
      return { name: deck.name, sub: 'Your Deck', cards: deck.cards || [], format: deck.format, R, g: cp95Grades(R), arch: cp95Arch(deck, R, '') };
    }
    let name = '', sub = '', raw = null, topId = '';
    if (p.k === 'v') {
      const deck = findDeck(p.id), v = deck && deck.versions && deck.versions[p.i];
      if (!v) return { x: 'gone' };
      name = deck.name; sub = verLabel(deck, p.i); raw = (v.cards || []).map(c => Object.assign({}, c));
    } else if (p.k === 't') {
      await td91Load();
      const t = td91Deck(p.id);
      if (!t) return { x: 'gone' };
      name = t.name; sub = typeof TD90_GUIDES === 'object' && TD90_GUIDES[p.id] ? 'Guide Deck' : 'Top List'; raw = parseDeckList(t.list); topId = p.id;
    } else {
      const pa = cp95Pastes[+p.id];
      if (!pa) return { x: 'gone' };
      name = pa.name; sub = 'Pasted List'; raw = parseDeckList(pa.text);
    }
    if (!raw || !raw.length) return { x: 'gone' };
    const base = { name, sub, cards: raw, format: 'standard', R: null, g: null, arch: topId };
    if (typeof os325Offline === 'function' && os325Offline()) return Object.assign(base, { wait: true });
    const fetched = await Promise.all(raw.map(c => fetchCardImage(c)));
    const cov = await enrichDeckCards(fetched);
    // As on the top list sheet: a few cards not read yet still grade, most of the list unread does not.
    if (!cov || (cov.total && cov.resolved / cov.total < 0.9)) return Object.assign(base, { cards: fetched, wait: true });
    const deck = { id: 'cp95-' + tok, name, cards: fetched, history: [], format: 'standard', coverage: cov, enrichVer: ENRICH_VER };
    const R = gradeDeck(deck);
    return Object.assign(base, { cards: fetched, R, g: cp95Grades(R), arch: cp95Arch(deck, R, topId) });
  } catch (e) { console.warn('[compare]', e); return { x: 'err' }; }
}

// ─── Picking a list ───
function cp95Pick(slot) {
  cp95Slot = slot === 'b' ? 'b' : 'a';
  if (cp95Tab === 'mine' && !state.decks.length) cp95Tab = 'top';
  openSheet(cp95SheetHtml());
  if (cp95Tab === 'top' && typeof td91Data !== 'undefined' && !td91Data) td91Load().then(() => cp95SheetDraw());
}
function cp95SheetDraw() {
  const m = document.getElementById('x-modal');
  const box = m && m.classList.contains('active') && document.getElementById('cp95-sheet');
  if (box) box.outerHTML = cp95SheetHtml();
}
function cp95SetTab(t) {
  cp95Tab = ['mine', 'top', 'paste'].includes(t) ? t : 'mine';
  cp95SheetDraw();
  if (cp95Tab === 'top' && !td91Data) td91Load().then(() => cp95SheetDraw());
  if (cp95Tab === 'paste') setTimeout(() => { const ta = document.getElementById('cp95-ta'); if (ta) ta.focus(); }, 50);
}
const CP95_TABS = [['mine', 'Your Decks'], ['top', 'Top Lists'], ['paste', 'Paste a List']];
function cp95SheetHtml() {
  const other = cp95Slot === 'a' ? cp95.b : cp95.a;
  const tabs = `<div class="td90-tabs cp95-tabs" role="group" aria-label="Pick a Deck">${CP95_TABS.map(([k, n]) => `<button type="button" aria-pressed="${k === cp95Tab}" onclick="cp95SetTab('${k}')">${n}</button>`).join('')}</div>`;
  const row = (tok, nameHtml, tag) => `<li><button type="button" class="cp95-opt${tok === other ? ' cp95-dim' : ''}" onclick="cp95Use('${esc(tok)}')">${nameHtml}${tag ? `<span class="cp95-tag">${tag}</span>` : ''}</button></li>`;
  let body = '';
  if (cp95Tab === 'mine') {
    if (!state.decks.length) body = `<p class="cp95-empty">No saved decks yet. Pick a top list or paste a list.</p>`;
    else body = `<ul class="cp95-opts">${state.decks.map(d => {
      const v = (typeof ensureVersions === 'function' ? ensureVersions(d) : d.versions) || [];
      const vers = [];
      for (let i = v.length - 2; i >= 0; i--) vers.push(`<li><button type="button" class="cp95-opt cp95-ver" onclick="cp95Use('${esc('v:' + d.id + ':' + i)}')"><span>${esc(verLabel(d, i))}</span></button></li>`);
      return row('d:' + d.id, `<span class="cp95-nm" data-no-tr>${esc(d.name)}</span>`, '') +
        (vers.length ? `<li><details class="cp95-vers"><summary>Earlier Versions</summary><ul class="cp95-opts">${vers.join('')}</ul></details></li>` : '');
    }).join('')}</ul>`;
  } else if (cp95Tab === 'top') {
    if (!td91Data) body = `<p class="cp95-empty">${td91Data === null && typeof _td91Load !== 'undefined' && !_td91Load ? 'Top lists did not load. Check your connection.' : 'Loading…'}</p>`;
    else {
      const q = mu60Norm(cp95Q);
      const ids = Object.keys(td91Data.decks).filter(id => !q || mu60Norm(td91Data.decks[id].name).includes(q));
      body = `<input type="text" enterkeyhint="search" class="cp95-q" id="cp95-q" placeholder="Search Decks" aria-label="Search Decks" value="${esc(cp95Q)}" oninput="cp95Find(this.value)">
        <ul class="cp95-opts" id="cp95-top">${cp95TopRows(ids, row)}</ul>`;
    }
  } else {
    body = `<label for="cp95-nm">Name</label><input type="text" id="cp95-nm" maxlength="60" placeholder="My List">
      <label for="cp95-ta" style="margin-top:0.6rem">List</label><textarea id="cp95-ta" class="cp95-ta" rows="9" spellcheck="false" placeholder="Paste a list from TCG Live or Limitless"></textarea>
      <p class="cp95-hint">Kept only while the app is open. It is not saved to your decks.</p>
      <div class="modal-actions"><button type="button" class="btn btn-primary" onclick="cp95PasteUse()">Compare This List</button></div>`;
  }
  return `<div id="cp95-sheet"><div class="modal-title">${cp95Slot === 'a' ? 'Pick Deck A' : 'Pick Deck B'}</div>${tabs}<div class="cp95-pick">${body}</div></div>`;
}
function cp95TopRows(ids, row) {
  if (!ids.length) return `<li class="cp95-empty">No deck matches that search.</li>`;
  const g = typeof TD90_GUIDES === 'object' ? TD90_GUIDES : {};
  return ids.map(id => row('t:' + id, `<span class="cp95-nm" data-no-tr>${esc(td91Data.decks[id].name)}</span>`, g[id] ? 'Guide' : '')).join('');
}
function cp95Find(v) {
  cp95Q = String(v || '').slice(0, 40);
  const ul = document.getElementById('cp95-top');
  if (!ul || !td91Data) return;
  const q = mu60Norm(cp95Q), other = cp95Slot === 'a' ? cp95.b : cp95.a;
  const row = (tok, nameHtml, tag) => `<li><button type="button" class="cp95-opt${tok === other ? ' cp95-dim' : ''}" onclick="cp95Use('${esc(tok)}')">${nameHtml}${tag ? `<span class="cp95-tag">${tag}</span>` : ''}</button></li>`;
  ul.innerHTML = cp95TopRows(Object.keys(td91Data.decks).filter(id => !q || mu60Norm(td91Data.decks[id].name).includes(q)), row);
}
function cp95PasteUse() {
  const ta = document.getElementById('cp95-ta'), nm = document.getElementById('cp95-nm');
  const text = ta ? ta.value.trim() : '';
  const cards = text ? parseDeckList(text) : [];
  if (!cards.length) { showToast('No cards found in that list.'); return; }
  const n = cards.reduce((a, c) => a + (Number(c.count) || 0), 0);
  if (n !== 60) showToast(`This list has ${n} cards, not 60. Compared as it is.`);
  cp95Pastes.push({ name: (nm && nm.value.trim().slice(0, 60)) || 'Pasted List', text });
  cp95Use('p:' + (cp95Pastes.length - 1));
}
function cp95Use(tok) {
  if (!cp95Parse(tok)) return;
  cp95[cp95Slot] = tok;
  try { closeSheet(); } catch (_) {}
  const s = document.getElementById('screen-compare');
  if (!s || !s.classList.contains('active')) showScreen('compare');
  cp95Render();
  cp95Fill();
}
function cp95Swap() { const t = cp95.a; cp95.a = cp95.b; cp95.b = t; cp95Render(); }

// ─── The screen ───
function cp95Slot1(slot) {
  const tok = cp95[slot], r = tok ? cp95Res.get(tok) : null, L = slot === 'a' ? 'Deck A' : 'Deck B';
  if (!tok) return `<button type="button" class="cp95-slot cp95-${slot} cp95-new" onclick="cp95Pick('${slot}')"><span class="cp95-k">${L}</span><span class="cp95-add"><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg><span>Pick a Deck</span></span></button>`;
  const total = r && r.cards ? r.cards.reduce((a, c) => a + (Number(c.count) || 0), 0) : null;
  const nm = r && r.name ? `<span class="cp95-sn" data-no-tr>${esc(r.name)}</span>` : `<span class="cp95-sn">${r && r.x ? 'This list is gone.' : 'Loading…'}</span>`;
  return `<button type="button" class="cp95-slot cp95-${slot}" onclick="cp95Pick('${slot}')" aria-label="${L}"><span class="cp95-k">${L}</span>${nm}
    ${r && r.sub ? `<span class="cp95-sub">${esc(r.sub)}</span>` : ''}${total != null ? `<span class="cp95-sub"><b>${total}</b> <span>cards</span></span>` : ''}<span class="cp95-chg">Change</span></button>`;
}
function cp95Render() {
  const el = document.getElementById('compare-body');
  if (!el) return;
  const top = `<div class="cp95-slots">${cp95Slot1('a')}<button type="button" class="icon-btn cp95-swap" onclick="cp95Swap()" aria-label="Swap" title="Swap"><svg class="ic"><use href="#i-compare"/></svg></button>${cp95Slot1('b')}</div>`;
  let body = '';
  const A = cp95.a && cp95Res.get(cp95.a), B = cp95.b && cp95Res.get(cp95.b);
  if (!cp95.a || !cp95.b) body = `<p class="ms94-lead">Pick two decks: one of yours, a top tournament list or any list you paste. See how their grades, matchups and cards differ.</p>`;
  else if (!A || !B || A.busy || B.busy) body = `<p class="ms94-note" aria-live="polite">Grading both lists…</p>`;
  else if (A.x || B.x) body = `<p class="ms94-note">${A.x === 'err' || B.x === 'err' ? 'Something went wrong reading one of the lists.' : 'One of the lists is gone. Pick another.'}</p>`;
  else {
    try { body = cp95Body(A, B); } catch (e) { console.warn('[compare]', e); body = `<p class="ms94-note">Something went wrong drawing the comparison.</p>`; }
  }
  el.innerHTML = `<div class="ms94-wrap cp95-wrap">${top}${body}</div>`;
}

const cp95Nm = r => `<b data-no-tr>${esc(r.name)}</b>`;
const cp95ArchName = id => {
  try { const d = mu60Data && mu60Data.decks.find(x => x.id === id); if (d) return d.name; } catch (_) {}
  try { if (ms94 && ms94.names[id]) return ms94.names[id]; } catch (_) {}
  try { const t = td91Deck(id); if (t) return t.name; } catch (_) {}
  return '';
};

function cp95Body(A, B) {
  let h = '';
  // Grades
  const gv = (r, k) => (r.g && r.g[k] != null ? r.g[k] : null);
  const row = (label, k, sub) => {
    const a = gv(A, k), b = gv(B, k);
    const ca = a != null && b != null && a > b ? ' cp95-hi' : '', cb = a != null && b != null && b > a ? ' cp95-hi' : '';
    return `<div class="cp95-gr${k === 'o' ? ' cp95-main' : ''}"><div class="cp95-gl"><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>
      <b class="cp95-gv cp95-a${ca}">${a == null ? 'N/A' : a.toFixed(1)}</b><b class="cp95-gv cp95-b${cb}">${b == null ? 'N/A' : b.toFixed(1)}</b></div>`;
  };
  let lead = '';
  const oa = gv(A, 'o'), ob = gv(B, 'o');
  if (oa != null && ob != null) lead = oa === ob ? `<p class="cp95-say">Both grade the same overall.</p>`
    : `<p class="cp95-say">${cp95Nm(oa > ob ? A : B)} <span>grades higher overall.</span></p>`;
  h += `<section class="cp95-sec"><h3 class="cp95-h">Grades</h3>${lead}
    <div class="cp95-grid"><div class="cp95-gr cp95-hd"><span></span><span class="cp95-a">Deck A</span><span class="cp95-b">Deck B</span></div>
    ${row('Overall', 'o')}${row('Card Strength', 'c', 'From the cards alone')}${row('Tournament Strength', 't', 'From how the deck type did in events')}</div>
    ${A.wait || B.wait ? `<p class="ms94-note">A grade shows once card data loads. Check your connection.</p>` : ''}
    <p class="ms94-note">Tournament Strength is N/A when the deck type has under 20 games.</p></section>`;

  // Head to head
  h += `<section class="cp95-sec"><h3 class="cp95-h">Head to Head</h3>${cp95H2H(A, B)}</section>`;

  // Card differences
  h += `<section class="cp95-sec"><h3 class="cp95-h">Card Differences</h3>${cp95Diff(A, B)}</section>`;

  // Expert
  h += `<section class="cp95-sec xp94"><h3 class="cp95-h">Odds</h3>${cp95Odds(A, B)}</section>`;
  const sc = cp95Scen(A, B);
  if (sc) h += `<section class="cp95-sec xp94"><h3 class="cp95-h">Scenarios</h3>${sc}</section>`;
  const tr = cp95Tour(A, B);
  if (tr) h += `<section class="cp95-sec xp94"><h3 class="cp95-h">Tournament Results</h3>${tr}</section>`;
  const atm = cp95Meta(A, B);
  if (atm) h += `<section class="cp95-sec xp94"><h3 class="cp95-h">Against the Meta</h3>${atm}</section>`;
  // 3.7.12: the mode card shows in both modes and names the one in use, so its heading, its toggle and the
  // sections above always agree (it read Casual Mode with Expert sections showing). md94Set updates it.
  if (typeof md94Expert === 'function') {
    if (typeof md94Apply === 'function') md94Apply();
    const cas = 'Expert Mode adds the odds, the scenarios, tournament results and Against the Meta for both decks.';
    const exp = 'Every comparison is showing. Casual Mode keeps the grades, Head to Head and Card Differences.';
    const x = md94Expert();
    h += `<div class="md94-card" id="md94-cmp" data-cas="${esc(cas)}" data-exp="${esc(exp)}"><div class="md94-top"><span class="md94-h">${x ? 'Expert Mode' : 'Casual Mode'}</span>${md94Seg()}</div>
    <p class="md94-p">${x ? exp : cas}</p></div>`;
  }
  h += `<p class="ms94-note">Nothing here is saved. Both lists are graded on this device, the same way as on the Grade tab.</p>`;
  return h;
}

/** Wins, losses and ties of deck type a against b, from a's side, or null. */
function cp95Rec(a, b) {
  let r = null;
  try { if (typeof ms94 !== 'undefined' && ms94 && ms94.pairs[a] && ms94.pairs[a][b]) r = ms94Sum(ms94.pairs[a][b]); } catch (_) {}
  if ((!r || r[0] + r[1] + r[2] === 0) && typeof mu60Data !== 'undefined' && mu60Data) {
    const da = mu60Data.decks.find(d => d.id === a), db = mu60Data.decks.find(d => d.id === b);
    if (da && da.vs[b]) r = mu60Sum(da.vs[b]);
    else if (db && db.vs[a]) { const x = mu60Sum(db.vs[a]); r = [x[1], x[0], x[2]]; }
  }
  return r && r[0] + r[1] + r[2] > 0 ? r : null;
}
const CP95_FEW = typeof MU60_FEW === 'number' ? MU60_FEW : 20;
function cp95H2H(A, B) {
  const na = A.arch && cp95ArchName(A.arch), nb = B.arch && cp95ArchName(B.arch);
  const types = `<p class="ms94-note cp95-types"><span>Deck types:</span> <b data-no-tr>${esc(na || '?')}</b> <span>and</span> <b data-no-tr>${esc(nb || '?')}</b></p>`;
  if (!A.arch || !B.arch) return `<p class="cp95-say">No tournament record for these two. A list needs to match a meta deck type.</p>${A.arch || B.arch ? types : ''}`;
  if (A.arch === B.arch) return `<p class="cp95-say">Both lists are the same deck type, so tournaments have no record between them.</p>${types}`;
  const r = cp95Rec(A.arch, B.arch);
  if (typeof mu60Data === 'undefined' || (!mu60Data && !(typeof ms94 !== 'undefined' && ms94))) return `<p class="ms94-note">Loading…</p>`;
  if (!r) return `<p class="cp95-say">No tournament matches between these deck types yet.</p>${types}`;
  const n = r[0] + r[1] + r[2];
  if (n < CP95_FEW) return `<p class="cp95-say">Only ${n} ${n === 1 ? 'match' : 'matches'} between these deck types. Too few to trust.</p>${types}`;
  const p = r[0] / n;
  const call = p >= 0.55 ? 'is favored against' : p >= 0.51 ? 'is slightly favored against' : p > 0.49 ? 'is even with' : p > 0.45 ? 'is slightly unfavored against' : 'is unfavored against';
  const tone = typeof mu60Tone === 'function' ? mu60Tone(p * 100) : '';
  return `<p class="cp95-say">${cp95Nm(A)} <span>${call}</span> ${cp95Nm(B)}</p>
    <div class="gr94-nums"><span class="gr94-big ${tone}">${ms94Pc1(p)}</span><span class="gr94-rec"><b>${r[0].toLocaleString('en-US')}</b> <span>Won</span> <b>${r[1].toLocaleString('en-US')}</b> <span>Lost</span> <b>${r[2].toLocaleString('en-US')}</b> <span>Tied</span></span></div>
    <p class="ms94-note"><span>Win rate of Deck A's deck type against Deck B's, in tournament matches.</span> <span>From ${n.toLocaleString('en-US')} matches.</span> <span>Ties count as not won.</span></p>${types}`;
}

function cp95Diff(A, B) {
  const ch = diffCards(B.cards, A.cards).filter(c => !c.print);   // from = B, to = A
  const TA = cardTotals(A.cards), TB = cardTotals(B.cards);
  const same = [...TA.keys()].filter(k => TB.has(k) && TA.get(k).n === TB.get(k).n).length;
  if (!ch.length) return `<p class="cp95-say">Same cards and counts in both lists.</p>`;
  const onlyA = ch.filter(c => c.from === 0), onlyB = ch.filter(c => c.to === 0), diff = ch.filter(c => c.from > 0 && c.to > 0);
  const grp = (title, rows) => rows.length ? `<tr class="cp95-gh"><th colspan="3"><span>${title}</span> <b>${rows.length}</b></th></tr>` +
    rows.map(c => `<tr><td data-no-tr>${esc(c.name)}</td><td class="cp95-a">${c.to || ''}</td><td class="cp95-b">${c.from || ''}</td></tr>`).join('') : '';
  const byName = (p, q) => p.name.localeCompare(q.name);
  return `<div class="cp95-chips"><span><b>${onlyA.length}</b> <span>only in Deck A</span></span><span><b>${onlyB.length}</b> <span>only in Deck B</span></span><span><b>${diff.length}</b> <span>different counts</span></span><span><b>${same}</b> <span>the same</span></span></div>
    <div class="o-table-wrap"><table class="o-table cp95-t"><thead><tr><th>Card</th><th class="cp95-a">A</th><th class="cp95-b">B</th></tr></thead><tbody>
    ${grp('Only in Deck A', onlyA.sort((p, q) => q.to - p.to || byName(p, q)))}${grp('Only in Deck B', onlyB.sort((p, q) => q.from - p.from || byName(p, q)))}${grp('Different Counts', diff.sort(byName))}
    </tbody></table></div><p class="ms94-note">Cards with the same count in both lists are left out. A different printing of the same card counts as the same card.</p>`;
}

function cp95Odds(A, B) {
  if (!A.R || !B.R) return `<p class="ms94-note">The odds show once card data loads for both lists.</p>`;
  const SA = simulateOdds({ cards: A.cards, format: A.format }, SIM_TRIALS), SB = simulateOdds({ cards: B.cards, format: B.format }, SIM_TRIALS);
  if (!SA || !SB) return `<p class="ms94-note">The odds show once card data loads for both lists.</p>`;
  const aA = oddsAttacker(SA), aB = oddsAttacker(SB);
  const turnN = (aA && aA.turn === 3) || (aB && aB.turn === 3) ? 3 : 2;
  const atk = S => oddsAttacker(S) ? (S.anySearch ? (turnN === 3 ? S.onlineS3 : S.onlineS) : (turnN === 3 ? S.online3 : S.online)) : null;
  return `<div class="o-table-wrap"><table class="o-table cmp-t"><thead><tr><th></th><th class="cp95-a">A</th><th class="cp95-b">B</th><th></th></tr></thead><tbody>
    ${compareOddsRow('Mulligan', SA.anyBasic ? SA.mulligan : null, SB.anyBasic ? SB.mulligan : null, false)}
    ${compareOddsRow('Draw card T1', SA.anyDrawT1 ? SA.drawT1 : null, SB.anyDrawT1 ? SB.drawT1 : null, true)}
    ${compareOddsRow('Attacker by T' + turnN + ' <small class="nt-muted">any opening hand</small>', atk(SA), atk(SB), true)}
    ${compareOddsRow('Line locked in prizes', SA.locked, SB.locked, false)}
    </tbody></table></div><p class="ms94-note">Counted like the Odds tab. The last column is Deck A minus Deck B.</p>`;
}

function cp95Scen(A, B) {
  const sp = R => { try { const s = R && R.via && R.via.parts && R.via.parts.speed; return s && s.deck && Array.isArray(s.deck.sc) ? s : null; } catch (_) { return null; } };
  const a = sp(A.R), b = sp(B.R);
  if (!a || !b || typeof G80_SC === 'undefined') return '';
  const fs = x => x && x.f != null ? `${esc(oOf(x.f))} / ${esc(oOf(x.s))}` : '?';
  const avg = x => x && x.f != null ? (x.f + x.s) / 2 : null;
  const sub = ['No key card prized', '1 key card prized', '2 or more key cards prized', 'None in your opening hand', 'Played on you before your second turn', 'A backup ready 2 turns later'];
  const rows = G80_SC.map((nm, c) => {
    const x = a.deck.sc[c], y = b.deck.sc[c], p = avg(x), q = avg(y);
    const ca = p != null && q != null && p - q >= 0.02 ? ' cp95-hi' : '', cb = p != null && q != null && q - p >= 0.02 ? ' cp95-hi' : '';
    return `<tr><td>${esc(nm)}<span class="o-sub">${esc(sub[c])}</span></td><td class="cp95-a${ca}">${fs(x)}</td><td class="cp95-b${cb}">${fs(y)}</td></tr>`;
  }).join('');
  return `<div class="o-table-wrap"><table class="o-table cp95-t cp95-sc"><thead><tr><th>Scenario</th><th class="cp95-a">A</th><th class="cp95-b">B</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="ms94-note">Games out of 100 with an attacker ready on time, going first, then going second. The whole deck, as on the Odds tab.</p>`;
}

function cp95Tour(A, B) {
  if (typeof mu60Data === 'undefined' || !mu60Data || (!A.arch && !B.arch)) return '';
  const d = id => id ? mu60Data.decks.find(x => x.id === id) : null;
  const da = d(A.arch), db = d(B.arch);
  if (!da && !db) return '';
  const wr = x => { if (!x) return null; const r = mu60Sum(x.rec), n = r[0] + r[1] + r[2]; return n >= CP95_FEW ? r[0] / n : null; };
  const cell = (v, cls) => `<td class="${cls}">${v == null ? 'N/A' : v}</td>`;
  const a1 = wr(da), b1 = wr(db);
  return `<div class="o-table-wrap"><table class="o-table cp95-t"><thead><tr><th></th><th class="cp95-a">A</th><th class="cp95-b">B</th></tr></thead><tbody>
    <tr><td>Deck Type</td><td class="cp95-a" data-no-tr>${esc(da ? da.name : '?')}</td><td class="cp95-b" data-no-tr>${esc(db ? db.name : '?')}</td></tr>
    <tr><td>Win Rate</td>${cell(a1 == null ? null : ms94Pc1(a1), 'cp95-a' + (a1 != null && b1 != null && a1 > b1 ? ' cp95-hi' : ''))}${cell(b1 == null ? null : ms94Pc1(b1), 'cp95-b' + (a1 != null && b1 != null && b1 > a1 ? ' cp95-hi' : ''))}</tr>
    <tr><td>Share of Lists</td>${cell(da && da.share ? ms94Pc1(da.share / 100) : null, 'cp95-a')}${cell(db && db.share ? ms94Pc1(db.share / 100) : null, 'cp95-b')}</tr>
    </tbody></table></div><p class="ms94-note">Every list of each deck type in the tournament window, not these two lists.</p>`;
}

function cp95Meta(A, B) {
  if (typeof mu60Data === 'undefined' || !mu60Data || !A.arch || !B.arch) return '';
  const da = mu60Data.decks.find(x => x.id === A.arch), db = mu60Data.decks.find(x => x.id === B.arch);
  if (!da || !db) return '';
  const cell = (me, opp, cls) => {
    if (me.id === opp) return `<td class="${cls}">Mirror</td>`;
    const r = me.vs[opp] ? mu60Sum(me.vs[opp]) : null, n = r ? r[0] + r[1] + r[2] : 0;
    if (n < CP95_FEW) return `<td class="${cls}">N/A</td>`;
    const p = r[0] / n * 100, tone = p >= 55 ? ' g2' : p >= 51 ? ' g1' : p < 45 ? ' b2' : p <= 49 ? ' b1' : '';
    return `<td class="${cls}${tone}">${Math.round(p)}%</td>`;
  };
  const rows = mu60Data.cols.map(c => {
    const o = mu60Data.decks.find(x => x.id === c);
    return o ? `<tr><td data-no-tr>${esc(o.name)}</td>${cell(da, c, 'cp95-a')}${cell(db, c, 'cp95-b')}</tr>` : '';
  }).join('');
  return `<div class="o-table-wrap"><table class="o-table cp95-t cp95-atm"><thead><tr><th>Against</th><th class="cp95-a">A</th><th class="cp95-b">B</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="ms94-note">Each deck type's win rate against the decks played most. N/A is under 20 games.</p>`;
}

// ─── Ways in ───
// Top list sheet: Compare sets this list as Deck A.
if (typeof td91Sheet === 'function') {
  const _ts = td91Sheet;
  td91Sheet = function (id) {
    let h = _ts.apply(this, arguments);
    try {
      if (td91Deck(id)) h = h.replace('<div class="modal-actions td91-acts">', `<div class="modal-actions td91-acts"><button class="btn" onclick="closeSheet();openDeckCompare('t:${esc(id)}', cp95.b === 't:${esc(id)}' ? '' : null)"><svg class="ic" aria-hidden="true"><use href="#i-compare"/></svg>Compare</button>`);
    } catch (_) {}
    return h;
  };
}
// Notes tab: Compare Lists links to Deck Compare with this deck as Deck A.
if (typeof renderCompare === 'function') {
  const _rc = renderCompare;
  renderCompare = function (deck) {
    const h = _rc.apply(this, arguments);
    try {
      const btn = `<button type="button" class="btn btn-sm cp95-open" onclick="cp95FromNotes()"><svg class="ic" aria-hidden="true"><use href="#i-compare"/></svg>Compare With Any Deck</button>`;
      return h.replace(/<\/div>$/, btn + '</div>');
    } catch (_) { return h; }
  };
}
function cp95FromNotes() {
  const deck = findDeck(state.activeDeckId);
  if (!deck) return;
  const sel = typeof _cmpSel === 'string' ? _cmpSel : '';
  const b = sel.startsWith('d:') ? sel : sel.startsWith('v:') ? 'v:' + deck.id + ':' + sel.slice(2) : '';
  openDeckCompare('d:' + deck.id, b);
}

// rdydeck.com/#compare, #compare=<top list id> or #compare=<id>,<id>.
function cp95Hash() {
  const m = /^#compare(?:=([a-z0-9-]{1,60})(?:,([a-z0-9-]{1,60}))?)?$/.exec(location.hash || '');
  if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  openDeckCompare(m[1] ? 't:' + m[1] : null, m[2] ? 't:' + m[2] : null);
}
window.addEventListener('hashchange', cp95Hash);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(cp95Hash, 450));
else setTimeout(cp95Hash, 450);

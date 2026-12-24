// ═══════════ Your Results and the Tier List Maker ═══════════
// Mason, 4 Dec 2026: "Build both" (a match log next to the grade, and a tier list maker), to ship
// together in the next 3.x.0 release.
//   Your Results (Grade tab): the matches logged in the Tournament Log for this deck, next to how
//     decks like it did in tournaments (the same deck and the same matchups.json numbers Against the
//     Meta uses). The opponent box in Log a Match also offers the meta deck names, so a typed opponent
//     lines up with a tournament deck. Everything is read from the log saved on this device; nothing
//     is sent anywhere. It changes no grade, score or weight.
//   Tier List Maker (home, More): drag decks from tournament results into S to D, then share it as a
//     link (#tiers=...) or save it as a picture (rdydeck-tier-list-<name>.png). The list is kept in
//     this browser only. A shared link opens read only, with Edit a Copy.
// No ads in either.

// ─── Your Results ───
const MT93_FEW = 5;   // fewer of your own matches than this reads as a small sample

const mt93Strip = s => (typeof mu60Norm === 'function' ? mu60Norm(s) : String(s || '').toLowerCase()).replace(/\bex\b/g, ' ').replace(/\s+/g, ' ').trim();
/** The tournament deck a typed opponent name stands for: its name or id, with or without "ex". */
function mt93OppArch(opp, data) {
  const k = mt93Strip(opp);
  if (!k || !data) return null;
  const tight = x => x.replace(/ /g, ''), kt = tight(k);   // "ns zoroark" is N's Zoroark too
  return data.decks.find(d => d.id !== 'other' && (mt93Strip(d.name) === k || mt93Strip(d.id.replace(/-/g, ' ')) === k)) ||
    data.decks.find(d => d.id !== 'other' && (tight(mt93Strip(d.name)) === kt || tight(mt93Strip(d.id.replace(/-/g, ' '))) === kt)) || null;
}
/** The deck Against the Meta compares with: the player's pick, else the graded deck, else the closest. */
function mt93Arch(deck, data) {
  if (!data || deck.format === 'expanded' || deck.format === 'prerelease') return null;
  const pick = typeof mu60Picks === 'function' ? mu60Picks()[deck.id] : null;
  const picked = pick && data.decks.find(d => d.id === pick);
  if (picked) return picked;
  try {
    const R = typeof g29Grade === 'function' ? g29Grade(deck) : null;
    const g = R && R.res ? data.decks.find(d => d.id === R.res.id) : null;
    if (g) return g;
  } catch (_) {}
  return typeof mu60Match === 'function' ? mu60Match(deck, data) : null;
}
const mt93Pc = (w, n) => n ? Math.round(w / n * 100) + '%' : 'N/A';

function mt93Section(deck) {
  if (!deck || typeof tlogRecord !== 'function') return '';
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  const logs = (state.tlog || []).filter(x => x.deckId === deck.id);
  const id = esc(deck.id);
  const btns = `<div class="hp-actions mt93-btns"><button type="button" class="btn btn-sm" onclick="mt93Log('${id}')">${typeof ic23 === 'function' ? ic23('plus') : ''}Log a Match</button>${logs.length ? `<button type="button" class="btn btn-sm" onclick="openTlog('${id}')">${typeof ic23 === 'function' ? ic23('trophy') : ''}Tournament Log</button>` : ''}</div>`;
  const head = line => `<details class="g-sec g29-fold" id="mt93-sec"><summary><span class="r38-t"><span class="g-sec-t">Your Results</span><span class="r38-line">${line}</span></span></summary>
    <div class="g-sec-i">Your logged matches with this deck, next to how decks like it did in tournaments. It does not change the grade.</div>`;
  if (!logs.length) {
    return head('<span>No matches logged</span>') + `<p class="mu60-p">Log your matches and your record shows here next to the tournament numbers. Your log stays on this device.</p>${btns}</details>`;
  }
  const all = tlogRecord(logs, () => true);
  const arch = mt93Arch(deck, data);
  // Rows by opponent, matched to a tournament deck where the name fits one.
  const by = new Map();
  logs.forEach(x => {
    const o = mt93OppArch(x.opp, data);
    const key = o ? 'a:' + o.id : 'n:' + String(x.opp || '').trim().toLowerCase();
    const row = by.get(key) || { name: o ? o.name : String(x.opp || '').trim(), opp: o, xs: [] };
    row.xs.push(x);
    by.set(key, row);
  });
  const rows = [...by.values()].sort((a, b) => b.xs.length - a.xs.length || String(a.name).localeCompare(String(b.name)));
  const mirror = r => arch && r.opp && r.opp.id === arch.id;
  const cmp = logs.filter(x => { const o = mt93OppArch(x.opp, data); return !(arch && o && o.id === arch.id); });
  const you = tlogRecord(cmp, () => true);
  const line = `<span class="mv92-k"><b>${all.w}-${all.l}-${all.t}</b> <span>Your Record</span></span><span class="mv92-k"><b>${mt93Pc(all.w, all.n)}</b> <span>Wins</span></span>`;
  let h = head(line);
  // The two numbers side by side.
  let tr = null;
  if (arch && typeof mu60Sum === 'function') { const s = mu60Sum(arch.rec); tr = { w: s[0], n: s[0] + s[1] + s[2] }; }
  h += `<div class="pg-tiles mt93-tiles">
    <div class="pg-tile"><div class="pl">You</div><div class="pv">${mt93Pc(you.w, you.n)}</div><div class="ps">${you.w}-${you.l}-${you.t} in ${you.n} ${you.n === 1 ? 'match' : 'matches'}</div></div>
    <div class="pg-tile"><div class="pl">Decks Like Yours</div><div class="pv">${tr && tr.n ? mt93Pc(tr.w, tr.n) : 'N/A'}</div><div class="ps">${tr && tr.n ? `<span data-no-tr>${esc(arch.name)}</span>` : 'No close tournament deck'}</div></div></div>`;
  if (you.n && you.n < MT93_FEW) h += `<p class="mu60-f">${you.n === 1 ? 'One match is' : 'A few matches are'} a small sample, so your rate can swing a lot.</p>`;
  if (cmp.length < logs.length) h += `<p class="mu60-f">Mirror matches are left out of You, like the tournament numbers.</p>`;
  // By opponent: your record and rate, and the tournament win rate of decks like yours against that deck.
  h += `<div class="mu60-t mt93-t" role="table" aria-label="Your results by opponent">
    <div class="mu60-r mt93-r mu60-h" role="row"><span role="columnheader">Against</span><span role="columnheader">You</span><span role="columnheader">Your Rate</span><span role="columnheader">Tournaments</span></div>
    ${rows.map(r => {
      const rec = tlogRecord(r.xs, () => true);
      let t = 'N/A', cls = '';
      if (arch && r.opp && !mirror(r) && arch.vs && arch.vs[r.opp.id] && typeof mu60Sum === 'function') {
        const s = mu60Sum(arch.vs[r.opp.id]), n = s[0] + s[1] + s[2];
        if (n) { const p = s[0] / n * 100; t = mt93Pc(s[0], n); cls = n < (typeof MU60_FEW === 'number' ? MU60_FEW : 20) ? ' mt93-thin' : ' ' + (typeof mu60Tone === 'function' ? mu60Tone(p) : ''); }
      }
      return `<div class="mu60-r mt93-r" role="row">${r.name ? `<span role="cell" data-no-tr>${esc(r.name)}</span>` : '<span role="cell">Unknown deck</span>'}<span role="cell">${rec.w}-${rec.l}-${rec.t}</span><span role="cell">${mt93Pc(rec.w, rec.n)}</span><span role="cell" class="mu60-p2${cls}">${t}</span></div>`;
    }).join('')}</div>`;
  h += `<p class="mu60-f">Ties count as not won on both sides. Tournaments is the win rate of all lists of the closest deck against that deck, not your exact list. N/A means no tournament numbers for that matchup.</p>`;
  if (rows.some(r => !r.opp)) h += `<p class="mu60-f">Pick opponents from the list in Log a Match so they line up with tournament decks.</p>`;
  return h + btns + `</details>`;
}

/** Log a Match for this deck, from the Grade tab. */
function mt93Log(deckId) {
  if (typeof openTlogForm !== 'function') return;
  _tlogDeck = deckId || '';
  openTlogForm();
}

(function () {
  if (typeof renderGrade !== 'function') return;
  const _rg = renderGrade;
  renderGrade = function () {
    const r = _rg.apply(this, arguments);
    try {
      const deck = state.decks.find(d => d.id === state.activeDeckId);
      const el = document.getElementById('grade-body');
      const fix = el && el.querySelector('#g29-fix');
      if (!deck || !fix || el.querySelector('#mt93-sec')) return r;
      const h = mt93Section(deck);
      if (!h) return r;
      const after = el.querySelector('#wo83-sec') || el.querySelector('#mu60-sec') || el.querySelector('#r29-sec') || fix;   // after Watch Out For, which follows Against the Meta
      after.insertAdjacentHTML('afterend', h);
    } catch (e) { console.warn('[your results]', e); }
    return r;
  };
  // After a match is saved or deleted from the Grade tab, draw the tab again.
  const redraw = () => {
    const scr = document.getElementById('screen-review');
    if (scr && scr.classList.contains('active')) { try { renderGrade(); } catch (_) {} }
  };
  if (typeof saveTlog === 'function') { const _s = saveTlog; saveTlog = async function () { const r = await _s.apply(this, arguments); redraw(); return r; }; }
  if (typeof deleteTlog === 'function') { const _d = deleteTlog; deleteTlog = async function () { const r = await _d.apply(this, arguments); redraw(); return r; }; }
  // The opponent box offers the meta decks too, most played first.
  if (typeof openTlogForm === 'function') {
    const _f = openTlogForm;
    openTlogForm = function () {
      const r = _f.apply(this, arguments);
      try {
        const dl = document.getElementById('tl-opp-list');
        const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
        if (dl && data) {
          const have = new Set([...dl.querySelectorAll('option')].map(o => mt93Strip(o.value)));
          const add = data.decks.filter(d => d.id !== 'other').slice().sort((a, b) => (b.share || 0) - (a.share || 0))
            .filter(d => !have.has(mt93Strip(d.name)));
          dl.insertAdjacentHTML('beforeend', add.map(d => `<option value="${esc(d.name)}">`).join(''));
        } else if (typeof mu60Load === 'function') mu60Load();
      } catch (_) {}
      return r;
    };
  }
})();

// ─── Tier List Maker ───
const TL93_KEY = 'rd_tl93';
const TL93_TIERS = ['S', 'A', 'B', 'C', 'D'];
const TL93_COL = { S: '#ef5a4b', A: '#e07a4a', B: '#d9b24a', C: '#6cba8a', D: '#6f9fd0' };   // the grade card's colors
const TL93_POOL = 24;      // decks offered at first, most played first
const TL93_NAME = 40;      // longest name
let tl93 = null;           // { name, t: { S: [ids], ... } } the player's own list
let tl93View = null;       // a shared list being looked at, read only
let tl93Pick = null;       // a deck picked by tap, waiting for a tier
let tl93All = false;       // every deck in the pool, not just the most played

function tl93Blank() { const t = {}; TL93_TIERS.forEach(k => { t[k] = []; }); return { name: '', t }; }
function tl93Clean(o) {
  const out = tl93Blank();
  if (!o || typeof o !== 'object') return out;
  out.name = String(o.name || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, TL93_NAME);
  const seen = new Set();
  TL93_TIERS.forEach(k => {
    const xs = o.t && Array.isArray(o.t[k]) ? o.t[k] : [];
    out.t[k] = xs.filter(id => typeof id === 'string' && /^[a-z0-9-]{1,50}$/.test(id) && !seen.has(id) && seen.add(id)).slice(0, 60);
  });
  return out;
}
function tl93Load() {
  if (tl93) return tl93;
  try { tl93 = tl93Clean(JSON.parse(safeLocalGet(TL93_KEY) || 'null')); } catch (_) { tl93 = tl93Blank(); }
  return tl93;
}
function tl93Save() { try { safeLocalSet(TL93_KEY, JSON.stringify(tl93)); } catch (_) {} }
const tl93Placed = L => new Set(TL93_TIERS.flatMap(k => L.t[k]));
/** A deck's name: from the tournament file, or made from its id when it has left the file. */
function tl93Name(id) {
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  const d = data && data.decks.find(x => x.id === id);
  if (d) return d.name;
  return id.split('-').map(w => w === 'ex' ? 'ex' : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
function tl93Decks() {
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  return data ? data.decks.filter(d => d.id !== 'other').slice().sort((a, b) => (b.share || 0) - (a.share || 0)) : [];
}

function openTierList() {
  tl93Load();
  tl93View = null;
  tl93Pick = null;
  if (typeof mu60Load === 'function') mu60Load();
  showScreen('tier');
  tl93Render();
}

function tl93Chip(id, edit) {
  const sel = edit && tl93Pick === id ? ' tl93-sel' : '';
  const nm = esc(tl93Name(id));
  return edit ? `<button type="button" class="tl93-chip${sel}" data-id="${esc(id)}" aria-pressed="${tl93Pick === id}"><span data-no-tr>${nm}</span></button>`
    : `<span class="tl93-chip" data-id="${esc(id)}"><span data-no-tr>${nm}</span></span>`;
}
function tl93Board(L, edit) {
  return `<div class="tl93-board">${TL93_TIERS.map(k => `<div class="tl93-row" data-tier="${k}">
    ${edit ? `<button type="button" class="tl93-lab" style="--tc:${TL93_COL[k]}" data-tier="${k}" aria-label="Move here: ${k}" data-no-tr>${k}</button>` : `<span class="tl93-lab" style="--tc:${TL93_COL[k]}" data-no-tr>${k}</span>`}
    <div class="tl93-zone" data-tier="${k}">${L.t[k].map(id => tl93Chip(id, edit)).join('')}</div></div>`).join('')}</div>`;
}

function tl93Render() {
  const el = document.getElementById('tier-body');
  if (!el) return;
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  const title = document.getElementById('tier-title');
  if (tl93View) {
    const V = tl93View;
    if (title) { title.textContent = V.name || 'Shared Tier List'; title.toggleAttribute('data-no-tr', !!V.name); }
    el.innerHTML = `<div class="tl93-wrap"><p class="tl93-note">A tier list someone shared with you.</p>${tl93Board(V, false)}
      <div class="hp-actions tl93-acts"><button type="button" class="btn btn-primary" onclick="tl93Copy()">${ic93('edit')}Edit a Copy</button><button type="button" class="btn" onclick="tl93Image(true)">${ic93('image')}Save Image</button></div></div>`;
    return;
  }
  const L = tl93Load();
  if (title) { title.textContent = L.name || 'Tier List Maker'; title.toggleAttribute('data-no-tr', !!L.name); }
  if (!data) {
    el.innerHTML = `<div class="tl93-wrap"><p class="tl93-note">${typeof mu60Tried !== 'undefined' && mu60Tried && !mu60Busy ? 'Tournament decks did not load. Check your connection.' : 'Loading tournament decks…'}</p></div>`;
    return;
  }
  const placed = tl93Placed(L), all = tl93Decks().filter(d => !placed.has(d.id));
  const pool = tl93All ? all : all.slice(0, TL93_POOL);
  const empty = !placed.size;
  el.innerHTML = `<div class="tl93-wrap">
    <div class="mb"><label for="tl93-name">Name</label><input type="text" id="tl93-name" maxlength="${TL93_NAME}" placeholder="My Tier List" autocomplete="off" value="${esc(L.name)}" oninput="tl93SetName(this.value)"><p class="tl93-note tl93-warn">Anyone who gets your link or picture sees this name. Don't put your real name in it.</p></div>
    ${tl93Board(L, true)}
    <div class="tl93-ph"><h3 class="mv92-h">Decks to Place</h3><span class="tl93-n">${all.length}</span></div>
    <div class="tl93-zone tl93-pool" data-tier="pool">${pool.map(d => tl93Chip(d.id, true)).join('') || '<span class="tl93-done">Every deck is placed.</span>'}</div>
    ${all.length > TL93_POOL ? `<button type="button" class="td90-more tl93-more" aria-expanded="${tl93All}" onclick="tl93All=!tl93All;tl93Render()">${tl93All ? 'Show Fewer Decks' : 'Show All Decks'}</button>` : ''}
    <p class="tl93-note">${tl93Pick ? 'Tap a tier to move the deck there, or tap the deck again to put it back.' : 'Drag a deck into a tier, or tap a deck and then a tier.'} <span>Most played decks first, from tournament results.</span></p>
    <div class="hp-actions tl93-acts">
      <button type="button" class="btn btn-primary" onclick="tl93Share()"${empty ? ' disabled' : ''}>${ic93('link')}Share Link</button>
      <button type="button" class="btn" onclick="tl93Image(false)"${empty ? ' disabled' : ''}>${ic93('image')}Save Image</button>
      <button type="button" class="btn btn-ghost" onclick="tl93Reset()"${empty && !L.name ? ' disabled' : ''}>${ic93('undo')}Start Over</button>
    </div>
    <p class="tl93-note">Your tier list stays in this browser.</p></div>`;
  tl93Wire(el);
}
const ic93 = n => typeof ic23 === 'function' ? ic23(n) : '';

function tl93SetName(v) {
  const L = tl93Load();
  L.name = String(v || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, TL93_NAME);
  tl93Save();
  const title = document.getElementById('tier-title');
  if (title) { title.textContent = L.name || 'Tier List Maker'; title.toggleAttribute('data-no-tr', !!L.name); }
  const r = document.querySelector('#tier-body .tl93-acts .btn-ghost');
  if (r) r.disabled = !L.name && !tl93Placed(L).size;
}

/** Put a deck in a tier (or back in the pool), before the deck at index `at` (end when null). */
function tl93Move(id, tier, at) {
  const L = tl93Load();
  TL93_TIERS.forEach(k => { L.t[k] = L.t[k].filter(x => x !== id); });
  if (TL93_TIERS.includes(tier)) {
    const xs = L.t[tier];
    xs.splice(at == null || at < 0 || at > xs.length ? xs.length : at, 0, id);
  }
  tl93Pick = null;
  tl93Save();
  tl93Render();
}

async function tl93Reset() {
  if (!(await rdConfirm({ title: 'Start over?', text: 'This clears your tier list and its name.', yes: 'Start Over', danger: true }))) return;
  tl93 = tl93Blank();
  tl93Pick = null;
  tl93Save();
  tl93Render();
}

// Drag with a finger or a mouse (pointer events, so it works on phones), or tap a deck then a tier.
function tl93Wire(el) {
  if (el.dataset.tl93) return;   // the body stays; only its inside is drawn again
  el.dataset.tl93 = '1';
  let drag = null;
  const zoneAt = (x, y) => {
    const t = document.elementFromPoint(x, y);
    const row = t && t.closest('.tl93-row, .tl93-pool');
    if (!row) return null;
    return row.classList.contains('tl93-pool') ? row : row.querySelector('.tl93-zone');
  };
  const indexIn = (zone, x, y, id) => {
    const chips = [...zone.querySelectorAll('.tl93-chip')].filter(c => c.dataset.id !== id);
    for (let i = 0; i < chips.length; i++) {
      const r = chips[i].getBoundingClientRect();
      if (y < r.top) return i;
      if (y <= r.bottom && x < r.left + r.width / 2) return i;
    }
    return chips.length;
  };
  const mark = z => el.querySelectorAll('.tl93-over').forEach(n => n !== z && n.classList.remove('tl93-over')) || (z && z.classList.add('tl93-over'));
  el.addEventListener('pointerdown', e => {
    const c = e.target.closest('.tl93-chip');
    if (!c || e.button > 0) return;
    if (!el.querySelector('.tl93-board button')) return;   // a shared list is read only
    // A finger holds a moment before dragging, so a swipe over the decks still scrolls the page.
    const touch = e.pointerType === 'touch';
    drag = { id: c.dataset.id, c, x0: e.clientX, y0: e.clientY, on: false, pid: e.pointerId, armed: !touch };
    if (touch) { const d = drag; d.timer = setTimeout(() => { if (drag === d) { d.armed = true; c.classList.add('tl93-hold'); } }, 220); }
  });
  // Once a hold has started a drag, the finger moves the deck, not the page.
  el.addEventListener('touchmove', e => { if (drag && drag.armed) e.preventDefault(); }, { passive: false });
  el.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
      if (!drag.armed) { clearTimeout(drag.timer); drag = null; return; }   // a swipe: let the page scroll
      drag.on = true;
      const r = drag.c.getBoundingClientRect();
      const g = drag.c.cloneNode(true);
      g.classList.add('tl93-ghost');
      g.style.width = r.width + 'px';
      document.body.appendChild(g);
      drag.g = g; drag.dx = drag.x0 - r.left; drag.dy = drag.y0 - r.top;
      drag.c.classList.add('tl93-lift');
      try { drag.c.setPointerCapture(e.pointerId); } catch (_) {}
    }
    e.preventDefault();
    drag.g.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px)`;
    mark(zoneAt(e.clientX, e.clientY));
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    clearTimeout(d.timer);
    d.c.classList.remove('tl93-hold');
    if (!d.on) return;   // a tap: the click handler below picks the deck
    d.g.remove();
    d.c.classList.remove('tl93-lift');
    mark(null);
    d.moved = true;
    el.dataset.dragged = '1';
    setTimeout(() => { delete el.dataset.dragged; }, 50);
    if (e.type === 'pointercancel') return;
    const z = zoneAt(e.clientX, e.clientY);
    if (!z) return;
    const tier = z.dataset.tier;
    tl93Move(d.id, tier, tier === 'pool' ? null : indexIn(z, e.clientX, e.clientY, d.id));
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  // Touch scrolling stays on everywhere but the chips themselves.
  el.addEventListener('click', e => {
    if (el.dataset.dragged) return;
    const c = e.target.closest('.tl93-chip');
    if (c) {
      const id = c.dataset.id;
      const inPool = !!c.closest('.tl93-pool');
      if (tl93Pick === id) { if (!inPool) tl93Move(id, 'pool'); else { tl93Pick = null; tl93Render(); } return; }
      tl93Pick = id;
      tl93Render();
      return;
    }
    const z = e.target.closest('.tl93-lab, .tl93-row');
    if (z && tl93Pick) tl93Move(tl93Pick, z.dataset.tier, null);
  });
}

// ─── Share as a link: rdydeck.com/#tiers=1~<name>~S.id.id~A.id~B~C~D ───
function tl93Code(L) {
  const name = encodeURIComponent(L.name || '').replace(/~/g, '%7E');
  return '1~' + name + '~' + TL93_TIERS.map(k => k + (L.t[k].length ? '.' + L.t[k].join('.') : '')).join('~');
}
function tl93Parse(code) {
  const p = String(code || '').split('~');
  if (p[0] !== '1' || p.length < 2 + TL93_TIERS.length) return null;
  let name = '';
  try { name = decodeURIComponent(p[1]); } catch (_) { name = ''; }
  const t = {};
  TL93_TIERS.forEach((k, i) => {
    const s = p[2 + i] || '';
    if (s.charAt(0) !== k) { t[k] = []; return; }
    t[k] = s.slice(1).split('.').filter(Boolean);
  });
  const L = tl93Clean({ name, t });
  return tl93Placed(L).size ? L : null;
}
function tl93Url(L) { return 'https://rdydeck.com/#tiers=' + tl93Code(L); }
async function tl93Share() {
  const L = tl93Load();
  const url = tl93Url(L);
  const text = (L.name ? L.name + '. ' : '') + tl93T('A Pokémon TCG tier list made with RdyDeck.');
  try {
    if (navigator.share) { await navigator.share({ title: L.name || tl93T('Tier List'), text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); showToast('Tier list link copied.'); }
  catch (_) { showToast(url); }
}
function tl93Hash() {
  const m = /^#tiers=(.+)$/.exec(location.hash || '');
  if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  const L = tl93Parse(m[1]);
  if (!L) { showToast('That tier list link is not complete.'); return; }
  tl93View = L;
  tl93Pick = null;
  if (typeof mu60Load === 'function') mu60Load();
  if (typeof closeSheet === 'function') { try { closeSheet(); } catch (_) {} }
  showScreen('tier');
  tl93Render();
}
async function tl93Copy() {
  const V = tl93View;
  if (!V) return;
  const L = tl93Load();
  if ((tl93Placed(L).size || L.name) && !(await rdConfirm({ title: 'Replace your tier list?', text: 'Your own tier list is swapped for a copy of this one.', yes: 'Replace' }))) return;
  tl93 = tl93Clean(V);
  tl93View = null;
  tl93Save();
  tl93Render();
  showToast('Copied. Make it your own.');
}

// ─── Save as a picture: rdydeck-tier-list-<name>.png ───
const TL93_IMG = { bg: '#131210', panel: '#1a1917', line: 'rgba(237,232,222,0.14)', text: '#ede8de', text2: '#bdb6a9', mark: '#e5483a' };
function tl93T(s) { try { return window.rdI18n && typeof rdI18n.t === 'function' ? rdI18n.t(s) : s; } catch (_) { return s; } }
function tl93Fit(x, s, max) {
  if (x.measureText(s).width <= max) return s;
  let t = s;
  while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}
async function tl93Draw(L) {
  try {
    if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('800 60px "RD Display"'), document.fonts.load('700 40px "RD Display"'), document.fonts.load('600 30px "RD Body"')]);
  } catch (_) {}
  const D = '"RD Display", "Arial Narrow", sans-serif', B = '"RD Body", system-ui, sans-serif';
  const W = 1080, PAD = 56, LAB = 96, GAP = 12, CH = 58, CP = 22, top = 200;
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  // Lay the chips out first, so the picture is as tall as the list.
  x.font = `600 28px ${B}`;
  const zoneW = W - PAD * 2 - LAB - 16;
  const lay = TL93_TIERS.map(k => {
    const chips = [];
    let cx = 0, cy = 0;
    L.t[k].forEach(id => {
      const label = tl93Fit(x, tl93Name(id), zoneW - CP * 2);
      const w = Math.min(zoneW, x.measureText(label).width + CP * 2);
      if (cx && cx + w > zoneW) { cx = 0; cy += CH + GAP; }
      chips.push({ label, x: cx, y: cy, w });
      cx += w + GAP;
    });
    return { k, chips, h: Math.max(LAB, (chips.length ? cy + CH : 0) + 2 * 19) };
  });
  const H = top + lay.reduce((a, r) => a + r.h + GAP, 0) + 90;
  c.width = W; c.height = H;
  x.fillStyle = TL93_IMG.bg; x.fillRect(0, 0, W, H);
  x.fillStyle = TL93_IMG.mark; x.fillRect(0, 0, W, 8);
  x.textBaseline = 'alphabetic';
  // Logo, then the name.
  x.save(); x.translate(PAD, 44); x.scale(0.62, 0.62); x.translate(-19, -6);
  if (typeof rdMarkCanvas === 'function') rdMarkCanvas(x, TL93_IMG.text, TL93_IMG.mark);
  x.restore();
  x.font = `800 50px ${D}`;
  x.fillStyle = TL93_IMG.mark; x.fillText('RDY', PAD + 52, 84);
  x.fillStyle = TL93_IMG.text; x.fillText('DECK', PAD + 52 + x.measureText('RDY').width, 84);
  x.font = `700 46px ${D}`;
  x.fillStyle = TL93_IMG.text;
  x.fillText(tl93Fit(x, L.name || tl93T('Tier List'), W - PAD * 2), PAD, 160);
  let y = top;
  lay.forEach(r => {
    x.fillStyle = TL93_IMG.panel; x.fillRect(PAD, y, W - PAD * 2, r.h);
    x.fillStyle = TL93_COL[r.k]; x.fillRect(PAD, y, LAB, r.h);
    x.fillStyle = '#131210'; x.font = `800 56px ${D}`; x.textAlign = 'center';
    x.fillText(r.k, PAD + LAB / 2, y + r.h / 2 + 20);
    x.textAlign = 'left';
    x.font = `600 28px ${B}`;
    r.chips.forEach(ch => {
      const cx = PAD + LAB + 16 + ch.x, cy = y + 19 + ch.y;
      x.fillStyle = '#232220'; x.fillRect(cx, cy, ch.w, CH);
      x.strokeStyle = TL93_IMG.line; x.lineWidth = 2; x.strokeRect(cx + 1, cy + 1, ch.w - 2, CH - 2);
      x.fillStyle = TL93_IMG.text; x.fillText(ch.label, cx + CP, cy + 39);
    });
    y += r.h + GAP;
  });
  x.font = `600 28px ${B}`; x.fillStyle = TL93_IMG.text2;
  x.fillText('rdydeck.com', PAD, H - 40);
  return new Promise(res => { try { c.toBlob(b => res(b), 'image/png'); } catch (_) { res(null); } });
}
function tl93File(L) {
  const s = typeof gs261Slug === 'function' ? gs261Slug(L.name) : '';
  return s ? 'rdydeck-tier-list-' + s + '.png' : 'rdydeck-tier-list.png';
}
async function tl93Image(shared) {
  const L = shared ? tl93View : tl93Load();
  if (!L || !tl93Placed(L).size) return;
  const blob = await tl93Draw(L);
  if (!blob) { showToast('The picture could not be made on this device.'); return; }
  const name = tl93File(L);
  const file = typeof File !== 'undefined' ? new File([blob], name, { type: 'image/png' }) : null;
  // 3.7.1 (Mason: "We need an easier way to download straight to phone"): Android and computers
  // download the picture straight away. iPhones and iPads still get the share sheet, whose Save Image
  // puts it in Photos (a download there goes to Files instead).
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1);
  if (ios && file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  showToast('Picture saved.');
}

// 3.7.1 (Mason: "Add all three"): the New label on the Tier List Maker tiles shows until Jan 1, 2027, US Eastern.
const TL93_NEW_END = Date.UTC(2027, 0, 1, 5);
function tl93NewLabels() { if (Date.now() >= TL93_NEW_END) document.querySelectorAll('.new93').forEach(e => e.remove()); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tl93NewLabels); else tl93NewLabels();

(function () {
  // Draw the board again once the tournament decks arrive.
  if (typeof mu60Rerender === 'function') {
    const _m = mu60Rerender;
    mu60Rerender = function () {
      const r = _m.apply(this, arguments);
      try { const s = document.getElementById('screen-tier'); if (s && s.classList.contains('active')) tl93Render(); } catch (_) {}
      return r;
    };
  }
  window.addEventListener('hashchange', tl93Hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(tl93Hash, 350));
  else setTimeout(tl93Hash, 350);
})();

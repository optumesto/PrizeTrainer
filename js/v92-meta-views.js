// ═══════════ 3.6.33: Core and Flex, Copy Count, What's Changing, view links ═══════════
// Mason, 3 Dec 2026: "All five" (core and flex on the Grade tab, win rate by copy count, a weekly view of
// what is gaining or losing play, share links that hold the view, deck pages). Everything here reads
// RdyDeck's own meta-cards.json (built weekly by refresh-matchups.mjs with meta-cards.mjs from Limitless
// online events) and matchups.json. It changes no grade, score or weight: Card Strength stays card based.
//   Core and Flex (Grade tab): the user's cards against the top lists of the closest meta deck (the same
//     deck Against the meta uses). Core is in MV92_CORE of those lists or more, Flex in fewer, and a card
//     in under 5% of them (the file leaves those out) is the player's own pick.
//   Copy Count (Grade tab): for decks like yours, not this exact list, the win rate at each count of a
//     card, against other decks (mirrors left out). A count under the file's copyMin matches shows N/A.
//     It shows only once the weekly job has read events with copy records (meta-cards.mjs, qv).
//   What's Changing (home, Top Decks): the last 7 days of online events against the 7 before, for deck
//     share and for the share of all lists that run each card. #changes opens it.
//   View links: a deck link made from the Grade, Cards, Odds or Hand tab ends in &v=<tab>, and opening
//     it lands on that tab once the list is in.
// No ads in any of these.
const MV92_CORE = typeof BLD_CORE === 'number' ? BLD_CORE : 0.75;   // same line as the deck builder's Core
const MV92_TOPS = 20;       // top lists a deck needs before Core and Flex shows (fewer is N/A)
const MV92_FLEX_MORE = 8;   // flex cards you do not play, shown
const MV92_COPY_ROWS = 6;   // cards shown in Copy Count before Show All
const MV92_CHG_ROWS = 6;    // rows per list in What's Changing
let mv92MC = null, mv92Busy = false, mv92Tried = false;

function mv92Ok(j) { return j && typeof j === 'object' && Array.isArray(j.decks) && j.decks.length >= 5; }
/** meta-cards.json once per page load (the service worker keeps a copy for offline use). */
function mv92Load() {
  if (mv92MC || mv92Busy || mv92Tried) return;
  if (typeof bldMC !== 'undefined' && mv92Ok(bldMC) && 'changes' in bldMC) { mv92MC = bldMC; return; }
  mv92Busy = true;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 8000) : 0;
  fetch(rdFile('meta-cards.json'), { signal: ctl ? ctl.signal : undefined })
    .then(r => r.ok ? r.json() : null)
    .then(j => { if (mv92Ok(j)) mv92MC = j; })
    .catch(() => {})
    .finally(() => {
      clearTimeout(t); mv92Busy = false; mv92Tried = true;
      try { if (typeof mu60Rerender === 'function') mu60Rerender(); } catch (_) {}
      try { if (typeof td90Tab !== 'undefined' && td90Tab === 'chg') renderTopDecks(); } catch (_) {}
    });
}

const mv92Key = n => String(n || '').normalize('NFC').replace(/[‘’]/g, "'").toLowerCase().replace(/^basic\s+/, '').replace(/\s+/g, ' ').trim();
const mv92Pc = v => Math.round(v * 100) + '%';
const mv92Sh = v => (Math.round(v * 1000) / 10).toFixed(1) + '%';

/** The deck's cards by name: { name, count, part }. */
function mv92Mine(deck) {
  const m = new Map();
  (deck.cards || []).forEach(c => {
    if (!c || !(c.count > 0)) return;
    const k = mv92Key(c.name);
    const part = /^pok/i.test(c.supertype || '') ? 'P' : /^energ/i.test(c.supertype || '') ? 'E' : 'T';
    const x = m.get(k) || { name: c.name, count: 0, part };
    x.count += c.count;
    m.set(k, x);
  });
  return m;
}

/** The meta deck to compare with: the one Against the meta uses (picked, graded or closest), with its card data. */
function mv92Arch(deck) {
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  if (!data || !mv92MC || typeof wo83Arch !== 'function') return null;
  const a = wo83Arch(deck, data);
  if (!a) return null;
  const mc = mv92MC.decks.find(d => d.id === a.id);
  return { a, mc: mc || null };
}

/** Core, Flex and the player's own picks, for one deck against one meta deck's top lists. */
function mv92Split(deck, mc) {
  const mine = mv92Mine(deck), seen = new Set();
  const core = [], flex = [], more = [];
  for (const c of mc.cards) {
    const k = mv92Key(c[0]), you = mine.get(k);
    seen.add(k);
    const row = { name: c[0], part: c[3], usual: c[4], share: c[6], you: you ? you.count : 0, copies: Array.isArray(c[8]) ? c[8] : null };
    if (c[6] >= MV92_CORE) core.push(row);
    else if (you) flex.push(row);
    else more.push(row);
  }
  const own = [...mine.entries()].filter(([k]) => !seen.has(k)).map(([, v]) => v);
  return { core, flex, more: more.sort((a, b) => b.share - a.share), own };
}

function mv92YouCell(r) {
  if (!r.you) return `<span role="cell" class="mv92-miss">Missing</span>`;
  return `<span role="cell"${r.you !== r.usual ? ' class="mv92-diff"' : ''}>${r.you}</span>`;
}

function mv92CoreFlex(deck) {
  if (!deck || deck.format === 'expanded' || deck.format === 'prerelease') return '';
  mv92Load();
  const A = mv92Arch(deck);
  if (!A) return '';
  const head = (line, open) => `<details class="g-sec g29-fold" id="cf92-sec"${open ? ' open' : ''}><summary><span class="r38-t"><span class="g36-tr"><span class="g-sec-t">Core and Flex</span></span><span class="r38-line">${line}</span></span></summary>
    <div class="g-sec-i">Your cards next to the top tournament lists of decks like yours. It does not change the grade.</div>`;
  const arch = `<p class="mv92-arch"><span>Closest deck</span> <b data-no-tr>${esc(A.a.name)}</b></p>`;
  if (!A.mc || !(A.mc.tops >= MV92_TOPS)) {
    return head('<span>N/A</span>') + arch + `<p class="mu60-p">Too few top lists of this deck to compare with yet.</p></details>`;
  }
  const S = mv92Split(deck, A.mc);
  const coreOff = S.core.filter(r => r.you !== r.usual), coreOk = S.core.filter(r => r.you === r.usual);
  const missing = S.core.filter(r => !r.you).length;
  const line = [`<span class="mv92-k"><b>${S.core.length - missing}</b> <span>Core</span></span>`, `<span class="mv92-k"><b>${S.flex.length}</b> <span>Flex</span></span>`, `<span class="mv92-k"><b>${S.own.length}</b> <span>Own Picks</span></span>`];
  if (missing) line.push(`<span class="mv92-k mv92-miss"><b>${missing}</b> <span>${missing === 1 ? 'Core Card Missing' : 'Core Cards Missing'}</span></span>`);
  let h = head(line.join(''), false) + arch + `<p class="mv92-arch"><span>Top lists</span> <b>${A.mc.tops.toLocaleString('en-US')}</b></p>`;

  // Core: in MV92_CORE or more of the top lists. The ones at another count come first; the rest fold.
  h += `<h4 class="mv92-h">Core</h4><p class="mu60-f mv92-sub">In ${Math.round(MV92_CORE * 100)}% or more of top lists.</p>`;
  const coreRow = r => `<div class="mu60-r mv92-r" role="row"><span role="cell" data-no-tr>${esc(r.name)}</span>${mv92YouCell(r)}<span role="cell">${r.usual}</span><span role="cell" class="mu60-n">${mv92Pc(r.share)}</span></div>`;
  const hdr = `<div class="mu60-r mv92-r mu60-h" role="row"><span role="columnheader">Card</span><span role="columnheader">You</span><span role="columnheader">Usual</span><span role="columnheader">Lists</span></div>`;
  if (coreOff.length) h += `<div class="mu60-t mv92-t" role="table" aria-label="Core cards at another count">${hdr}${coreOff.map(coreRow).join('')}</div>`;
  if (coreOk.length) h += `<details class="mv92-more"><summary><span>${coreOff.length ? 'Core Cards at the Usual Count' : 'All Core Cards Match the Usual Count'}</span> <b>${coreOk.length}</b></summary>
    <div class="mu60-t mv92-t" role="table" aria-label="Core cards at the usual count">${hdr}${coreOk.map(coreRow).join('')}</div></details>`;

  // Flex: cards you play that fewer top lists run.
  h += `<h4 class="mv92-h">Flex</h4><p class="mu60-f mv92-sub">Your cards that some top lists run and others skip.</p>`;
  h += S.flex.length ? `<div class="mu60-t mv92-t" role="table" aria-label="Your flex cards">${hdr}${S.flex.sort((a, b) => b.share - a.share).map(coreRow).join('')}</div>`
    : `<p class="mu60-p">You play no flex cards.</p>`;
  if (S.more.length) h += `<p class="mv92-lab">Flex Cards You Don't Play</p><div class="wo83-cards">${S.more.slice(0, MV92_FLEX_MORE).map(r => `<span class="wo83-c"><span data-no-tr>${esc(r.name)}</span><b>${mv92Pc(r.share)}</b></span>`).join('')}</div>
    <p class="mu60-f wo83-cf">Share of top lists that play each card.</p>`;

  // Own picks: in under 5% of the top lists.
  h += `<h4 class="mv92-h">Own Picks</h4><p class="mu60-f mv92-sub">In fewer than 5% of top lists.</p>`;
  h += S.own.length ? `<div class="wo83-cards">${S.own.map(v => `<span class="wo83-c"><span data-no-tr>${esc(v.name)}</span><b>${v.count}</b></span>`).join('')}</div>`
    : `<p class="mu60-p">Every card you play shows up in top lists.</p>`;
  h += `<p class="mu60-f">From online tournament top lists, updated weekly. Usual is the count most of those lists run.</p>`;
  if (!A.mc.copyEvents) h += `<p class="mu60-f">Win rates by copy count show once RdyDeck has read enough events.</p>`;
  return h + `</details>`;
}

/** Win rate at each count of the cards you play, for decks like yours. */
function mv92CopyCount(deck) {
  if (!deck || deck.format === 'expanded' || deck.format === 'prerelease' || !mv92MC) return '';
  const A = mv92Arch(deck);
  if (!A || !A.mc || !A.mc.copyEvents) return '';
  const min = +mv92MC.copyMin || 20;
  const mine = mv92Mine(deck);
  const rows = A.mc.cards.filter(c => Array.isArray(c[8]) && mine.has(mv92Key(c[0]))).map(c => {
    const you = mine.get(mv92Key(c[0])).count;
    const known = c[8].filter(x => x[2] >= min).map(x => x[1] / x[2]);
    const spread = known.length >= 2 ? Math.max(...known) - Math.min(...known) : 0;
    return { name: c[0], you, share: c[6], at: c[8], spread };
  }).sort((a, b) => b.spread - a.spread || a.share - b.share);
  const n = rows.filter(r => r.spread > 0).length;
  let h = `<details class="g-sec g29-fold" id="cc92-sec"><summary><span class="r38-t"><span class="g36-tr"><span class="g-sec-t">Copy Count</span>${rows.length ? `<span class="g29-n">${rows.length}</span>` : ''}</span><span class="r38-line"><span>Win rate at each count of your cards</span></span></span></summary>
    <div class="g-sec-i">For decks like yours, not this exact list, against other decks. It does not change the grade.</div>`;
  if (!rows.length) return h + `<p class="mu60-p">None of your cards changes count often enough in top lists to compare.</p></details>`;
  const card = r => `<div class="cc92-c"><div class="cc92-h"><span data-no-tr>${esc(r.name)}</span><span class="cc92-you"><span>You</span> <b>${r.you}</b></span></div>
    <div class="cc92-at">${r.at.map(([k, w, m]) => `<span class="cc92-k${k === r.you ? ' on' : ''}${m < min ? ' thin' : ''}"><span class="cc92-n">${k}</span><b>${m < min ? 'N/A' : mv92Pc(w / m)}</b><small>${m.toLocaleString('en-US')}</small></span>`).join('')}</div></div>`;
  h += `<p class="mv92-lab cc92-key"><span>Copies</span><span>Win rate</span><span>Matches</span></p>`;
  h += rows.slice(0, MV92_COPY_ROWS).map(card).join('');
  if (rows.length > MV92_COPY_ROWS) h += `<details class="mv92-more"><summary><span>Show All</span> <b>${rows.length}</b></summary>${rows.slice(MV92_COPY_ROWS).map(card).join('')}</details>`;
  h += `<p class="mu60-f">0 is lists without the card. N/A means fewer than ${min} matches, too few to trust. Ties count as not won.</p>`;
  if (!n) h += `<p class="mu60-f">No count has enough matches yet to compare.</p>`;
  return h + `</details>`;
}

(function () {
  if (typeof renderGrade !== 'function') return;
  const _rg = renderGrade;
  renderGrade = function () {
    const r = _rg.apply(this, arguments);
    try {
      const deck = state.decks.find(d => d.id === state.activeDeckId);
      const el = document.getElementById('grade-body');
      if (!deck || !el || el.querySelector('#cf92-sec')) return r;
      const after = el.querySelector('#wo83-sec') || el.querySelector('#mu60-sec') || el.querySelector('#r29-sec') || el.querySelector('#g29-fix');
      if (!after) return r;
      const h = mv92CoreFlex(deck) + mv92CopyCount(deck);
      if (h) after.insertAdjacentHTML('afterend', h);
    } catch (e) { console.warn('[core and flex]', e); }
    return r;
  };
})();

// ─── What's Changing (home, Top Decks) ───
function mv92Changes() {
  mv92Load();
  if (!mv92MC) return `<p class="td90-note">${mv92Tried ? 'Card data did not load. Check your connection.' : 'Loading…'}</p>`;
  const C = mv92MC.changes;
  if (!C) return `<p class="td90-note">Not enough lists in the last two weeks to compare. Check back after the next weekly update.</p>`;
  const row = (i, name, nm, x, y, open) => {
    const up = y > x;
    const body = `<span class="td90-rk">${i + 1}</span><span class="td90-tx"><span class="td90-nm" data-no-tr>${esc(nm)}</span><span class="td90-sub"><span>${up ? 'Up from' : 'Down from'}</span> ${mv92Sh(x)} <span>to</span> ${mv92Sh(y)}</span></span>
      <span class="td90-sc mv92-mv ${up ? 'up' : 'down'}"><svg class="ic" aria-hidden="true"><use href="#i-trend"/></svg><b>${(Math.abs(y - x) * 100).toFixed(1)}</b></span>`;
    return `<div class="td90-row td91-row${i >= TD90_PHONE ? ' td90-x' : ''}">${open ? `<button type="button" class="td91-open" onclick="td91Open('${esc(name)}')">${body}</button>` : `<div class="td91-open mv92-static">${body}</div>`}</div>`;
  };
  const decks = C.decks.slice(0, MV92_CHG_ROWS), cards = C.cards.slice(0, MV92_CHG_ROWS);
  const longest = Math.max(decks.length, cards.length);
  let h = `<h3 class="mv92-ch">Decks</h3><p class="td90-note mv92-cs">Share of all lists.</p>`;
  h += decks.length ? `<div class="td90-list${td90More ? ' td90-open' : ''}">${decks.map((d, i) => row(i, d[0], d[1], d[2], d[3], true)).join('')}</div>` : `<p class="td90-note">No deck moved much this week.</p>`;
  h += `<h3 class="mv92-ch">Cards</h3><p class="td90-note mv92-cs">Share of all lists that play the card.</p>`;
  h += cards.length ? `<div class="td90-list${td90More ? ' td90-open' : ''}">${cards.map((c, i) => row(i, c[0], c[0], c[2], c[3], false)).join('')}</div>` : `<p class="td90-note">No card moved much this week.</p>`;
  if (longest > TD90_PHONE) h += `<button type="button" class="td90-more" aria-expanded="${td90More}" onclick="td90More=!td90More;renderTopDecks()">${td90More ? 'Show less' : 'Show more'}</button>`;
  h += `<p class="td90-note"><span>The last 7 days of online events next to the 7 days before, updated weekly.</span> <span>Numbers are percentage points.</span> <span>Tap a deck for its top tournament list.</span></p>`;
  return h;
}

(function () {
  if (typeof renderTopDecks !== 'function') return;
  // A saved What's Changing tab, or a #changes link, opens on it.
  try { if (safeLocalGet(TD90_TAB) === 'chg') td90Tab = 'chg'; } catch (_) {}
  const _rt = renderTopDecks;
  renderTopDecks = function () {
    if (td90Tab !== 'chg') return _rt.apply(this, arguments);
    const box = document.getElementById('td90');
    if (!box) return;
    box.hidden = false;
    box.querySelectorAll('.td90-tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === 'chg')));
    box.querySelector('.td90-body').innerHTML = mv92Changes();
  };
  const _st = td90SetTab;
  td90SetTab = function (t) {
    if (t !== 'chg') return _st.apply(this, arguments);
    td90Tab = 'chg';
    td90More = false;
    try { safeLocalSet(TD90_TAB, 'chg'); } catch (_) {}
    renderTopDecks();
  };
  const hash = () => {
    if (!/^#changes$/.test(location.hash || '')) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
    if (typeof showScreen === 'function') showScreen('home');
    td90SetTab('chg');
    const box = document.getElementById('td90');
    if (box) setTimeout(() => { try { box.scrollIntoView({ block: 'start' }); } catch (_) {} }, 50);
  };
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hash, 300));
  else setTimeout(hash, 300);
})();

// ─── View links: &v=grade|cards|odds|hand on a deck link ───
const MV92_VIEWS = ['grade', 'cards', 'odds', 'hand'];
let _mv92View = null;   // { v, until } from the last deck link opened, used by the next deck opened
(function () {
  if (typeof openDeckShare === 'function') {
    const _os = openDeckShare;
    openDeckShare = async function () {
      const r = await _os.apply(this, arguments);
      try {
        const on = document.querySelector('#screen-review [id^="rv-tab-"].active');
        const v = on ? on.id.slice(7) : '';
        if (MV92_VIEWS.includes(v) && _deckShareUrl && !/&v=/.test(_deckShareUrl)) {
          _deckShareUrl += '&v=' + v;
          const inp = document.getElementById('dl-link');
          if (inp) inp.value = _deckShareUrl;
        }
      } catch (_) {}
      return r;
    };
  }
  // Read before core.js opens the link (its hashchange handler is bound directly, so this listens too).
  const read = () => {
    const h = location.hash || '';
    if (!/^#deck=/.test(h)) return;
    const m = /&v=([a-z]+)(?:&|$)/.exec(h);
    // Used by the deck the link imports, or (a list already saved) the one it opens at once.
    _mv92View = m && MV92_VIEWS.includes(m[1]) ? { v: m[1], at: Date.now(), until: Date.now() + 15 * 60000, ids: new Set(((typeof state !== 'undefined' && state.decks) || []).map(d => d.id)) } : null;
  };
  read();
  window.addEventListener('hashchange', read);
  if (typeof openReview === 'function') {
    const _or = openReview;
    openReview = function (deckId) {
      const r = _or.apply(this, arguments);
      const w = _mv92View, now = Date.now();
      if (!w) return r;
      if (w.until < now) { _mv92View = null; return r; }
      // The deck the link brought in: a new one, or one opened at once. Importing a shared list opens it
      // twice (importDeck, then the grade link step), so the view holds for that deck for a few seconds.
      if (w.deck ? w.deck === deckId : (!w.ids.has(deckId) || now - w.at < 5000)) {
        if (!w.deck) { w.deck = deckId; w.until = now + 4000; }
        const go = () => { try { if (_mv92View === w) showReviewTab(w.v); } catch (_) {} };
        go(); setTimeout(go, 0);
        setTimeout(() => { if (_mv92View === w) _mv92View = null; }, 4000);
      }
      return r;
    };
  }
})();

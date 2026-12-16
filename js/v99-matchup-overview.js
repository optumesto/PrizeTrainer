// ═══════════ 3.8.2: Best and Worst Matchups on the Notes tab ═══════════
// 16 Dec 2026. Mason's ask: give each deck's notes an overview of how to go against other decks, the 3 best
// and 3 worst matchups, when there is data for them.
//
// What it shows, above Matchup Notes:
//   The deck type the list matches (the same match the Grade tab and Deck Compare use).
//   Its 3 best and 3 worst matchups by tournament win rate, each with its match count. When the deck type is
//     in the Matchup Grid (the 16 decks played most since the newest set), I use the grid. Otherwise I use
//     Against the Meta (matchups.json). One source per list, so the numbers in it can be compared.
//   A matchup under MU60_FEW (20) matches is left out, the same floor the grades use.
//   Under a matchup, the deck guide's Matchup Note on that deck, only where one exists (top-cut.json, the same
//     notes Top Cut Prep shows). Nothing is written for the others: they show the win rate alone.
// Display only: nothing here changes a grade or is saved. No ads on this tab.

const MO99_TOP = 3;
const mo99ArchCache = new Map();               // deck id -> { key, id }
let mo99Wait = 0;

const mo99Few = () => (typeof MU60_FEW === 'number' ? MU60_FEW : 20);

/** Best and worst matchups from rows of { id, r: [won, lost, tied] }. Pure (tests/matchup-overview-check.mjs).
 *  Drops the mirror, the Other bucket (not a deck type) and rows under `few` matches. With fewer than 6 left, the best list takes the top half. */
function mo99Pick(rows, me, few, top) {
  const k = top || MO99_TOP;
  const ok = (rows || []).filter(x => x && x.id && x.id !== me && x.id !== 'other' && Array.isArray(x.r))
    .map(x => ({ id: x.id, r: x.r, n: x.r[0] + x.r[1] + x.r[2] }))
    .filter(x => x.n >= few && x.n > 0)
    .map(x => Object.assign(x, { p: x.r[0] / x.n }))
    .sort((a, b) => b.p - a.p || b.n - a.n);
  const nb = Math.min(k, Math.ceil(ok.length / 2));
  const best = ok.slice(0, nb);
  const worst = ok.slice(nb).reverse().slice(0, k);
  return { best, worst, all: ok.length };
}

/** The deck type a saved list matches, as an id, or ''. Cached until the list changes. */
function mo99Arch(deck) {
  if (!deck) return '';
  let pick = '';
  try { pick = typeof mu60Picks === 'function' ? mu60Picks()[deck.id] || '' : ''; } catch (_) {}
  const key = JSON.stringify(deck.cards || []) + '#' + pick + '#' + (typeof mu60Data !== 'undefined' && mu60Data ? mu60Data.asOf : '');
  const c = mo99ArchCache.get(deck.id);
  if (c && c.key === key) return c.id;
  let id = '';
  try {
    let R = null;
    try { R = typeof gradeDeck === 'function' ? gradeDeck(deck) : null; } catch (_) {}
    if (typeof cp95Arch === 'function') id = cp95Arch(deck, R, '');
  } catch (_) {}
  if (id || (typeof mu60Data !== 'undefined' && mu60Data)) mo99ArchCache.set(deck.id, { key, id });
  return id;
}

/** Rows for a deck type: the Matchup Grid when it holds the deck type, else Against the Meta. */
function mo99Rows(arch) {
  try {
    if (typeof ms94 !== 'undefined' && ms94 && ms94.ids.includes(arch)) {
      const P = ms94.pairs[arch] || {};
      return { src: 'grid', rows: ms94.ids.filter(b => b !== arch).map(b => ({ id: b, r: ms94Sum(P[b]) })) };
    }
  } catch (_) {}
  try {
    if (typeof mu60Data !== 'undefined' && mu60Data) {
      const d = mu60Data.decks.find(x => x.id === arch);
      if (d) return { src: 'meta', rows: mu60Data.cols.filter(b => b !== arch && d.vs[b]).map(b => ({ id: b, r: mu60Sum(d.vs[b]) })) };
    }
  } catch (_) {}
  return { src: '', rows: [] };
}

const mo99Name = id => (typeof cp95ArchName === 'function' && cp95ArchName(id)) || id;

function mo99List(title, list, arch) {
  if (!list.length) return '';
  const G = typeof tc98G !== 'undefined' ? tc98G : null;
  return `<div class="mc73-sub">${title}</div><div class="mu60-t mo99-t" role="table" aria-label="${title}">
    <div class="mu60-r mu60-h" role="row"><span role="columnheader">Against</span><span role="columnheader">Win rate</span><span role="columnheader">Matches</span></div>
    ${list.map(x => {
      let tip = '';
      try { const t = typeof tc98Note === 'function' ? tc98Note(G, arch, x.id, mo99Name) : null; if (t && t.note) tip = t; } catch (_) {}
      return `<div class="mu60-r" role="row"><span role="cell" data-no-tr>${esc(mo99Name(x.id))}</span>
        <span role="cell" class="mu60-p2 ${mu60Tone(x.p * 100)}">${mu60Fmt(x.p * 100)}</span>
        <span role="cell" class="mu60-n">${x.n.toLocaleString('en-US')}</span></div>${tip ? `<div class="mo99-tip">${tip.for ? `<p class="mo99-for"><span>Written for</span> <b data-no-tr>${esc(mo99Name(tip.for))}</b></p>` : ''}<p data-no-tr>${esc(tip.note)}</p></div>` : ''}`;
    }).join('')}</div>`;
}

/** The section's HTML for a saved deck. */
function mo99Section(deck) {
  let h = `<div class="g-sec" id="mo99-sec"><div class="g-sec-t">Best and Worst Matchups</div>`;
  const ready = typeof mu60Data !== 'undefined' && mu60Data;
  const busy = (typeof mu60Busy !== 'undefined' && mu60Busy) || (typeof ms94Busy !== 'undefined' && ms94Busy);
  const gridWait = typeof ms94 !== 'undefined' && !ms94 && typeof ms94Busy !== 'undefined' && ms94Busy;
  if (!ready || gridWait) return h + `<div class="nt-empty">${busy || ready ? 'Loading…' : 'Tournament results did not load. Check your connection.'}</div></div>`;
  const arch = mo99Arch(deck);
  if (!arch) return h + `<div class="nt-empty">This list does not match a deck type in recent tournament results, so there are no matchups to show.</div></div>`;
  const { src, rows } = mo99Rows(arch);
  const pk = mo99Pick(rows, arch, mo99Few(), MO99_TOP);
  h += `<div class="g-sec-i">Your deck type's tournament win rates against the decks played most. Matchups with fewer than 20 matches are left out.</div>
    <p class="ms94-note cp95-types"><span>Deck type:</span> <b data-no-tr>${esc(mo99Name(arch))}</b></p>`;
  if (!pk.all) return h + `<div class="nt-empty">Not enough tournament matches for this deck type yet.</div></div>`;
  h += mo99List('Best Matchups', pk.best, arch) + mo99List('Worst Matchups', pk.worst, arch);
  const tips = typeof tc98G !== 'undefined' && tc98G && tc98G.decks && tc98G.decks[arch];
  if (tips && typeof rdI18n === 'object' && rdI18n.lang && rdI18n.lang !== 'en') h += `<p class="mu60-f">Deck guide notes are in English.</p>`;
  h += `<p class="mu60-f">${src === 'grid' ? 'From the Matchup Grid in Meta Stats: the 16 decks played most since the newest set came out.' : 'From the results in Against the Meta.'} Ties count as not won, and mirror matches are left out.</p></div>`;
  return h;
}

/** Redraw only this section once the data arrives, so the rest of the tab keeps its place. */
function mo99Poll(deckId, tries) {
  clearTimeout(mo99Wait);
  mo99Wait = setTimeout(() => {
    const el = document.getElementById('mo99-sec');
    if (!el || state.activeDeckId !== deckId) return;
    const busy = (typeof mu60Busy !== 'undefined' && mu60Busy) || (typeof ms94Busy !== 'undefined' && ms94Busy) || (typeof tc98G !== 'undefined' && !tc98G);
    if (busy && tries > 0) return mo99Poll(deckId, tries - 1);
    const deck = findDeck(deckId);
    if (!deck) return;
    try { el.outerHTML = mo99Section(deck); } catch (e) { console.warn('[matchup overview]', e); }
  }, 400);
}

(function () {
  const _rm = renderMatchups;
  renderMatchups = function (deck) {
    const r = _rm.apply(this, arguments);
    let h = '';
    try {
      if (typeof mu60Load === 'function') mu60Load();
      if (typeof ms94Load === 'function') ms94Load();
      if (typeof tc98Load === 'function') tc98Load().catch(() => null);
      h = mo99Section(deck);
      const busy = (typeof mu60Busy !== 'undefined' && mu60Busy) || (typeof ms94Busy !== 'undefined' && ms94Busy) || (typeof tc98G !== 'undefined' && !tc98G);
      if (busy && deck) mo99Poll(deck.id, 25);
    } catch (e) { console.warn('[matchup overview]', e); h = ''; }
    return h + r;
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = { mo99Pick };

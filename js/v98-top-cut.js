// ═══════════ 3.8.0: Top Cut Prep ═══════════
// 11 Dec 2026. Mason's ask: "this is who I'm up against next. This is my deck and this is theirs. What are
// my strategies and path forward to win?", using the deck guides (our own words, with ideas from Metafy
// guides their authors gave him).
//
// Between rounds only. Play! Pokémon's rules (checked 11 Dec 2026, revisions of 21 May 2026):
//   Tournament Rules Handbook 3.2.1: no phone, headphones, outside information or notes written before the
//     match during a match. TCG Tournament Handbook 7.4.6: no notes from earlier rounds during a match.
//   TCG Tournament Handbook 3.3.1: in Masters asymmetrical top cut at events with open deck lists, players
//     read the other player's printed list at the table, with no notes, and hand it back before opening
//     hands. So the other side here is a deck type (a top list), never a list typed in from memory.
// The screen says so at the top and links the Tournament Rules answers on the rules page.
//
// What it shows, for your deck and the deck type you play next:
//   Matchup Record: your deck type against theirs in tournament matches (cp95Rec: Meta Stats, else matchups.json).
//   Your Path to Win: your deck guide's Matchup Note on their deck, then its Playing Tips (top-cut.json).
//     When the guide has no note for their exact deck type but has one for a deck type whose name is part of
//     theirs (Dragapult for Dragapult Dusknoir), that note shows with the deck type it was written for.
//   What They Want to Do: their guide's lead and key cards, and its Matchup Note on your deck.
//   Prize Race: turns to take 6 Prize cards and the cheapest Prize trade for each side (the Prize Map
//     Planner's numbers, js/v96-prize-map.js), with a button to the full planner and one to Deck Compare.
// Guide text is English in every language, like the deck guides, and the screen says so outside English.
// Display only: nothing here changes a grade. Nothing is saved. No ads on this screen.
// Ways in: the home tile, Deck Compare (one button), and rdydeck.com/#topcut or #topcut=<top list id>.

const tc98 = { me: '', them: '' };               // me: d:<deck id> or t:<top list id>; them: t:<top list id>
const tc98Race = new Map();                      // 'me|them' -> { busy } or { A, B } from pm96Resolve
let tc98Slot = 'me', tc98Tab = 'top', tc98Q = '';
let tc98G = null, _tc98GP = null;

/** top-cut.json (top-cut-data.mjs), read once. */
function tc98Load() {
  if (tc98G) return Promise.resolve(tc98G);
  if (!_tc98GP) _tc98GP = fetch(rdFile('top-cut.json')).then(r => r.ok ? r.json() : null)
    .then(j => (tc98G = j && j.decks ? j : { decks: {} }))
    .catch(() => { _tc98GP = null; return { decks: {} }; });
  return _tc98GP;
}

// ─── Pure parts (also run by tests/top-cut-check.mjs) ───
const tc98Norm = s => String(s || '').toLowerCase().replace(/[\u2019']s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** A guide's Matchup Note on the deck type `opp`: { note, for } where `for` is the deck type it was written
 *  for when that is not `opp` itself, or null. names: id -> deck type name. */
function tc98Note(G, mine, opp, names) {
  const g = G && G.decks && G.decks[mine];
  if (!g || !opp) return null;
  if (g.vs[opp]) return { note: g.vs[opp], for: '' };
  const on = ' ' + tc98Norm(names(opp)) + ' ';
  let best = null;
  for (const id in g.vs) {
    const n = tc98Norm(names(id));
    if (n && on.includes(' ' + n + ' ') && (!best || n.length > best.n.length)) best = { id, n };
  }
  return best ? { note: g.vs[best.id], for: best.id } : null;
}

/** How a win rate reads. */
function tc98Call(p) {
  return p >= 0.55 ? 'Your deck type is favored against theirs.' : p >= 0.51 ? 'Your deck type is slightly favored against theirs.'
    : p > 0.49 ? 'Your deck type is even with theirs.' : p > 0.45 ? 'Your deck type is slightly unfavored against theirs.' : 'Your deck type is unfavored against theirs.';
}

// ─── Each side ───
const tc98DeckOf = tok => { const m = /^d:(.+)$/.exec(tok || ''); return m && typeof findDeck === 'function' ? findDeck(m[1]) : null; };
const tc98TopOf = tok => { const m = /^t:(.+)$/.exec(tok || ''); return m && typeof td91Deck === 'function' && typeof td91Data !== 'undefined' && td91Data ? td91Deck(m[1]) : null; };
const tc98ArchCache = new Map();
/** The deck type id of a side. */
function tc98Arch(tok) {
  if (/^t:/.test(tok || '')) return tok.slice(2);
  const deck = tc98DeckOf(tok);
  if (!deck) return '';
  if (tc98ArchCache.has(deck.id)) return tc98ArchCache.get(deck.id);
  let id = '';
  try {
    let R = null;
    try { R = typeof gradeDeck === 'function' ? gradeDeck(deck) : null; } catch (_) {}
    if (typeof cp95Arch === 'function') id = cp95Arch(deck, R, '');
    else if (typeof mu60Data !== 'undefined' && mu60Data && typeof mu60Match === 'function') { const d = mu60Match(deck, mu60Data); id = d ? d.id : ''; }
  } catch (_) {}
  if (id || (typeof mu60Data !== 'undefined' && mu60Data)) tc98ArchCache.set(deck.id, id);
  return id;
}
function tc98Name(tok) {
  const d = tc98DeckOf(tok);
  if (d) return d.name;
  const t = tc98TopOf(tok);
  return t ? t.name : '';
}
const tc98ArchName = id => {
  if (!id) return '';
  if (typeof cp95ArchName === 'function') { const n = cp95ArchName(id); if (n) return n; }
  const g = tc98G && tc98G.decks[id];
  return g ? g.title : '';
};

// ─── The screen ───
function openTopCut(me, them) {
  if (me != null) tc98.me = me;
  if (them != null) tc98.them = them;
  tc98ArchCache.clear();
  [...tc98Race.keys()].forEach(k => { if (/^d:/.test(k)) tc98Race.delete(k); });
  if (!tc98.me && typeof state === 'object' && state.activeDeckId && findDeck(state.activeDeckId)) tc98.me = 'd:' + state.activeDeckId;
  showScreen('topcut');
  tc98Render();
  const loads = [tc98Load()];
  try { if (typeof td91Load === 'function') loads.push(td91Load()); } catch (_) {}
  try { if (typeof mu60Load === 'function') loads.push(mu60Load()); } catch (_) {}
  try { if (typeof ms94Load === 'function') loads.push(ms94Load()); } catch (_) {}
  Promise.all(loads.map(p => Promise.resolve(p).catch(() => null))).then(() => { tc98ArchCache.clear(); tc98Redraw(); tc98Fill(); });
}
function tc98Redraw() {
  const s = document.getElementById('screen-topcut');
  if (s && s.classList.contains('active')) tc98Render();
}
/** The Prize race needs the card numbers, read once for each pair. */
function tc98Fill() {
  if (!tc98.me || !tc98.them || typeof pm96Resolve !== 'function') return;
  const k = tc98.me + '|' + tc98.them;
  if (tc98Race.has(k)) return;
  tc98Race.set(k, { busy: true });
  Promise.all([pm96Resolve(tc98.me), pm96Resolve(tc98.them)])
    .then(([A, B]) => tc98Race.set(k, { A, B }))
    .catch(() => tc98Race.set(k, { x: 1 }))
    .then(tc98Redraw);
}

function tc98SlotHtml(slot) {
  const tok = tc98[slot], L = slot === 'me' ? 'Your Deck' : 'Their Deck', cls = slot === 'me' ? 'cp95-a' : 'cp95-b';
  if (!tok) return `<button type="button" class="cp95-slot ${cls} cp95-new" onclick="tc98Pick('${slot}')"><span class="cp95-k">${L}</span><span class="cp95-add"><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg><span>Pick a Deck</span></span></button>`;
  const nm = tc98Name(tok);
  const sub = /^d:/.test(tok) ? 'Your Deck' : 'Deck Type';
  return `<button type="button" class="cp95-slot ${cls}" onclick="tc98Pick('${slot}')" aria-label="${L}"><span class="cp95-k">${L}</span>${nm ? `<span class="cp95-sn" data-no-tr>${esc(nm)}</span>` : `<span class="cp95-sn">Loading…</span>`}
    <span class="cp95-sub">${sub}</span><span class="cp95-chg">Change</span></button>`;
}

function tc98Rules() {
  const href = typeof rdFile === 'function' ? rdFile('rulings.html') : 'rulings.html';
  const play = typeof PT_PLAY !== 'undefined' && PT_PLAY ? '?src=play' : '';
  return `<div class="tc98-rules"><div class="tc98-rh"><svg class="ic" aria-hidden="true"><use href="#i-note"/></svg><span>Between Rounds Only</span></div>
    <p>Phones, outside help and notes written before the match are not allowed during a match. Read this before your round starts.</p>
    <p>In top cut at some events at Regionals and above, Masters players read the other player's list at the table, with no notes, and hand it back before opening hands. So this screen works from their deck type.</p>
    <a class="tc98-link" href="${esc(href + play)}#tr-phone" target="_blank" rel="noopener">Tournament Rules</a></div>`;
}

function tc98Render() {
  const el = document.getElementById('topcut-body');
  if (!el) return;
  const top = `<div class="cp95-slots">${tc98SlotHtml('me')}<span class="tc98-vs" aria-hidden="true" data-no-tr>vs</span>${tc98SlotHtml('them')}</div>`;
  let body = '';
  if (!tc98.me || !tc98.them) body = `<p class="ms94-lead">Pick your deck and the deck you play next. See the matchup record, what our deck guides say about it, and the Prize race.</p>`;
  else {
    try { body = tc98Body(); } catch (e) { console.warn('[top cut]', e); body = `<p class="ms94-note">Something went wrong drawing this matchup.</p>`; }
  }
  el.innerHTML = `<div class="ms94-wrap cp95-wrap tc98">${tc98Rules()}${top}${body}</div>`;
}

function tc98Rec(a, b) {
  if (!a || !b) return `<p class="cp95-say">Your deck doesn't match a known deck type, so there is no record for it.</p>`;
  if (a === b) return `<p class="cp95-say">Both decks are the same deck type, so tournaments have no record between them.</p>`;
  const r = typeof cp95Rec === 'function' ? cp95Rec(a, b) : null;
  if (!r) return `<p class="cp95-say">No tournament matches between these deck types yet.</p>`;
  const n = r[0] + r[1] + r[2], few = typeof CP95_FEW === 'number' ? CP95_FEW : 20;
  if (n < few) return `<p class="cp95-say">Too few matches between these deck types to trust.</p>`;
  const p = r[0] / n, tone = typeof mu60Tone === 'function' ? mu60Tone(p * 100) : '';
  const pc = typeof ms94Pc1 === 'function' ? ms94Pc1(p) : Math.round(p * 100) + '%';
  return `<p class="cp95-say">${tc98Call(p)}</p>
    <div class="gr94-nums"><span class="gr94-big ${tone}">${pc}</span><span class="gr94-rec"><b>${r[0].toLocaleString('en-US')}</b> <span>Won</span> <b>${r[1].toLocaleString('en-US')}</b> <span>Lost</span> <b>${r[2].toLocaleString('en-US')}</b> <span>Tied</span></span></div>
    <p class="ms94-note"><span>Tournament matches between these deck types:</span> <b>${n.toLocaleString('en-US')}</b></p><p class="ms94-note">Ties count as not won.</p>`;
}

const tc98For = x => x && x.for ? `<p class="tc98-for"><span>Written for</span> <b data-no-tr>${esc(tc98ArchName(x.for))}</b></p>` : '';

function tc98Body() {
  const a = tc98Arch(tc98.me), b = tc98Arch(tc98.them), G = tc98G || { decks: {} };
  const ga = G.decks[a], gb = G.decks[b];
  const names = id => tc98ArchName(id);
  const types = `<p class="ms94-note cp95-types"><span>Deck types:</span> <b data-no-tr>${esc(names(a) || '?')}</b> <span>and</span> <b data-no-tr>${esc(names(b) || '?')}</b></p>`;
  let h = `<section class="cp95-sec"><h3 class="cp95-h">Matchup Record</h3>${tc98Rec(a, b)}${types}</section>`;

  // Your path to win: your guide on them.
  let mine = '';
  if (!tc98G) mine = `<p class="ms94-note">Loading…</p>`;
  else if (!ga) mine = `<p class="cp95-say">No deck guide for your deck type yet.</p>`;
  else {
    const x = tc98Note(G, a, b, names);
    mine += x ? `<div class="tc98-note"><div class="tc98-k">Our Matchup Note</div>${tc98For(x)}<p data-no-tr>${esc(x.note)}</p></div>`
      : `<p class="ms94-note">Our guide has no matchup note for this deck type yet.</p>`;
    if (ga.tips.length) mine += `<div class="tc98-k">Playing Tips</div><ul class="tc98-list">${ga.tips.map(t => `<li data-no-tr>${esc(t)}</li>`).join('')}</ul>`;
  }
  h += `<section class="cp95-sec"><h3 class="cp95-h">Your Path to Win</h3>${mine}</section>`;

  // What they want to do: their guide.
  let theirs = '';
  if (!tc98G) theirs = `<p class="ms94-note">Loading…</p>`;
  else if (!gb) theirs = `<p class="cp95-say">No deck guide for their deck type yet.</p>`;
  else {
    if (gb.lead) theirs += `<p class="tc98-lead" data-no-tr>${esc(gb.lead)}</p>`;
    if (gb.keys.length) theirs += `<div class="tc98-k">Key Cards</div><ul class="tc98-list tc98-keys">${gb.keys.map(([n, t]) => `<li data-no-tr><b>${esc(n)}</b> ${esc(t)}</li>`).join('')}</ul>`;
    const y = a ? tc98Note(G, b, a, names) : null;
    if (y) theirs += `<div class="tc98-note"><div class="tc98-k">Their Guide on Your Deck</div>${tc98For(y)}<p data-no-tr>${esc(y.note)}</p></div>`;
  }
  h += `<section class="cp95-sec"><h3 class="cp95-h">What They Want to Do</h3>${theirs}</section>`;
  if ((ga || gb) && typeof rdI18n === 'object' && rdI18n.lang && rdI18n.lang !== 'en') h += `<p class="ms94-note">Deck guide notes are in English.</p>`;

  // The Prize race, from the Prize Map Planner.
  h += `<section class="cp95-sec"><h3 class="cp95-h">Prize Race</h3>${tc98RaceHtml()}</section>`;
  const tok = t => `'${esc(t)}'`;
  h += `<p class="pm96-way tc98-ways">${typeof openPrizeMap === 'function' ? `<button type="button" class="btn btn-sm" onclick="openPrizeMap(${tok(tc98.me)}, ${tok(tc98.them)})"><svg class="ic" aria-hidden="true"><use href="#i-target"/></svg>Prize Map Planner</button>` : ''}
    ${typeof openDeckCompare === 'function' ? `<button type="button" class="btn btn-sm" onclick="openDeckCompare(${tok(tc98.me)}, ${tok(tc98.them)})"><svg class="ic" aria-hidden="true"><use href="#i-compare"/></svg>Deck Compare</button>` : ''}</p>`;
  h += `<p class="ms94-note">Display only. Nothing here changes a grade, and nothing is saved.</p>`;
  return h;
}

function tc98RaceHtml() {
  if (typeof pm96Race !== 'function') return '';
  const R = tc98Race.get(tc98.me + '|' + tc98.them);
  if (!R || R.busy) return `<p class="ms94-note" aria-live="polite">Reading card data…</p>`;
  if (R.x || !R.A || !R.B || R.A.x || R.B.x) return `<p class="ms94-note">Something went wrong reading one of the lists.</p>`;
  const me = pm96Race(R.A.recs, R.B.recs), them = pm96Race(R.B.recs, R.A.recs);
  const big = (X, who, cls) => `<div class="pm96-big ${cls}"><span class="cp95-k">${who}</span>
    ${X.plan ? `<b class="pm96-n">${X.plan.turns}</b><span class="pm96-u">${X.plan.turns === 1 ? 'turn' : 'turns'}</span>` : `<b class="pm96-n pm96-na">N/A</b><span class="pm96-u">Not with printed damage</span>`}</div>`;
  let say = '';
  if (me.plan && them.plan) say = me.plan.turns === them.plan.turns ? 'Even: both sides need the same number of turns.' : me.plan.turns < them.plan.turns ? 'You are faster.' : 'They are faster.';
  const cheap = (X, cls, title) => X.cheap ? `<div class="pm96-col ${cls}"><h4 class="pm96-h4">${title}</h4><div class="pm96-cheap"><span class="pm96-ck">Cheapest Prize Trade</span>
      <span class="pm96-ct">${pm96Atn(X.cheap.best)} <span class="pm96-to" aria-hidden="true">→</span> ${pm96Nm(X.cheap.t)}</span>
      <span class="pm96-cn">${pm96Hits(X.cheap.best.hits)} ${PM96_SEP} ${pm96Pz(X.cheap.t.p)}</span></div></div>` : '';
  return `<div class="pm96-bigs">${big(me, 'You', 'cp95-a')}${big(them, 'Them', 'cp95-b')}</div>
    <p class="ms94-note">Turns to Take 6 Prize Cards</p>${say ? `<p class="cp95-say">${say}</p>` : ''}
    <div class="pm96-two">${cheap(me, 'cp95-a', 'Your Plan')}${cheap(them, 'cp95-b', 'Their Plan')}</div>
    <p class="ms94-note">Counts printed damage only. Abilities, Tools, Stadiums and other effects are left out.</p>`;
}

// ─── Picking a deck ───
function tc98Pick(slot) {
  tc98Slot = slot === 'them' ? 'them' : 'me';
  tc98Tab = tc98Slot === 'me' && state.decks.length ? 'mine' : 'top';
  tc98Q = '';
  openSheet(tc98SheetHtml());
  if (typeof td91Data !== 'undefined' && !td91Data) td91Load().then(() => tc98SheetDraw());
}
function tc98SheetDraw() {
  const m = document.getElementById('x-modal');
  const box = m && m.classList.contains('active') && document.getElementById('tc98-sheet');
  if (box) box.outerHTML = tc98SheetHtml();
}
function tc98SetTab(t) { tc98Tab = t === 'mine' ? 'mine' : 'top'; tc98SheetDraw(); }
const tc98Row = (tok, nameHtml, other) => `<li><button type="button" class="cp95-opt${tok === other ? ' cp95-dim' : ''}" onclick="tc98Use('${esc(tok)}')">${nameHtml}</button></li>`;
const tc98QN = s => (typeof mu60Norm === 'function' ? mu60Norm(s) : String(s || '').toLowerCase());
function tc98TopRows(ids, other) {
  if (!ids.length) return `<li class="cp95-empty">No deck matches that search.</li>`;
  return ids.map(id => tc98Row('t:' + id, `<span class="cp95-nm" data-no-tr>${esc(td91Data.decks[id].name)}</span>`, other)).join('');
}
function tc98SheetHtml() {
  const other = tc98Slot === 'me' ? tc98.them : tc98.me;
  // Their deck is always a deck type: their exact list is not something a player has between rounds.
  const tabs = tc98Slot === 'me' ? `<div class="td90-tabs cp95-tabs" role="group" aria-label="Pick a Deck">${[['mine', 'Your Decks'], ['top', 'Top Decks']].map(([k, n]) => `<button type="button" aria-pressed="${k === tc98Tab}" onclick="tc98SetTab('${k}')">${n}</button>`).join('')}</div>` : '';
  let body = '';
  if (tc98Slot === 'me' && tc98Tab === 'mine') {
    body = !state.decks.length ? `<p class="cp95-empty">No saved decks yet. Pick a top deck.</p>`
      : `<ul class="cp95-opts">${state.decks.map(d => tc98Row('d:' + d.id, `<span class="cp95-nm" data-no-tr>${esc(d.name)}</span>`, other)).join('')}</ul>`;
  } else if (typeof td91Data === 'undefined' || !td91Data) {
    body = `<p class="cp95-empty">${typeof _td91Load !== 'undefined' && !_td91Load ? 'Top lists did not load. Check your connection.' : 'Loading…'}</p>`;
  } else {
    const most = (typeof ms94 !== 'undefined' && ms94 && Array.isArray(ms94.ids) ? ms94.ids : []).filter(id => td91Data.decks[id]);
    const grid = most.length ? `<div class="pm96-gh">Played Most</div><div class="pm96-grid">${most.map(id => `<button type="button" class="pm96-tile${'t:' + id === other ? ' cp95-dim' : ''}" onclick="tc98Use('t:${esc(id)}')" data-no-tr>${esc(td91Data.decks[id].name)}</button>`).join('')}</div>` : '';
    const q = tc98QN(tc98Q);
    const ids = Object.keys(td91Data.decks).filter(id => !q || tc98QN(td91Data.decks[id].name).includes(q));
    body = `${grid}<div class="pm96-gh">All Top Decks</div><input type="text" enterkeyhint="search" class="cp95-q" id="tc98-q" placeholder="Search Decks" aria-label="Search Decks" value="${esc(tc98Q)}" oninput="tc98Find(this.value)">
      <ul class="cp95-opts" id="tc98-top">${tc98TopRows(ids, other)}</ul>`;
  }
  return `<div id="tc98-sheet"><div class="modal-title">${tc98Slot === 'me' ? 'Pick Your Deck' : 'Pick Their Deck'}</div>${tabs}<div class="cp95-pick">${body}</div></div>`;
}
function tc98Find(v) {
  tc98Q = String(v || '').slice(0, 40);
  const ul = document.getElementById('tc98-top');
  if (!ul || !td91Data) return;
  const q = tc98QN(tc98Q), other = tc98Slot === 'me' ? tc98.them : tc98.me;
  ul.innerHTML = tc98TopRows(Object.keys(td91Data.decks).filter(id => !q || tc98QN(td91Data.decks[id].name).includes(q)), other);
}
function tc98Use(tok) {
  if (tc98Slot === 'them' ? !/^t:./.test(tok || '') : !/^[dt]:./.test(tok || '')) return;
  tc98[tc98Slot] = tok;
  try { closeSheet(); } catch (_) {}
  const s = document.getElementById('screen-topcut');
  if (!s || !s.classList.contains('active')) showScreen('topcut');
  tc98Render();
  tc98Fill();
}

// ─── Ways in ───
// Deck Compare: one button. A saved deck or top list in Deck A is yours; Deck B is theirs when it is a top list.
if (typeof cp95Body === 'function') {
  const _cb98 = cp95Body;
  cp95Body = function () {
    let h = _cb98.apply(this, arguments);
    try {
      const me = /^[dt]:/.test(cp95.a || '') ? `'${esc(cp95.a)}'` : 'null', them = /^t:/.test(cp95.b || '') ? `'${esc(cp95.b)}'` : 'null';
      h += `<p class="pm96-way"><button type="button" class="btn btn-sm" onclick="openTopCut(${me}, ${them})"><svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg>Top Cut Prep</button></p>`;
    } catch (_) {}
    return h;
  };
}
// rdydeck.com/#topcut or #topcut=<top list id> (their deck).
function tc98Hash() {
  const m = /^#topcut(?:=([a-z0-9-]{1,60}))?$/.exec(location.hash || '');
  if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  openTopCut(null, m[1] ? 't:' + m[1] : null);
}
if (typeof module === 'undefined' && typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('hashchange', tc98Hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(tc98Hash, 450));
  else setTimeout(tc98Hash, 450);
}
if (typeof module !== 'undefined') module.exports = { tc98Note, tc98Call, tc98Norm };

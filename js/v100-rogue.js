// ═══════════ 3.9.0: Rogue Decks ═══════════
// Decks few players bring that still made a Top 8. I read rogue-lists.json, built weekly by
// rogue-lists.mjs from the same Limitless events as Meta Stats, only when this screen opens:
//   a deck in under 0.5% of all lists over the last 4 weeks, with a Top 8 at an event of 64 or more
//   players in those weeks. Each row is that deck's best finish, with its list.
// A row shows the finish, how many Top 8s the deck made, its share of lists and the list's Overall
// grade, worked out weekly with this app's own code (tests/rogue-grades.mjs). A tap opens the list in the
// same sheet a Top Decks row uses, where I grade it again on this device and keep that number.
// It reports what placed and never says what to play. No win rates: one list plays too few games.
// No grade, score or weight reads this file. No ads. rdydeck.com/#rogue opens it.
const RG100_SORT = 'rd_rg100_sort';
let rg100 = null, rg100Busy = false, rg100Tried = false, rg100Open = null;
let rg100Sort = (() => { try { return safeLocalGet(RG100_SORT) === 'new' ? 'new' : 'best'; } catch (_) { return 'best'; } })();
const _rg100Live = new Map();   // id -> { o, c, t } graded on this device this visit

/** The file, checked field by field, or null. */
function rg100Validate(j) {
  if (!j || !Array.isArray(j.decks) || !/^\d{4}-\d\d-\d\d$/.test(j.since || '') || !/^\d{4}-\d\d-\d\d$/.test(j.until || '')) return null;
  const num = v => typeof v === 'number' && isFinite(v);
  const g = x => x && num(x.o) ? { o: x.o, c: num(x.c) ? x.c : null, t: num(x.t) ? x.t : null } : null;
  const decks = j.decks.filter(d => d && /^[a-z0-9-]{1,50}$/.test(d.id || '') && typeof d.name === 'string' && typeof d.list === 'string' && num(d.share) &&
    d.n >= 1 && d.place >= 1 && d.players > 1 && /^\d{4}-\d\d-\d\d$/.test(d.date || ''))
    .map(d => Object.assign({}, d, { g: g(d.g), more: Array.isArray(d.more) ? d.more.filter(m => Array.isArray(m) && num(m[0]) && num(m[1]) && /^\d{4}-\d\d-\d\d$/.test(m[2] || '')) : [] }));
  const f = j.field || {}, side = a => Array.isArray(a) && a[0] > 0 && num(a[1]) ? a[1] / a[0] : null;
  return { since: j.since, until: j.until, decks, rate: { rogue: side(f.rogue), rest: side(f.rest) } };
}
function rg100Load() {
  if (rg100 || rg100Busy) return;
  rg100Busy = true;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 8000) : 0;
  fetch(rdFile('rogue-lists.json'), { cache: 'no-cache', signal: ctl ? ctl.signal : undefined })
    .then(r => r.ok ? r.json() : null)
    .then(j => { rg100 = rg100Validate(j); })
    .catch(() => {})
    .finally(() => { clearTimeout(t); rg100Busy = false; rg100Tried = true; rg100Redraw(); });
}
function rg100Redraw() {
  const s = document.getElementById('screen-rogue');
  if (s && s.classList.contains('active')) rg100Render();
}
function openRogueDecks() {
  rg100Load();
  showScreen('rogue');
  rg100Render();
}
function rg100SetSort(v) {
  rg100Sort = v === 'new' ? 'new' : 'best';
  try { safeLocalSet(RG100_SORT, rg100Sort); } catch (_) {}
  rg100Render();
}
/** The rows in the order picked. The file is already best finish first. */
function rg100Rows() {
  const d = rg100.decks.slice();
  return rg100Sort === 'new' ? d.map((x, i) => [x, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || a[1] - b[1]).map(x => x[0]) : d;
}
const rg100Pc = v => (Math.round(v * 1000) / 10).toFixed(1) + '%';
const rg100Share = d => (d.share < 0.0005 ? 'Under 0.1%' : rg100Pc(d.share)) + ' of lists';
const rg100N = n => Number(n).toLocaleString('en-US');
function rg100Row(d) {
  const g = _rg100Live.get(d.id) || d.g;
  return `<div class="td90-row td91-row"><button type="button" class="td91-open" onclick="rg100Show('${esc(d.id)}')">
    <span class="td90-tx"><span class="td90-nm" data-no-tr>${esc(d.name)}</span><span class="rg100-fin"><span>${td91Ord(d.place)} of ${rg100N(d.players)} players</span><span data-no-tr>${esc(ms94Date(d.date))}</span></span>
      <span class="td90-sub rg100-sub"><span>${d.n === 1 ? '1 Top 8' : d.n + ' Top 8s'}</span><span>${rg100Share(d)}</span></span></span>
    <span class="td90-sc rg100-g"><b>${g ? g.o.toFixed(1) : 'N/A'}</b><span>Grade</span></span></button></div>`;
}
function rg100Html() {
  if (!rg100) return `<p class="ms94-note">${rg100Tried ? 'Rogue Decks did not load. Check your connection.' : 'Loading…'}</p>`;
  const lead = `<p class="ms94-lead">Rarely played decks that made Top 8 in the last 4 weeks.</p>`;
  if (!rg100.decks.length) return lead + `<p class="ms94-note">No rogue deck made Top 8 lately. Check back after the next weekly update.</p>`;
  const tab = (k, n) => `<button type="button" aria-pressed="${rg100Sort === k}" onclick="rg100SetSort('${k}')">${n}</button>`;
  const r = rg100.rate;
  // Put together here, in the app language, since a date like "16. Sept." reads as a sentence break.
  const src = rdT94('Data: Limitless TCG, {a} to {b}. Updated weekly.').replace('{a}', ms94Date(rg100.since)).replace('{b}', ms94Date(rg100.until).replace(/\.$/, ''));
  return `${lead}
    <div class="td90-tabs rg100-tabs" role="group" aria-label="Sort">${tab('best', 'Best Finish')}${tab('new', 'Newest')}</div>
    <div class="td90-list td90-open">${rg100Rows().map(rg100Row).join('')}</div>
    <p class="ms94-note"><span>Each deck is in under 0.5% of lists and made Top 8 at an event with 64 or more players.</span> <span>A finish is one event, and the grade is for that list.</span></p>
    ${r.rogue != null && r.rest != null ? `<p class="ms94-note">Rogue lists make Top 8 ${rg100Pc(r.rogue)} of the time, against ${rg100Pc(r.rest)} for other decks.</p>` : ''}
    <p class="ms94-note" data-no-tr>${esc(src)}</p>`;
}
function rg100Render() {
  const el = document.getElementById('rogue-body');
  if (!el) return;
  let h = '';
  try { h = rg100Html(); } catch (e) { console.warn('[rogue decks]', e); h = `<p class="ms94-note">Something went wrong drawing this screen.</p>`; }
  el.innerHTML = `<div class="ms94-wrap">${h}</div>`;
}

// ─── One deck: its list, graded, in the Top Decks sheet ───
const rg100Deck = id => (rg100 && rg100.decks.find(d => d.id === id)) || null;
function rg100Sheet(d) {
  const guide = typeof TD90_GUIDES === 'object' && TD90_GUIDES[d.id];
  const guideBtn = guide ? `<a class="btn" href="${rdFile('deck-' + guide + '.html')}">Read the guide</a>` : '';
  const have = td91Have(d), id = esc(d.id);
  const more = d.more.length ? `<details class="td91-list"><summary>Other Top 8s</summary><ul class="rg100-more">${d.more.map(m =>
    `<li><span>${td91Ord(m[0])} of ${rg100N(m[1])} players</span><span data-no-tr>${esc(ms94Date(m[2]))}</span></li>`).join('')}</ul></details>` : '';
  return `<div class="modal-title"><span data-no-tr>${esc(d.name)}</span></div>
    <div class="td91-k">Rogue Deck</div>
    <div class="td91-res"><span class="td91-best">Best finish: ${td91Ord(d.place)} of ${rg100N(d.players)} players</span>${td91Ev(d.event) ? `<span class="td91-ev" data-no-tr>${esc(td91Ev(d.event))}</span>` : ''}<span class="td91-when"><span>${d.src === 'inperson' ? 'Local in-person event' : 'Online event'}</span><span data-no-tr>${esc(ms94Date(d.date))}</span></span><span class="td91-when"><span>${d.n === 1 ? '1 Top 8' : d.n + ' Top 8s'}</span><span>${rg100Share(d)}</span></span></div>
    ${td91Tiles(_rg100Live.get(d.id) || d.g)}
    <details class="td91-list"><summary>See the 60 Cards</summary><div class="td91-grps">${td91Cards(d.list)}</div></details>
    ${more}
    <div class="modal-actions td91-acts">${guideBtn}<button class="btn btn-primary" onclick="rg100Add('${id}')"><svg class="ic" aria-hidden="true"><use href="#i-${have ? 'next' : 'plus'}"/></svg>${have ? 'Open my copy' : 'Add to your decks'}</button></div>
    <p class="td91-note">This deck's best finish in the last 4 weeks. Updated weekly.</p>`;
}
async function rg100Show(id) {
  const d = rg100Deck(id);
  if (!d) return;
  rg100Open = id;
  openSheet(rg100Sheet(d));
  if (_rg100Live.has(id)) return;
  const g = await td91GradeList('rg100-' + id, d.name, d.list, id);
  if (!g || g === 'x') {
    if (!d.g) rg100Tiles(id, 'x');
    return;
  }
  _rg100Live.set(id, g);
  rg100Tiles(id, g);
  rg100Redraw();
}
/** The open sheet's grade tiles, once this device has graded the list. */
function rg100Tiles(id, g) {
  const m = document.getElementById('x-modal');
  const box = m && m.classList.contains('active') && rg100Open === id && document.querySelector('#x-modal-inner .td91-sc');
  if (box) box.outerHTML = td91Tiles(g);
}
function rg100Add(id) { const d = rg100Deck(id); if (d) td91AddList(id, d); }

// rdydeck.com/#rogue
(function () {
  const hash = () => {
    if (!/^#rogue$/.test(location.hash || '')) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
    openRogueDecks();
  };
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hash, 300));
  else setTimeout(hash, 300);
})();

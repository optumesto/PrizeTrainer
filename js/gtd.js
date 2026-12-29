// ═══════════ 3.8.4: Strategy Scout ═══════════
// Mason, 22 Dec 2026: "Guess what deck your opponent is playing, it reveals 1 card per turn, you have 5 turns".
// Named Strategy Scout on his pick ("As you change strategies based on decks"). Code names keep gtd.
//
// A daily game beside the other four. Everyone gets the same opponent each day: the best placed list
// of one of the decks played most (top-lists.json, built weekly). Each turn shows one more card from
// that list, and the player names a deck or taps Next Card. Five turns, one guess a turn.
//
// Which cards show, and in what order, is worked out from the top lists themselves, so no card is
// picked by hand and nothing is guessed about a deck:
//   - The decks a player can name are the GTD_OPTS decks played most in the last 4 weeks of
//     meta-stats.json (or, without it, the first in top-lists.json, which is in the same order).
//   - Each turn I show the card from the opponent's list that leaves about the GTD_LEFT share of
//     those decks still possible (a deck is still possible when its top list plays every card shown).
//     So turn 1 is a card many decks play, and each turn after it rules more decks out.
//   - Turn 5's card leaves only the opponent's deck, so the game can always be solved by turn 5.
//     A deck where no 5 cards do that is never the answer.
//   - The answer is one of the first GTD_ANS of those decks, in a fixed mixed order, never the
//     deck Prize Check or Guess the Grade has that day.
// A wrong guess says how many of the cards shown the named deck's own top list plays, so players
// learn what each deck runs.
//
// The day's game is worked out the first time it is opened and saved with the result, so a weekly
// data update never changes a game under a player. Nothing about the game leaves the device. No ads:
// the game is a sheet.

const GTD_TURNS = 5;
const GTD_OPTS = 36, GTD_ANS = 24;
const GTD_LEFT = [0.45, 0.2, 0.08, 0.03];   // share of the nameable decks still possible after turns 1 to 4
const GTD_EPOCH = [2026, 11, 22];           // Strategy Scout #1 is 22 Dec 2026 (months count from 0)
let _gtdKey = '', _gtdPick = '', _gtdFind = '';

function gtdNumber(key) {
  const p = String(key || dailyKey()).split('-').map(Number);
  const n = Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(GTD_EPOCH[0], GTD_EPOCH[1], GTD_EPOCH[2])) / 864e5) + 1;
  return isNaN(n) || n < 1 ? 1 : n;
}
function gtdStore() {
  const s = state.gtd;
  if (!s || typeof s !== 'object' || !s.results || typeof s.results !== 'object') state.gtd = { results: {} };
  return state.gtd;
}

// ── Working out the day's game (no page needed, so tests/gtd-check.mjs runs these in Node) ──
const gtdNorm = s => String(s || '').toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/[\u00e9]/g, 'e').replace(/\s+/g, ' ').trim();
/** A list's cards by name (two prints of a card are one card): { key: { n, s, no, c, cat } }. */
function gtdCards(list) {
  const out = {};
  let cat = '';
  String(list || '').split('\n').forEach(line => {
    const head = /^(Pok[eé]mon|Trainer|Energy): \d+$/.exec(line.trim());
    if (head) { cat = head[1].startsWith('Pok') ? 'pokemon' : head[1].toLowerCase(); return; }
    const m = /^(\d+) (.+?)(?: ([A-Z0-9-]{2,5}) ([A-Za-z0-9]{1,8}))?$/.exec(line.trim());
    if (!m || !cat) return;
    const k = gtdNorm(m[2]);
    if (out[k]) { out[k].c += +m[1]; return; }
    out[k] = { n: m[2], s: m[3] || '', no: m[4] || '', c: +m[1], cat };
  });
  return out;
}
/** The decks a player can name, played most first. top: top-lists.json's decks; share: id -> share. */
function gtdDecks(top, share) {
  const ids = Object.keys(top || {}).filter(id => top[id] && typeof top[id].list === 'string' && typeof top[id].name === 'string');
  const at = new Map(ids.map((id, i) => [id, i]));
  const sh = id => (share && typeof share[id] === 'number' ? share[id] : -1);
  if (share) ids.sort((a, b) => (sh(b) - sh(a)) || (at.get(a) - at.get(b)));
  return ids.slice(0, GTD_OPTS).map(id => ({ id, name: top[id].name.slice(0, 50), cards: gtdCards(top[id].list) }));
}
/** The five cards for one deck, or null when five cards cannot single it out. With a key, each of the
 *  first four turns picks, by the day, among the cards that come close to the share it aims for, so the
 *  same deck does not open with the same card every time it comes up. */
function gtdPlan(ans, decks, key) {
  const words = gtdNorm(ans.name).split(' ').filter(w => w.length > 3).map(w => w.replace(/'s$/, ''));
  const named = c => words.some(w => gtdNorm(c.n).includes(w));
  const shown = [];
  let left = decks.slice();
  for (let t = 0; t < GTD_TURNS; t++) {
    const last = t === GTD_TURNS - 1, want = last ? 1 : Math.max(2, Math.round(GTD_LEFT[t] * decks.length));
    const cands = [];
    for (const [k, c] of Object.entries(ans.cards)) {
      if (shown.includes(k)) continue;
      const still = left.filter(d => d.cards[k]);
      // Never solve it before turn 5, and on turn 5 leave as few as can be.
      const score = last ? still.length : (still.length <= 1 ? 1e6 : Math.abs(still.length - want));
      // Early turns show a Trainer or Energy, late turns a Pokémon, turn 5 the deck's own Pokémon when it
      // can; then more copies (a card the deck runs 4 of says more about it than a 1 of).
      const pref = (last && named(c) ? 0 : 2) + (t <= 1 ? (c.cat === 'pokemon' ? 1 : 0) : (c.cat === 'pokemon' ? 0 : 1));
      cands.push({ k, still, score, pref, c: c.c, h: key ? strHash('rdydeck-gtd|' + key + '|' + t + '|' + k) : 0 });
    }
    if (!cands.length) return null;
    const min = Math.min(...cands.map(x => x.score));
    const tol = key && !last && min < 1e6 ? Math.max(1, Math.round(want * 0.25)) : 0;
    const near = cands.filter(x => x.score <= min + tol);
    near.sort((a, b) => (key && !last ? (a.pref - b.pref) || (a.h - b.h) : (a.score - b.score) || (a.pref - b.pref) || (b.c - a.c) || (a.k < b.k ? -1 : 1)));
    const best = near[0];
    shown.push(best.k);
    left = best.still;
  }
  if (left.length === 1 && left[0].id === ans.id) return shown;
  return key ? gtdPlan(ans, decks) : null;
}
/** The day's game: { id, name, cards: [{ n, s, no, c }], opts: [{ id, name, has: [5 bools] }] }, or null. */
function gtdBuild(key, top, share, avoid) {
  const decks = gtdDecks(top, share);
  if (decks.length < 8) return null;
  const pool = decks.slice(0, GTD_ANS).sort((a, b) => (strHash('rdydeck-gtd|' + a.id) - strHash('rdydeck-gtd|' + b.id)) || (a.id < b.id ? -1 : 1));
  const skip = new Set((avoid || []).map(gtdNorm));
  const n = gtdNumber(key);
  for (let j = 0; j < pool.length; j++) {
    const ans = pool[(n - 1 + j) % pool.length];
    if (skip.has(gtdNorm(ans.name))) continue;
    const plan = gtdPlan(ans, decks, key);
    if (!plan) continue;
    return {
      id: ans.id, name: ans.name,
      cards: plan.map(k => { const c = ans.cards[k]; return { n: c.n, s: c.s, no: c.no, c: c.c }; }),
      opts: decks.map(d => ({ id: d.id, name: d.name, has: plan.map(k => !!d.cards[k]) }))
        .sort((a, b) => a.name.localeCompare(b.name, 'en')),
    };
  }
  return null;
}

// ── The data ──
/** Each deck's share of the last 4 weeks (meta-stats.json), or null without the file. */
async function gtdShares() {
  let j = null;
  try {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 8000) : 0;
    j = await fetch(rdFile('meta-stats.json'), { cache: 'no-cache', signal: ctl ? ctl.signal : undefined }).then(r => r.ok ? r.json() : null).catch(() => null);
    clearTimeout(t);
  } catch (_) {}
  if (!j) { try { j = JSON.parse(safeLocalGet('rd_ms94') || 'null'); } catch (_) {} }
  if (!j || !Array.isArray(j.trend)) return null;
  const out = {};
  j.trend.forEach(t => {
    if (!Array.isArray(t) || typeof t[0] !== 'string' || !Array.isArray(t[2])) return;
    const s = t[2].slice(-4).filter(v => typeof v === 'number');
    if (s.length) out[t[0]] = s.reduce((a, v) => a + v, 0) / s.length;
  });
  return Object.keys(out).length ? out : null;
}
/** What Prize Check and Guess the Grade play today, so this game names another deck. */
function gtdAvoid(key) {
  const out = [];
  try { out.push(dailyPick(key).name); } catch (_) {}
  try { if (typeof gtgPick === 'function') out.push(gtgPick(key).name); } catch (_) {}
  return out;
}
async function gtdToday(key) {
  const S = gtdStore();
  if (S.results[key] && S.results[key].p) return S.results[key];
  const top = typeof td91Load === 'function' ? await td91Load() : null;
  if (!top || !top.decks) return null;
  const p = gtdBuild(key, top.decks, await gtdShares(), gtdAvoid(key));
  if (!p) return null;
  S.results[key] = { p, g: [], ts: Date.now() };
  saveState();
  return S.results[key];
}

// ── Reading a result ──
/** Cards shown so far: one a turn, all five once the game is over. */
const gtdShown = r => (r.done ? GTD_TURNS : Math.min(GTD_TURNS, r.g.length + 1));
const gtdOpt = (r, id) => (r.p.opts || []).find(o => o.id === id) || null;
const gtdWonAt = r => (r.won ? r.g.length : 0);
/** One line for a guess. */
function gtdSay(r, i) {
  const g = r.g[i];
  if (g == null || g === '') return 'Skipped';
  if (g === r.p.id) return 'Right';
  const o = gtdOpt(r, g), of = i + 1;
  if (!o) return 'Wrong';
  const has = o.has.slice(0, of).filter(Boolean).length;
  if (of === 1) return has ? 'Plays the card shown' : 'Does not play the card shown';
  return `Plays ${has} of the ${of} cards shown`;
}
function gtdStreak() {
  const R = gtdStore().results, done = k => R[k] && R[k].done;
  let n = 0;
  const d = new Date();
  if (!done(dailyKey(d.getTime()))) d.setDate(d.getDate() - 1);
  while (n < 3660 && done(dailyKey(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ── The game sheet ──
function gtdImg(c) {
  let urls = [];
  try { const e = getEnergyImageUrl(c.n); urls = e ? [e] : getImageCandidates({ name: c.n, set: c.s, num: String(c.no || '') }); } catch (_) {}
  if (!urls.length) return `<div class="review-placeholder"><i class=ph-card></i></div>`;
  return `<img src="${esc(urls[0])}" alt="${esc(c.n)}" loading="lazy" data-fallbacks="${esc(JSON.stringify(urls.slice(1)))}" data-fallback-idx="0" onerror="reviewImgError(this)">`;
}
async function openGtd() {
  const key = dailyKey();
  _gtdKey = key; _gtdPick = ''; _gtdFind = '';
  closeSheet();
  showLoading('Reading today\'s decks…');
  let r = null;
  try { r = await gtdToday(key); } catch (e) { console.warn('[strategy scout]', e); }
  hideLoading();
  if (!r) {
    showToast(typeof navigator !== 'undefined' && navigator.onLine === false
      ? 'Strategy Scout needs a connection to read today\'s decks. Try again in a moment.'
      : 'Strategy Scout could not read today\'s decks. Try again in a moment.');
    return;
  }
  openSheet(`<div class="modal-title"><span><span data-no-tr>Strategy Scout</span> #${gtdNumber(key)}</span></div>
    <div class="modal-hint gtd-hint">Your opponent is playing a real tournament deck, the same for everyone today. Each turn shows one more card from their list. Name the deck within 5 turns.</div>
    <div class="gtd-play" id="gtd-play" aria-live="polite">${gtdPlayHtml()}</div>`, true);
}
function gtdSlots(r) {
  const n = gtdShown(r);
  return `<div class="gtd-cards">${r.p.cards.map((c, i) => {
    const res = r.g[i], kind = i >= r.g.length ? '' : res === r.p.id ? ' hit' : res ? ' miss' : ' skip';
    if (i >= n) return `<div class="gtd-slot gtd-back" aria-hidden="true"><div class="gtd-img"><span>?</span></div><div class="gtd-t">Turn ${i + 1}</div></div>`;
    return `<div class="gtd-slot${kind}${!r.done && i === n - 1 ? ' gtd-new' : ''}"><div class="gtd-img">${gtdImg(c)}</div>
      <div class="gtd-t">Turn ${i + 1}</div><div class="gtd-n" data-no-tr>${esc(c.n)}</div></div>`;
  }).join('')}</div>`;
}
function gtdGuessesHtml(r) {
  if (!r.g.length) return '';
  return `<div class="gtd-gh">Your Guesses</div><ol class="gtd-gl">${r.g.map((g, i) => {
    const o = g ? gtdOpt(r, g) : null, cls = !g ? 'skip' : g === r.p.id ? 'hit' : 'miss';
    return `<li class="${cls}"><b>${i + 1}</b><span class="gtd-gn"${o ? ' data-no-tr' : ''}>${o ? esc(o.name) : 'Next Card'}</span><span class="gtd-gs">${gtdSay(r, i)}</span></li>`;
  }).join('')}</ol>`;
}
function gtdPickHtml(r) {
  const used = new Set(r.g.filter(Boolean)), q = gtdNorm(_gtdFind);
  const list = (r.p.opts || []).filter(o => !q || gtdNorm(o.name).includes(q));
  const rows = list.map(o => `<button type="button" class="gtd-o${o.id === _gtdPick ? ' on' : ''}" data-id="${esc(o.id)}" onclick="gtdChoose(this.dataset.id)"${used.has(o.id) ? ' disabled' : ''} aria-pressed="${o.id === _gtdPick}"><span data-no-tr>${esc(o.name)}</span></button>`).join('');
  return rows || '<div class="gtd-none">No deck matches that search.</div>';
}
function gtdPlayHtml() {
  const r = gtdStore().results[_gtdKey];
  if (!r || !r.p) return '';
  let h = gtdSlots(r);
  if (r.done) {
    const streak = typeof dgStreak === 'function' ? dgStreak() : gtdStreak();
    h += `<div class="gtg-deck gtd-ans"><span>Today's Deck</span><b data-no-tr>${esc(r.p.name)}</b></div>
      <div class="gtd-done-tx"><b>${r.won ? `Got it on turn ${r.g.length} of ${GTD_TURNS}` : 'Not this time'}</b>
        ${streak ? `<span>${streak === 1 ? '1 day streak' : streak + ' day streak'}</span>` : ''}<span>A new deck tomorrow.</span></div>
      ${gtdGuessesHtml(r)}
      <div class="gtg-acts">${typeof td91Open === 'function' ? `<button class="btn" onclick="gtdList()">${ic23('cards')}See the List</button>` : ''}<button class="btn" onclick="closeSheet()">Done</button><button class="btn btn-primary" onclick="shareGtd()">${ic23('share')}Share</button></div>${typeof ln101More === 'function' ? ln101More('scout') : ''}`;
    return h;
  }
  const t = r.g.length + 1;
  h += gtdGuessesHtml(r);
  h += `<div class="gtd-ask"><div class="gtd-q"><b>Turn ${t} of ${GTD_TURNS}</b><span>Pick a deck, then tap Guess.</span></div>
    <input type="search" class="gtd-find" id="gtd-find" placeholder="Search decks" aria-label="Search decks" autocomplete="off" value="${esc(_gtdFind)}" oninput="gtdFindSet(this.value)">
    <div class="gtd-opts" id="gtd-opts" role="group" aria-label="Decks">${gtdPickHtml(r)}</div>
    <div class="gtd-acts"><button type="button" class="btn" onclick="gtdGo('')"${t === GTD_TURNS ? ' disabled' : ''}>${ic23('next')}Next Card</button>
      <button type="button" class="btn btn-primary" id="gtd-go" onclick="gtdGo(_gtdPick)"${_gtdPick ? '' : ' disabled'}>Guess</button></div></div>`;
  return h;
}
function gtdDraw() {
  const el = document.getElementById('gtd-play');
  if (el) el.innerHTML = gtdPlayHtml();
  try { renderGtdCard(); } catch (_) {}
}
/** Search without drawing the panel again, so the box keeps the keyboard. */
function gtdFindSet(v) {
  _gtdFind = String(v || '').slice(0, 40);
  const r = gtdStore().results[_gtdKey], el = document.getElementById('gtd-opts');
  if (r && el) el.innerHTML = gtdPickHtml(r);
}
function gtdChoose(id) {
  const r = gtdStore().results[_gtdKey];
  if (!r || r.done || !gtdOpt(r, id)) return;
  _gtdPick = _gtdPick === id ? '' : id;
  document.querySelectorAll('#gtd-opts .gtd-o').forEach(b => { const on = b.dataset.id === _gtdPick; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  const go = document.getElementById('gtd-go');
  if (go) go.disabled = !_gtdPick;
}
/** A guess (a deck id) or Next Card (''). Either one ends the turn. */
function gtdGo(id) {
  const key = _gtdKey, r = gtdStore().results[key];
  if (!r || r.done) return;
  if (id && (!gtdOpt(r, id) || r.g.includes(id))) return;
  if (!id && r.g.length >= GTD_TURNS - 1) return;   // the last turn needs a guess
  r.g.push(id || '');
  if (id === r.p.id || r.g.length >= GTD_TURNS) { r.done = true; r.won = id === r.p.id; r.doneTs = Date.now(); }
  _gtdPick = ''; _gtdFind = '';
  saveState();
  gtdDraw();
}
function gtdList() {
  const r = gtdStore().results[_gtdKey];
  if (!r || !r.done || typeof td91Open !== 'function') return;
  if (typeof td91Deck === 'function' && !td91Deck(r.p.id)) { showToast('That list is not in this week\'s top lists any more.'); return; }
  td91Open(r.p.id);
}

// ── Share ──
const GTD_MARK = { hit: '🟩', miss: '🟥', skip: '⬜' };
function gtdShareText(r, key) {
  const n = gtdNumber(key);
  const marks = r.g.map(g => (!g ? GTD_MARK.skip : g === r.p.id ? GTD_MARK.hit : GTD_MARK.miss)).join(' ');
  const head = r.won ? `RdyDeck Strategy Scout #${n}: Got it on turn ${r.g.length} of ${GTD_TURNS}` : `RdyDeck Strategy Scout #${n}: Not solved in ${GTD_TURNS} turns`;
  const t = typeof rdI18n === 'object' && rdI18n && rdI18n.t ? rdI18n.t(head) : head;
  return t + '\n' + marks;
}
/** The share picture: one tile a turn, with no card and no deck, so a friend's game is not spoiled. */
async function gtdDrawPic(r, key, size) {
  const col = '#d97a4a';
  const g = await dgCanvas(size, col, `Strategy Scout #${gtdNumber(key)}`);
  if (!g) return null;
  const { x, sq, D, B, L, R } = g;
  const T = s => (typeof dgT === 'function' ? dgT(s) : s);
  const y0 = sq ? 280 : 182;
  x.font = `800 ${sq ? 92 : 76}px ${D}`; x.fillStyle = r.won ? col : GS45.text;
  x.fillText(gs45Fit(x, T(r.won ? `Got it on turn ${r.g.length} of ${GTD_TURNS}` : 'Not this time').toUpperCase(), R - L), L, y0);
  x.font = `400 ${sq ? 32 : 28}px ${B}`; x.fillStyle = GS45.text2;
  x.fillText(gs45Fit(x, T('A real tournament deck, the same for everyone today.'), R - L), L, y0 + (sq ? 56 : 46));
  // Five card shaped tiles: right, wrong, skipped, or a dashed turn not needed.
  const gap = sq ? 22 : 26, w = Math.min(sq ? 150 : 120, ((R - L) - gap * 4) / 5), h = w * 1.4;
  const top = sq ? 420 : 262, x0 = L;
  const fill = { hit: col, miss: '#e5483a', skip: '#6b665e' };
  for (let i = 0; i < GTD_TURNS; i++) {
    const X = x0 + i * (w + gap), v = r.g[i];
    const kind = i >= r.g.length ? '' : v === r.p.id ? 'hit' : v ? 'miss' : 'skip';
    if (kind) { x.fillStyle = fill[kind]; dgRR(x, X, top, w, h, 12); x.fill(); }
    else { x.save(); x.setLineDash([10, 8]); x.strokeStyle = GS45.line; x.lineWidth = 3; dgRR(x, X, top, w, h, 12); x.stroke(); x.restore(); }
    x.font = `700 ${sq ? 30 : 26}px ${D}`; x.fillStyle = kind ? '#fff' : GS45.text2;
    const t = String(i + 1); x.fillText(t, X + (w - x.measureText(t).width) / 2, top + h / 2 + 10);
  }
  dgCanvasFoot(g, 'Name today\'s deck in 5 turns. Can you get it?');
  return dgBlob(g.c);
}
async function shareGtd(k) {
  const key = dailyOkKey(k) || dailyKey(), r = gtdStore().results[key];
  if (!r || !r.done) { showToast('Finish today\'s Strategy Scout first.'); return; }
  const text = gtdShareText(r, key), url = shareBaseUrl() + '?ref=scout#scout';
  if (typeof dgShareSheet === 'function' && typeof dgCanvas === 'function') {
    dgShareSheet({
      title: 'Share Your Result',
      hint: 'The picture shows each turn, with no cards and no deck. The link opens today\'s game.',
      text, url, name: 'rdydeck-scout',
      alt: `Strategy Scout #${gtdNumber(key)}: ` + (r.won ? `Got it on turn ${r.g.length} of ${GTD_TURNS}` : 'Not this time'),
      draw: size => gtdDrawPic(r, key, size),
    });
    return;
  }
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (_) {} }
  try { await navigator.clipboard.writeText(text + '\n' + url); showToast('Result copied. Paste it anywhere.'); }
  catch (_) { openSheet(`<div class="modal-title">Your Result</div><textarea class="nt-area" readonly onclick="this.select()">${esc(text + '\n' + url)}</textarea><div class="modal-actions"><button class="btn btn-primary" onclick="closeSheet()">Done</button></div>`); }
}

// ── Home row ──
function renderGtdCard() {
  let el = document.getElementById('gtd-card');
  if (!el) {
    const at = document.getElementById('gtg-card') || document.getElementById('puzzle-card');
    if (!at) return;
    el = document.createElement('div');
    el.id = 'gtd-card';
    at.parentNode.insertBefore(el, at.nextSibling);
  }
  const key = dailyKey(), r = gtdStore().results[key];
  const g = r && Array.isArray(r.g) ? r.g.length : 0, done = !!(r && r.done);
  const sub = done ? (r.won ? `Today: Got it on turn ${g} of ${GTD_TURNS}` : `Today: Not solved in ${GTD_TURNS} turns`)
    : g ? `Today: Turn ${g + 1} of ${GTD_TURNS}` : 'Name your opponent\'s deck in 5 turns';
  el.innerHTML = `<div class="dc-card">
    <div class="dc-ic">${ic23('search')}</div>
    <div class="dc-tx"><div class="dc-t"><span data-no-tr>Strategy Scout</span> #${gtdNumber(key)}</div>
      <div class="dc-s">${sub}</div></div>
    ${done ? `<button class="btn btn-sm" onclick="shareGtd()" aria-label="Share Strategy Scout result">${ic23('share')}Share</button>` : ''}
    <button class="btn btn-sm btn-primary" onclick="openGtd()" aria-label="${done ? 'Result of Strategy Scout' : g ? 'Continue Strategy Scout' : 'Play Strategy Scout'}">${done ? 'Result' : g ? 'Continue' : 'Play'}</button>
  </div>`;
}
(function () {
  if (typeof renderPuzzleCard !== 'function') return;
  const _pz = renderPuzzleCard;
  renderPuzzleCard = function () {
    const out = _pz.apply(this, arguments);
    try { renderGtdCard(); } catch (e) { console.warn('[strategy scout]', e); }
    return out;
  };
})();

// ── A shared link (#scout) opens the game ──
function handleGtdHash() {
  if (!/^#scout\b/.test(location.hash || '')) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  showScreen('home');
  const r = gtdStore().results[dailyKey()];
  if (r && r.done) { openGtd(); return; }
  openSheet(`<div class="modal-title"><span data-no-tr>Strategy Scout</span></div>
    <div class="modal-hint" style="margin-bottom:1rem">Everyone faces the same opponent today. Name their deck from one card a turn, in 5 turns or less.</div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeSheet()">Not now</button><button class="btn btn-primary" onclick="openGtd()">${ic23('play')}Play</button></div>`);
}
(function () {
  if (typeof handlePuzzleHash !== 'function') return;
  const _h = handlePuzzleHash;
  handlePuzzleHash = function () { const out = _h.apply(this, arguments); try { handleGtdHash(); } catch (_) {} return out; };
  window.addEventListener('hashchange', handleGtdHash);
})();

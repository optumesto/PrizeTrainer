// ═══════════ Meta Stats and Casual or Expert Mode ═══════════
// Mason, 4 Dec 2026: "Build all four" (a matchup grid, win rates by copy count for any deck, a bracket
// predictor and trend charts), then "Add it to the release" (Casual and Expert modes). Both ship in the
// next 3.x.0 release.
//   Meta Stats (home): one screen with five tabs.
//     Matchup Grid: every pair of the 16 decks played most since the newest set, from meta-stats.json
//       (built weekly with matchups.json from the same Limitless events). A pair under MU60_FEW matches
//       shows no number.
//     Trends: each deck's share of all lists, week by week, as a line chart, with the set that came out
//       inside the window marked, and the decks rising and falling most.
//     Copy Counts: for any meta deck, the win rate of its lists at each count of a card (meta-cards.json,
//       the same records the Grade tab's Copy Count reads for your own cards).
//     Bracket: a Top 8 or Top 16 played out BR94_RUNS times from the grid's records, each match decided
//       by how the two decks did against each other. Few games lean a matchup toward even.
//   Casual or Expert (Settings and the top of the Grade and Odds tabs, kept on this device): Casual (new players) shows the
//     grade, the breakdowns and tips; Expert (players from before 3.7.0) adds every tournament stat (Against the Meta, Grade vs Win
//     Rate, Core and Flex, Copy Count, Your Results, the full odds and Meta Stats). Both show the same grade.
// Everything here is display only: no grade, score or weight reads it. No ads in any of it.

// ─── Casual or Expert ───
const MD94_KEY = 'rd_mode94';
const MD94_GRADE = ['#mu60-sec', '#g79-sec', '#cf92-sec', '#cc92-sec', '#mt93-sec'];
function md94Get() { let v = null; try { v = safeLocalGet(MD94_KEY); } catch (_) {} if (v === null) v = md94First(); return v === 'expert' ? 'expert' : 'casual'; }
// Mason, 3.7.0: players who used RdyDeck before 3.7.0 start in Expert, so the stats they know stay in
// view; new players start in Casual. Decided once, on the first load, and kept. Runs before What's New
// marks a new player as having seen this version, so the seen version still tells the two apart.
function md94First() {
  let seen;
  try { seen = localStorage.getItem(WN_KEY); } catch (_) { return 'casual'; }
  let old = seen !== null && seen !== PT_VERSION;
  if (seen === null) {
    old = !!safeLocalGet(TOUR_KEY);
    if (!old) {
      try {
        const p = JSON.parse(safeLocalGet(STORAGE_KEY) || 'null');
        old = !!(p && ((Array.isArray(p.decks) && p.decks.length) ||
          (p.daily && p.daily.results && Object.keys(p.daily.results).length)));
      } catch (_) {}
    }
  }
  const m = old ? 'expert' : 'casual';
  safeLocalSet(MD94_KEY, m);
  return m;
}
const md94Expert = () => md94Get() === 'expert';
function md94Apply() { if (document.body) document.body.classList.toggle('md94-casual', !md94Expert()); }
function md94Set(m) {
  try { safeLocalSet(MD94_KEY, m === 'expert' ? 'expert' : 'casual'); } catch (_) {}
  md94Apply();
  document.querySelectorAll('.md94-seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === md94Get())));
  // 3.8.5: a mode card that carries its own words (data-cas, data-exp), such as Deck Compare's, follows the mode too.
  document.querySelectorAll('.md94-card[data-cas]').forEach(c => {
    const x = md94Expert(), h = c.querySelector('.md94-h'), p = c.querySelector('.md94-p');
    if (h) h.textContent = x ? 'Expert Mode' : 'Casual Mode';
    if (p) p.textContent = x ? c.dataset.exp : c.dataset.cas;
  });
  const scr = document.getElementById('screen-review');
  if (scr && scr.classList.contains('active')) {
    try { const g = document.getElementById('grade-body'); if (g && g.style.display !== 'none') renderGrade(); } catch (_) {}
    try { const o = document.getElementById('odds-body'); if (o && o.style.display !== 'none') renderOdds(); } catch (_) {}
  }
}
const md94Seg = () => `<div class="st38-seg md94-seg" role="group" aria-label="Stats Mode">
  <button type="button" data-m="casual" aria-pressed="${!md94Expert()}" onclick="md94Set('casual')">Casual</button>
  <button type="button" data-m="expert" aria-pressed="${md94Expert()}" onclick="md94Set('expert')">Expert</button></div>`;
// 3.8.3, Mason Dec 16, 2026: "Change expert/casual mode to be a toggle able at the top". The switch now
// sits in a slim row at the top of the Grade and Odds tabs, right under the deck tabs, in place of the
// mode card that used to sit at the foot of both. Those are the two deck tabs the mode changes, so the
// switch shows only there. Settings keeps its own switch and the line on what each mode shows.
const md94Bar = what => `<div class="md94-bar" id="md94-${what}"><span class="md94-bl">Stats Mode</span>${md94Seg()}</div>`;
// 3.7.4, Mason Dec 6, 2026 ("Do all 3"): How to Practice, shown in Casual Mode only (.cs95), at the
// foot of the Grade tab. Common deck habits, in our own words, with buttons to
// the tabs that practice each one. Display only.
function hp95Sec() {
  const deck = typeof state !== 'undefined' && state.activeDeckId != null ? '?deck=' + encodeURIComponent(String(state.activeDeckId)) : '';
  const tips = [
    ['Search Before You Draw', 'Play Ultra Ball, Poké Pad and other searches before a Supporter that draws, so the new cards come from a thinner deck.'],
    ['Plan the Turn Backwards', 'Start from the attack you need this turn, then work back to the Energy, the switch and the cards that get you there.'],
    ['Check Your Prizes', 'Look for what is prized in this order: your main attacker line, Energy, your ACE SPEC, then cards you play only one of. Odds shows how often each card is prized.'],
    ['Ahead or Behind', 'When you are behind, take the line that can still win, even if it is risky. When you are ahead, take the safe one.'],
    ['Test Before You Change', "Play 10 to 20 games before you cut or add a card, so one bad hand doesn't decide it."]
  ];
  return `<div class="g-sec cs95" id="hp95-sec"><div class="g-sec-t">How to Practice</div>
    <div class="g-sec-i">Five habits that win games, and where to practice them here.</div>
    <ul class="hp95-l">${tips.map(t => `<li><b>${t[0]}</b><span>${t[1]}</span></li>`).join('')}</ul>
    <div class="hp95-b"><button type="button" class="btn btn-sm" onclick="showReviewTab('odds')">Open Odds</button><button type="button" class="btn btn-sm" onclick="showReviewTab('drills')">Prize Game</button><button type="button" class="btn btn-sm" onclick="showReviewTab('hand')">Practice Hands</button><a class="btn btn-sm" href="${rdFile('opponent/play.html')}${deck}">Sparring (5 Turns)</a></div></div>`;
}
md94Apply();
if (!document.body) document.addEventListener('DOMContentLoaded', md94Apply);

(function () {
  if (typeof renderGrade === 'function') {
    const _rg = renderGrade;
    renderGrade = function () {
      const r = _rg.apply(this, arguments);
      try {
        const el = document.getElementById('grade-body');
        if (el && el.querySelector('.g-sec') && !el.querySelector('#md94-grade')) {
          MD94_GRADE.forEach(s => { const n = el.querySelector(s); if (n) n.classList.add('xp94'); });
          el.insertAdjacentHTML('beforeend', hp95Sec());
          el.insertAdjacentHTML('afterbegin', md94Bar('grade'));
        }
      } catch (e) { console.warn('[mode]', e); }
      return r;
    };
  }
  if (typeof renderOdds === 'function') {
    const _ro = renderOdds;
    renderOdds = function () {
      const r = _ro.apply(this, arguments);
      try {
        const el = document.getElementById('odds-body');
        if (el && el.querySelector('.xp94') && !el.querySelector('#md94-odds')) el.insertAdjacentHTML('afterbegin', md94Bar('odds'));
      } catch (e) { console.warn('[mode]', e); }
      return r;
    };
  }
  if (typeof openSettings === 'function') {
    const _os = openSettings;
    openSettings = function () {
      const r = _os.apply(this, arguments);
      try {
        const th = document.getElementById('st38-theme');
        const sec = th && th.closest('.st38-sec');
        if (sec && !document.getElementById('md94-set')) sec.insertAdjacentHTML('afterend', `<div class="st38-sec" id="md94-set">
          <div class="st38-h">Stats Mode</div>
          <p class="st38-p">Casual shows the grade, the breakdowns and tips. Expert adds every tournament stat. The grade is the same in both.</p>${md94Seg()}</div>`);
      } catch (e) { console.warn('[mode]', e); }
      return r;
    };
  }
})();

// ─── meta-stats.json ───
const MS94_KEY = 'rd_ms94';
let ms94 = null, ms94Busy = false, ms94Tried = false;
const ms94Id = v => typeof v === 'string' && /^[a-z0-9-]{1,50}$/.test(v);
const ms94Day = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ms94Rec = r => Array.isArray(r) && r.length === 3 && r.every(n => Number.isInteger(n) && n >= 0 && n < 1e7);
/** Check every field. A clean copy, or null when the file is not usable. */
function ms94Validate(j) {
  try {
    if (!j || j.schema !== 1 || !ms94Day(j.asOf) || !Array.isArray(j.weeks) || !Array.isArray(j.trend) || !j.grid) return null;
    const weeks = j.weeks.slice(-30).filter(w => Array.isArray(w) && ms94Day(w[0]) && ms94Day(w[1]) && Number.isInteger(w[3]) && w[3] > 0);
    if (weeks.length !== Math.min(30, j.weeks.length)) return null;
    const trend = j.trend.slice(0, 150).filter(t => Array.isArray(t) && ms94Id(t[0]) && typeof t[1] === 'string' && t[1].length <= 50 &&
      Array.isArray(t[2]) && t[2].length === j.weeks.length && t[2].every(v => Number.isInteger(v) && v >= 0 && v <= 1000))
      .map(t => ({ id: t[0], name: t[1], s: t[2].slice(-weeks.length) }));
    const ids = (Array.isArray(j.grid.ids) ? j.grid.ids : []).filter(ms94Id).slice(0, 24);
    const names = {};
    ids.forEach(id => { const n = j.grid.names && j.grid.names[id]; names[id] = typeof n === 'string' && n.length <= 50 ? n : id; });
    const pairs = {};
    for (const p of Array.isArray(j.grid.pairs) ? j.grid.pairs : []) {
      if (!Array.isArray(p) || !ids.includes(p[0]) || !ids.includes(p[1]) || !p[2] || typeof p[2] !== 'object') continue;
      const rec = {};
      for (const [k, r] of Object.entries(p[2])) if (ms94Id(k) && ms94Rec(r)) rec[k] = r.slice();
      (pairs[p[0]] = pairs[p[0]] || {})[p[1]] = rec;
    }
    const sets = (Array.isArray(j.sets) ? j.sets : []).filter(s => Array.isArray(s) && typeof s[1] === 'string' && s[1].length <= 40 && ms94Day(s[2])).map(s => ({ name: s[1], day: s[2] }));
    if (ids.length < 4 || trend.length < 3) return null;
    return { asOf: j.asOf, since: weeks[0][0], until: weeks[weeks.length - 1][1], weeks: weeks.map(w => ({ from: w[0], to: w[1], lists: w[3] })), trend, ids, names, pairs, sets };
  } catch (_) { return null; }
}
function ms94Load() {
  if (!ms94) { try { ms94 = ms94Validate(JSON.parse(safeLocalGet(MS94_KEY) || 'null')); } catch (_) {} }
  if (ms94Busy || ms94Tried) return;
  ms94Busy = true;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 8000) : 0;
  fetch(rdFile('meta-stats.json'), { cache: 'no-cache', signal: ctl ? ctl.signal : undefined })
    .then(r => r.ok ? r.json() : null)
    .then(j => { const d = ms94Validate(j); if (d) { ms94 = d; try { safeLocalSet(MS94_KEY, JSON.stringify(j)); } catch (_) {} } })
    .catch(() => {})
    .finally(() => { clearTimeout(t); ms94Busy = false; ms94Tried = true; ms94Redraw(); });
}
function ms94Redraw() {
  const s = document.getElementById('screen-stats');
  if (s && s.classList.contains('active')) ms94Render();
}

// ─── The screen ───
// 3.8.0: Top 8 Rate (js/v98-top8.js) after the grid.
const MS94_TABS = [['grid', 'Matchup Grid'], ['top8', 'Top 8 Rate'], ['trend', 'Trends'], ['copies', 'Copy Counts'], ['bracket', 'Bracket']];
const MS94_TAB = 'rd_ms94_tab';
let ms94Tab = 'grid';
try { const t = safeLocalGet(MS94_TAB); if (MS94_TABS.some(x => x[0] === t)) ms94Tab = t; } catch (_) {}

function openMetaStats(tab) {
  if (MS94_TABS.some(x => x[0] === tab)) ms94Tab = tab;
  ms94Load();
  if (typeof mu60Load === 'function') mu60Load();
  if (typeof mv92Load === 'function') mv92Load();
  showScreen('stats');
  ms94Render();
}
function ms94SetTab(t) {
  if (!MS94_TABS.some(x => x[0] === t)) return;
  ms94Tab = t;
  try { safeLocalSet(MS94_TAB, t); } catch (_) {}
  ms94Render();
  const b = document.getElementById('stats-body');
  if (b) b.scrollTop = 0;
}
function ms94Render() {
  const el = document.getElementById('stats-body');
  if (!el) return;
  const title = document.getElementById('stats-title');
  if (title) title.textContent = MS94_TABS.find(x => x[0] === ms94Tab)[1];
  const tabs = `<div class="td90-tabs ms94-tabs" role="group" aria-label="Meta Stats">${MS94_TABS.map(([k, n]) => `<button type="button" aria-pressed="${k === ms94Tab}" onclick="ms94SetTab('${k}')">${n}</button>`).join('')}</div>`;
  let body = '';
  try {
    body = ms94Tab === 'grid' ? gr94Html() : ms94Tab === 'top8' && typeof t898Html === 'function' ? t898Html() : ms94Tab === 'trend' ? tr94Html() : ms94Tab === 'copies' ? cc94Html() : br94Html();
  } catch (e) { console.warn('[meta stats]', e); body = `<p class="ms94-note">Something went wrong drawing this tab.</p>`; }
  el.innerHTML = `<div class="ms94-wrap">${tabs}${body}</div>`;
}
const ms94Wait = (tried, what) => `<p class="ms94-note">${tried ? (what || 'Tournament data') + ' did not load. Check your connection.' : 'Loading…'}</p>`;
const ms94Pc1 = v => (Math.round(v * 1000) / 10).toFixed(1) + '%';
const ms94Lang = () => { try { return ({ es: 'es', pt: 'pt-BR', fr: 'fr', de: 'de', it: 'it' })[rdI18n.lang] || 'en-US'; } catch (_) { return 'en-US'; } };
const ms94Date = d => { try { return new Date(d + 'T12:00:00Z').toLocaleDateString(ms94Lang(), { month: 'short', day: 'numeric', timeZone: 'UTC' }); } catch (_) { return d; } };
const ms94Src = () => { try { return mu60SrcWords(null, false); } catch (_) { return 'online and local in-person'; } };
/** The same sum Against the Meta uses (the source picked there, else every source). */
const ms94Sum = rec => typeof mu60Sum === 'function' ? mu60Sum(rec) : Object.values(rec || {}).reduce((a, r) => [a[0] + r[0], a[1] + r[1], a[2] + r[2]], [0, 0, 0]);
const MS94_FEW = typeof MU60_FEW === 'number' ? MU60_FEW : 20;

// ─── Matchup Grid ───
let gr94Cell = null;
function gr94Html() {
  ms94Load();
  if (!ms94) return ms94Wait(ms94Tried);
  const D = ms94, ids = D.ids;
  const head = `<tr><th class="gr94-c0" scope="col"><span>Deck</span></th>${ids.map(id => `<th scope="col" class="gr94-ch"><span data-no-tr>${esc(D.names[id])}</span></th>`).join('')}</tr>`;
  const cell = (a, b) => {
    if (a === b) return `<td class="gr94-m" aria-label="Mirror"></td>`;
    const r = ms94Sum((D.pairs[a] || {})[b]), n = r[0] + r[1] + r[2];
    const on = gr94Cell && gr94Cell[0] === a && gr94Cell[1] === b ? ' on' : '';
    if (n < MS94_FEW) return `<td class="gr94-x${on}"><button type="button" data-a="${a}" data-b="${b}" aria-label="${esc(D.names[a])}, ${esc(D.names[b])}" data-no-tr></button></td>`;
    const p = r[0] / n * 100;
    const tone = p >= 55 ? 'g2' : p >= 51 ? 'g1' : p < 45 ? 'b2' : p <= 49 ? 'b1' : '';
    return `<td class="${tone}${on}"><button type="button" data-a="${a}" data-b="${b}" data-no-tr>${Math.round(p)}</button></td>`;
  };
  const body = ids.map(a => `<tr><th scope="row" class="gr94-c0"><span data-no-tr>${esc(D.names[a])}</span></th>${ids.map(b => cell(a, b)).join('')}</tr>`).join('');
  let det = `<p class="ms94-note gr94-pick">Tap a square for its record.</p>`;
  if (gr94Cell && D.pairs[gr94Cell[0]]) {
    const [a, b] = gr94Cell, r = ms94Sum((D.pairs[a] || {})[b]), n = r[0] + r[1] + r[2];
    det = `<div class="gr94-det"><div class="gr94-vs"><b data-no-tr>${esc(D.names[a])}</b> <span>against</span> <b data-no-tr>${esc(D.names[b])}</b></div>
      ${n < MS94_FEW ? `<p class="ms94-note">Only ${n} ${n === 1 ? 'match' : 'matches'}. Too few to trust.</p>`
      : `<div class="gr94-nums"><span class="gr94-big ${mu60Tone(r[0] / n * 100)}">${ms94Pc1(r[0] / n)}</span><span class="gr94-rec"><b>${r[0].toLocaleString('en-US')}</b> <span>Won</span> <b>${r[1].toLocaleString('en-US')}</b> <span>Lost</span> <b>${r[2].toLocaleString('en-US')}</b> <span>Tied</span></span></div>
        <p class="ms94-note">From ${n.toLocaleString('en-US')} matches.</p>`}</div>`;
  }
  return `<p class="ms94-lead">How each deck on the left did against each deck along the top, in tournaments.</p>
    <div class="gr94-wrap" id="gr94"><table class="gr94"><thead>${head}</thead><tbody>${body}</tbody></table></div>
    ${det}
    <div class="gr94-key"><span class="g2">55%+</span><span class="g1">51 to 54%</span><span>50%</span><span class="b1">46 to 49%</span><span class="b2">Under 45%</span><span class="gr94-x">Too Few Games</span></div>
    <p class="ms94-note"><span>Win rate in percent. Ties count as not won, and mirror matches are left out.</span> <span>The 16 decks played most since the newest set came out.</span> <span>A blank square has fewer than ${MS94_FEW} matches.</span></p>
    ${ms94Foot()}`;
}
function ms94Foot() {
  const D = ms94;
  if (!D) return '';
  // Put together here, in the app language, since a date like "16. Sept." reads as a sentence break.
  const t = rdT94(`From ${ms94Src()} tournaments, {a} to {b}. Updated weekly.`);
  const a = ms94Date(D.since), z = ms94Date(D.until).replace(/\.$/, '');
  return `<p class="ms94-note ms94-src" data-no-tr>${esc(t).replace('{a}', esc(a)).replace('{b}', esc(z))}</p>`;
}
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('#gr94 button[data-a]');
  if (!b) return;
  gr94Cell = gr94Cell && gr94Cell[0] === b.dataset.a && gr94Cell[1] === b.dataset.b ? null : [b.dataset.a, b.dataset.b];
  const wrap = document.getElementById('gr94'), x = wrap ? wrap.scrollLeft : 0;
  ms94Render();
  const w2 = document.getElementById('gr94');
  if (w2) w2.scrollLeft = x;
});

// ─── Trends ───
const TR94_MAX = 6, TR94_COL = ['#f4b62b', '#6f9fd0', '#ef5a4b', '#3fcf82', '#c58be8', '#e0884a'];
const TR94_KEY = 'rd_tr94';
let tr94Sel = null;
function tr94Ids() {
  if (tr94Sel) return tr94Sel;
  try { const v = JSON.parse(safeLocalGet(TR94_KEY) || 'null'); if (Array.isArray(v)) tr94Sel = v.filter(ms94Id).slice(0, TR94_MAX); } catch (_) {}
  if (!tr94Sel || !tr94Sel.length) tr94Sel = ms94 ? ms94.trend.slice().sort((a, b) => b.s[b.s.length - 1] - a.s[a.s.length - 1]).slice(0, 5).map(t => t.id) : [];
  return tr94Sel;
}
function tr94Toggle(id) {
  const s = tr94Ids().slice(), i = s.indexOf(id);
  if (i >= 0) s.splice(i, 1);
  else { if (s.length >= TR94_MAX) { showToast('Up to 6 decks at a time.'); return; } s.push(id); }
  tr94Sel = s;
  try { safeLocalSet(TR94_KEY, JSON.stringify(s)); } catch (_) {}
  ms94Render();
}
/** Average share of the last k spans against the k before them. */
function tr94Move(t, k) {
  const n = t.s.length, a = t.s.slice(Math.max(0, n - 2 * k), n - k), b = t.s.slice(n - k);
  const avg = x => x.length ? x.reduce((p, v) => p + v, 0) / x.length : 0;
  return { was: avg(a) / 1000, now: avg(b) / 1000 };
}
function tr94Chart(D, ids) {
  const W = 640, H = 280, L = 40, R = 12, T = 14, B = 30;
  const lines = ids.map(id => D.trend.find(t => t.id === id)).filter(Boolean);
  const top = Math.max(50, ...lines.map(t => Math.max(...t.s)));
  const yMax = Math.ceil(top / 50) * 50;                 // tenths of a percent: 50 is 5%
  const n = D.weeks.length, x = i => L + (n === 1 ? 0 : i * (W - L - R) / (n - 1)), y = v => T + (H - T - B) * (1 - v / yMax);
  let g = '';
  for (let v = 0; v <= yMax; v += yMax / 4) g += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="tr94-gl"/><text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" class="tr94-ax">${Math.round(v / 10)}%</text>`;
  const every = n > 8 ? 2 : 1;
  // 3.8.5 (the last date read "Nov 3"): the rightmost date ends at the chart edge instead of centring past it.
  D.weeks.forEach((w, i) => { if ((n - 1 - i) % every === 0) g += `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${n > 1 && i === n - 1 ? 'end' : 'middle'}" class="tr94-ax">${esc(ms94Date(w.from))}</text>`; });
  for (const s of D.sets) {
    const i = D.weeks.findIndex(w => s.day >= w.from && s.day <= w.to);
    if (i < 0) continue;
    g += `<line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${T}" y2="${H - B}" class="tr94-set"/><text x="${(x(i) + 4).toFixed(1)}" y="${T + 10}" class="tr94-ax tr94-sn">${esc(s.name)}</text>`;
  }
  lines.forEach(t => {
    const c = TR94_COL[ids.indexOf(t.id) % TR94_COL.length];
    g += `<polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${t.s.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}"/>`;
    g += t.s.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${i === n - 1 ? 4 : 2.5}" fill="${c}"/>`).join('');
  });
  return `<svg class="tr94-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of lists by week" data-no-tr>${g}</svg>`;
}
function tr94Html() {
  ms94Load();
  if (!ms94) return ms94Wait(ms94Tried);
  const D = ms94, ids = tr94Ids().filter(id => D.trend.some(t => t.id === id));
  const k = Math.min(3, Math.floor(D.weeks.length / 2));
  const moves = D.trend.map(t => Object.assign({ t }, tr94Move(t, k))).filter(m => m.now >= 0.005 || m.was >= 0.005);
  const up = moves.filter(m => m.now > m.was).sort((a, b) => (b.now - b.was) - (a.now - a.was)).slice(0, 5);
  const down = moves.filter(m => m.now < m.was).sort((a, b) => (a.now - a.was) - (b.now - b.was)).slice(0, 5);
  const legend = ids.map((id, i) => { const t = D.trend.find(x => x.id === id); return `<button type="button" class="tr94-lg" style="--c:${TR94_COL[i % TR94_COL.length]}" onclick="tr94Toggle('${id}')" aria-label="Remove ${esc(t.name)} from the chart"><i></i><span data-no-tr>${esc(t.name)}</span><b>${ms94Pc1(t.s[t.s.length - 1] / 1000)}</b></button>`; }).join('');
  const row = m => `<div class="td90-row"><button type="button" class="td91-open" onclick="tr94Toggle('${m.t.id}')" aria-pressed="${ids.includes(m.t.id)}"><span class="td90-tx"><span class="td90-nm" data-no-tr>${esc(m.t.name)}</span><span class="td90-sub"><span>${m.now > m.was ? 'Up from' : 'Down from'}</span> ${ms94Pc1(m.was)} <span>to</span> ${ms94Pc1(m.now)}</span></span>
    <span class="td90-sc mv92-mv ${m.now > m.was ? 'up' : 'down'}"><svg class="ic" aria-hidden="true"><use href="#i-trend"/></svg><b>${(Math.abs(m.now - m.was) * 100).toFixed(1)}</b></span></button></div>`;
  const others = D.trend.filter(t => !ids.includes(t.id)).sort((a, b) => b.s[b.s.length - 1] - a.s[a.s.length - 1]);
  return `<p class="ms94-lead">Each deck's share of all tournament lists, week by week.</p>
    <div class="tr94-box">${tr94Chart(D, ids)}</div>
    <div class="tr94-lgs">${legend || '<span class="ms94-note">Pick a deck below to draw its line.</span>'}</div>
    <details class="mv92-more tr94-add"><summary><span>Add a Deck</span> <b>${others.length}</b></summary><div class="wo83-cards">${others.map(t => `<button type="button" class="wo83-c tr94-pk" onclick="tr94Toggle('${t.id}')"><span data-no-tr>${esc(t.name)}</span><b>${ms94Pc1(t.s[t.s.length - 1] / 1000)}</b></button>`).join('')}</div></details>
    <h3 class="mv92-h">Rising</h3><p class="mu60-f mv92-sub"><span>The last ${k} weeks next to the ${k} before.</span></p>
    ${up.length ? `<div class="td90-list td90-open">${up.map(row).join('')}</div>` : '<p class="ms94-note">No deck rose much.</p>'}
    <h3 class="mv92-h">Falling</h3>
    ${down.length ? `<div class="td90-list td90-open">${down.map(row).join('')}</div>` : '<p class="ms94-note">No deck fell much.</p>'}
    <p class="ms94-note"><span>Tap a deck to add or remove its line, up to 6.</span> <span>Numbers are percentage points.</span></p>
    ${ms94Foot()}`;
}

// ─── Copy Counts for any meta deck ───
const CC94_ROWS = 8;
let cc94Deck = null;
function cc94Html() {
  if (typeof mv92Load === 'function') mv92Load();
  const MC = typeof mv92MC !== 'undefined' ? mv92MC : null;
  if (!MC) return ms94Wait(typeof mv92Tried !== 'undefined' && mv92Tried, 'Card data');
  const decks = MC.decks.filter(d => d.copyEvents && Array.isArray(d.cards) && d.cards.some(c => Array.isArray(c[8]))).sort((a, b) => (b.lists || 0) - (a.lists || 0));
  if (!decks.length) return `<p class="ms94-note">Win rates by copy count show once RdyDeck has read enough events.</p>`;
  const D = decks.find(d => d.id === cc94Deck) || decks[0];
  const min = +MC.copyMin || 20;
  const rows = D.cards.filter(c => Array.isArray(c[8])).map(c => {
    const known = c[8].filter(x => x[2] >= min);
    const best = known.length >= 2 ? known.reduce((p, x) => (x[1] / x[2] > p[1] / p[2] ? x : p)) : null;
    const rates = known.map(x => x[1] / x[2]);
    return { name: c[0], usual: c[4], share: c[6], at: c[8], best, spread: rates.length >= 2 ? Math.max(...rates) - Math.min(...rates) : 0 };
  }).filter(r => r.best).sort((a, b) => b.spread - a.spread || b.share - a.share);
  const card = r => `<div class="cc92-c"><div class="cc92-h"><span data-no-tr>${esc(r.name)}</span><span class="cc92-you"><span>Most Wins at</span> <b>${r.best[0]}</b></span></div>
    <div class="cc92-at">${r.at.map(([k, w, m]) => `<span class="cc92-k${k === r.best[0] ? ' on' : ''}${m < min ? ' thin' : ''}"><span class="cc92-n">${k}</span><b>${m < min ? 'N/A' : Math.round(w / m * 100) + '%'}</b><small>${m.toLocaleString('en-US')}</small></span>`).join('')}</div>
    <p class="cc94-u"><span>Usual count</span> <b>${r.usual}</b></p></div>`;
  return `<p class="ms94-lead">Does running more or fewer copies of a card win more? Pick a deck to see.</p>
    <div class="mb"><label for="cc94-pick">Deck</label><select id="cc94-pick" class="x-select" data-no-tr onchange="cc94Deck=this.value;ms94Render()">${decks.map(d => `<option value="${esc(d.id)}"${d === D ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>
    <p class="mv92-arch"><span>Lists</span> <b>${(D.lists || 0).toLocaleString('en-US')}</b></p>
    ${rows.length ? `<p class="mv92-lab cc92-key"><span>Copies</span><span>Win rate</span><span>Matches</span></p>${rows.slice(0, CC94_ROWS).map(card).join('')}
      ${rows.length > CC94_ROWS ? `<details class="mv92-more"><summary><span>Show All</span> <b>${rows.length}</b></summary>${rows.slice(CC94_ROWS).map(card).join('')}</details>` : ''}`
      : '<p class="ms94-note">No card in this deck changes count often enough to compare yet.</p>'}
    <p class="ms94-note"><span>The win rate of this deck's lists at each count of a card, against other decks.</span> <span>0 is lists without the card. N/A means fewer than ${min} matches.</span> <span>Ties count as not won.</span> <span>Stronger players can favor one count, so read a gap as a lead, not proof.</span></p>
    <p class="ms94-note ms94-src">From online tournaments, updated weekly.</p>`;
}

// ─── Bracket Predictor ───
const BR94_RUNS = 10000, BR94_K = 20;
const BR94_ORDER = { 8: [1, 8, 4, 5, 2, 7, 3, 6], 16: [1, 16, 8, 9, 4, 13, 5, 12, 2, 15, 7, 10, 3, 14, 6, 11] };
const BR94_KEY = 'rd_br94';
let br94 = null, br94Out = null;
function br94Pool() {
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  const ids = ms94 ? ms94.ids.slice() : [];
  if (data) data.decks.filter(d => d.id !== 'other' && !ids.includes(d.id)).sort((a, b) => b.share - a.share).forEach(d => ids.push(d.id));
  return ids;
}
const br94Name = id => (ms94 && ms94.names[id]) || ((typeof mu60Data !== 'undefined' && mu60Data && (mu60Data.decks.find(d => d.id === id) || {}).name) || id);
function br94State() {
  if (br94) return br94;
  try { const v = JSON.parse(safeLocalGet(BR94_KEY) || 'null'); if (v && (v.n === 8 || v.n === 16) && Array.isArray(v.seeds)) br94 = { n: v.n, seeds: v.seeds.slice(0, v.n).map(s => ms94Id(s) ? s : null) }; } catch (_) {}
  if (!br94) br94 = { n: 8, seeds: [] };
  while (br94.seeds.length < br94.n) br94.seeds.push(null);
  return br94;
}
function br94Save() { try { safeLocalSet(BR94_KEY, JSON.stringify(br94)); } catch (_) {} }
function br94Size(n) { const S = br94State(); S.n = n === 16 ? 16 : 8; S.seeds = S.seeds.slice(0, S.n); while (S.seeds.length < S.n) S.seeds.push(null); br94Out = null; br94Save(); ms94Render(); }
function br94Seed(i, v) { const S = br94State(); S.seeds[i] = ms94Id(v) ? v : null; br94Out = null; br94Save(); ms94Render(); }
/** The most played decks in seed order. */
function br94Top() { const S = br94State(), p = br94Pool(); S.seeds = p.slice(0, S.n); br94Out = null; br94Save(); ms94Render(); }
/** A field drawn at random, each deck as likely as its share of top 8 finishes. */
function br94Draw() {
  const S = br94State(), data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  const pool = br94Pool().map(id => {
    const d = data && data.decks.find(x => x.id === id);
    let t8 = 0;
    if (d) for (const v of Object.values(d.place || {})) t8 += v[3] || 0;
    return { id, w: t8 || (d ? d.share : 0.1) };
  }).filter(x => x.w > 0);
  const tot = pool.reduce((a, x) => a + x.w, 0);
  S.seeds = Array.from({ length: S.n }, () => { let r = Math.random() * tot; for (const x of pool) { r -= x.w; if (r <= 0) return x.id; } return pool[0].id; });
  br94Out = null; br94Save(); ms94Render();
}
/** The chance deck a beats deck b in one match, and how many games it rests on. */
function br94P(a, b) {
  if (a === b) return { p: 0.5, n: 0 };
  let rec = ms94 && ms94.pairs[a] && ms94.pairs[a][b];
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  if (!rec && data) { const d = data.decks.find(x => x.id === a); rec = d && d.vs[b]; if (!rec) { const e = data.decks.find(x => x.id === b); const r2 = e && e.vs[a]; if (r2) rec = Object.fromEntries(Object.entries(r2).map(([k, r]) => [k, [r[1], r[0], r[2]]])); } }
  if (rec) { const r = ms94Sum(rec); if (r[0] + r[1] >= 1) return { p: (r[0] + BR94_K / 2) / (r[0] + r[1] + BR94_K), n: r[0] + r[1] + r[2] }; }
  // No games between them: each deck's win rate against everyone, set against each other.
  const wr = id => { const d = data && data.decks.find(x => x.id === id); const r = d ? ms94Sum(d.rec) : [0, 0, 0]; return (r[0] + BR94_K / 2) / (r[0] + r[1] + BR94_K); };
  const pa = wr(a), pb = wr(b);
  return { p: pa * (1 - pb) / (pa * (1 - pb) + pb * (1 - pa)), n: 0 };
}
function br94Run() {
  const S = br94State();
  if (S.seeds.some(s => !s)) { showToast('Pick a deck for every seed first.'); return; }
  const order = BR94_ORDER[S.n].map(k => k - 1), P = {};
  const p = (i, j) => { const k = i + '|' + j; if (!(k in P)) P[k] = br94P(S.seeds[i], S.seeds[j]).p; return P[k]; };
  const top4 = new Array(S.n).fill(0), fin = new Array(S.n).fill(0), win = new Array(S.n).fill(0);
  for (let r = 0; r < BR94_RUNS; r++) {
    let left = order.slice();
    while (left.length > 1) {
      if (left.length === 4) left.forEach(i => top4[i]++);
      if (left.length === 2) left.forEach(i => fin[i]++);
      const next = [];
      for (let m = 0; m < left.length; m += 2) next.push(Math.random() < p(left[m], left[m + 1]) ? left[m] : left[m + 1]);
      left = next;
    }
    win[left[0]]++;
  }
  br94Out = S.seeds.map((id, i) => ({ seed: i + 1, id, top4: top4[i] / BR94_RUNS, fin: fin[i] / BR94_RUNS, win: win[i] / BR94_RUNS }));
  ms94Render();
  const t = document.getElementById('br94-out');
  if (t) setTimeout(() => { try { t.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }, 30);
}
function br94Html() {
  ms94Load();
  if (typeof mu60Load === 'function') mu60Load();
  if (!ms94) return ms94Wait(ms94Tried);
  const S = br94State(), pool = br94Pool(), order = BR94_ORDER[S.n];
  const sel = i => `<select class="x-select br94-sel" data-no-tr aria-label="${esc(rdT94('Seed ' + (i + 1)))}" onchange="br94Seed(${i},this.value)"><option value="">${esc(rdT94('Pick a Deck'))}</option>${pool.map(id => `<option value="${id}"${S.seeds[i] === id ? ' selected' : ''}>${esc(br94Name(id))}</option>`).join('')}</select>`;
  let pairs = '';
  for (let m = 0; m < order.length; m += 2) {
    const i = order[m] - 1, j = order[m + 1] - 1, a = S.seeds[i], b = S.seeds[j];
    const P = a && b ? br94P(a, b) : null;
    const pct = P ? `<span class="br94-p ${mu60Tone(P.p * 100)}">${Math.round(P.p * 100)}%</span>` : '<span class="br94-p"></span>';
    pairs += `<div class="br94-m"><div class="br94-s"><span class="br94-n">${i + 1}</span>${sel(i)}${pct}</div><div class="br94-s"><span class="br94-n">${j + 1}</span>${sel(j)}${P ? `<span class="br94-p ${mu60Tone(100 - P.p * 100)}">${100 - Math.round(P.p * 100)}%</span>` : '<span class="br94-p"></span>'}</div>${a && a === b ? '<p class="br94-few">Same deck on both sides, so this is an even match.</p>' : P && P.n < MS94_FEW ? '<p class="br94-few">Few games between these two, so this leans toward even.</p>' : ''}</div>`;
  }
  let out = '';
  if (br94Out) {
    const rows = br94Out.slice().sort((a, b) => b.win - a.win || b.fin - a.fin);
    out = `<div id="br94-out"><h3 class="mv92-h">Chances Out of ${BR94_RUNS.toLocaleString('en-US')} Runs</h3>
      <div class="mu60-t br94-t" role="table" aria-label="Bracket results"><div class="mu60-r br94-r mu60-h" role="row"><span role="columnheader">Deck</span><span role="columnheader">Top 4</span><span role="columnheader">Final</span><span role="columnheader">Win</span></div>
      ${rows.map(r => `<div class="mu60-r br94-r" role="row"><span role="cell"><span class="br94-n">${r.seed}</span> <span data-no-tr>${esc(br94Name(r.id))}</span></span><span role="cell">${S.n === 8 ? Math.round(r.top4 * 100) + '%' : Math.round(r.top4 * 100) + '%'}</span><span role="cell">${Math.round(r.fin * 100)}%</span><span role="cell"><b>${ms94Pc1(r.win)}</b></span></div>`).join('')}</div></div>`;
  }
  return `<p class="ms94-lead">Fill a top cut, then play it out ${BR94_RUNS.toLocaleString('en-US')} times.</p>
    <div class="st38-seg br94-size" role="group" aria-label="Top Cut"><button type="button" aria-pressed="${S.n === 8}" onclick="br94Size(8)">Top 8</button><button type="button" aria-pressed="${S.n === 16}" onclick="br94Size(16)">Top 16</button></div>
    <div class="hp-actions br94-fill"><button type="button" class="btn btn-sm" onclick="br94Top()">${ic94('chart')}Most Played</button><button type="button" class="btn btn-sm" onclick="br94Draw()">${ic94('bolt')}Random Top Cut</button></div>
    <div class="br94-ms">${pairs}</div>
    <div class="hp-actions"><button type="button" class="btn btn-primary" onclick="br94Run()"${S.seeds.some(s => !s) ? ' disabled' : ''}>${ic94('play')}Play It Out</button></div>
    ${out}
    <p class="ms94-note"><span>Each match goes to a deck as often as it beat that deck in tournaments.</span> <span>Player skill and luck are not counted, and few games between two decks lean toward even.</span> <span>Random Top Cut draws decks by how often they made top 8.</span></p>
    ${ms94Foot()}`;
}
const ic94 = n => typeof ic23 === 'function' ? ic23(n) : '';
const rdT94 = s => { try { return rdI18n.t(s); } catch (_) { return s; } };

// ─── #stats links: #stats, #stats=grid, #stats=top8, #stats=trend, #stats=copies, #stats=bracket ───
(function () {
  const hash = () => {
    const m = /^#stats(?:=(grid|top8|trend|copies|bracket))?$/.exec(location.hash || '');
    if (!m) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
    openMetaStats(m[1]);
  };
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hash, 300));
  else setTimeout(hash, 300);
})();

// Redraw when matchups.json or meta-cards.json arrives while the screen is open.
(function () {
  if (typeof mu60Rerender !== 'function') return;
  const _mr = mu60Rerender;
  mu60Rerender = function () { const r = _mr.apply(this, arguments); try { ms94Redraw(); } catch (_) {} return r; };
})();

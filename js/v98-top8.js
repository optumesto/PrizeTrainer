// ═══════════ 3.8.0: Top 8 Rate (Meta Stats tab) ═══════════
// Mason, 11 Dec 2026, on the TCG Tools features check: build the Top 8 rate beside the play rate, held
// for the 3.8.0 release. For each meta deck: how much it is played and how often a list of it makes Top 8.
// Read from matchups.json (the same file Against the Meta and Top Decks read): each deck's finishes per
// source are [lists, sum of finish, sum of finish squared, top 8, top 16, top 10%] (refresh-matchups.mjs,
// placements()), for the whole window and since the newest set (cur).
// Online events only (64 or more players), so Top 8 means the same cut in every event; local in-person
// events can be as small as 16 players, where Top 8 is half the room. Decks with fewer than T898_MIN lists
// are left out, since a handful of lists swings the rate. Display only: no grade, score or weight reads it.
// No ads on this tab.
const T898_MIN = 100;       // lists a deck needs in the window to show
const T898_SRC = 'online';
const T898_KEY = 'rd_t898';
let t898 = (() => { try { const v = JSON.parse(safeLocalGet(T898_KEY) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } })();
if (t898.win !== 'all') t898.win = 'cur';
if (t898.sort !== 'play') t898.sort = 'rate';
function t898Set(k, v) {
  if (k === 'win') t898.win = v === 'all' ? 'all' : 'cur';
  else if (k === 'sort') t898.sort = v === 'play' ? 'play' : 'rate';
  try { safeLocalSet(T898_KEY, JSON.stringify(t898)); } catch (_) {}
  if (typeof ms94Render === 'function') ms94Render();
}

/** Each deck's lists and Top 8 finishes from one source, for the window picked, and the field's totals. */
function t898Rows(data, win) {
  if (!data || !Array.isArray(data.decks) || !Array.isArray(data.sources)) return null;
  const cur = win === 'cur';
  if (cur && !(data.cur && data.cur.place)) return null;
  const src = cur ? data.cur.place[T898_SRC] : (data.sources.find(s => s.id === T898_SRC) || {}).place;
  if (!Array.isArray(src) || !(src[0] > 0)) return null;
  const field = { lists: src[0], top8: src[3] || 0 };
  const rows = [];
  for (const d of data.decks) {
    if (!d || d.id === 'other') continue;
    const p = cur ? d.cur && d.cur.place && d.cur.place[T898_SRC] : d.place && d.place[T898_SRC];
    if (!Array.isArray(p) || !(p[0] > 0)) continue;
    rows.push({ id: d.id, name: d.name, lists: p[0], top8: p[3] || 0, share: p[0] / field.lists, rate: (p[3] || 0) / p[0] });
  }
  return { field, rows };
}

/** How a deck's rate sits against the field's: the same tones as the Matchup Grid. */
function t898Tone(rate, base) {
  if (!(base > 0)) return '';
  const x = rate / base;
  return x >= 1.3 ? 'g2' : x >= 1.1 ? 'g1' : x <= 0.7 ? 'b2' : x <= 0.9 ? 'b1' : '';
}

function t898Html() {
  if (typeof mu60Load === 'function') mu60Load();
  const data = typeof mu60Data !== 'undefined' ? mu60Data : null;
  if (!data) return ms94Wait(typeof mu60Tried !== 'undefined' && mu60Tried, 'Tournament results');
  let win = t898.win;
  let R = t898Rows(data, win);
  if (!R && win === 'cur') { win = 'all'; R = t898Rows(data, win); }
  if (!R) return `<p class="ms94-note">No online Top 8 results to show yet.</p>`;
  const base = R.field.lists ? R.field.top8 / R.field.lists : 0;
  const shown = R.rows.filter(r => r.lists >= T898_MIN)
    .sort((a, b) => t898.sort === 'play' ? b.lists - a.lists : b.rate - a.rate || b.lists - a.lists);
  const few = R.rows.length - shown.length;
  const seg = (k, opts) => `<div class="st38-seg t898-seg" role="group">${opts.map(([v, n]) => `<button type="button" aria-pressed="${(k === 'win' ? win : t898[k]) === v}" onclick="t898Set('${k}','${v}')">${n}</button>`).join('')}</div>`;
  const row = r => `<div class="mu60-r t898-r" role="row"><span role="cell"><button type="button" class="t898-open" onclick="td91Open('${esc(r.id)}')" data-no-tr>${esc(r.name)}</button></span>`
    + `<span role="cell" class="mu60-n">${ms94Pc1(r.share)}</span>`
    + `<span role="cell" class="mu60-n"><b class="t898-p ${t898Tone(r.rate, base)}">${ms94Pc1(r.rate)}</b></span></div>`;
  return `<p class="ms94-lead">How often each deck makes Top 8 when it is played, next to how much it is played.</p>
    <div class="t898-ctl">${seg('win', [['cur', 'Newest Set'], ['all', 'Last Two Sets']])}${seg('sort', [['rate', 'Top 8 Rate'], ['play', 'Most Played']])}</div>
    <div class="t898-base"><span>Field Average:</span> <b>${ms94Pc1(base)}</b> <span class="t898-of">(${R.field.top8.toLocaleString('en-US')} / ${R.field.lists.toLocaleString('en-US')})</span></div>
    ${shown.length ? `<div class="mu60-t t898-t" role="table" aria-label="Top 8 Rate"><div class="mu60-r t898-r mu60-h" role="row"><span role="columnheader">Deck</span><span role="columnheader">Played</span><span role="columnheader">Top 8 Rate</span></div>${shown.map(row).join('')}</div>`
      : '<p class="ms94-note">No deck has enough lists here yet.</p>'}
    <div class="gr94-key t898-key"><span class="g2">Well above average</span><span class="g1">Above average</span><span>About average</span><span class="b1">Below average</span><span class="b2">Well below average</span></div>
    <p class="ms94-note"><span>Played is a deck's share of all lists. Top 8 Rate is how many of its lists finished in the Top 8.</span> <span>A deck above the field average makes Top 8 more often than a typical list.</span> <span>Online events with 64 or more players only, so Top 8 is the same cut in every event.</span> ${few ? `<span>Decks with fewer than ${T898_MIN} lists are left out.</span>` : ''} <span>Tap a deck to see its top list.</span></p>
    <p class="ms94-note ms94-src" data-no-tr>${esc(t898Foot(data, win))}</p>`;
}
/** The source line, put together in the app language like the other tabs' (a date like "16. Sept." reads as a sentence break). */
function t898Foot(data, win) {
  const a = win === 'cur' && data.cur && data.cur.since ? data.cur.since : data.since;
  const z = data.until || data.asOf;
  const t = rdT94('From online tournaments, {a} to {b}. Updated weekly.');
  return t.replace('{a}', ms94Date(a)).replace('{b}', ms94Date(z).replace(/\.$/, ''));
}

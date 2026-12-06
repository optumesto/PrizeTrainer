// ═══════════ 3.7.4: Event Calendar ═══════════
// Built 6 Dec 2026. Mason's ask (3.7.4 gap map): an in-app calendar of what is coming up in the Pokémon TCG:
// set releases and prereleases, tournament legal dates, the next Standard rotation and the 2026 to 2027
// Championship Series events (Regionals, Special Events, Internationals and Worlds).
//   Home tile Event Calendar opens screen 'calendar'. Items are grouped by month with a countdown (Today,
//   Tomorrow, In N days, On Now while an event runs). Items with no official date yet sit under Dates to Come
//   and read Not announced yet; nothing is guessed. Past items fold away under Past Events.
//   All, Sets and Events filter the list (Sets covers releases, prereleases, legal dates and rotation).
// Data: calendar.json at the site root, hand entered, each item with its source page and the day it was
// checked: official Pokémon press releases (press.pokemon.com), championships.pokemon.com events pages and
// play.pokemon.com. No RK9 data. Loaded by fetch, kept on this device for offline use (localStorage), and
// precached by the service worker.
// Event and set names stay English (data-no-tr); labels are translated. No ads on this screen.
// Display only: nothing here changes a grade.

const CA96_KEY = 'rd_cal96';
const CA96_KINDS = ['set', 'legal', 'rotation', 'event'];
const CA96_TAGS = { release: 'Set Release', prerelease: 'Prerelease', legal: 'Tournament Legal', rotation: 'Rotation',
  regional: 'Regional', special: 'Special Event', international: 'International', worlds: 'Worlds' };
const CA96_FILTERS = [['all', 'All'], ['sets', 'Sets'], ['events', 'Events']];
let ca96 = null, ca96Busy = false, ca96Tried = false, ca96F = 'all';

const ca96Day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v + 'T00:00:00Z'));
const ca96Txt = (v, n) => typeof v === 'string' && v.trim() && v.length <= n ? v.trim() : '';
/** Only https pages on Pokémon's own sites are shown as sources. */
function ca96Src(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)pokemon\.com$/.test(x.hostname) ? x.href : ''; } catch (_) { return ''; }
}
function ca96Validate(j) {
  try {
    if (!j || !Array.isArray(j.items)) return null;
    const items = [];
    for (const x of j.items) {
      if (!x || !CA96_KINDS.includes(x.kind)) continue;
      const name = ca96Txt(x.name, 80), source = ca96Src(x.source);
      if (!name || !source) continue;
      const start = ca96Day(x.start) ? x.start : null;
      if (x.start != null && !start) continue;
      const end = start && ca96Day(x.end) && x.end >= start ? x.end : start;
      const tag = CA96_TAGS[x.tag] ? x.tag : x.kind === 'set' ? 'release' : x.kind === 'event' ? 'regional' : x.kind;
      items.push({ kind: x.kind, tag, name, start, end, place: ca96Txt(x.place, 80), source, checked: ca96Day(x.checked) ? x.checked : '' });
    }
    return items.length ? { asOf: ca96Day(j.asOf) ? j.asOf : '', items } : null;
  } catch (_) { return null; }
}
function ca96Load() {
  if (!ca96) { try { ca96 = ca96Validate(JSON.parse(safeLocalGet(CA96_KEY) || 'null')); } catch (_) {} }
  if (ca96Busy || ca96Tried) return;
  ca96Busy = true;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 8000) : 0;
  fetch(rdFile('calendar.json'), { cache: 'no-cache', signal: ctl ? ctl.signal : undefined })
    .then(r => r.ok ? r.json() : null)
    .then(j => { const d = ca96Validate(j); if (d) { ca96 = d; try { safeLocalSet(CA96_KEY, JSON.stringify(j)); } catch (_) {} } })
    .catch(() => {})
    .finally(() => { clearTimeout(t); ca96Busy = false; ca96Tried = true; ca96Redraw(); });
}
function ca96Redraw() {
  const s = document.getElementById('screen-calendar');
  if (s && s.classList.contains('active')) ca96Render();
}

function openEventCalendar() {
  ca96Load();
  showScreen('calendar');
  ca96Render();
}
function ca96SetF(f) {
  if (!CA96_FILTERS.some(x => x[0] === f)) return;
  ca96F = f;
  ca96Render();
}

// ─── Dates ───
/** Days since 1970 for a YYYY-MM-DD date, or for today on this device. */
const ca96N = ymd => Math.round(Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10)) / 864e5);
const ca96Today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const ca96Lang = () => typeof ms94Lang === 'function' ? ms94Lang() : 'en-US';
const ca96Fmt = (ymd, o) => { try { return new Date(ymd + 'T12:00:00Z').toLocaleDateString(ca96Lang(), Object.assign({ timeZone: 'UTC' }, o)); } catch (_) { return ymd; } };
/** past, now, tba or the number of days until it starts. */
function ca96When(x, today) {
  if (!x.start) return 'tba';
  if (ca96N(x.end) < today) return 'past';
  const d = ca96N(x.start) - today;
  return d <= 0 ? 'now' : d;
}
function ca96Pill(w, x) {
  if (w === 'tba') return `<span class="ca96-pill ca96-tba">Not announced yet</span>`;
  if (w === 'past') return '';
  if (w === 'now') return `<span class="ca96-pill ca96-now">${x.end !== x.start ? 'On Now' : 'Today'}</span>`;
  return `<span class="ca96-pill${w <= 7 ? ' ca96-soon' : ''}">${w === 1 ? 'Tomorrow' : `In ${w} days`}</span>`;
}
function ca96Row(x, today) {
  const w = ca96When(x, today);
  const len = x.start ? ca96N(x.end) - ca96N(x.start) + 1 : 0;
  const box = x.start
    ? `<div class="ca96-d" aria-hidden="true"><b>${+x.start.slice(8, 10)}</b><span data-no-tr>${esc(ca96Fmt(x.start, { weekday: 'short' }))}</span></div>`
    : `<div class="ca96-d ca96-dq" aria-hidden="true"><svg class="ic"><use href="#i-calendar"/></svg></div>`;
  const name = x.kind === 'rotation'
    ? `<span class="ca96-nm">${/^\d{4} /.test(x.name) ? `<span data-no-tr>${esc(x.name.slice(0, 4))}</span> ` : ''}<span>Standard Rotation</span></span>`
    : `<span class="ca96-nm" data-no-tr>${esc(x.name)}</span>`;
  const sub = [`<span class="ca96-k">${CA96_TAGS[x.tag]}</span>`];
  if (x.start) sub.push(`<span data-no-tr>${esc(ca96Fmt(x.start, { month: 'short', day: 'numeric' }))}</span>`);
  if (len > 1) sub.push(`<span>${len} days</span>`);
  if (x.place) sub.push(`<span data-no-tr>${esc(x.place)}</span>`);
  return `<li class="ca96-row ca96-${x.kind}${w === 'past' ? ' ca96-old' : ''}">${box}<div class="ca96-tx">${name}<span class="ca96-sub">${sub.join('<span class="ca96-dot" aria-hidden="true"> · </span>')}</span></div>
  <div class="ca96-end">${ca96Pill(w, x)}<a class="ca96-src" href="${esc(x.source)}" target="_blank" rel="noopener noreferrer">Source</a></div></li>`;
}
function ca96Html() {
  ca96Load();
  if (!ca96) return `<p class="ms94-note">${ca96Tried ? 'The calendar did not load. Check your connection.' : 'Loading…'}</p>`;
  const today = ca96Today();
  const pick = x => ca96F === 'all' || (ca96F === 'events' ? x.kind === 'event' : x.kind !== 'event');
  const cur = [], tba = [], past = [];
  for (const x of ca96.items.filter(pick)) { const w = ca96When(x, today); (w === 'tba' ? tba : w === 'past' ? past : cur).push(x); }
  const byDay = (a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end) || a.name.localeCompare(b.name);
  cur.sort(byDay); past.sort((a, b) => byDay(b, a));
  const months = [];
  for (const x of cur) {
    const k = x.start.slice(0, 7);
    if (!months.length || months[months.length - 1][0] !== k) months.push([k, []]);
    months[months.length - 1][1].push(x);
  }
  const list = rows => `<ul class="ca96-list">${rows.map(x => ca96Row(x, today)).join('')}</ul>`;
  let h = months.map(([k, rows]) => `<section class="ca96-m"><h3 class="ca96-mh" data-no-tr>${esc(ca96Fmt(k + '-15', { month: 'long', year: 'numeric' }))}</h3>${list(rows)}</section>`).join('');
  if (tba.length) h += `<section class="ca96-m"><h3 class="ca96-mh">Dates to Come</h3>${list(tba)}</section>`;
  if (!cur.length && !tba.length) h += `<p class="ms94-note">Nothing coming up here yet.</p>`;
  if (past.length) h += `<details class="ca96-past"><summary><span>Past Events</span> <span class="ca96-n">${past.length}</span></summary>${list(past)}</details>`;
  const asOf = ca96.asOf ? ` <span>Checked</span> <span data-no-tr>${esc(ca96Fmt(ca96.asOf, { month: 'short', day: 'numeric', year: 'numeric' }))}</span>` : '';
  h += `<p class="ms94-note"><span>Dates are copied from official Pokémon pages. Each one links its source.</span>${asOf}</p>`;
  return h;
}
function ca96Render() {
  const el = document.getElementById('calendar-body');
  if (!el) return;
  const tabs = `<div class="td90-tabs ca96-tabs" role="group" aria-label="Show">${CA96_FILTERS.map(([k, n]) => `<button type="button" aria-pressed="${k === ca96F}" onclick="ca96SetF('${k}')">${n}</button>`).join('')}</div>`;
  let body = '';
  try { body = ca96Html(); } catch (e) { console.warn('[calendar]', e); body = `<p class="ms94-note">Something went wrong drawing the calendar.</p>`; }
  el.innerHTML = `<div class="ms94-wrap ca96">${tabs}${body}</div>`;
}

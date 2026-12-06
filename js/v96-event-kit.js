// ═══════════ 3.7.4: Event Day Kit ═══════════
// Mason, 6 Dec 2026, picked "Event Day Kit instead" from the gap map. Everything a player needs on the day
// of an event, from one saved deck and an event date:
//   1. Deck List: a deck registration sheet laid out like the Play! Pokémon one (Pokémon with set, number and
//      regulation mark, then Trainer and Energy, with totals), made on this device. Print it, save it as a PDF
//      from the print screen, or save it as a picture. Player name, Player ID, date of birth and age division
//      stay blank, to be written by hand, so nothing about the player is asked for, stored or sent.
//      Card names stay English, as on the official sheet.
//   2. Legality on the event date: the Rotation check (js/v29-rotation.js) for today, moved to the chosen date.
//      A card whose mark rotates before that date is flagged (marked as expected while Pokémon has not
//      announced the date), and a card from the newest set is flagged when the date is before that set is
//      legal: the second Friday after its US release (Play! Pokémon TCG Tournament Handbook, section
//      4.1.2, May 21, 2026). The deck rules (60 cards, 4 copies, 1 ACE SPEC) come from js/v34-rules-check.js. A card the card data cannot confirm is listed to check by hand.
//   Banned cards: Pokémon's banned card list (EK96_BANNED, none in Standard on 6 Dec 2026), linked on screen.
//   3. What to Bring: a checklist, ticked on this device. What the handbook asks players to bring cites it.
// Display only: no grade changes. No ads on this screen. Saved on the device: the event date and the ticks
// (rd_ek96), nothing else. rdydeck.com/#kit opens it.

const EK96_KEY = 'rd_ek96';
// 3.7.4 merge: the May 21, 2026 revision moved these rules to the TCG Tournament Handbook (read 6 Dec 2026).
const EK96_HANDBOOK = 'https://www.pokemon.com/static-assets/content-assets/cms2/pdf/play-pokemon/rules/play-pokemon-tcg-tournament-handbook-en.pdf';
const EK96_BANLIST = 'https://www.pokemon.com/us/play-pokemon/about/pokemon-tcg-banned-card-list';
// Pokémon's banned card list, read 6 Dec 2026: "No cards are currently banned in the Standard format."
// Card names (English) go here if that changes; a card here is Not Legal on any date.
const EK96_BANNED = [];
const ek96 = { deck: '', date: '', ticks: [] };

const EK96_BRING = [
  ['Your Deck, Sleeved', 'All 60 cards, matching your deck list.'],
  ['Printed Deck List', 'Events collect a deck list before the first round.'],
  ['Player ID', 'Your Play! Pokémon Player ID, needed to enter.'],
  ['Spare Sleeves', 'The same kind as your deck. Sleeves must be one solid color or an official Pokémon design.'],
  ['Deck Box', 'Keeps your deck safe between rounds.'],
  ['Damage Counters', 'You bring your own.'],
  ['Special Condition Markers', 'For Poisoned and Burned.'],
  ['Coin or Clear Dice', 'Only coins and dice are allowed. A coin from an official Pokémon product counts as fair, and dice must be clear.'],
  ['Playmat', 'Optional, but it keeps the board tidy.'],
  ['Pen', 'For your deck list and match slips.'],
  ['Water and a Snack', 'Events can run all day.'],
  ['Phone Charger', 'For pairings and your notes.'],
  ['Entry Fee', 'If your store charges one.'],
];

function ek96Today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const ek96Iso = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T12:00:00Z'));
/** A day as a Date at noon UTC, so adding days never crosses a clock change. */
const ek96D = s => new Date(s + 'T12:00:00Z');
const ek96S = d => d.toISOString().slice(0, 10);

function ek96Load() {
  try {
    const j = JSON.parse(safeLocalGet(EK96_KEY) || 'null');
    if (j && ek96Iso(j.d)) ek96.date = j.d;
    if (j && Array.isArray(j.c)) ek96.ticks = j.c.filter(n => Number.isInteger(n) && n >= 0 && n < EK96_BRING.length);
  } catch (_) {}
  if (!ek96Iso(ek96.date) || ek96.date < ek96Today()) ek96.date = ek96Today();
}
function ek96Save() { safeLocalSet(EK96_KEY, JSON.stringify({ d: ek96.date, c: ek96.ticks })); }

/** A day written the way the player's language writes it, e.g. Dec 20, 2026. */
function ek96Fmt(s) {
  try {
    const l = typeof rdI18n === 'object' ? rdI18n.lang : 'en';
    const tag = l === 'en' ? 'en-US' : (typeof I18N_HTML_LANG === 'object' && I18N_HTML_LANG[l]) || l;
    return ek96D(s).toLocaleDateString(tag, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  } catch (_) { return s; }
}
function ek96Month(s) {
  try {
    const l = typeof rdI18n === 'object' ? rdI18n.lang : 'en';
    const tag = l === 'en' ? 'en-US' : (typeof I18N_HTML_LANG === 'object' && I18N_HTML_LANG[l]) || l;
    return ek96D(s).toLocaleDateString(tag, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  } catch (_) { return s.slice(0, 7); }
}
const ek96Day = s => `<span class="ek96-dt" data-no-tr>${esc(ek96Fmt(s))}</span>`;

const EK96_MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** "10 April 2026" is an exact day; "April 2027" is only a month, so the first of it, marked rough. */
function ek96Parse(s) {
  const t = String(s || '').trim().toLowerCase();
  let m = /^(\d{1,2}) ([a-z]+) (\d{4})$/.exec(t);
  if (m && EK96_MON.includes(m[2])) return { d: m[3] + '-' + String(EK96_MON.indexOf(m[2]) + 1).padStart(2, '0') + '-' + m[1].padStart(2, '0'), exact: true };
  m = /^([a-z]+) (\d{4})$/.exec(t);
  if (m && EK96_MON.includes(m[1])) return { d: m[2] + '-' + String(EK96_MON.indexOf(m[1]) + 1).padStart(2, '0') + '-01', exact: false };
  return null;
}
/** The day the next rotation reaches events, or null when the data has no date. */
function ek96Rotation() {
  const N = ROT29 && ROT29.next;
  if (!N) return null;
  const p = ek96Parse(N.events) || ek96Parse(N.when);
  return p ? { d: p.d, exact: p.exact && !!N.announced, ann: !!N.announced, marks: N.marks || [] } : null;
}
/** The newest set and the day it is legal at events: the second Friday after its US release (TCG Tournament Handbook 4.1.2). */
function ek96NewSet() {
  const P = typeof PRE47 === 'object' && PRE47 ? PRE47 : null;
  if (!P || !P.code || !ek96Iso(P.release)) return null;
  const d = ek96D(P.release);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 5);
  d.setUTCDate(d.getUTCDate() + 7);
  return { code: String(P.code).toUpperCase(), name: P.set || P.code, release: P.release, legal: ek96S(d) };
}

/** Each card name in the deck with its legality on the event date. */
function ek96Rows(deck) {
  const rows = typeof r29Rows === 'function' ? r29Rows(deck) : [];
  const rot = ek96Rotation(), ns = ek96NewSet(), day = ek96.date;
  const sets = new Map();
  (deck.cards || []).forEach(c => {
    const k = r29Key(c.name);
    if (!sets.has(k)) sets.set(k, new Set());
    if (c.set) sets.get(k).add(String(c.set).toUpperCase());
  });
  rows.forEach(r => {
    r.ek = 'ok';
    if (r.st === 'energy') return;
    if (EK96_BANNED.some(b => r29Key(b) === r.key)) { r.ek = 'banned'; return; }
    if (r.st === 'out' || r.st === 'nomark') { r.ek = 'out'; return; }
    const ss = sets.get(r.key) || new Set();
    // Every printing of it in the list is from a set not legal yet on that day.
    if (ns && day < ns.legal && ss.size && [...ss].every(s => s === ns.code)) { r.ek = 'notyet'; return; }
    if (r.st === 'risk' && rot && day >= rot.d) { r.ek = rot.exact ? 'rot' : 'mayrot'; return; }
    if (r.st === 'unconf' || r.st === 'unread') r.ek = 'check';
  });
  return rows;
}

function openEventKit(id) {
  ek96Load();
  const ds = (typeof state !== 'undefined' && state.decks) || [];
  const want = id != null ? String(id) : ek96.deck || (state.activeDeckId != null ? String(state.activeDeckId) : '');
  ek96.deck = ds.some(d => String(d.id) === want) ? want : ds.length ? String(ds[0].id) : '';
  showScreen('kit');
  ek96Render();
}
function ek96SetDeck(v) { ek96.deck = String(v); ek96Render(); }
function ek96SetDate(v) {
  if (!ek96Iso(v)) return;
  ek96.date = v < ek96Today() ? ek96Today() : v;
  ek96Save(); ek96Render();
}
function ek96Tick(i, on) {
  const s = new Set(ek96.ticks);
  if (on) s.add(i); else s.delete(i);
  ek96.ticks = [...s].sort((a, b) => a - b);
  ek96Save();
  const n = document.getElementById('ek96-n');
  if (n) n.textContent = ek96.ticks.length + ' / ' + EK96_BRING.length;
}
function ek96Clear() { ek96.ticks = []; ek96Save(); ek96Render(); }
function ek96Redraw() {
  const s = document.getElementById('screen-kit');
  if (s && s.classList.contains('active')) ek96Render();
}

function ek96Legal(deck) {
  if (deck.format === 'expanded') return `<div class="g-item warn"><div class="gt">This deck is set to Expanded</div>
    <p>The legality check covers Standard only. Set the deck to Standard to check it here.</p></div>`;
  if (!(deck.cards || []).some(c => c.supertype)) return `<div class="g-item warn"><div class="gt">Reading the cards</div>
    <p>Open the deck once with a connection so its card data loads, then come back.</p></div>`;
  // Reprints are looked up as on the Grade tab, then this screen draws again.
  try {
    const rows0 = r29Rows(deck), busy = _r29Busy.has(deck.id);
    if (r29NeedsCheck(deck, rows0).length && !busy && !_r29Tried.has(deck.id)) setTimeout(() => { r29CheckReprints(deck).then(ek96Redraw, ek96Redraw); }, 0);
  } catch (_) {}
  const rows = ek96Rows(deck);
  const rules = typeof rules34Breaches === 'function' ? rules34Breaches(deck) : [];
  const of = k => rows.filter(r => r.ek === k);
  const sum = rs => rs.reduce((a, r) => a + r.qty, 0);
  const bad = of('banned').concat(of('out'), of('notyet'), of('rot')), warn = of('mayrot').concat(of('check'));
  const ns = ek96NewSet(), rot = ek96Rotation();
  let h = '';
  if (bad.length || rules.length) h += `<div class="g-item crit"><div class="gt">Not Legal on This Date</div><p>Fix the cards below before the event.</p></div>`;
  else if (warn.length) h += `<div class="g-item warn"><div class="gt">Check Before You Go</div><p>Nothing here is out for sure, but some cards need a look.</p></div>`;
  else h += `<div class="g-item ok"><div class="gt">Legal on This Date</div><p>Every card the data could read is legal in Standard on your event date.</p></div>`;
  const tile = (cls, v, t) => `<div class="r29-c ${cls}"><b>${v}</b><span>${t}</span></div>`;
  h += `<div class="r29-sum ek96-sum">${tile(bad.length ? 'bad' : '', sum(bad), 'Not Legal')}${tile(warn.length ? 'risk' : '', sum(warn), 'Check')}${tile('ok', sum(of('ok')), 'Legal')}</div>`;
  rules.forEach(t => { h += `<div class="g-item crit"><div class="gt">Deck Rules</div><p>${esc(t)}</p></div>`; });
  const why = r => r.ek === 'banned' ? '<span>Banned in Standard</span>'
    : r.ek === 'out' ? '<span>Not legal in Standard now</span>'
    : r.ek === 'notyet' ? `<span>Legal from</span> ${ek96Day(ns.legal)}`
    : r.ek === 'rot' ? '<span>Rotates before this date</span>'
    : r.ek === 'mayrot' ? '<span>May rotate before this date, not announced yet</span>'
    : r.st === 'unread' ? '<span>Could not be read from the card database</span>'
    : '<span>Mark not confirmed, so check this card by hand</span>';
  const row = r => `<div class="r29-row"><span class="r29-q">${r.qty}</span><div class="r29-n"><span data-no-tr>${esc(r.name)}</span><small>${why(r)}</small></div><span class="r29-m">${r.ek === 'check' ? '?' : esc(r.reprint || r.mark || '?')}</span></div>`;
  if (bad.length) h += `<div class="r29-list"><div class="r29-lh">Not Legal</div>${bad.map(row).join('')}</div>`;
  if (warn.length) h += `<div class="r29-list"><div class="r29-lh">Check</div>${warn.map(row).join('')}</div>`;
  const src = sec => `<span class="ek96-src"><span>Source:</span> <a href="${EK96_HANDBOOK}" target="_blank" rel="noopener" data-no-tr>TCG Tournament Handbook</a> <span data-no-tr>§ ${sec}</span></span>`;
  const kv = (k, v) => `<div class="ek96-kv"><span>${k}</span><b>${v}</b></div>`;
  let facts = '';
  if (ns) facts += kv('Newest Set', `<span data-no-tr>${esc(ns.name)} (${esc(ns.code)})</span>`) + kv('Legal at Events From', ek96Day(ns.legal));
  if (rot) facts += kv('Next Rotation', rot.ann ? ek96Day(rot.d) : `<span>Expected</span> <span class="ek96-dt" data-no-tr>${esc(ek96Month(rot.d))}</span>`);
  if (facts) h += `<div class="ek96-facts">${facts}</div>`;
  const notes = [];
  if (ns) notes.push(`<span>New sets are legal at events from the second Friday after their US release.</span> ${src('4.1.2')}`);
  if (rot && !rot.ann) notes.push('<span>Pokémon has not announced the next rotation yet, so a date after it is checked as if it had happened.</span>');
  if (!EK96_BANNED.length) notes.push(`<span>Pokémon's banned card list had no Standard cards when this update came out. Check it again before your event.</span> <span class="ek96-src"><span>Source:</span> <a href="${EK96_BANLIST}" target="_blank" rel="noopener" data-no-tr>Pokémon TCG Banned Card List</a></span>`);
  else notes.push(`<span>Banned cards are from Pokémon's banned card list when this update came out. Check it again before your event.</span> <span class="ek96-src"><span>Source:</span> <a href="${EK96_BANLIST}" target="_blank" rel="noopener" data-no-tr>Pokémon TCG Banned Card List</a></span>`);
  notes.push('<span>Marks come from the card database, as in the Rotation check on the Grade tab.</span>');
  h += `<div class="r29-note ek96-notes">${notes.map(n => `<p>${n}</p>`).join('')}</div>`;
  return h;
}

/** The deck's cards in the three sections of the sheet, in list order. */
function ek96Sections(deck) {
  const s = { pokemon: [], trainer: [], energy: [] };
  const seen = new Map();
  (deck.cards || []).forEach(c => {
    const cat = cardCategory(c);
    const sec = s[cat] ? cat : 'trainer';
    const key = sec === 'pokemon' ? [c.name, c.set, c.num].join('|').toLowerCase() : String(c.name).toLowerCase();
    const was = seen.get(sec + key);
    if (was) { was.n += c.count || 0; return; }
    const mark = c.reg && typeof r29M === 'function' ? r29M(c.reg.mark) : null;
    const r = { n: c.count || 0, name: c.name, set: String(c.set || '').toUpperCase(), num: String(c.num || ''), reg: mark || '' };
    seen.set(sec + key, r); s[sec].push(r);
  });
  return s;
}

function ek96Sheet(deck) {
  const S = ek96Sections(deck), tot = k => S[k].reduce((a, r) => a + r.n, 0);
  const exp = deck.format === 'expanded';
  const box = on => `<span class="ek96-box${on ? ' on' : ''}" aria-hidden="true">${on ? '&#10003;' : ''}</span>`;
  const blank = t => `<div class="ek96-f"><span>${t}</span><i></i></div>`;
  const tbl = (title, rows, full) => `<table class="ek96-t"><thead><tr><th class="q">Qty</th><th>${title}</th>${full ? '<th>Set</th><th>Coll #</th><th>Reg</th>' : ''}</tr></thead>
    <tbody>${rows.map(r => `<tr><td class="q">${r.n}</td><td data-no-tr>${esc(r.name)}</td>${full ? `<td data-no-tr>${esc(r.set)}</td><td data-no-tr>${esc(r.num)}</td><td data-no-tr>${esc(r.reg)}</td>` : ''}</tr>`).join('')}</tbody>
    <tfoot><tr><td class="q">${tot(title === 'Pokémon' ? 'pokemon' : title === 'Trainer' ? 'trainer' : 'energy')}</td><td colspan="${full ? 4 : 1}">Total ${title}</td></tr></tfoot></table>`;
  return `<div class="ek96-paper" id="ek96-paper">
    <div class="ek96-top"><b>Deck Registration Sheet</b><span class="ek96-mk" data-no-tr>RdyDeck</span></div>
    <div class="ek96-fs">${blank('Player Name')}${blank('Player ID')}${blank('Date of Birth')}
      <div class="ek96-f"><span>Event Date</span><b>${ek96Day(ek96.date)}</b></div></div>
    <div class="ek96-ck"><span class="ek96-ckh">Age Division</span><span>${box(false)}Juniors</span><span>${box(false)}Seniors</span><span>${box(false)}Masters</span>
      <span class="ek96-ckh">Format</span><span>${box(!exp)}Standard</span><span>${box(exp)}Expanded</span></div>
    <div class="ek96-cols"><div>${tbl('Pokémon', S.pokemon, true)}${tbl('Energy', S.energy)}</div><div>${tbl('Trainer', S.trainer)}</div></div>
    <div class="ek96-tot"><span>Total Cards</span> <b>${tot('pokemon') + tot('trainer') + tot('energy')}</b></div>
  </div>`;
}

function ek96Render() {
  const body = document.getElementById('kit-body');
  if (!body) return;
  const ds = (typeof state !== 'undefined' && state.decks) || [];
  const deck = ds.find(d => String(d.id) === ek96.deck);
  let h = `<div class="ek96-wrap"><div class="g-sec"><div class="g-sec-i">Pick a saved deck and your event date. Everything here stays on this device.</div>`;
  if (!deck) {
    h += `<div class="g-item warn"><div class="gt">No saved decks yet</div><p>Import or build a deck first, then come back for its deck list and legality check.</p></div>
      <div class="hp95-b"><button type="button" class="btn btn-primary btn-sm" onclick="showScreen('home');renderHome();openImportModal()">Import a deck</button></div></div></div>`;
    body.innerHTML = h;
    return;
  }
  h += `<div class="ek96-pick"><label class="ek96-l"><span>Deck</span><select class="x-select" data-no-tr onchange="ek96SetDeck(this.value)">${ds.map(d =>
      `<option value="${esc(String(d.id))}"${String(d.id) === ek96.deck ? ' selected' : ''}>${esc(d.name || 'Deck')}</option>`).join('')}</select></label>
    <label class="ek96-l"><span>Event Date</span><input class="x-select" type="date" min="${ek96Today()}" value="${ek96.date}" onchange="ek96SetDate(this.value)"></label></div></div>`;
  h += `<div class="g-sec"><div class="g-sec-t">Legality on Your Event Date</div><div class="g-sec-i">Checked for Standard with the card data in the app.</div>${ek96Legal(deck)}</div>`;
  h += `<div class="g-sec"><div class="g-sec-t">Deck List</div><div class="g-sec-i">A deck registration sheet for this deck. Write your name, Player ID, date of birth and age division by hand. The app never asks for them.</div>
    <div class="ek96-scroll">${ek96Sheet(deck)}</div>
    <div class="hp95-b"><button type="button" class="btn btn-primary btn-sm" onclick="ek96Print()">Print or Save as PDF</button><button type="button" class="btn btn-sm" onclick="ek96Image()">Save as Picture</button></div>
    <div class="r29-note">To save a PDF, pick Save as PDF on the print screen.</div></div>`;
  h += `<div class="g-sec"><div class="ek96-bh"><div class="g-sec-t">What to Bring</div><span class="ek96-n" id="ek96-n" data-no-tr>${ek96.ticks.length} / ${EK96_BRING.length}</span></div>
    <ul class="ek96-bring">${EK96_BRING.map((b, i) => `<li><label><input type="checkbox"${ek96.ticks.includes(i) ? ' checked' : ''} onchange="ek96Tick(${i}, this.checked)"><span><b>${b[0]}</b><small>${b[1]}</small></span></label></li>`).join('')}</ul>
    <div class="hp95-b"><button type="button" class="btn btn-sm" onclick="ek96Clear()">Clear All</button></div>
    <div class="r29-note"><span>What players must bring, and the rules for sleeves, coins and dice, come from the handbook.</span> <span class="ek96-src"><span>Source:</span> <a href="${EK96_HANDBOOK}" target="_blank" rel="noopener" data-no-tr>TCG Tournament Handbook</a> <span data-no-tr>§ 1.2, 2.2, 6.1.3</span></span></div></div>`;
  h += '</div>';
  body.innerHTML = h;
}

// ── Print or Save as PDF: only the sheet prints (index.html, @media print). ──
function ek96Print() {
  const p = document.getElementById('ek96-paper');
  if (!p || typeof window.print !== 'function') { showToast('Printing is not available here. Try Save as Picture.'); return; }
  let out = document.getElementById('ek96-print');
  if (!out) { out = document.createElement('div'); out.id = 'ek96-print'; document.body.appendChild(out); }
  out.innerHTML = p.outerHTML.replace('id="ek96-paper"', '');
  document.body.classList.add('ek96-printing');
  const done = () => { document.body.classList.remove('ek96-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { try { window.print(); } catch (_) { showToast('Printing is not available here. Try Save as Picture.'); } setTimeout(done, 1500); }, 50);
}

// ── Save as Picture: the same sheet drawn on a canvas, letter size at 200 dots per inch. ──
function ek96Image() {
  const ds = (typeof state !== 'undefined' && state.decks) || [];
  const deck = ds.find(d => String(d.id) === ek96.deck);
  if (!deck) return;
  const T = s => (typeof rdI18n === 'object' && rdI18n.t ? rdI18n.t(s) : s);
  const W = 1700, H = 2200, M = 110;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext && cv.getContext('2d');
  if (!x) { showToast('The picture could not be made on this device.'); return; }
  const F = (w, s) => { x.font = `${w} ${s}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; };
  const fit = (s, max) => { s = String(s); while (s.length > 1 && x.measureText(s).width > max) s = s.slice(0, -2) + '…'; return s; };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#111'; x.strokeStyle = '#111'; x.textBaseline = 'alphabetic';
  F(800, 52); x.fillText(T('Deck Registration Sheet'), M, M + 40);
  F(700, 30); x.textAlign = 'right'; x.fillText('RdyDeck', W - M, M + 36); x.textAlign = 'left';
  let y = M + 120;
  const field = (lab, val, x0, w) => {
    F(600, 26); x.fillText(T(lab), x0, y);
    const lw = x.measureText(T(lab)).width + 16;
    x.lineWidth = 2; x.beginPath(); x.moveTo(x0 + lw, y + 6); x.lineTo(x0 + w, y + 6); x.stroke();
    if (val) { F(500, 28); x.fillText(val, x0 + lw + 6, y); }
  };
  const half = (W - 2 * M - 40) / 2;
  field('Player Name', '', M, half); field('Player ID', '', M + half + 40, half); y += 70;
  field('Date of Birth', '', M, half); field('Event Date', ek96Fmt(ek96.date), M + half + 40, half); y += 70;
  const exp = deck.format === 'expanded';
  const boxes = (lab, opts) => {
    F(700, 26); x.fillText(T(lab), xx, y); xx += x.measureText(T(lab)).width + 24;
    opts.forEach(([t, on]) => {
      x.lineWidth = 2; x.strokeRect(xx, y - 24, 28, 28);
      if (on) { x.lineWidth = 4; x.beginPath(); x.moveTo(xx + 5, y - 10); x.lineTo(xx + 12, y - 2); x.lineTo(xx + 24, y - 20); x.stroke(); }
      F(500, 26); x.fillText(T(t), xx + 40, y); xx += 40 + x.measureText(T(t)).width + 30;
    });
    xx += 20;
  };
  let xx = M;
  boxes('Age Division', [['Juniors', false], ['Seniors', false], ['Masters', false]]);
  boxes('Format', [['Standard', !exp], ['Expanded', exp]]);
  y += 60;
  const S = ek96Sections(deck), RH = 38;
  const table = (x0, w, title, rows, full, y0) => {
    const cols = full ? [[T('Qty'), 70], [T(title), w - 70 - 110 - 100 - 70], [T('Set'), 110], [T('Coll #'), 100], [T('Reg'), 70]] : [[T('Qty'), 70], [T(title), w - 70]];
    let yy = y0;
    x.fillStyle = '#111'; x.fillRect(x0, yy, w, RH + 4);
    x.fillStyle = '#fff'; F(700, 24);
    let cx = x0; cols.forEach(([t, cw]) => { x.fillText(fit(t, cw - 16), cx + 10, yy + 29); cx += cw; });
    yy += RH + 4; x.fillStyle = '#111';
    rows.forEach((r, i) => {
      if (i % 2) { x.fillStyle = '#f0f0f0'; x.fillRect(x0, yy, w, RH); x.fillStyle = '#111'; }
      const vals = full ? [r.n, r.name, r.set, r.num, r.reg] : [r.n, r.name];
      cx = x0; F(500, 25);
      cols.forEach(([, cw], j) => { x.fillText(fit(vals[j], cw - 16), cx + 10, yy + 27); cx += cw; });
      yy += RH;
    });
    x.lineWidth = 2; x.strokeRect(x0, y0, w, yy - y0 + RH);
    F(700, 25); x.fillText(String(rows.reduce((a, r) => a + r.n, 0)), x0 + 10, yy + 27);
    x.fillText(fit(T('Total ' + title), w - 100), x0 + 80, yy + 27);
    return yy + RH + 40;
  };
  const cw = (W - 2 * M - 40) / 2;
  let yl = table(M, cw, 'Pokémon', S.pokemon, true, y);
  table(M, cw, 'Energy', S.energy, false, yl);
  table(M + cw + 40, cw, 'Trainer', S.trainer, false, y);
  F(800, 34); x.textAlign = 'right';
  const total = ['pokemon', 'trainer', 'energy'].reduce((a, k) => a + S[k].reduce((b, r) => b + r.n, 0), 0);
  x.fillText(T('Total Cards') + '  ' + total, W - M, H - M + 20);
  x.textAlign = 'left';
  const name = (typeof gs261Slug === 'function' ? gs261Slug(deck.name) : '') || '';
  cv.toBlob(b => {
    if (!b) { showToast('The picture could not be made on this device.'); return; }
    const u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name ? 'rdydeck-decklist-' + name + '.png' : 'rdydeck-decklist.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  }, 'image/png');
}

// rdydeck.com/#kit opens the kit.
(function () {
  const go = () => { if (location.hash === '#kit') { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {} openEventKit(); } };
  window.addEventListener('hashchange', go);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(go, 0)); else setTimeout(go, 0);
})();

// ═══════════ v82: copy a deck's list for Pokemon TCG Live ═══════════
// A row in the deck menu (on home and on the deck page) copies the list the way TCG Live's own
// Export writes it, so it pastes straight into TCG Live's deck import:
//
//   Pokémon: 1
//   4 Iron Thorns ex TWM 77
//
//   Trainer: 24
//   1 AZ's Tranquility CRI 76
//   ...
//
//   Energy: 4
//   2 Mist Energy TEF 161
//   5 Basic {L} Energy MEE 12
//   4 Voltaic {L} Energy PBL 84
//   ...
//
//   Total Cards: 60
//
// TCG Live counts the lines under each header, not the cards ("Pokémon: 1" over 4 Iron Thorns ex), and
// spells Energy types as symbols. Card names stay English in every language, as TCG Live's import
// reads them. Each card keeps its own set and number; a card saved without one gets the printing winning
// lists run (meta-cards.json) or cards.json's (Standard legal, so TCG Live has it), and a Basic Energy MEE's.
// deckListText (core.js) stays as it is: decks are matched by its text.

const TL82_SYM = { Grass: 'G', Fire: 'R', Water: 'W', Lightning: 'L', Psychic: 'P', Fighting: 'F', Darkness: 'D', Metal: 'M', Fairy: 'Y' };
// TCG Live's numbers for its Basic Energy set (MEE), as in the starter decks.
const TL82_MEE = { Grass: 9, Fire: 10, Water: 11, Lightning: 12, Psychic: 13, Fighting: 14, Darkness: 15, Metal: 16 };
// The promo set codes as TCG Live writes them (ptCanonSet reads them back).
const TL82_SET = { SVP: 'PR-SV', MEP: 'PR-ME' };
let tl82Prints = null, tl82Load = null;
let tl82Names = null;   // 3.8.5: see rs3712 below

/** A printing for each card name, loaded once: the one winning lists run most (meta-cards.json, read from
 *  Limitless, where lists are TCG Live exports), else cards.json's. Resolves even offline. */
function tl82Data() {
  if (tl82Prints) return Promise.resolve(tl82Prints);
  if (tl82Load) return tl82Load;
  const get = f => fetch(f).then(r => (r.ok ? r.json() : null)).catch(() => null);
  tl82Load = Promise.all([get('meta-cards.json'), get('cards.json')]).then(([mc, cj]) => {
    const m = new Map(), runs = new Map(), said = new Map();
    (mc && Array.isArray(mc.decks) ? mc.decks : []).forEach(dk => (Array.isArray(dk.cards) ? dk.cards : []).forEach(r => {
      if (!Array.isArray(r) || !r[0] || !r[1] || !r[2]) return;
      const k = ptCanonName(r[0]).toLowerCase(), n = (dk.lists || 1) * (r[6] || 1), by = runs.get(k) || new Map(), id = r[1] + ' ' + r[2];
      by.set(id, (by.get(id) || 0) + n); runs.set(k, by);
      if (!said.has(k)) said.set(k, ptCanonName(r[0]));
    }));
    runs.forEach((by, k) => { const id = [...by.entries()].sort((a, b) => b[1] - a[1])[0][0].split(' '); m.set(k, { set: id[0], num: id[1] }); });
    (cj && Array.isArray(cj.cards) ? cj.cards : []).forEach(c => {
      if (c && c.n && c.s && c.no) { const k = ptCanonName(c.n).toLowerCase(); if (!m.has(k)) m.set(k, { set: c.s, num: String(c.no) }); }
    });
    // 3.8.5: the same two files, read for the import box (rs3712 below): a printing for each name by the
    // spelling the import reads (no accents, "Basic" Energy), and the name at each cards.json printing.
    const by = new Map(), cjBy = new Map(), ids = new Map();
    (cj && Array.isArray(cj.cards) ? cj.cards : []).forEach(c => {
      if (!(c && c.n && c.s && c.no)) return;
      const k = rs3712Key(c.n), p = { set: String(c.s), num: String(c.no), name: c.n };
      if (!cjBy.has(k)) cjBy.set(k, p);
      ids.set(rs3712Id(p.set, p.num), k);
    });
    runs.forEach((b, k0) => {
      const id = [...b.entries()].sort((x, y) => y[1] - x[1])[0][0].split(' '), k = rs3712Key(said.get(k0));
      if (!by.has(k)) by.set(k, { set: ptCanonSet(id[0]), num: id[1], name: said.get(k0) });
    });
    if (cjBy.size) tl82Names = { by, cj: cjBy, ids };
    if (m.size) tl82Prints = m; else tl82Load = null;   // try again next time
    return tl82Prints;
  });
  return tl82Load;
}
const tl82Missing = deck => (deck.cards || []).some(c => c && c.count > 0 && !(c.set && c.num));

/** One card's line, as TCG Live writes it. */
function tl82Line(c, cat) {
  let name = String(c.name || '').trim(), set = String(c.set || '').trim(), num = String(c.num || '').trim();
  const basic = cat === 'energy' && name.match(/^(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/);
  if (basic) name = 'Basic {' + TL82_SYM[basic[1]] + '} Energy';
  else if (cat === 'energy') name = name.replace(/ (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) Energy$/, (m, t) => ' {' + TL82_SYM[t] + '} Energy');
  if (!(set && num)) {
    if (basic && TL82_MEE[basic[1]]) { set = 'MEE'; num = String(TL82_MEE[basic[1]]); }
    else {
      const p = tl82Prints && tl82Prints.get(ptCanonName(c.name).toLowerCase());
      if (p) { set = p.set; num = p.num; }
    }
  }
  set = TL82_SET[set.toUpperCase()] || set;
  if (/^\d+$/.test(num)) num = String(parseInt(num, 10));
  return [c.count, name].concat(set && num ? [set, num] : []).join(' ');
}

/** The whole list in TCG Live's format. */
function tl82Text(deck) {
  const groups = { pokemon: [], trainer: [], energy: [] };
  (deck.cards || []).forEach(c => { if (c && c.count > 0) groups[cardCategory(c)].push(c); });
  const label = { pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' };
  const parts = Object.keys(groups).filter(k => groups[k].length)
    .map(k => label[k] + ': ' + groups[k].length + '\n' + groups[k].map(c => tl82Line(c, k)).join('\n'));
  const total = (deck.cards || []).reduce((a, c) => a + (c && c.count > 0 ? c.count : 0), 0);
  return parts.concat('Total Cards: ' + total).join('\n\n');
}

/** Copy on the tap. Where the browser blocks the clipboard, show the list to copy by hand. */
async function tl82Copy(id) {
  closeSheet();
  const deck = dd65Find(id);
  if (!deck || !(deck.cards || []).length) return;
  if (tl82Missing(deck) && !tl82Prints) await tl82Data();
  const text = tl82Text(deck);
  let done = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); done = true; } } catch (_) {}
  if (!done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta); ta.select(); done = document.execCommand('copy'); ta.remove();
    } catch (_) {}
  }
  if (done) { showToast("List copied. Paste it into TCG Live's deck import."); return; }
  openSheet(`<div class="modal-title">Copy List for TCG Live</div>
    <p class="st38-p">Your browser blocked the copy. Press and hold the list, choose Select all, then Copy.</p>
    <textarea class="bld-ta" readonly onclick="this.select()" data-no-tr>${esc(text)}</textarea>
    <div class="modal-actions"><button class="btn btn-primary" onclick="closeSheet()">Close</button></div>`);
}

// ═══════════ 3.8.5: the import box gives a pasted line a legal printing ═══════════
// A line with only a name ("4 Chikorita") used to be read by name alone, from whichever printing the
// card database found first: often an older one that is not Standard legal, with no picture
//. Now it gets the printing the TCG Live copy uses (tl82Data above: the one
// winning lists run most, else cards.json's), as long as that printing is Standard legal now (cards.json,
// or one of the legal printings in prints.json). A name with no legal printing is named in the import
// box before import, and the line is read by name as before.
// A line whose set and number belong to another card ("Bayleef MEG 10", which is Meganium) showed that
// card's picture, price and rotation under the name typed. When the name is a card RdyDeck knows, the
// line now goes by the name, the same way as a line with no set and number; otherwise the set and number
// are dropped, so no other card's picture shows. The import box says how many lines this changed.
// Basic Energy lines are left as they are (they have their own pictures). Grading reads the list it is given,
// so tests/grade-check.mjs, which grades lists with set codes, does not move.

/** One spelling per card for matching: no accents, plain apostrophes, "Basic" Energy read as plain. */
function rs3712Key(n) {
  const s = typeof normalizeCardName === 'function' ? normalizeCardName(ptCanonName(n)) : String(n || '').toLowerCase();
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}
/** "SET NUM", as debling.js writes it (promo codes as the card sources write them, no leading zeros). */
const rs3712Id = (set, num) => dblId(set, num);
const rs3712Basic = n => /^(grass|fire|water|lightning|psychic|fighting|darkness|metal|fairy) energy$/.test(rs3712Key(n));
/** True when this printing is Standard legal now: in cards.json, or a legal printing in prints.json. */
function rs3712Legal(N, D, id) {
  if (!id) return false;
  if (N.ids.has(id)) return true;
  const r = D && D.by.get(id);
  return !!(r && (r.p || []).some(x => dblId(x) === id));
}
/** The name RdyDeck knows at a printing, as a key, or ''. */
function rs3712At(N, D, id) {
  if (N.ids.has(id)) return N.ids.get(id);
  const r = D && D.by.get(id);
  return r && r.n ? rs3712Key(r.n) : '';
}
/** The printing a name gets: the one winning lists run, when it is legal, else cards.json's. */
function rs3712Pick(N, D, k) {
  const p = N.by.get(k);
  if (p && rs3712Legal(N, D, rs3712Id(p.set, p.num))) return p;
  return N.cj.get(k) || null;
}
let _rs3712D = null;
/** Load both files once. Resolves true when the name data is there. */
function rs3712Load() {
  const a = typeof tl82Data === 'function' ? tl82Data() : Promise.resolve(null);
  const b = typeof dblData === 'function' ? dblData().then(d => { if (d) _rs3712D = d; }) : Promise.resolve();
  return Promise.all([a, b]).then(() => !!tl82Names).catch(() => false);
}
/** What the fix would do to a parsed list, without changing it: null until the data is loaded. */
function rs3712Plan(cards) {
  const N = tl82Names, D = _rs3712D;
  if (!N) return null;
  const out = { fix: [], none: [], odd: 0 };
  (cards || []).forEach((c, i) => {
    if (!c || !c.name || rs3712Basic(c.name)) return;
    const k = rs3712Key(c.name);
    if (c.set && c.num) {
      const at = rs3712At(N, D, rs3712Id(c.set, c.num));
      if (!at || at === k) return;
      const p = rs3712Pick(N, D, k);
      out.odd++;
      out.fix.push({ i, to: p ? { set: p.set, num: p.num, name: p.name } : { set: '', num: '', name: c.name } });
      if (!p) out.none.push(c.name);
      return;
    }
    const p = rs3712Pick(N, D, k);
    if (p) out.fix.push({ i, to: { set: p.set, num: p.num, name: p.name } });
    else out.none.push(c.name);
  });
  return out;
}
/** Give the parsed lines their printings, in place. Waits a little for the data; offline it changes nothing. */
async function rs3712Apply(cards) {
  if (!tl82Names) { try { await Promise.race([rs3712Load(), new Promise(r => setTimeout(r, 4000))]); } catch (_) {} }
  const P = rs3712Plan(cards);
  if (!P) return null;
  P.fix.forEach(f => { const c = cards[f.i]; c.set = f.to.set; c.num = f.to.num; c.name = f.to.name; });
  return P;
}
/** The import box's sentences for it. fmt is the deck's format: a missing legal printing matters in Standard. */
function rs3712Say(cards, fmt) {
  const P = rs3712Plan(cards);
  if (!P) { rs3712Kick(); return ''; }
  let t = '';
  if (P.none.length && (fmt || 'standard') === 'standard') {
    const u = [...new Set(P.none)], list = u.slice(0, 3).join(', ') + (u.length > 3 ? ` and ${u.length - 3} more` : '');
    t += ` RdyDeck found no Standard legal card named ${list}. Add the set code and number, or check the spelling.`;
  }
  if (P.odd) t += ` ${P.odd} line${P.odd === 1 ? '' : 's'} had a set code and number that did not match the card name, so RdyDeck went by the name.`;
  return t;
}
// The import and edit boxes read the files the first time they show a list, and say it once they arrive.
let _rs3712Kick = null;
function rs3712Kick() {
  if (tl82Names || _rs3712Kick) return;
  _rs3712Kick = rs3712Load().then(ok => {
    if (!ok) { setTimeout(() => { _rs3712Kick = null; }, 60000); return; }   // not on every key while offline
    _rs3712Kick = null;
    ['import-list', 'edit-list'].forEach(id => {
      const ta = document.getElementById(id), m = ta && ta.closest('.modal-overlay');
      if (!ta || !ta.value.trim() || (m && !m.classList.contains('active'))) return;
      // A pasted list may be counting down to its grade (js/easier-first-visit.js). Redrawing the line stops that,
      // so it starts again with the names known, and waits if one of them has no legal printing.
      const going = id === 'import-list' && typeof _ez265Timer !== 'undefined' && !!_ez265Timer;
      ta.dispatchEvent(new Event('input'));
      if (going && typeof ez265Check === 'function') ez265Check();
    });
  });
}

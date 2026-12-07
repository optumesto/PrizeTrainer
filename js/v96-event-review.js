// ═══════════ 3.7.4: After Event Review ═══════════
// Mason, 6 Dec 2026 (3.7.4 gap map): after an event, a short optional review of each logged loss and
// tie, and a "Why You Lost" summary in Your Results with one pointer to where to work on each reason.
//   Log a Match (Tournament Log, js/core.js, with js/v28-ask-odds.js and js/v93-results-tiers.js on top):
//     when the result is a loss or a tie, the form shows tap chips for why it went that way (Brick Hand,
//     Key Card Prized, Bad Matchup, Misplay, Opponent Drew Well, Other; any number of them) and a short
//     note. Saved on the log entry itself as why: ['brick', ...] and whyNote: '...', so the backup
//     (Save and Open Decks) carries them with the log. Old entries have neither and read as not reviewed.
//     A match saved as a win drops its review. Export CSV adds a Why and a Why Note column.
//   Tournament Log rows: a reviewed loss or tie shows its reasons; one with no review offers Add a Review.
//   Your Results (Grade tab): Why You Lost counts the reasons across this deck's reviewed losses and ties.
//     With ER96_MIN or more reviewed, each reason that came up gets one plain pointer to a place in
//     RdyDeck to work on it. Under that, only the counts ("Review a few more losses to see a pattern").
// Data: only the player's own reviews in the Tournament Log on this device. The counts are counts of
// those reviews, nothing more: no win rate, no odds. Nothing is sent anywhere. No ads.
// Display only: nothing here changes a grade.

const ER96_WHY = [
  ['brick', 'Brick Hand'], ['prized', 'Key Card Prized'], ['matchup', 'Bad Matchup'],
  ['misplay', 'Misplay'], ['drew', 'Opponent Drew Well'], ['other', 'Other'],
];
const ER96_KEYS = new Set(ER96_WHY.map(w => w[0]));
const ER96_NOTE = 140;   // the review note is short; the match's own Notes field stays as it was
const ER96_MIN = 3;      // reviewed losses and ties before any pointer shows
const er96Label = k => (ER96_WHY.find(w => w[0] === k) || [k, k])[1];

/** The reasons saved on a log entry, cleaned (a backup from elsewhere can hold anything). */
function er96Why(x) {
  return x && Array.isArray(x.why) ? ER96_WHY.map(w => w[0]).filter(k => x.why.includes(k)) : [];
}
function er96Note(x) { return x && typeof x.whyNote === 'string' ? x.whyNote.slice(0, ER96_NOTE) : ''; }
const er96Lost = x => !!x && (x.result === 'L' || x.result === 'T');

// ─── Log a Match: the review chips ───
let _er96 = null;   // { why: Set } while the form is open

/** The result the form will save: the games' result in best of three, else the Result buttons. */
function er96Res() {
  try {
    if (typeof _tl28 !== 'undefined' && _tl28 && _tl28.bo === 3 && typeof tlBo3Result === 'function') {
      const p = (_tl28.games || []).filter(g => g && ['W', 'L', 'T'].includes(g.r));
      return p.length ? tlBo3Result(p) : '';
    }
  } catch (_) {}
  return typeof _tlForm !== 'undefined' && _tlForm ? _tlForm.result : '';
}
function er96Sync() {
  const box = document.getElementById('er96-box');
  if (box) box.style.display = ['L', 'T'].includes(er96Res()) ? '' : 'none';
}
function er96Tap(k) {
  if (!_er96 || !ER96_KEYS.has(k)) return;
  if (_er96.why.has(k)) _er96.why.delete(k); else _er96.why.add(k);
  const b = document.querySelector(`#er96-box [data-why="${k}"]`);
  if (b) b.setAttribute('aria-pressed', _er96.why.has(k) ? 'true' : 'false');
}
function er96Box(x) {
  _er96 = { why: new Set(er96Why(x)) };
  return `<div class="field-label">Why it went that way</div>
    <div class="er96-chips" role="group" aria-label="Why it went that way">${ER96_WHY.map(([k, t]) =>
      `<button type="button" class="er96-chip" data-why="${k}" aria-pressed="${_er96.why.has(k)}" onclick="er96Tap('${k}')">${t}</button>`).join('')}</div>
    <input type="text" id="er96-note" class="er96-note" maxlength="${ER96_NOTE}" placeholder="Short note, optional" aria-label="Short note, optional" autocomplete="off" value="${esc(er96Note(x))}">`;
}

/** Put the review on an entry, or take it off (a win, or nothing picked). */
function er96Put(x, why, note) {
  if (!x) return;
  if (er96Lost(x) && (why.length || note)) {
    x.why = ER96_WHY.map(w => w[0]).filter(k => why.includes(k));
    if (note) x.whyNote = note; else delete x.whyNote;
  } else { delete x.why; delete x.whyNote; }
}

(function () {
  if (typeof openTlogForm !== 'function' || typeof saveTlog !== 'function') return;
  const _form = openTlogForm;
  openTlogForm = function (id) {
    const r = _form.apply(this, arguments);
    try {
      const x = id ? (state.tlog || []).find(e => e.id === id) : null;
      const notes = document.getElementById('tl-notes');
      const mb = notes && notes.closest('.mb');
      if (mb && !document.getElementById('er96-box')) {
        const box = document.createElement('div');
        box.className = 'mb er96'; box.id = 'er96-box';
        box.innerHTML = er96Box(x);
        mb.before(box);
      }
      er96Sync();
    } catch (e) { console.warn('[event review]', e); }
    return r;
  };
  if (typeof tlSet === 'function') {
    const _set = tlSet;
    tlSet = function (name) { const r = _set.apply(this, arguments); if (name === 'result') er96Sync(); return r; };
  }
  if (typeof tl28Draw === 'function') {
    const _draw = tl28Draw;
    tl28Draw = function () { const r = _draw.apply(this, arguments); er96Sync(); return r; };
  }

  // Saving: the review goes on the entry as the match itself is saved (its result is set by then), so
  // it is one save and the log and Your Results draw with it. The entry is found as js/v28-ask-odds.js
  // finds it.
  const _save = saveTlog;
  saveTlog = async function (id) {
    if (!document.getElementById('er96-box') || !_er96 || typeof saveState !== 'function') return _save.apply(this, arguments);
    const why = [..._er96.why];
    const noteEl = document.getElementById('er96-note');
    const raw = noteEl ? noteEl.value : '';
    const note = (typeof one23 === 'function' ? one23(raw, 400) : String(raw)).replace(/\s+/g, ' ').trim().slice(0, ER96_NOTE);
    const before = new Set((state.tlog || []).map(e => e.id));
    const t0 = Date.now();
    const find = () => id ? (state.tlog || []).find(e => e.id === id)
      : (state.tlog || []).filter(e => !before.has(e.id) && e.ts >= t0 - 1000).sort((a, b) => b.ts - a.ts)[0];
    const _ss = saveState;
    saveState = function () {
      try { er96Put(find(), why, note); } catch (_) {}
      return _ss.apply(this, arguments);
    };
    try { return await _save.apply(this, arguments); }
    finally {
      saveState = _ss;
      const m = document.getElementById('x-modal');
      if (!m || !m.classList.contains('active')) _er96 = null;
    }
  };

  // Tournament Log rows: the reasons, or Add a Review.
  const _render = renderTlog;
  renderTlog = function () {
    const r = _render.apply(this, arguments);
    try { er96Rows(); } catch (e) { console.warn('[event review]', e); }
    return r;
  };

  // Export CSV: the same columns as js/v28-ask-odds.js, plus the review.
  if (typeof exportTlog === 'function') {
    exportTlog = function () {
      const list = (state.tlog || []).filter(x => !_tlogDeck || x.deckId === _tlogDeck);
      const cell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
      const went = t => t === 'first' ? 'First' : t === 'second' ? 'Second' : '';
      const turns = typeof TL_TURNS !== 'undefined' ? TL_TURNS : ['first', 'second'];
      const rows = [['Date', 'Event', 'Round', 'Deck', 'Version', 'Opponent', 'Result', 'Match', 'Went', 'Games', 'Prizes taken', 'Prizes given', 'Notes', 'Why', 'Why Note']]
        .concat(list.map(x => {
          const d = state.decks.find(z => z.id === x.deckId);
          const gs = x.bo === 3 ? (x.games || []).filter(g => g && ['W', 'L', 'T'].includes(g.r)).map(g => g.r + (turns.includes(g.t) ? ' ' + g.t : '') + (tlNum(g.pt) != null || tlNum(g.pg) != null ? ' ' + (tlNum(g.pt) || 0) + '-' + (tlNum(g.pg) || 0) : '')).join(' / ') : '';
          return [x.day, x.event, x.round || '', d ? d.name : x.deckName, x.deckVer || '', x.opp, x.result, x.bo === 3 ? 'Best of Three' : 'One Game',
            x.bo === 3 ? '' : went(x.turn), gs, x.taken, x.given, x.notes, er96Why(x).map(er96Label).join('; '), er96Note(x)];
        }));
      const blob = new Blob([rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'rdydeck-tournament-log.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }
})();

function er96Rows() {
  const el = document.getElementById('tlog-body');
  if (!el) return;
  el.querySelectorAll('.tl-row').forEach(row => {
    if (row.querySelector('.er96-row')) return;
    const btn = row.querySelector('button[onclick^="openTlogForm"]');
    const m = btn && /openTlogForm\('([\w.-]+)'\)/.exec(btn.getAttribute('onclick') || '');
    const x = m && (state.tlog || []).find(e => e.id === m[1]);
    const mid = row.querySelector('.tl-mid');
    if (!x || !mid || !er96Lost(x)) return;
    const why = er96Why(x), note = er96Note(x);
    const d = document.createElement('div');
    d.className = 'er96-row';
    if (why.length || note) {
      d.innerHTML = (why.length ? `<div class="er96-tags">${why.map(k => `<span class="er96-tag">${er96Label(k)}</span>`).join('')}</div>` : '') +
        (note ? `<div class="tl-notes er96-said" data-no-tr>${esc(note)}</div>` : '');
    } else {
      d.innerHTML = `<button type="button" class="tl-plan" onclick="openTlogForm('${esc(x.id)}')">Add a Review</button>`;
    }
    const plan = mid.querySelector('.tl-plan');
    if (plan) plan.before(d); else mid.appendChild(d);
  });
}

// ─── Your Results: Why You Lost ───
// Where to work on each reason: a suggestion, and buttons to real places in RdyDeck.
const ER96_TIP = {
  brick: { t: 'See Brick Hand on the Odds tab, and Upgrades on this tab for draw and search cards that may help.', go: [['odds', 'Odds'], ['up', 'Upgrades']] },
  prized: { t: 'See the prize odds on the Odds tab, and practice reading your Prize cards in Prize Trainer.', go: [['odds', 'Odds'], ['prize', 'Prize Trainer']] },
  matchup: { t: 'See Against the Meta on this tab, and Copy Counts in Meta Stats for the counts top lists play.', go: [['meta', 'Against the Meta'], ['copies', 'Copy Counts']] },
  misplay: { t: 'Play it out in Sparring and its drills.', go: [['spar', 'Sparring']] },
  drew: { t: 'Nothing to fix there. Sometimes the other deck just draws well.', go: [] },
  other: { t: '', go: [] },
};

function er96Summary(deck) {
  const lost = (state.tlog || []).filter(x => x.deckId === deck.id && er96Lost(x));
  if (!lost.length) return '';
  const rev = lost.filter(x => er96Why(x).length);
  const h = `<div class="er96-sum" id="er96-sum"><div class="hp-lbl">Why You Lost</div>`;
  if (!rev.length) return h + `<p class="mu60-p">Edit a loss in the Tournament Log and tap why it went that way. The reasons add up here.</p></div>`;
  const n = {};
  rev.forEach(x => er96Why(x).forEach(k => { n[k] = (n[k] || 0) + 1; }));
  const keys = ER96_WHY.map(w => w[0]).filter(k => n[k]).sort((a, b) => n[b] - n[a]);
  const tips = rev.length >= ER96_MIN;
  let b = `<p class="mu60-f er96-from">${rev.length} of ${lost.length} losses and ties reviewed.</p>`;
  b += `<div class="er96-list">` + keys.map(k => {
    const tip = tips ? ER96_TIP[k] : null;
    const go = tip && tip.go.length ? `<div class="er96-go">${tip.go.map(([g, t]) => g === 'spar'
      ? `<a class="btn btn-sm" href="${rdFile('opponent/play.html')}?deck=${encodeURIComponent(String(deck.id))}">${t}</a>`
      : `<button type="button" class="btn btn-sm" onclick="er96Go('${g}')">${t}</button>`).join('')}</div>` : '';
    return `<div class="er96-r"><div class="er96-h"><span class="er96-k">${er96Label(k)}</span><span class="er96-n">${n[k]}</span></div>${tip && tip.t ? `<p class="er96-tip">${tip.t}</p>` : ''}${go}</div>`;
  }).join('') + `</div>`;
  b += tips ? `<p class="mu60-f">A match can have more than one reason, so the counts can add up to more than the matches.</p>`
    : `<p class="mu60-f">Review a few more losses to see a pattern.</p>`;
  return h + b + `</div>`;
}

function er96Go(where) {
  try {
    if (where === 'odds') { showReviewTab('odds'); return; }
    if (where === 'prize') { startGameFromReview(); return; }
    if (where === 'copies') { openMetaStats('copies'); return; }
    const sec = document.querySelector(where === 'up' ? '#grade-body #up75-sec' : '#grade-body #mu60-sec');
    if (sec) { if (sec.tagName === 'DETAILS') sec.open = true; sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  } catch (e) { console.warn('[event review]', e); }
}

(function () {
  if (typeof mt93Section !== 'function') return;
  const _sec = mt93Section;
  mt93Section = function (deck) {
    const h = _sec.apply(this, arguments);
    try {
      if (!h || !deck) return h;
      const s = er96Summary(deck);
      const at = h.lastIndexOf('<div class="hp-actions mt93-btns">');
      return s && at >= 0 ? h.slice(0, at) + s + h.slice(at) : h;
    } catch (e) { console.warn('[event review]', e); return h; }
  };
})();

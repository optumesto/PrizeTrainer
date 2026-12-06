// ═══════════ 3.7.4: Tech Finder ═══════════
// Mason, 6 Dec 2026 (3.7.4 gap list): Copy Count split by opponent deck, so a player sees which count of
// which card did better against the deck they fear (for example: the win rate against Dragapult for lists
// running 1 Counter Catcher next to lists running 2).
//   Where: an Against picker on Copy Counts in Meta Stats, and on the Grade tab's Copy Count (for the deck
//     closest to yours, the same deck Against the Meta uses). Both are Expert only, like the views they
//     sit in. One pick serves both and is kept on this device (rd_tf96_opp).
//   Data: meta-cards.json, built weekly by refresh-matchups.mjs with meta-cards.mjs from Limitless online
//     events. vs[opponent] holds, per card, the record at each count against that deck only (mirrors left
//     out, ties count as not won), and only for cards with two or more counts at copyMin matches. A count
//     under copyMin shows N/A.
//   Until a file with vs is out (before the first weekly update with 3.7.4's meta-cards.mjs), and for a
//     card or deck with too few matches, it falls back to Runs It vs Doesn't: the deck's techs against that
//     opponent (cards whose lists won more often against it than lists without them, 25 matches or more on
//     each side), and says the split by count comes with the next weekly update.
// Display only: nothing here changes a grade. No ads.

const TF96_KEY = 'rd_tf96_opp';
const TF96_ROWS = 8;
let tf96Opp = '';
try { const v = safeLocalGet(TF96_KEY); if (typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v)) tf96Opp = v; } catch (_) {}

const tf96T = s => { try { return rdI18n.t(s); } catch (_) { return s; } };
const tf96Pc = (w, m) => Math.round(w / m * 100) + '%';
/** The opponents meta-cards.json keeps records against, other than the deck itself. */
const tf96Opps = (MC, id) => (Array.isArray(MC && MC.opponents) ? MC.opponents : []).filter(o => Array.isArray(o) && o[0] && o[0] !== id && o[0] !== 'other');
/** The picked opponent, when it is one of them. */
const tf96Cur = (MC, id) => tf96Opps(MC, id).find(o => o[0] === tf96Opp) || null;
/** Does the file have the split by count anywhere (built with 3.7.4's meta-cards.mjs)? */
const tf96HasVs = MC => !!(MC && Array.isArray(MC.decks) && MC.decks.some(d => d.vs));

function tf96Pick(MC, id, where) {
  const opps = tf96Opps(MC, id);
  if (!opps.length) return '';
  const cur = tf96Cur(MC, id), sel = 'tf96-pick-' + where;
  return `<div class="mb tf96-pick"><label for="${sel}"><span>Against</span><span class="new93">New</span></label><select id="${sel}" class="x-select" data-no-tr onchange="tf96Set(this.value,'${where}')">
    <option value="">${esc(tf96T('All Decks'))}</option>${opps.map(([o, n]) => `<option value="${esc(o)}"${cur && cur[0] === o ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
}
function tf96Set(v, where) {
  tf96Opp = /^[a-z0-9-]{1,60}$/.test(String(v || '')) ? String(v) : '';
  try { safeLocalSet(TF96_KEY, tf96Opp); } catch (_) {}
  if (where === 'g') tf96GradeRedraw();
  else if (typeof ms94Render === 'function') ms94Render();
}

/** Per card, the record at each count against one opponent: [{ name, usual, share, at: [[count, wins, matches]], best, spread }]. */
function tf96Rows(D, opp, min) {
  const rows = (D && D.vs && D.vs[opp]) || [];
  return rows.map(r => {
    const c = D.cards[r[0]];
    if (!c) return null;
    const at = [];
    for (let i = 1; i + 2 < r.length; i += 3) at.push([r[i], r[i + 1], r[i + 2]]);
    const known = at.filter(x => x[2] >= min);
    if (known.length < 2) return null;
    const rates = known.map(x => x[1] / x[2]);
    const best = known.reduce((p, x) => (x[1] / x[2] > p[1] / p[2] ? x : p));
    return { name: c[0], usual: c[4], share: c[6], at, best, spread: Math.max(...rates) - Math.min(...rates) };
  }).filter(Boolean).sort((a, b) => b.spread - a.spread || b.share - a.share);
}
const tf96Chip = (k, w, m, min, on) => `<span class="cc92-k${on ? ' on' : ''}${m < min ? ' thin' : ''}"><span class="cc92-n">${k}</span><b>${m < min ? 'N/A' : tf96Pc(w, m)}</b><small>${w.toLocaleString('en-US')}/${m.toLocaleString('en-US')}</small></span>`;
const tf96Key = `<p class="mv92-lab cc92-key"><span>Copies</span><span>Win rate</span><span>Won/Matches</span></p>`;
/** One card: its counts against the opponent. you: the player's count (Grade tab), else the count with most wins is marked. */
function tf96Card(r, min, you) {
  const mark = you == null ? r.best[0] : you;
  const side = you == null ? `<span class="cc92-you"><span>Most Wins at</span> <b>${r.best[0]}</b></span>` : `<span class="cc92-you"><span>You</span> <b>${you}</b></span>`;
  return `<div class="cc92-c"><div class="cc92-h"><span data-no-tr>${esc(r.name)}</span>${side}</div>
    <div class="cc92-at">${r.at.map(([k, w, m]) => tf96Chip(k, w, m, min, k === mark)).join('')}</div>${you == null ? `<p class="cc94-u"><span>Usual count</span> <b>${r.usual}</b></p>` : ''}</div>`;
}
function tf96List(rows, min, youOf) {
  const card = r => tf96Card(r, min, youOf ? youOf(r) : null);
  return tf96Key + rows.slice(0, TF96_ROWS).map(card).join('') +
    (rows.length > TF96_ROWS ? `<details class="mv92-more"><summary><span>Show All</span> <b>${rows.length}</b></summary>${rows.slice(TF96_ROWS).map(card).join('')}</details>` : '');
}
/** Runs It vs Doesn't: the deck's techs against the opponent, for when the split by count is not there. */
function tf96Techs(MC, D, opp, min, youOf) {
  const T = D && D.techs && D.techs[opp];
  let h = `<h3 class="mv92-h">Runs It vs Doesn't</h3>`;
  if (!tf96HasVs(MC)) h += `<p class="mu60-f mv92-sub">The split by count appears after the next weekly data update.</p>`;
  if (!T) return h + `<p class="mu60-p">Too few matches against the deck picked above to compare.</p>`;
  h += `<p class="mu60-f mv92-sub">Cards whose lists won more often against the deck picked above than lists without them.</p>`;
  const cards = (T.cards || []).filter(c => Array.isArray(c) && c[3] > 0 && c[5] > 0);
  if (!cards.length) return h + `<p class="mu60-p">No card stood out against the deck picked above.</p>`;
  return h + `<p class="mv92-lab cc92-key"><span>Win rate</span><span>Won/Matches</span></p>` + cards.map(([name, , ww, mw, wo, mo]) => {
    const you = youOf ? youOf({ name }) : null;
    return `<div class="cc92-c"><div class="cc92-h"><span data-no-tr>${esc(name)}</span>${you == null ? '' : `<span class="cc92-you"><span>You</span> <b>${you}</b></span>`}</div>
    <div class="cc92-at"><span class="cc92-k on${mw < min ? ' thin' : ''}"><span class="cc92-n">Runs It</span><b>${mw < min ? 'N/A' : tf96Pc(ww, mw)}</b><small>${ww.toLocaleString('en-US')}/${mw.toLocaleString('en-US')}</small></span><span class="cc92-k${mo < min ? ' thin' : ''}"><span class="cc92-n">Doesn't</span><b>${mo < min ? 'N/A' : tf96Pc(wo, mo)}</b><small>${wo.toLocaleString('en-US')}/${mo.toLocaleString('en-US')}</small></span></div></div>`;
  }).join('');
}
/** The note under the split, shared by both views. */
function tf96Notes(D, min, cls) {
  const part = D && D.vs && D.vsFull < D.vsEvents;
  return `<p class="${cls || 'ms94-note'}"><span>Against the deck picked above only.</span> <span>0 is lists without the card. N/A means fewer than ${min} matches.</span> <span>Ties count as not won.</span> <span>Stronger players can favor one count, so read a gap as a lead, not proof.</span>${part ? ' <span>Cards run at more than one count fill in over the next few weekly updates.</span>' : ''}</p>`;
}

// ─── Meta Stats, Copy Counts tab ───
(function () {
  if (typeof cc94Html !== 'function') return;
  const _cc = cc94Html;
  cc94Html = function () {
    const h = _cc.apply(this, arguments);
    const MC = typeof mv92MC !== 'undefined' ? mv92MC : null;
    const cut = h.indexOf('<p class="mv92-arch">');
    if (!MC || cut < 0) return h;
    const decks = MC.decks.filter(d => d.copyEvents && Array.isArray(d.cards) && d.cards.some(c => Array.isArray(c[8]))).sort((a, b) => (b.lists || 0) - (a.lists || 0));
    const D = decks.find(d => d.id === cc94Deck) || decks[0];
    if (!D) return h;
    const pick = tf96Pick(MC, D.id, 'ms'), opp = tf96Cur(MC, D.id);
    if (!opp) return h.slice(0, cut) + pick + h.slice(cut);
    const min = +MC.copyMin || 20, rows = tf96Rows(D, opp[0], min);
    let body = `<p class="mv92-arch"><span>Lists</span> <b>${(D.lists || 0).toLocaleString('en-US')}</b></p>`;
    if (rows.length) body += tf96List(rows, min) + tf96Notes(D, min);
    else {
      if (tf96HasVs(MC)) body += `<p class="mu60-p">No card has two counts with enough matches against the deck picked above yet.</p>`;
      body += tf96Techs(MC, D, opp[0], min) + `<p class="ms94-note"><span>Ties count as not won.</span> <span>Stronger players can favor one card, so read a gap as a lead, not proof.</span></p>`;
    }
    return h.slice(0, cut) + pick + body + `<p class="ms94-note ms94-src">From online tournaments, updated weekly.</p>`;
  };
})();

// ─── Grade tab, Copy Count (the deck closest to yours) ───
(function () {
  if (typeof mv92CopyCount !== 'function') return;
  const _cc = mv92CopyCount;
  mv92CopyCount = function (deck) {
    const h = _cc.apply(this, arguments);
    const MC = typeof mv92MC !== 'undefined' ? mv92MC : null;
    if (!h || !MC) return h;
    const A = mv92Arch(deck);
    if (!A || !A.mc) return h;
    const cut = h.indexOf('</div>') + 6;   // after the section's one line (g-sec-i)
    if (cut < 6) return h;
    const pick = tf96Pick(MC, A.mc.id, 'g'), opp = tf96Cur(MC, A.mc.id);
    if (!opp) return h.slice(0, cut) + pick + h.slice(cut);
    const min = +MC.copyMin || 20, mine = mv92Mine(deck);
    const youOf = r => { const m = mine.get(mv92Key(r.name)); return m ? m.count : 0; };
    const rows = tf96Rows(A.mc, opp[0], min).filter(r => mine.has(mv92Key(r.name)));
    let body = '';
    if (rows.length) body = tf96List(rows, min, youOf) + tf96Notes(A.mc, min, 'mu60-f');
    else {
      if (tf96HasVs(MC)) body += `<p class="mu60-p">None of your cards has two counts with enough matches against the deck picked above yet.</p>`;
      body += tf96Techs(MC, A.mc, opp[0], min, youOf) + `<p class="mu60-f"><span>Ties count as not won.</span> <span>Stronger players can favor one card, so read a gap as a lead, not proof.</span></p>`;
    }
    return h.slice(0, cut) + pick + body + `</details>`;
  };
})();
/** Draws the Grade tab's Copy Count again after a pick, open. */
function tf96GradeRedraw() {
  try {
    const el = document.getElementById('cc92-sec');
    const deck = state.decks.find(d => d.id === state.activeDeckId);
    if (!el || !deck) return;
    const h = mv92CopyCount(deck);
    if (!h) return;
    el.insertAdjacentHTML('afterend', h);
    el.remove();
    const n = document.getElementById('cc92-sec');
    if (n) n.open = true;
    const s = document.getElementById('tf96-pick-g');
    if (s) s.focus();
  } catch (e) { console.warn('[tech finder]', e); }
}

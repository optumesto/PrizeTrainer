// ═══════════ 3.7.4: Table Tools ═══════════
// Mason, Dec 2026 (gap map): tools for paper games at the table. A coin flip (crypto.getRandomValues, a flip
// that turns plainly when the player asks for less motion), Flip 2 and Flip Until Tails, and the heads and
// tails of this visit. Damage for both players' Active and Bench (5 spots, or 8 when a card allows it), with
// +10, +50 and -10, and a Swap that moves a Benched Pokémon's damage to the Active Spot. The five Special
// Conditions on each Active Pokémon, as the rulebook has them: Asleep, Confused and Paralyzed replace each
// other, Burned and Poisoned sit beside them, and End Turn runs Pokémon Checkup in the rulebook's order
// (Poisoned, Burned, Asleep, Paralyzed). Prize cards for both players (6 to 0, tap to take), a turn counter
// with whose turn it is, Undo, and Reset with a confirm.
// Source for the Special Conditions and Checkup: Pokémon TCG Rulebook, Twilight Masquerade edition (2024),
// pp. 15 and 16 (rulings.json "conditions" and "checkup"). Rulebook only; no tournament rules are claimed.
// In game, so no ads. Card names never appear here. The table is kept in sessionStorage for this visit only
// and nothing is sent anywhere. The screen stays on while it is open where the browser allows it
// (navigator.wakeLock), and the lock is let go when the screen closes or the page is hidden.
// Display only: nothing here changes a grade.

const TT96_KEY = 'rd_table_v1';
const TT96_COND = ['asleep', 'burned', 'confused', 'paralyzed', 'poisoned'];
const TT96_CNAME = { asleep: 'Asleep', burned: 'Burned', confused: 'Confused', paralyzed: 'Paralyzed', poisoned: 'Poisoned' };
const TT96_ROT = ['asleep', 'confused', 'paralyzed'];   // the card is turned: only one of these at a time
const TT96_CTIP = {
  asleep: "Can't attack or retreat. At Checkup, flip a coin: heads, it wakes up.",
  burned: 'At Checkup, put 2 damage counters on it, then flip a coin: heads, it recovers.',
  confused: 'When it attacks, flip a coin: tails, the attack does nothing and it gets 3 damage counters.',
  paralyzed: "Can't attack or retreat. It ends at the Checkup after its owner's next turn.",
  poisoned: 'At Checkup, put 1 damage counter on it.',
};
const TT96_DMG_MAX = 990;
let tt96 = null, tt96Undo = [], tt96Lock = null, tt96Busy = false;

function tt96Side() { return { prizes: 6, bench8: false, act: { d: 0, c: {}, parT: 0 }, bench: [0, 0, 0, 0, 0, 0, 0, 0] }; }
function tt96Fresh() { return { v: 1, turn: 1, who: 'me', p: { me: tt96Side(), op: tt96Side() }, flips: [], last: null, chk: null }; }
function tt96Read() {
  try {
    const o = JSON.parse(sessionStorage.getItem(TT96_KEY) || 'null');
    if (o && o.v === 1 && o.p && o.p.me && o.p.op && Array.isArray(o.flips)) return o;
  } catch (_) {}
  return tt96Fresh();
}
function tt96Write() { try { sessionStorage.setItem(TT96_KEY, JSON.stringify(tt96)); } catch (_) {} }
/** Keep a copy of the table before a change, for Undo (this visit only, not saved). */
function tt96Snap() { tt96Undo.push(JSON.stringify(tt96)); if (tt96Undo.length > 40) tt96Undo.shift(); }

function openTableTools() {
  if (!tt96) tt96 = tt96Read();
  showScreen('table');
  tt96Render();
  tt96Wake();
}

// ── Coin ──
/** One fair coin: true is heads. */
function tt96Bit() {
  try { const a = new Uint8Array(1); crypto.getRandomValues(a); return (a[0] & 1) === 1; } catch (_) { return Math.random() < 0.5; }
}
const tt96Calm = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

/** mode: 1 one flip, 2 two flips, 't' until tails (at most 50). */
function tt96Flip(mode) {
  if (tt96Busy) return;
  const res = [];
  if (mode === 't') { for (let i = 0; i < 50; i++) { const h = tt96Bit(); res.push(h ? 'H' : 'T'); if (!h) break; } }
  else for (let i = 0; i < (mode === 2 ? 2 : 1); i++) res.push(tt96Bit() ? 'H' : 'T');
  tt96.flips = tt96.flips.concat(res).slice(-200);
  tt96.last = res;
  tt96Write();
  const coin = document.getElementById('tt96-coin');
  if (!coin || tt96Calm()) { tt96DrawCoin(); return; }
  tt96Busy = true;
  coin.classList.remove('tt96-spin'); void coin.offsetWidth; coin.classList.add('tt96-spin');
  document.querySelectorAll('.tt96-flipb').forEach(b => { b.disabled = true; });
  setTimeout(() => { tt96Busy = false; tt96DrawCoin(); }, 650);
}
const tt96Face = r => r === 'H' ? 'Heads' : 'Tails';
function tt96CoinHtml() {
  const last = tt96.last || [];
  const end = last[last.length - 1];
  const h = tt96.flips.filter(x => x === 'H').length, t = tt96.flips.length - h;
  let s = `<div class="tt96-coinrow"><div class="tt96-coin ${end === 'H' ? 'h' : end === 'T' ? 't' : ''}" id="tt96-coin" aria-live="polite"><span>${end ? tt96Face(end) : 'Coin'}</span></div>`;
  s += '<div class="tt96-flipbs">';
  s += '<button class="btn btn-primary tt96-flipb" onclick="tt96Flip(1)">Flip</button>';
  s += '<button class="btn tt96-flipb" onclick="tt96Flip(2)">Flip 2</button>';
  s += `<button class="btn tt96-flipb" onclick="tt96Flip('t')">Flip Until Tails</button>`;
  s += '</div></div>';
  if (last.length > 1) {
    const lh = last.filter(x => x === 'H').length;
    s += `<div class="tt96-res">${last.map(x => `<span class="tt96-r ${x === 'H' ? 'h' : 't'}">${tt96Face(x)}</span>`).join('')}</div>`;
    s += `<div class="tt96-tally"><span>Heads</span> <b>${lh}</b><i class="tt96-sep"></i><span>Tails</span> <b>${last.length - lh}</b></div>`;
  }
  if (tt96.flips.length) {
    s += `<div class="tt96-hist"><span class="tt96-hl">This Visit</span><span>Heads</span> <b>${h}</b><i class="tt96-sep"></i><span>Tails</span> <b>${t}</b></div>`;
    s += `<div class="tt96-dots" aria-hidden="true">${tt96.flips.slice(-30).map(x => `<i class="${x === 'H' ? 'h' : 't'}"></i>`).join('')}</div>`;
  }
  return s;
}
function tt96DrawCoin() { const b = document.getElementById('tt96-coinbox'); if (b) b.innerHTML = tt96CoinHtml(); }

// ── Table ──
function tt96Do(fn) { tt96Snap(); fn(); tt96Write(); tt96DrawBoard(); }
const tt96Clamp = n => Math.max(0, Math.min(TT96_DMG_MAX, n));
function tt96Dmg(who, slot, n) {
  tt96Do(() => {
    const P = tt96.p[who];
    if (slot === 'a') P.act.d = tt96Clamp(P.act.d + n); else P.bench[slot] = tt96Clamp(P.bench[slot] + n);
  });
}
function tt96Clear(who, slot) {
  tt96Do(() => {
    const P = tt96.p[who];
    if (slot === 'a') P.act = { d: 0, c: {}, parT: 0 }; else P.bench[slot] = 0;
  });
}
/** A Benched Pokémon and the Active Pokémon change places. Moving to the Bench ends Special Conditions. */
function tt96Swap(who, i) {
  tt96Do(() => {
    const P = tt96.p[who], d = P.act.d;
    P.act = { d: P.bench[i], c: {}, parT: 0 };
    P.bench[i] = d;
  });
}
function tt96Cond(who, k) {
  tt96Do(() => {
    const A = tt96.p[who].act;
    const on = !A.c[k];
    if (on && TT96_ROT.includes(k)) TT96_ROT.forEach(x => { delete A.c[x]; });
    if (on) A.c[k] = 1; else delete A.c[k];
    if (!A.c.paralyzed) A.parT = 0; else if (k === 'paralyzed') A.parT = tt96.turn;
  });
}
function tt96Bench8(who, on) { tt96Do(() => { tt96.p[who].bench8 = !!on; }); }
/** Tap a Prize card: one still down is taken, one already taken goes back. */
function tt96Prize(who, i) {
  tt96Do(() => {
    const P = tt96.p[who];
    P.prizes = Math.max(0, Math.min(6, i < P.prizes ? P.prizes - 1 : P.prizes + 1));
  });
}
function tt96First(who) { tt96Do(() => { tt96.who = who; }); }

/** Pokémon Checkup on both Active Pokémon, in the rulebook's order: Poisoned, Burned, Asleep, Paralyzed. */
function tt96Checkup() {
  const out = [];
  ['me', 'op'].forEach(who => {
    const A = tt96.p[who].act, C = A.c;
    if (C.poisoned) { A.d = tt96Clamp(A.d + 10); out.push([who, 'Poisoned: 1 damage counter']); }
    if (C.burned) {
      A.d = tt96Clamp(A.d + 20);
      if (tt96Bit()) { delete C.burned; out.push([who, 'Burned: 2 damage counters, then Heads, recovered']); }
      else out.push([who, 'Burned: 2 damage counters, then Tails, still Burned']);
    }
    if (C.asleep) {
      if (tt96Bit()) { delete C.asleep; out.push([who, 'Asleep: Heads, woke up']); }
      else out.push([who, 'Asleep: Tails, still Asleep']);
    }
    // Paralyzed ends at the Checkup after its owner's turn, once it has been Paralyzed since that turn began.
    if (C.paralyzed && tt96.who === who && A.parT < tt96.turn) { delete C.paralyzed; A.parT = 0; out.push([who, 'Paralyzed: ended']); }
  });
  return out;
}
function tt96EndTurn() {
  tt96Do(() => {
    const any = ['me', 'op'].some(w => Object.keys(tt96.p[w].act.c).length);
    tt96.chk = any ? { turn: tt96.turn, rows: tt96Checkup() } : null;
    tt96.turn++;
    tt96.who = tt96.who === 'me' ? 'op' : 'me';
  });
}
function tt96DoUndo() {
  const s = tt96Undo.pop();
  if (!s) return;
  try { tt96 = JSON.parse(s); } catch (_) { return; }
  tt96Write(); tt96Render();
}
async function tt96Reset() {
  const ok = typeof rdConfirm === 'function'
    ? await rdConfirm({ title: 'Reset the Table?', text: 'Damage, Special Conditions, Prize cards, the turn count and coin flips all go back to the start.', yes: 'Reset', no: 'Cancel', danger: true })
    : false;
  if (!ok) return;
  tt96Snap();
  tt96 = tt96Fresh();
  tt96Write();
  tt96Render();
}

const tt96Who = w => w === 'me' ? 'You' : 'Opponent';
function tt96SlotHtml(who, slot, d, label) {
  const a = slot === 'a', arg = a ? "'a'" : slot;
  let s = `<div class="tt96-slot${a ? ' act' : ''}${d ? ' hit' : ''}"><div class="tt96-st"><span class="tt96-sl">${label}</span>`;
  s += `<span class="tt96-d"><b>${d}</b><small>Damage</small></span></div><div class="tt96-btns">`;
  s += `<button class="tt96-b" onclick="tt96Dmg('${who}',${arg},-10)" aria-label="Take off 10 damage">-10</button>`;
  s += `<button class="tt96-b up" onclick="tt96Dmg('${who}',${arg},10)" aria-label="Add 10 damage">+10</button>`;
  s += `<button class="tt96-b up" onclick="tt96Dmg('${who}',${arg},50)" aria-label="Add 50 damage">+50</button>`;
  if (!a) s += `<button class="tt96-b sm" onclick="tt96Swap('${who}',${slot})" title="Swap with the Active Pokémon">Swap</button>`;
  s += `<button class="tt96-b sm" onclick="tt96Clear('${who}',${arg})" title="${a ? 'Clear damage and Special Conditions' : 'Clear damage'}">Clear</button>`;
  return s + '</div></div>';
}
function tt96SideHtml(who) {
  const P = tt96.p[who], A = P.act;
  let s = `<section class="tt96-side ${who}${tt96.who === who ? ' now' : ''}"><div class="tt96-sh"><h3>${tt96Who(who)}</h3>`;
  s += `<div class="tt96-pz"><span class="tt96-pzl">Prizes Left</span><b class="tt96-pzn">${P.prizes}</b></div></div>`;
  s += '<div class="tt96-pips">';
  for (let i = 0; i < 6; i++) {
    const down = i < P.prizes;
    s += `<button class="tt96-pip${down ? '' : ' took'}" onclick="tt96Prize('${who}',${i})" aria-label="${down ? 'Take a Prize card' : 'Put a Prize card back'}"></button>`;
  }
  s += '</div>';
  if (!P.prizes) s += '<p class="tt96-won">All Prize cards taken</p>';
  s += tt96SlotHtml(who, 'a', A.d, 'Active');
  s += '<div class="tt96-conds" role="group" aria-label="Special Conditions">';
  TT96_COND.forEach(k => { s += `<button class="tt96-c ${k}${A.c[k] ? ' on' : ''}" aria-pressed="${A.c[k] ? 'true' : 'false'}" onclick="tt96Cond('${who}','${k}')">${TT96_CNAME[k]}</button>`; });
  s += '</div>';
  const on = TT96_COND.filter(k => A.c[k]);
  if (on.length) s += `<ul class="tt96-tips">${on.map(k => `<li><b>${TT96_CNAME[k]}</b> <span>${TT96_CTIP[k]}</span></li>`).join('')}</ul>`;
  s += '<div class="tt96-bh"><span>Bench</span><div class="tt96-seg" role="group" aria-label="Bench size">';
  s += `<button class="${P.bench8 ? '' : 'on'}" aria-pressed="${!P.bench8}" onclick="tt96Bench8('${who}',0)">5 Spots</button>`;
  s += `<button class="${P.bench8 ? 'on' : ''}" aria-pressed="${P.bench8}" onclick="tt96Bench8('${who}',1)">8 Spots</button></div></div>`;
  s += '<div class="tt96-bench">';
  for (let i = 0; i < (P.bench8 ? 8 : 5); i++) s += tt96SlotHtml(who, i, P.bench[i], `<span>Bench</span> <span class="tt96-n">${i + 1}</span>`);
  return s + '</div></section>';
}
function tt96BoardHtml() {
  let s = `<div class="tt96-turn"><div class="tt96-tn"><span class="tt96-tl">Turn</span><b>${tt96.turn}</b></div>`;
  s += `<div class="tt96-tw">${tt96.who === 'me' ? 'Your Turn' : "Opponent's Turn"}</div>`;
  s += '<button class="btn btn-primary tt96-end" onclick="tt96EndTurn()">End Turn</button></div>';
  if (tt96.turn === 1) {
    s += '<div class="tt96-first"><span>Who Goes First?</span><div class="tt96-seg">';
    s += `<button class="${tt96.who === 'me' ? 'on' : ''}" onclick="tt96First('me')">You</button><button class="${tt96.who === 'op' ? 'on' : ''}" onclick="tt96First('op')">Opponent</button></div></div>`;
  }
  if (tt96.chk && tt96.chk.rows.length) {
    s += `<div class="tt96-chk"><div class="tt96-chh">Pokémon Checkup</div><ul>${tt96.chk.rows.map(([w, r]) => `<li><span class="tt96-cw">${tt96Who(w)}</span> <span>${r}</span></li>`).join('')}</ul></div>`;
  }
  s += `<div class="tt96-sides">${tt96SideHtml('me')}${tt96SideHtml('op')}</div>`;
  s += `<div class="tt96-acts"><button class="btn btn-sm" onclick="tt96DoUndo()"${tt96Undo.length ? '' : ' disabled'}>Undo</button>`;
  s += '<button class="btn btn-sm btn-danger" onclick="tt96Reset()">Reset</button></div>';
  return s;
}
function tt96DrawBoard() { const b = document.getElementById('tt96-board'); if (b) b.innerHTML = tt96BoardHtml(); }
function tt96Render() {
  const body = document.getElementById('table-body');
  if (!body) return;
  let s = '<div class="tt96">';
  s += `<section class="tt96-coinbox" id="tt96-coinbox">${tt96CoinHtml()}</section>`;
  s += `<div id="tt96-board">${tt96BoardHtml()}</div>`;
  s += '<details class="tt96-rules"><summary>Special Conditions</summary><ul>';
  s += '<li>Only the Active Pokémon can have them. They all end when it moves to the Bench or evolves.</li>';
  s += '<li>Asleep, Confused and Paralyzed replace each other. Burned and Poisoned can stay beside any of them.</li>';
  s += '<li>Pokémon Checkup comes between turns, in this order: Poisoned, Burned, Asleep, Paralyzed.</li>';
  TT96_COND.forEach(k => { s += `<li><b>${TT96_CNAME[k]}</b> <span>${TT96_CTIP[k]}</span></li>`; });
  s += '</ul><p class="tt96-src">Source: Pokémon TCG Rulebook, Twilight Masquerade edition (2024), pp. 15 and 16.</p></details>';
  s += '<p class="tt96-foot">For practice and casual games. At an event, use what your event allows.</p>';
  body.innerHTML = s + '</div>';
}

// ── The screen stays on while Table Tools is open ──
const tt96Open = () => { const el = document.getElementById('screen-table'); return !!(el && el.classList.contains('active')); };
async function tt96Wake() {
  try {
    if (tt96Lock || !navigator.wakeLock || document.visibilityState !== 'visible' || !tt96Open()) return;
    const l = await navigator.wakeLock.request('screen');
    if (!tt96Open()) { l.release().catch(() => {}); return; }
    tt96Lock = l;
    l.addEventListener('release', () => { if (tt96Lock === l) tt96Lock = null; });
  } catch (_) {}
}
function tt96Sleep() { const l = tt96Lock; tt96Lock = null; if (l) { try { l.release().catch(() => {}); } catch (_) {} } }
(function () {
  const el = typeof document !== 'undefined' && document.getElementById('screen-table');
  if (!el) return;
  try { new MutationObserver(() => { if (!tt96Open()) tt96Sleep(); }).observe(el, { attributes: true, attributeFilter: ['class'] }); } catch (_) {}
  // A hidden page loses the lock; take it again when the player comes back to the table.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tt96Wake(); });
})();

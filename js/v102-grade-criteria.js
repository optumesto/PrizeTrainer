// ═══════════ 3.11.0: three more things the grade looks at ═══════════
//   Weakness (Card Strength): how often this list's attackers hit the decks people play this week for Weakness, and
//     how often those decks hit it back. The types and Weaknesses come from the cards; how much each deck is played
//     comes from this week's events. No win rate is read, so Card Strength stays the cards alone.
//   Current matchups (Tournament Strength): the deck's win rate if it met this week's field, in place of its record
//     against whoever it happened to meet since the window opened (week-now.mjs works it out, once a week).
//   Your exact list (Tournament Strength): two lists of one deck no longer score the same. Each card count is read
//     against how that deck's lists did at that count (meta-cards.json, the numbers behind Copy Count).
// How much each one counts was set by testing it against results it had not seen: see G311. I also tested staying power
// (how often a list still attacks on turns 3 to 6 while its attackers are Knocked Out). It did not bring grades closer to
// results on either set, so it is not here.
const G311 = {
  // Points per unit of Weakness edge, and the most it can move Card Strength. Weakness decides single matchups, but
  // across a whole field it mostly cancels out, so it moves the grade a little.
  weak: 1.25, weakMax: 0.5,
  // Current matchups replace the overall record in full.
  week: 1,
  // Exact list: a count's record leans on the deck's own until it has many games (listK), the counts are added up
  // and scaled down (listF), since cards that come together are counted more than once, and the sum stops at listMax.
  // Set on the events before 8 Dec 2026 and checked on 8,476 lists of 46 decks from the 60 biggest events after it
  // (42,613 games). Read in full, the tenth of lists it rated highest won 9.5 more games in 100 than the tenth it rated
  // lowest. About half of that was the players: with each pilot's other results taken into account, half of it was left.
  // So listF and listMax are half of what the lists alone called for (0.25 and 0.05).
  listK: 400, listF: 0.125, listMax: 0.025, listGames: 300,
};
/** The field and matchup data, read from matchups.json. The grade check can set it on its own (cards alone). */
let g311Data = null;
function g311Src() { return g311Data || (typeof mu60Data !== 'undefined' ? mu60Data : null); }
const g311Types = o => { const out = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) { const v = +o[k]; if (/^[a-z]{4,10}$/.test(k) && v > 0 && v <= 1) out[k] = v; } return out; };
/** Checks the weekly rows of matchups.json ("now" of one deck, and the "types" table). */
function g311Now(n) {
  if (!n || typeof n !== 'object' || !Array.isArray(n.wr) || n.wr.length !== 2 || !n.wr.every(v => Number.isInteger(v) && v > 0 && v < 1000)) return null;
  const x = (Array.isArray(n.x) ? n.x : []).slice(0, 12).filter(r => Array.isArray(r) && r.length === 4 && mu60Id(r[0]) && r.slice(1).every(v => Number.isInteger(v) && v >= 0)).map(r => r.slice());
  return { s: Number.isInteger(n.s) && n.s >= 0 && n.s <= 1000 ? n.s : 0, wr: n.wr.slice(), x };
}
function g311TypeRows(t) {
  const out = {};
  if (t && typeof t === 'object') for (const k of Object.keys(t).slice(0, 200)) { const id = mu60Id(k), r = t[k]; if (id && r && typeof r === 'object') out[id] = { t: g311Types(r.t), w: g311Types(r.w) }; }
  return out;
}

// ── Weakness against the decks people play ───────────────────────────────
/**
 * What a list attacks with, by type, and what those attackers are Weak to: { t, w }, each type with its share. The
 * attackers are the main one (counted twice) and every other that hits for at least half of the best hit with 2 or
 * more copies, by copies and by how hard they hit. An attack that puts damage counters takes no Weakness, so it
 * brings no type. The same reading is used for the meta decks (tests/field-types.mjs), so both sides are alike.
 */
function g311Own(deck, via) {
  const by = new Map(), t = {}, w = {};
  ((via && via.reach) || []).forEach(r => { const o = by.get(r.name); if (!o || (r.eff || 0) > (o.eff || 0)) by.set(r.name, r); });
  const best = Math.max(0, ...[...by.values()].map(r => r.eff || 0));
  if (!best) return null;
  const mk = via.main ? String(via.main.key || via.main.name).toLowerCase() : '';
  const isM = r => r.name.toLowerCase() === mk;
  let A = [...by.values()].filter(r => (r.eff || 0) * 2 >= best && (r.qty >= 2 || isM(r)));
  if (!A.length) A = [[...by.values()].sort((a, b) => (b.eff || 0) - (a.eff || 0))[0]];
  const cardOf = r => (deck.cards || []).find(c => c && c.supertype && c.name === r.name && cardCategory(c) === 'pokemon');
  let all = 0;
  for (const r of A) {
    const c = cardOf(r); if (!c) continue;
    const v = Math.min(4, r.qty || 1) * (r.eff / best) * (isM(r) ? 2 : 1);
    all += v;
    const at = !r.copy && (c.attacks || []).find(a => a.name === r.atk);
    const counters = !!(at && !/\d/.test(String(at.pd || '')) && /damage counters?/i.test(at.text || ''));
    const ty = String((c.types || [])[0] || '').toLowerCase(), wk = String(c.weak || '').toLowerCase();
    if (ty && !counters) t[ty] = (t[ty] || 0) + v;
    if (wk) w[wk] = (w[wk] || 0) + v;
  }
  if (!all) return null;
  for (const o of [t, w]) for (const k of Object.keys(o)) o[k] = Math.round(100 * o[k] / all) / 100;
  return { t, w };
}
const g311Hit = (t, w) => Object.keys(t).reduce((a, k) => a + t[k] * (w[k] || 0), 0);
/** The Weakness edge over this week's field, in points of Card Strength, with the decks that made it. */
function g311Weak(deck, via) {
  const data = g311Src();
  if (!data || !data.types || deck.format === 'expanded' || deck.format === 'prerelease') return null;
  const own = g311Own(deck, via);
  if (!own) return null;
  let sum = 0, all = 0, hitS = 0, hurtS = 0; const rows = [];
  for (const d of data.decks) {
    const s = d.now ? d.now.s : 0, f = data.types[d.id];
    if (!s) continue;
    all += s;
    if (!f) continue;
    const hit = g311Hit(own.t, f.w), hurt = g311Hit(f.t, own.w);
    sum += s * (hit - hurt); hitS += s * hit; hurtS += s * hurt;
    if (d.id !== 'other') rows.push({ name: d.name, s, hit, hurt });
  }
  if (!all) return null;
  const top = k => rows.filter(r => r[k] >= 0.5 && r[k] > r[k === 'hit' ? 'hurt' : 'hit']).sort((a, b) => b.s * b[k] - a.s * a[k]);
  const list = k => { const r = top(k); return { names: r.slice(0, 3).map(x => x.name), share: Math.round(r.reduce((a, x) => a + x.s, 0) / all * 100) }; };
  return { d: gClamp(G311.weak * sum / all, -G311.weakMax, G311.weakMax), own, hit: list('hit'), hurt: list('hurt'),
    pc: [Math.round(100 * hitS / all), Math.round(100 * hurtS / all)] };
}

// ── The exact list ───────────────────────────────────────────────────────
/** Per card: how each count's record compares with the deck's own, pulled toward it, so an average list of the deck
 *  adds up to 0 (from a meta-cards.json row). Each count is [copies, ten thousandths of a win]. */
function g311Counts(d) {
  if (!d || !Array.isArray(d.rec) || !Array.isArray(d.cards)) return null;
  const n = d.rec[0] + d.rec[1] + d.rec[2];
  if (!(n >= G311.listGames)) return null;
  const mu = d.rec[0] / n, out = [];
  for (const c of d.cards) {
    if (!Array.isArray(c) || !Array.isArray(c[8])) continue;
    const r = c[8].filter(x => Array.isArray(x) && x[2] > 0).map(x => [x[0], (x[1] + G311.listK * mu) / (x[2] + G311.listK) - mu, x[2]]);
    if (r.length < 2) continue;
    const avg = r.reduce((a, x) => a + x[1] * x[2], 0) / r.reduce((a, x) => a + x[2], 0);
    out.push([String(c[0]), r.map(x => [x[0], Math.round(1e4 * (x[1] - avg))])]);
  }
  return out.length ? out : null;
}
/** What this list's counts add to or take off the deck's win rate: { d (0.01 is one win in 100 games), up, down }. */
function g311List(deck, id) {
  const T = typeof g88Data !== 'undefined' && g88Data && g88Data.e[id] && g88Data.e[id][4];
  if (!Array.isArray(T) || !T.length) return null;
  const have = new Map();
  for (const c of deck.cards || []) { const k = g76Key(c.name); have.set(k, (have.get(k) || 0) + (+c.count || 0)); }
  let sum = 0; const rows = [];
  for (const [name, r] of T) {
    const q = have.get(g76Key(name)) || 0;
    // A count nobody has played reads as the nearest one that was.
    const x = r.slice().sort((a, b) => Math.abs(a[0] - q) - Math.abs(b[0] - q))[0];
    if (!x) continue;
    const v = x[1] / 1e4 * G311.listF;
    sum += v;
    if (x[0] === q) rows.push({ name, q, v });
  }
  const pick = s => rows.filter(x => s * x.v >= 0.0005).sort((a, b) => s * (b.v - a.v)).slice(0, 3);
  return { d: gClamp(sum, -G311.listMax, G311.listMax), up: pick(1), down: pick(-1) };
}

// ── Tournament Strength, part by part ────────────────────────────────────
/** The results score of an index (100 is an average deck), the same line g68Strength uses. */
const g311Score = idx => gClamp(G68_MID + (idx < 100 ? G68_SLOPE_LO : G68_SLOPE) * (idx - 100), 3, 10);
/** Tournament Strength for this list: the deck's record, then this week's field, then its own card counts. */
function g311Tour(st, deck, arch, m) {
  const out = { rec: g311Score(st.idx0 != null ? st.idx0 : st.idx), week: st.score, score: st.score, now: st.now || null, list: null };
  // A list built around another Pokemon only borrows this deck's results (g68Own), so its counts are not read.
  if (!(m && !m.own && (m.pick || m.known || m.score >= G88_MATCH)) || !(st.wrUsed > 0)) return out;
  const L = g311List(deck, arch.id);
  if (!L) return out;
  out.list = L;
  out.score = g311Score(st.idx * Math.sqrt(Math.max(0.2, 1 + L.d / st.wrUsed)));
  return out;
}

// ── What the player reads ────────────────────────────────────────────────
const g311Fmt = d => Math.abs(d) < 0.05 ? '0' : (d > 0 ? '+' : '\u2212') + Math.abs(d).toFixed(1);
const g311Names = a => a.map(n => `<span data-no-tr>${esc(n)}</span>`).join(', ');
const g311Pct = v => (v / 10).toFixed(1) + '%';
const g311Li = (v, cls, body) => `<li><b class="${cls}">${v}</b><span>${body}</span></li>`;
const g311Cls = d => d <= -0.05 ? 'dn' : d >= 0.05 ? 'up' : '';
/** The Weakness part of the sum under the grade, in tenths, so the sum adds up as shown. */
const g311WeakPts = R => { const k = R && R.steps && R.steps.weak; return k ? gR1(k.d) : 0; };
/** Card Strength: what Weakness did to it, and against which decks. */
function g311WeakHtml(R) {
  const k = R && R.steps && R.steps.weak;
  if (!k) return '';
  const d = gR1(k.d), side = (x, a, none) => x.names.length
    ? `<span>${a}</span> ${g311Names(x.names)}. <span>Decks like these make up ${x.share}% of what people play this week.</span>` : `<span>${none}</span>`;
  return `<details class="g29-fold g67-why" id="g311-weak"><summary><span class="r38-t"><span>Weakness This Week</span><span class="r38-line"><b>${g311Fmt(d)}</b> <span>Card Strength</span></span></span></summary>
    <p>Weakness doubles an attack's damage. Your cards decide who you hit for it, and this week's events only say how often you meet each deck.</p>
    <ul>${g311Li(g311Fmt(d), g311Cls(d), `<span>Your main attackers hit ${k.pc[0]}% of this week's decks for Weakness, and ${k.pc[1]}% hit them for it. Every 8% between the two is worth 0.1 of Card Strength.</span>`)}
    ${g311Li('x2', '', side(k.hit, 'You hit for Weakness:', 'Your main attackers hit few of this week\'s decks for Weakness.'))}
    ${g311Li('x2', '', side(k.hurt, 'You get hit for it by:', 'Few of this week\'s decks hit your main attackers for Weakness.'))}</ul>
    <p>Most of this evens out over a whole event, so it moves the score by ${G311.weakMax} at most.</p></details>`;
}
/** Tournament Strength: the deck's record, this week's field and this list's own counts, with what each one did. */
function g311TourHtml(R) {
  const t = R && R.tour, b = t && t.by;
  if (!b || t.score == null) return '';
  const rec = gR1(b.rec), week = gR1(gR1(b.week) - rec), all = gR1(b.score), list = gR1(all - rec - week);
  const L = b.list, rows = [];
  rows.push(g311Li(rec.toFixed(1), '', `<strong>Record</strong>. <span>Wins and finishes of every list of this deck at events. 8.0 is an average deck.</span>`));
  if (b.now) {
    const x = b.now.x.slice().sort((p, q) => q[2] - p[2]), hi = x[0], lo = x[x.length - 1];
    const nm = r => { const d = g311Src() && g311Src().decks.find(o => o.id === r[0]); return `<span data-no-tr>${esc(d ? d.name : r[0])}</span> <span>${g311Pct(r[2])}</span>`; };
    rows.push(g311Li(g311Fmt(week), g311Cls(week), `<strong>Current Matchups</strong>. <span>Against the decks people play this week it wins ${g311Pct(b.now.wr[0])}, and ${g311Pct(b.now.wr[1])} against every deck it met.</span>` +
      (hi && lo && hi !== lo ? ` <span>Best common matchup:</span> ${nm(hi)}. <span>Worst:</span> ${nm(lo)}.` : '') +
      ` <span>These read online games only, count games since the newest set three times and lean toward 50% while games are few, so they can differ from the other win rates on this page.</span>`));
  }
  if (L) {
    const say = a => a.map(r => `<span data-no-tr>${r.q} ${esc(r.name)}</span>`).join(', ');
    const p = L.d * 200; // what those lists won by: the grade counts half of it (see listF)
    rows.push(g311Li(g311Fmt(list), g311Cls(list), `<strong>Your Exact List</strong>. <span>${Math.abs(p) < 0.05 ? 'Lists with your card counts win about as often as the rest.' : p > 0 ? `Lists with your card counts win about ${p.toFixed(1)} more games in 100 than the rest.` : `Lists with your card counts win about ${Math.abs(p).toFixed(1)} fewer games in 100 than the rest.`}${Math.abs(p) < 0.05 ? '' : ' The grade counts half of that, and a change under 0.05 shows as 0.'}</span>` +
      (L.up.length ? ` <span>Helping most:</span> ${say(L.up)}.` : '') + (L.down.length ? ` <span>Costing most:</span> ${say(L.down)}.` : '')));
  } else rows.push(g311Li('0', '', `<strong>Your Exact List</strong>. <span>Not read: there are too few games for this deck, or your list is too far from it.</span>`));
  return `<details class="g29-fold g67-why" id="g311-tour"><summary><span class="r38-t"><span>Why Tournament Strength is ${all.toFixed(1)}</span><span class="r38-line"><span>Results for</span> <span data-no-tr>${esc(t.name)}</span></span></span></summary>
    <p>It starts with the deck's record. This week's decks and your own card counts move it from there.</p>
    <ul>${rows.join('')}</ul></details>`;
}

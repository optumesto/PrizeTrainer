// ═══════════ 3.11.0: four more things the grade looks at ═══════════
//   Weakness (Card Strength): how often this list's attackers hit the decks people play this week for Weakness, and
//     how often those decks hit it back. The types and Weaknesses come from the cards; how much each deck is played
//     comes from this week's events. No win rate is read, so Card Strength stays the cards alone.
//   Current matchups (Tournament Strength): the deck's win rate if it met this week's field, in place of its record
//     against whoever it happened to meet since the window opened (week-now.mjs works it out, once a week).
//   Your exact list (Tournament Strength): two lists of one deck no longer score the same. Each card count is read
//     against how that deck's lists did at that count (meta-cards.json, the numbers behind Copy Count).
//   Staying power (off): how often the list still attacks on turns 3 to 6 while its attackers are Knocked Out.
// How much each one counts was set by testing it against results it had not seen: see G311.
const G311 = {
  // Points per unit of Weakness edge, and the most it can move Card Strength. Weakness decides single matchups, but
  // across a whole field it mostly cancels out, so it moves the grade a little.
  weak: 1.25, weakMax: 0.5,
  // Current matchups replace the overall record in full.
  week: 1,
  // Exact list: a count's record leans on the deck's own until it has many games (listK), the counts are added up
  // and scaled down (listF), since cards that come together are counted more than once, and the sum stops at listMax.
  listK: 400, listF: 0.35, listMax: 0.03, listGames: 1000,
  // Staying power did not bring grades closer to results on either set, so it counts for nothing. Above 0 turns it on.
  stay: 0,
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
  let sum = 0, all = 0; const rows = [];
  for (const d of data.decks) {
    const s = d.now ? d.now.s : 0, f = data.types[d.id];
    if (!s) continue;
    all += s;
    if (!f) continue;
    const hit = g311Hit(own.t, f.w), hurt = g311Hit(f.t, own.w);
    sum += s * (hit - hurt);
    if (d.id !== 'other') rows.push({ name: d.name, s, hit, hurt });
  }
  if (!all) return null;
  const top = k => rows.filter(r => r[k] >= 0.5 && r[k] > r[k === 'hit' ? 'hurt' : 'hit']).sort((a, b) => b.s * b[k] - a.s * a[k]);
  const list = k => { const r = top(k); return { names: r.slice(0, 3).map(x => x.name), share: Math.round(r.reduce((a, x) => a + x.s, 0) / all * 100) }; };
  return { d: gClamp(G311.weak * sum / all, -G311.weakMax, G311.weakMax), own, hit: list('hit'), hurt: list('hurt') };
}

// ── The exact list ───────────────────────────────────────────────────────
/** Per card: how each count's record compares with the deck's own, pulled toward it (from a meta-cards.json row). */
function g311Counts(d) {
  if (!d || !Array.isArray(d.rec) || !Array.isArray(d.cards)) return null;
  const n = d.rec[0] + d.rec[1] + d.rec[2];
  if (!(n >= G311.listGames)) return null;
  const mu = d.rec[0] / n, out = [];
  for (const c of d.cards) {
    if (!Array.isArray(c) || !Array.isArray(c[8])) continue;
    const r = c[8].filter(x => Array.isArray(x) && x[2] > 0).map(x => [x[0], Math.round(1e4 * ((x[1] + G311.listK * mu) / (x[2] + G311.listK) - mu)), x[2]]);
    if (r.some(x => Math.abs(x[1]) >= 10)) out.push([String(c[0]), r]);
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
  if (!(m && (m.pick || m.known || m.score >= G88_MATCH)) || !(st.wrUsed > 0)) return out;
  const L = g311List(deck, arch.id);
  if (!L) return out;
  out.list = L;
  out.score = g311Score(st.idx * Math.sqrt(Math.max(0.2, 1 + L.d / st.wrUsed)));
  return out;
}

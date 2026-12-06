// What each meta deck's lists run, card by card, for RdyDeck's deck builder (meta-cards.json).
//
// refresh-matchups.mjs reads each event's standings and pairings once. cardDigest() boils one event
// down to card counts per deck, and buildMetaCards() sums the events in the window into the file the
// builder reads. Nothing here feeds the grade: the grade keeps reading builder.json and matchups.json.
//
// Per deck the file holds:
// - cards: what its top lists run (the top quarter of each event, at least the top 16), from the
//   events since the newest set came out when there are enough of them, else from the whole window.
//   [name, set, number, part P/T/E, usual count, average count when run, share of lists that run it,
//   [[count, share of the lists that run it at that count], ...]]
// - trend: how the share of all its lists that run a card moved, the earlier part of the window
//   against the last two weeks. [name, part, earlier share, recent share]
// - techs: per opponent, cards whose lists won more often against it than lists without them.
//   [name, part, wins with, matches with, wins without, matches without]. A win is a win and a
//   tie is a match that is not a win, the same as matchups.json.
// - rec, copyEvents and cards[i][8]: the record at each count of a card against every other deck.
// - vs (3.7.4, Tech Finder): the same per opponent. vs[opponent] = [[place of the card in cards,
//   count, wins, matches, count, wins, matches, ...], ...], 0 is lists without the card. A card is
//   kept for an opponent only when two or more of its counts have COPY_MIN matches against it.
//   vsEvents is how many events it comes from, vsFull how many of those have every count (qv 2):
//   until earlier events are read again, cards run at two or more counts in an event leave it out.

const r2 = x => Math.round(x * 100) / 100;
const clean = (v, max) => String(v == null ? '' : v).replace(/[<>`\u0000-\u001f]/g, '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim().slice(0, max);
const slug = v => clean(v, 60).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
const BASIC_E = /^(?:basic\s+)?(grass|fire|water|lightning|psychic|fighting|darkness|metal)\s+energy$/i;
/** One name per card: "Basic Fire Energy" and "Fire Energy" are the same card. */
const nameOf = n => { const m = String(n).match(BASIC_E); return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() + ' Energy' : clean(n, 60); };
const PART = { pokemon: 'P', trainer: 'T', energy: 'E' };
const add = (a, b) => { a[0] += b[0]; a[1] += b[1]; a[2] += b[2]; return a; };

export const CARD_VERSION = 2;
// 3.6.33: digests with copy count records carry qv. Older ones still count for everything else and
// are read again a few a run (or all at once by a card data run) to fill the copy counts in.
// 3.7.4 (Tech Finder): qv 2 adds o, the record at each count per opponent for cards run at two or
// more counts. qv 1 digests still give copy counts, and per opponent counts for the other cards.
export const COPY_VERSION = 2;
const Q_FROM = 1;           // qv with q (copy counts against every deck)
const O_FROM = 2;           // qv with o (copy counts per opponent, cards run at 2 or more counts)

/** A Limitless decklist as Map(name -> { part, n, print }), or null when it is not 60 cards. */
function listOf(dl) {
  if (!dl || typeof dl !== 'object') return null;
  const m = new Map();
  let total = 0;
  for (const part of ['pokemon', 'trainer', 'energy']) {
    if (!Array.isArray(dl[part])) continue;
    for (const c of dl[part]) {
      const n = nameOf(c && c.name), k = Number(c && c.count);
      if (!n || !Number.isInteger(k) || k < 1 || k > 60) return null;
      total += k;
      const set = /^[A-Za-z0-9-]{2,8}$/.test(String(c.set || '')) ? String(c.set).toUpperCase() : '';
      const num = /^[A-Za-z0-9]{1,8}$/.test(String(c.number || '')) ? String(c.number) : '';
      const e = m.get(n) || { part: PART[part], n: 0, prints: {} };
      e.n += k;
      if (set && num) e.prints[set + ' ' + num] = (e.prints[set + ' ' + num] || 0) + k;
      m.set(n, e);
    }
  }
  return total === 60 ? m : null;
}

const V_OPPS = 12;          // per event, records are kept against its most played decks only

/**
 * One event, card by card, kept small: k is the event's card names and p their parts (P/T/E), one
 * letter each, and cards are kept as their place in k.
 * decks[id] = { n: [lists, top lists], c: [[card, lists, copies, { count: top lists at that count }, print]],
 * v: { opponent: [[w, l, t], [card, w, l, t], ...] } }. The first record in v is the deck's own against
 * that opponent; a card is left out when every list of the deck in this event runs it (its record is
 * the deck's). Records are kept for decks with 2 or more lists, against the event's most played decks.
 * Since 3.6.33 (qv), a deck with 2 or more lists also has r: [w, l, t] against every other deck, and
 * q: [[card, [count, w, l, t], ...]] for cards whose count differs between its lists (0 is the rest).
 * Since 3.7.4 (qv 2), o: { opponent: [[card, count, w, l, t, count, w, l, t, ...], ...] } against the
 * same opponents as v, for cards whose lists run them at two or more counts (q has 2 or more rows).
 * The card's highest count in q is left out: it is the card's record in v less these rows. Lists
 * without the card are the deck's record in v less the card's. A card at one count needs no o: its
 * record in v is that count's.
 */
export function cardDigest(t, standings, pairings) {
  const players = standings.length;
  const topCut = Math.max(16, Math.round(players / 4));
  const lists = new Map();   // player -> { id, list }
  const k = [], ki = new Map();
  let p = '';
  const idx = (name, part) => { if (!ki.has(name)) { ki.set(name, k.length); k.push(name); p += part; } return ki.get(name); };
  const raw = {};
  for (const s of standings) {
    const id = slug(s && s.deck && s.deck.id), player = String(s && s.player || '');
    if (!id || id === 'other' || !player) continue;
    const list = listOf(s.decklist);
    if (!list) continue;
    lists.set(player, { id, list });
    const d = raw[id] || (raw[id] = { n: [0, 0], c: new Map(), v: {}, r: [0, 0, 0], q: new Map() });
    const place = Number(s.placing);
    const top = Number.isInteger(place) && place >= 1 && place <= topCut;
    d.n[0]++; if (top) d.n[1]++;
    for (const [name, e] of list) {
      const i = idx(name, e.part);
      const c = d.c.get(i) || (d.c.set(i, [i, 0, 0, {}, {}, new Set()]), d.c.get(i));
      c[1]++; c[2] += e.n; c[5].add(e.n);
      if (top) c[3][e.n] = (c[3][e.n] || 0) + 1;
      for (const [pr, n] of Object.entries(e.prints)) c[4][pr] = (c[4][pr] || 0) + n;
    }
  }
  if (!lists.size) return null;
  const big = new Set(Object.keys(raw).sort((a, b) => raw[b].n[0] - raw[a].n[0]).slice(0, V_OPPS));

  const decided = (pairings || []).filter(x => x && x.player1 && x.player2 && x.winner !== -1 && x.winner != null);
  const withGames = decided.filter(x => x.games && typeof x.games === 'object' && Object.keys(x.games).length).length;
  const recordsGames = decided.length > 0 && withGames >= decided.length * 0.5;
  const side = (me, opp, r) => {
    if (!me || !opp || me.id === opp.id || !big.has(opp.id)) return;
    const d = raw[me.id];
    if (d.n[0] < 2) return;
    const v = d.v[opp.id] || (d.v[opp.id] = { _: [0, 0, 0], c: new Map(), q: new Map() });
    add(v._, r);
    for (const [name, e] of me.list) {
      const i = ki.get(name);
      // 3.7.4: the record at each count, kept for o below.
      const m = v.q.get(i) || (v.q.set(i, new Map()), v.q.get(i));
      add(m.get(e.n) || (m.set(e.n, [0, 0, 0]), m.get(e.n)), r);
      if (d.c.get(i)[1] === d.n[0]) continue;   // every list of this deck runs it: its record is the deck's
      add(v.c.get(i) || (v.c.set(i, [0, 0, 0]), v.c.get(i)), r);
    }
  };
  // 3.6.33, copy counts: each deck's record against every other deck (mirrors left out), and per
  // card the record at each count its lists ran. Only cards whose count differs between lists are kept.
  const count = (me, opp, r) => {
    if (!me || !opp || me.id === opp.id) return;
    const d = raw[me.id];
    if (d.n[0] < 2) return;
    add(d.r, r);
    for (const [name, e] of me.list) {
      const i = ki.get(name);
      const m = d.q.get(i) || (d.q.set(i, new Map()), d.q.get(i));
      add(m.get(e.n) || (m.set(e.n, [0, 0, 0]), m.get(e.n)), r);
    }
  };
  for (const x of decided) {
    if (recordsGames && !(x.games && Object.keys(x.games).length)) continue;
    const a = lists.get(String(x.player1)), b = lists.get(String(x.player2));
    const w = String(x.winner);
    let r;
    if (w === String(x.player1)) r = [1, 0, 0];
    else if (w === String(x.player2)) r = [0, 1, 0];
    else if (w === '0') r = [0, 0, 1];
    else continue;
    side(a, b, r);
    side(b, a, [r[1], r[0], r[2]]);
    count(a, b, r);
    count(b, a, [r[1], r[0], r[2]]);
  }
  const decks = {};
  for (const [id, d] of Object.entries(raw)) {
    const v = {};
    for (const [opp, x] of Object.entries(d.v)) v[opp] = [x._, ...[...x.c].map(([i, r]) => [i, ...r])];
    const q = [];
    for (const [i, m] of d.q) {
      const c = d.c.get(i);
      if (c[1] === d.n[0] && c[5].size < 2) continue;   // every list runs the same count: its record is the deck's
      q.push([i, ...[...m].sort((a, b) => a[0] - b[0]).map(([n, r]) => [n, ...r])]);
    }
    decks[id] = {
      n: d.n,
      c: [...d.c.values()].map(c => [c[0], c[1], c[2], c[3], Object.entries(c[4]).sort((a, b) => b[1] - a[1])[0]?.[0] || '']),
      v,
    };
    if (d.r[0] + d.r[1] + d.r[2]) {
      decks[id].r = d.r; decks[id].q = q;
      // 3.7.4: per opponent counts for cards run at two or more counts, all but the highest.
      const o = {};
      for (const [opp, x] of Object.entries(d.v)) {
        const rows = [];
        for (const [i, m] of x.q) {
          const all = d.q.get(i);
          if (!all || all.size < 2) continue;
          const top = Math.max(...all.keys()), flat = [];
          for (const [n, r] of [...m].sort((a, b) => a[0] - b[0])) if (n !== top) flat.push(n, ...r);
          if (flat.length) rows.push([i, ...flat]);
        }
        if (rows.length) o[opp] = rows;
      }
      if (Object.keys(o).length) decks[id].o = o;
    }
  }
  return { id: String(t.id), date: new Date(t.date).toISOString().slice(0, 10), players, cv: CARD_VERSION, qv: COPY_VERSION, k, p, decks };
}

const MIN_TOP = 8;          // top lists a deck needs to get cards in the file
const CUR_TOP = 24;         // top lists since the newest set before only those are used
const MIN_SHARE = 0.05;     // cards fewer of its top lists run are left out
const MAX_CARDS = 70;
const RECENT_DAYS = 14;     // the trend's recent part: the last two weeks of events
const TREND_LISTS = 20;     // lists each part needs for a trend
const TREND_MOVE = 0.1;     // a share has to move this much to count as rising or falling
const TECH_MIN = 25;        // matches with and without a card before its record counts
const TECH_EDGE = 0.03;     // win rate with it at least this much higher
const TECH_Z = 1.28;        // and unlikely to be chance alone (one sided, about 90%)
const TECH_MAX = 6;
const TECH_SHARE = 0.6;      // a card most lists run is a staple, not a tech
const COPY_MIN = 20;        // matches a count needs before the app shows its win rate (fewer show N/A)
const WEEK = 7;             // What's Changing: the last 7 days of events against the 7 before
const WEEK_LISTS = 150;     // lists each week needs
const WEEK_DECK = 0.005;    // a deck's share has to move this much (half a point)
const WEEK_CARD = 0.03;     // a card's share of all lists has to move this much
const WEEK_MAX = 12;

const KI = new WeakMap();
/** An event's card names to their place in k, made once per event. */
const kiOf = e => { let m = KI.get(e); if (!m) KI.set(e, m = new Map(e.k.map((n, i) => [n, i]))); return m; };

/**
 * meta-cards.json from the card digests of the window's events.
 * opts: { since, newest (set release day), from (set name of the window start), newestName, cols: opponent ids, names: { id: name } }
 */
export function buildMetaCards(events, opts) {
  const ev = events.filter(e => e && e.cv === CARD_VERSION).sort((a, b) => a.date.localeCompare(b.date));
  if (!ev.length) return null;
  const last = ev[ev.length - 1].date;
  const recentFrom = new Date(Date.parse(last) - (RECENT_DAYS - 1) * 86400000).toISOString().slice(0, 10);
  const ids = new Set();
  ev.forEach(e => Object.keys(e.decks).forEach(id => ids.add(id)));
  const decks = [];
  for (const id of ids) {
    const mine = ev.filter(e => e.decks[id]);
    const cur = opts.newest ? mine.filter(e => e.date >= opts.newest) : [];
    const topOf = es => es.reduce((a, e) => a + e.decks[id].n[1], 0);
    const useCur = topOf(cur) >= CUR_TOP;
    const basis = useCur ? cur : mine;
    const tops = topOf(basis);
    if (tops < MIN_TOP) continue;
    // Cards: what the top lists run.
    const t = new Map();
    for (const e of basis) for (const c of e.decks[id].c) {
      const name = e.k[c[0]];
      const x = t.get(name) || { part: e.p[c[0]], hist: {}, prints: {} };
      for (const [k, n] of Object.entries(c[3])) x.hist[k] = (x.hist[k] || 0) + n;
      if (c[4]) x.prints[c[4]] = (x.prints[c[4]] || 0) + c[2];
      t.set(name, x);
    }
    const cards = [];
    for (const [name, x] of t) {
      const runs = Object.values(x.hist).reduce((a, n) => a + n, 0);
      if (!runs || runs / tops < MIN_SHARE) continue;
      const copies = Object.entries(x.hist).reduce((a, [k, n]) => a + k * n, 0);
      const hist = Object.entries(x.hist).map(([k, n]) => [+k, r2(n / runs)]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
      const print = (Object.entries(x.prints).sort((a, b) => b[1] - a[1])[0] || [''])[0].split(' ');
      cards.push([name, print[0] || '', print[1] || '', x.part, hist[0][0], r2(copies / runs), r2(runs / tops), hist]);
    }
    cards.sort((a, b) => b[6] - a[6] || b[4] - a[4] || a[0].localeCompare(b[0]));
    if (!cards.length) continue;
    const all = mine.reduce((a, e) => a + e.decks[id].n[0], 0);

    // Trend: every list, the earlier part of the window against the last two weeks.
    const part = es => {
      const n = es.reduce((a, e) => a + e.decks[id].n[0], 0), runs = new Map(), parts = new Map();
      for (const e of es) for (const c of e.decks[id].c) { const name = e.k[c[0]]; runs.set(name, (runs.get(name) || 0) + c[1]); parts.set(name, e.p[c[0]]); }
      return { n, runs, parts };
    };
    const early = part(mine.filter(e => e.date < recentFrom)), late = part(mine.filter(e => e.date >= recentFrom));
    let trend = null;
    if (early.n >= TREND_LISTS && late.n >= TREND_LISTS) {
      const moves = [];
      for (const name of new Set([...early.runs.keys(), ...late.runs.keys()])) {
        const a = (early.runs.get(name) || 0) / early.n, b = (late.runs.get(name) || 0) / late.n;
        if (Math.abs(b - a) >= TREND_MOVE) moves.push([name, early.parts.get(name) || late.parts.get(name), r2(a), r2(b)]);
      }
      moves.sort((x, y) => Math.abs(y[3] - y[2]) - Math.abs(x[3] - x[2]) || x[0].localeCompare(y[0]));
      trend = { early: early.n, late: late.n, cards: moves.slice(0, 24) };
    }

    // Techs: per opponent, cards whose lists did better against it than lists without them.
    const shareOf = new Map(cards.map(c => [c[0], c[6]]));
    const techs = {};
    for (const opp of opts.cols || []) {
      if (opp === id || opp === 'other') continue;
      const total = [0, 0, 0], withC = new Map(), parts = new Map();
      for (const e of mine) {
        const d = e.decks[id], v = d.v[opp];
        if (!v) continue;
        const own = v[0], by = new Map(v.slice(1).map(x => [x[0], x.slice(1)]));
        add(total, own);
        for (const c of d.c) {
          const name = e.k[c[0]];
          parts.set(name, e.p[c[0]]);
          const r = by.get(c[0]) || (c[1] === d.n[0] ? own : null);
          if (r) add(withC.get(name) || (withC.set(name, [0, 0, 0]), withC.get(name)), r);
        }
      }
      const m = total[0] + total[1] + total[2];
      if (m < TECH_MIN * 2) continue;
      const out = [];
      for (const [name, w] of withC) {
        const mw = w[0] + w[1] + w[2], mo = m - mw, wo = total[0] - w[0];
        if (mw < TECH_MIN || mo < TECH_MIN) continue;
        if (mw / m > TECH_SHARE || (shareOf.get(name) || 0) > TECH_SHARE) continue;
        const pw = w[0] / mw, po = wo / mo, p = total[0] / m;
        const se = Math.sqrt(p * (1 - p) * (1 / mw + 1 / mo));
        if (pw - po < TECH_EDGE || !se || (pw - po) / se < TECH_Z) continue;
        out.push([name, parts.get(name), w[0], mw, wo, mo, (pw - po) / se]);
      }
      out.sort((a, b) => b[6] - a[6]);
      techs[opp] = { rec: total, cards: out.slice(0, TECH_MAX).map(x => x.slice(0, 6)) };
    }
    // Copy counts: the record at each count of a card, from events read with copy records (qv),
    // the whole window. 0 is lists without the card. Kept only for cards whose count differs.
    const shown = cards.slice(0, MAX_CARDS);
    const qev = mine.filter(e => e.qv >= Q_FROM && e.decks[id].r);
    const rec = [0, 0, 0];
    if (qev.length) {
      const by = new Map(shown.map(c => [c[0], new Map()]));
      const at = (name, n, r) => { const m = by.get(name); add(m.get(n) || (m.set(n, [0, 0, 0]), m.get(n)), r); };
      for (const e of qev) {
        const d = e.decks[id];
        add(rec, d.r);
        const q = new Map(d.q.map(x => [e.k[x[0]], x.slice(1)]));
        const c = new Map(d.c.map(x => [e.k[x[0]], x]));
        for (const name of by.keys()) {
          const rows = q.get(name);
          if (rows) {
            const rest = d.r.slice();
            for (const [n, w, l, t] of rows) { at(name, n, [w, l, t]); rest[0] -= w; rest[1] -= l; rest[2] -= t; }
            if (rest[0] + rest[1] + rest[2] > 0) at(name, 0, rest);
          } else {
            const x = c.get(name);
            // In every list at one count (q leaves those out), or in none of them.
            at(name, x && x[1] === d.n[0] ? Math.round(x[2] / x[1]) : 0, d.r);
          }
        }
      }
      for (const c of shown) {
        const rows = [...by.get(c[0])].filter(([, r]) => r[0] + r[1] + r[2] > 0).sort((a, b) => a[0] - b[0]);
        if (rows.length >= 2) c.push(rows.map(([n, r]) => [n, r[0], r[0] + r[1] + r[2]]));
      }
    }
    // 3.7.4, Tech Finder: the record at each count of a card against each opponent. From events with
    // copy records (qv): a card its lists run at one count in an event splits from v alone; a card run
    // at two or more counts needs o (qv 2), and until an event is read again it leaves that card out.
    const vs = {};
    let vsEvents = 0, vsFull = 0;
    if (qev.length) {
      const used = new Set();
      const prep = qev.map(e => {
        const d = e.decks[id], ki = kiOf(e);
        return { e, d, idx: shown.map(card => ki.get(card[0])), q: new Map(d.q.map(x => [x[0], x.slice(1)])), c: new Map(d.c.map(x => [x[0], x])) };
      });
      for (const opp of opts.cols || []) {
        if (opp === id || opp === 'other') continue;
        const by = new Map(shown.map(c => [c[0], new Map()]));
        const at = (name, n, r) => { const m = by.get(name); add(m.get(n) || (m.set(n, [0, 0, 0]), m.get(n)), r); };
        for (const { e, d, idx, q, c } of prep) {
          const v = d.v[opp];
          if (!v) continue;
          const own = v[0], withC = new Map(v.slice(1).map(x => [x[0], x.slice(1)]));
          const o = e.qv >= O_FROM ? new Map(((d.o || {})[opp] || []).map(x => [x[0], x.slice(1)])) : null;
          let any = false;
          for (let ci = 0; ci < shown.length; ci++) {
            const name = shown[ci][0], i = idx[ci], x = i == null ? null : c.get(i);
            if (!x) { at(name, 0, own); any = true; continue; }
            const every = x[1] === d.n[0], rows = q.get(i);
            const w = withC.get(i) || (every ? own : [0, 0, 0]);
            if (!rows) { at(name, every ? Math.round(x[2] / x[1]) : 0, own); any = true; continue; }
            if (rows.length >= 2) {
              if (!o) continue;   // run at two or more counts, read before qv 2
              const top = rows[rows.length - 1][0], left = w.slice(), flat = o.get(i) || [];
              for (let j = 0; j < flat.length; j += 4) {
                const r = flat.slice(j + 1, j + 4);
                at(name, flat[j], r); left[0] -= r[0]; left[1] -= r[1]; left[2] -= r[2];
              }
              at(name, top, left);
            } else at(name, rows[0][0], w);
            at(name, 0, [own[0] - w[0], own[1] - w[1], own[2] - w[2]]);
            any = true;
          }
          if (any) used.add(e.id);
        }
        const out = [];
        shown.forEach((card, ci) => {
          const rows = [...by.get(card[0])].filter(([, r]) => r[0] + r[1] + r[2] > 0).sort((a, b) => a[0] - b[0]);
          if (rows.filter(([, r]) => r[0] + r[1] + r[2] >= COPY_MIN).length < 2) return;
          out.push([ci, ...rows.flatMap(([n, r]) => [n, r[0], r[0] + r[1] + r[2]])]);
        });
        if (out.length) vs[opp] = out;
      }
      vsEvents = used.size;
      vsFull = qev.filter(e => e.qv >= O_FROM && used.has(e.id)).length;
    }
    decks.push({ id, name: (opts.names && opts.names[id]) || id, lists: all, tops, basis: useCur ? 'cur' : 'window', cards: shown, trend, techs, ...(qev.length ? { rec, copyEvents: qev.length } : {}), ...(Object.keys(vs).length ? { vs, vsEvents, vsFull } : {}) });
  }
  decks.sort((a, b) => b.lists - a.lists);

  // What's Changing: the whole field, the last 7 days of events against the 7 days before them.
  let changes = null;
  {
    const lastT = Date.parse(last), dayOf = t => new Date(t).toISOString().slice(0, 10);
    const nowFrom = dayOf(lastT - (WEEK - 1) * 86400000), beforeFrom = dayOf(lastT - (2 * WEEK - 1) * 86400000);
    const week = es => {
      let n = 0;
      const deck = new Map(), card = new Map(), parts = new Map();
      for (const e of es) for (const [id, d] of Object.entries(e.decks)) {
        n += d.n[0];
        deck.set(id, (deck.get(id) || 0) + d.n[0]);
        for (const c of d.c) { const name = e.k[c[0]]; card.set(name, (card.get(name) || 0) + c[1]); parts.set(name, e.p[c[0]]); }
      }
      return { n, events: es.length, deck, card, parts };
    };
    const a = week(ev.filter(e => e.date >= beforeFrom && e.date < nowFrom)), b = week(ev.filter(e => e.date >= nowFrom));
    if (a.n >= WEEK_LISTS && b.n >= WEEK_LISTS) {
      const moves = (ka, kb, min) => {
        const out = [];
        for (const k of new Set([...ka.keys(), ...kb.keys()])) {
          const x = (ka.get(k) || 0) / a.n, y = (kb.get(k) || 0) / b.n;
          if (Math.abs(y - x) >= min) out.push([k, Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
        }
        return out.sort((p, q) => Math.abs(q[2] - q[1]) - Math.abs(p[2] - p[1]) || p[0].localeCompare(q[0])).slice(0, WEEK_MAX);
      };
      changes = {
        before: { since: beforeFrom, until: dayOf(Date.parse(nowFrom) - 86400000), events: a.events, lists: a.n },
        now: { since: nowFrom, until: last, events: b.events, lists: b.n },
        decks: moves(a.deck, b.deck, WEEK_DECK).filter(x => x[0] !== 'other').map(([id, x, y]) => [id, (opts.names && opts.names[id]) || id, x, y]),
        cards: moves(a.card, b.card, WEEK_CARD).map(([name, x, y]) => [name, a.parts.get(name) || b.parts.get(name), x, y]),
      };
    }
  }
  return {
    schema: 1,
    asOf: new Date().toISOString().slice(0, 10),
    since: opts.since, until: last,
    from: opts.from || null,
    newest: opts.newest ? { since: opts.newest, name: opts.newestName || null } : null,
    recent: { since: recentFrom, until: last },
    events: ev.length,
    lists: ev.reduce((a, e) => a + Object.values(e.decks).reduce((b, d) => b + d.n[0], 0), 0),
    note: 'What each meta deck runs, for the RdyDeck deck builder, from Limitless online tournaments. Built weekly by refresh-matchups.mjs with meta-cards.mjs; see that file for the fields.',
    opponents: (opts.cols || []).filter(id => id !== 'other').map(id => [id, (opts.names && opts.names[id]) || id]),
    copyMin: COPY_MIN,
    changes,
    decks,
  };
}

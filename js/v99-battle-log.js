// ═══════════ 3.8.4: Paste a Battle Log ═══════════
// 19 Dec 2026. Mason's ask ("Build it"): a small version of battle log review inside Log a Match, not a
// copy of other log apps. No board replay, no mistake marking, no Pocket.
//
// What it does:
//   Log a Match gets a Paste a Battle Log button. The player pastes the log TCG Live copies with its export
//   button after a game, and I read it on the device to fill in the form: the result, the Prize cards each
//   side took, who went first, and a guess at the opponent's deck from the Pokémon they put in play (only
//   when the opponent box is empty, so the player can fix it). In best of three each pasted log fills the
//   next game. The player still checks the form and taps Save.
//   Each saved match keeps a short summary of its log (x.blogs, one per game) and its Tournament Log row
//   gets a Battle Log button that opens it: the result, who went first, turns, how it ended, mulligans,
//   the Prize race (each turn a Pokémon was Knocked Out or a Prize card was taken, with the Prize cards
//   left on each side), the Prize cards the player took (TCG Live names your own), the opening hand, the
//   opponent's Pokémon, and the cards in the player's list the log never shows (likely Prize cards or
//   still in the deck).
//
// What a TCG Live log shows: your own opening hand, draws and the Prize cards you take are named; the
//   opponent's draws and Prize cards are not, unless an effect shows them. So the summary never claims
//   which cards the opponent prized, and "Not Seen in the Log" is worded as not seen, not as prized.
//
// Privacy: the log text and both player names are never saved. The summary holds card names and numbers
//   only. Nothing is sent anywhere. No ads in the form or the Battle Log sheet.
// English logs only for now: TCG Live writes the log in the player's game language, card names included,
//   and the app keeps card names in English. A log in another language gets a plain message.
// Display only: nothing here changes a grade.

const BL99_MAX_TEXT = 200000;   // characters read from a paste (a long game is about 30,000)
const BL99_MAX_LIST = 60;       // longest list kept in a summary
const BL99_MAX_NAME = 60;       // longest card name kept
const BL99_GUESS = 0.45;        // how alike the opponent's Pokémon must be to a deck type to fill the box (MU60_CLOSE, the grade's own bar)
const BL99_ENDS = { prizes: 'All Prize Cards Taken', concede: 'A Player Conceded', bench: 'No Pokémon Left in Play', deck: 'Deck Out' };
/** How a game ended, in words; a concede says who, from the result. */
const bl99End = b => b.end === 'concede' ? (b.res === 'W' ? 'They Conceded' : b.res === 'L' ? 'You Conceded' : BL99_ENDS.concede) : (BL99_ENDS[b.end] || 'Not Shown');

// ─── Reading a log (pure: tests/battle-log-check.mjs runs these without a page) ───

/** The log as one sentence a line, each with whether it was a sub line (TCG Live starts those with "-" or "•"). */
function bl99Lines(text) {
  const out = [];
  const raw = String(text || '').slice(0, BL99_MAX_TEXT).replace(/\r\n?/g, '\n')
    .replace(/[‘’]/g, "'")
    // Some copies put each set code in front of the card name: "(sv1_181) Nest Ball". I drop them.
    .replace(/\((?:[a-z]+\d*[a-z]*\d*|[a-z]{2,6}\d{0,3}[a-z]?)_[a-z0-9]+\)\s*/gi, '');
  raw.split('\n').forEach(line0 => {
    // A copy can join lines ("...opening hand. - 7 drawn cards."), so I split sentences, keeping "Mr. Mime" whole.
    const line = line0.replace(/\b(Mrs?)\. /g, '$1\u0001');
    const parts = line.split(/(?<=[.!])\s+(?=[-•*]\s|[A-Z0-9\[])/);
    parts.forEach((p0, i) => {
      let p = p0.replace(/\u0001/g, '. ').trim();
      if (!p) return;
      let sub = /^\s*[-•*]\s*/.test(p) || (i > 0 && /^[-•*]/.test(p0.trim()));
      p = p.replace(/^[-•*\s]+/, '').trim();
      if (p) out.push({ s: p, sub });
    });
  });
  return out;
}

/** True when the text reads like a TCG Live log in English. */
function bl99English(lines) {
  let n = 0;
  for (const { s } of lines) {
    if (/ drew \d+ cards? for the opening hand\.$/.test(s) || /'s Turn$/.test(s) || / took (?:a|\d+) Prize cards?\.$/.test(s) ||
        / was Knocked Out!?\.?$/.test(s) || / ended their turn\.$/.test(s) || / wins\.$/.test(s)) n++;
    if (n >= 3) return true;
  }
  return false;
}
/** True when the text reads like a TCG Live log at all (any language): "Turn # 1" stays in English. */
const bl99LooksLikeLog = lines => lines.some(l => /^Turn # ?\d+/.test(l.s)) && lines.length >= 8;

/** Card names in a list line ("Arven, Nest Ball, Basic Fighting Energy"). */
function bl99List(s) {
  return String(s).split(/,\s*/).map(x => x.trim().replace(/\.$/, '')).filter(x => x && x.length <= BL99_MAX_NAME && !/^\d+ (?:drawn )?cards?$/i.test(x));
}
/** A sub line that is a list of cards rather than a sentence. */
const bl99IsList = (l, names) => !/\.$|!$/.test(l.s) && !names.some(n => l.s.startsWith(n + ' ') || l.s.startsWith(n + "'s "));

/**
 * Reads a pasted log. Returns { ok: false, err: 'empty' | 'lang' | 'notlog' | 'players' } or
 * { ok: true, names: [a, b], me: 0 | 1 | -1, ... } with the raw facts; bl99Facts(r, me) turns them into
 * the side by side numbers. me is -1 when I can't tell which player pasted it (the form then asks).
 */
function bl99Read(text) {
  const lines = bl99Lines(text);
  if (!lines.length) return { ok: false, err: 'empty' };
  if (!bl99English(lines)) return { ok: false, err: bl99LooksLikeLog(lines) ? 'lang' : 'notlog' };

  // The two players, from the setup lines.
  const names = [];
  const add = n => { n = String(n || '').trim(); if (n && !/^\[.*\]$/.test(n) && n !== 'Opponent' && !names.includes(n)) names.push(n); };
  let m;
  for (const { s } of lines) {
    if ((m = /^(.+?) drew \d+ cards? for the opening hand\.$/.exec(s))) add(m[1]);
    else if ((m = /^(.+?) chose (?:heads|tails) for the opening coin flip\.$/.exec(s))) add(m[1]);
    else if ((m = /^(.+?) won the coin toss\.$/.exec(s))) add(m[1]);
    else if ((m = /^(.+?) decided to go (?:first|second)\.$/.exec(s))) add(m[1]);
  }
  if (names.length !== 2) return { ok: false, err: 'players' };
  // Longest first, so a name that starts another one never takes its lines.
  const byLen = names.slice().sort((a, b) => b.length - a.length);
  const who = s => { for (const n of byLen) if (s.startsWith(n + ' ') || s.startsWith(n + "'s ")) return names.indexOf(n); return -1; };
  const other = i => (i === 0 ? 1 : i === 1 ? 0 : -1);

  const P = () => ({ named: 0, openList: false, open: [], mull: 0, openLines: 0, took: 0, prizes: [], inPlay: new Map(), text: [] });
  const pl = [P(), P()];
  let first = -1;
  const turns = [];        // { owner, kos: [{ side, name }], took: [0, 0] }
  let cur = null;           // the turn being read
  let actor = -1;           // who the last main line was about (sub lines follow it)
  let lastMain = '';        // the last main line
  let pendingList = null;   // { p, kind } when a card list line is expected next
  let prizeWait = null;     // { p, left } after "took a Prize card." until its cards are named
  let end = null;           // { winner, reason }
  const recent = [];        // the last few sentences, for how the game ended
  const putInPlay = (p, name, n) => { if (p < 0 || !name) return; const k = name.slice(0, BL99_MAX_NAME); pl[p].inPlay.set(k, (pl[p].inPlay.get(k) || 0) + (n || 1)); };

  for (const l of lines) {
    const s = l.s;
    recent.push(s); if (recent.length > 4) recent.shift();

    // A turn starts: "Turn # 3 - Name's Turn" (older logs) or "Name's Turn" (newer).
    if ((m = /^(?:Turn # ?\d+\s*-\s*)?(.+)'s Turn$/.exec(s)) && !/\.$/.test(s)) {
      const o = names.indexOf(m[1].trim());
      cur = { owner: o, kos: [], took: [0, 0] };
      turns.push(cur);
      actor = o; pendingList = null; prizeWait = null; lastMain = s;
      continue;
    }

    // A list of cards under the line before it.
    if (pendingList && l.sub && bl99IsList(l, names)) {
      const cards = bl99List(s);
      const p = pendingList.p;
      if (p >= 0) {
        if (pendingList.kind === 'open') { pl[p].open = cards.slice(0, BL99_MAX_LIST); pl[p].openList = true; }
        if (pendingList.kind === 'bench') cards.forEach(c => putInPlay(p, c));
        if (pendingList.kind === 'prize') cards.forEach(c => pl[p].prizes.push(c));
        pl[p].text.push(cards.join(', '));
      }
      pendingList = null;
      continue;
    }
    pendingList = null;

    const w = who(s);
    if (!l.sub || w >= 0) { if (w >= 0) actor = w; }
    const a = w >= 0 ? w : (l.sub ? actor : -1);
    if (!l.sub) lastMain = s;

    // Setup.
    if ((m = /^(.+?) drew (\d+) cards? for the opening hand\.$/.exec(s))) { const p = names.indexOf(m[1]); if (p >= 0) { pl[p].openLines++; pendingList = { p, kind: 'open' }; } continue; }
    if (/^\d+ drawn cards?\.$/.test(s)) { if (lastMain && /for the opening hand\.$/.test(lastMain)) pendingList = { p: names.indexOf(lastMain.replace(/ drew \d+ cards? for the opening hand\.$/, '')), kind: 'open' }; continue; }
    if ((m = /^(.+?) took (a|\d+) mulligans?\.$/.exec(s))) { const p = names.indexOf(m[1]); if (p >= 0) pl[p].mull += m[2] === 'a' ? 1 : +m[2]; continue; }
    if ((m = /^(.+?) decided to go (first|second)\.$/.exec(s))) { const p = names.indexOf(m[1]); if (p >= 0) first = m[2] === 'first' ? p : other(p); continue; }

    // Prize cards.
    if ((m = /^(.+?) took (a|\d+) Prize cards?\.$/.exec(s))) {
      const p = names.indexOf(m[1]);
      const n = m[2] === 'a' ? 1 : +m[2];
      if (p >= 0) { pl[p].took += n; if (cur) cur.took[p] += n; prizeWait = { p, left: n }; }
      continue;
    }
    if (prizeWait && (m = /^(\d+) cards were added to (.+)'s hand\.$/.exec(s))) {
      if (names.indexOf(m[2]) === prizeWait.p) pendingList = { p: prizeWait.p, kind: 'prize' };
      prizeWait = null;
      continue;
    }
    if (prizeWait && (m = /^(.+) was added to (.+)'s hand\.$/.exec(s))) {
      const p = names.indexOf(m[2]);
      if (p === prizeWait.p && m[1] !== 'A card') { pl[p].prizes.push(m[1].slice(0, BL99_MAX_NAME)); pl[p].text.push(m[1]); }
      if (p === prizeWait.p && --prizeWait.left <= 0) prizeWait = null;
      continue;
    }
    if (prizeWait && !l.sub && !/was added to/.test(s)) prizeWait = null;

    // Knock Outs: "Name's Pokémon was Knocked Out!"
    if ((m = /^(.+?)'s (.+) was Knocked Out!?\.?$/.exec(s))) {
      const p = names.indexOf(m[1]);
      if (p >= 0 && cur) cur.kos.push({ side: p, name: m[2].slice(0, BL99_MAX_NAME) });
      continue;
    }

    // The end: "Opponent conceded. Name wins." and the like.
    if ((m = /^(.*) wins\.$/.exec(s))) {
      const tail = m[1];
      let wn = -1;
      for (const n of byLen) if (tail === n || tail.endsWith(' ' + n) || tail.endsWith('. ' + n)) { wn = names.indexOf(n); break; }
      const ctx = recent.join(' ');
      const reason = /conced/i.test(ctx) ? 'concede' : /no Benched|no Pok[eé]mon|no more Pok[eé]mon/i.test(ctx) ? 'bench'
        : /all (?:of (?:their|your|the) )?Prize cards|Prize cards (?:were )?taken/i.test(ctx) ? 'prizes'
        : /\bdeck\b|draw a card|out of cards/i.test(ctx) ? 'deck' : '';
      end = { winner: wn, reason };
      continue;
    }
    if (/\b(?:the game|it) (?:is|was|ended in) a tie\b|\btie game\b/i.test(s)) { end = { winner: -2, reason: '' }; continue; }

    // Pokémon put in play (for the opponent's deck), and named cards (for what the player saw).
    if (a >= 0) {
      if (/(?:^|\s)drew \d+ cards? and played (?:them|it) to the Bench\.$/.test(s)) pendingList = { p: a, kind: 'bench' };
      else if ((m = /(?:^|\s)drew (.+?) and played it to the (?:Active Spot|Bench)\.$/.exec(s))) putInPlay(a, m[1]);
      else if ((m = /(?:^|\s)played (.+?) to the (?:Active Spot|Bench)\.$/.exec(s)) && !/^(?:it|them)$/.test(m[1])) putInPlay(a, m[1]);
      else if ((m = /(?:^|\s)evolved (.+?) to (.+?) (?:in the Active Spot|on the Bench)\.$/.exec(s))) putInPlay(a, m[2]);
      if (!pendingList && (/(?:^|\s)drew \d+ cards?\.$/.test(s) || /drew \d+ more cards? because/.test(s) || /put \d+ cards? /.test(s) || /discarded \d+ cards?\.$/.test(s) || /revealed \d+ cards?/.test(s))) pendingList = { p: a, kind: 'see' };
      // A player's own named draws tell me whose log this is.
      if ((m = /^.+? drew (.+)\.$/.exec(s)) && !/^(?:a card|\d+ cards?|\d+ more cards?)\b/.test(m[1])) pl[a].named++;
      // What the player saw: the sentence, with the other player's part cut off ("on Them's Froakie for 30 damage").
      const o = other(a);
      let t = s;
      if (o >= 0) { const k = t.indexOf(names[o] + "'s "); if (k > 0) t = t.slice(0, k); }
      t = t.split(names[a]).join(' ');   // the player's own name is not a card
      pl[a].text.push(t);
    }
  }

  // Whose log it is: the one whose opening hand is listed, else whose draws are named.
  let me = -1;
  if (pl[0].openList !== pl[1].openList) me = pl[0].openList ? 0 : 1;
  else if (pl[0].named !== pl[1].named && Math.max(pl[0].named, pl[1].named) >= 2 && Math.min(pl[0].named, pl[1].named) * 3 <= Math.max(pl[0].named, pl[1].named)) me = pl[0].named > pl[1].named ? 0 : 1;
  // Who went first, when the coin lines are missing: the first turn's owner.
  if (first < 0 && turns.length && turns[0].owner >= 0) first = turns[0].owner;
  // Turns with no name ("[playerName]'s Turn") take turns from the one before.
  turns.forEach((t, i) => { if (t.owner < 0) t.owner = i ? other(turns[i - 1].owner) : first; });
  pl.forEach(p => { if (!p.mull && p.openLines > 1) p.mull = p.openLines - 1; });
  return { ok: true, names, me, first, turns, end, pl };
}

/** The game from one player's side (me: 0 or 1): what the form and the summary use. */
function bl99Facts(r, me) {
  const you = me, them = me === 0 ? 1 : 0;
  const side = p => (p === you ? 'you' : p === them ? 'them' : '');
  const res = !r.end ? '' : r.end.winner === -2 ? 'T' : r.end.winner === you ? 'W' : r.end.winner === them ? 'L' : '';
  // The Prize race: each turn a Pokémon was Knocked Out or a Prize card was taken.
  const left = [6, 6];
  const count = [0, 0];
  const race = [];
  r.turns.forEach(t => {
    if (t.owner === 0 || t.owner === 1) count[t.owner]++;
    left[0] = Math.max(0, left[0] - t.took[0]); left[1] = Math.max(0, left[1] - t.took[1]);
    if (!t.kos.length && !t.took[0] && !t.took[1]) return;
    race.push({ t: t.owner === 0 || t.owner === 1 ? count[t.owner] : 0, w: side(t.owner), ko: t.kos.slice(0, 6).map(k => ({ s: side(k.side), n: k.name })), l: [left[you], left[them]] });
  });
  return {
    res,
    first: r.first < 0 ? '' : r.first === you ? 'first' : 'second',
    taken: Math.min(6, r.pl[you].took), given: Math.min(6, r.pl[them].took),
    turns: r.turns.length,
    end: r.end ? r.end.reason : '',
    mull: [r.pl[you].mull, r.pl[them].mull],
    race: race.slice(0, BL99_MAX_LIST),
    prz: r.pl[you].prizes.slice(0, 6),
    open: r.pl[you].open.slice(0, 20),
    opp: [...r.pl[them].inPlay.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]).slice(0, 20),
    oppCounts: [...r.pl[them].inPlay.entries()],
    text: r.pl[you].text,
  };
}

const bl99Norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").toLowerCase()
  .replace(/^basic (?=.*energy$)/, '').replace(/[^a-z0-9']+/g, ' ').trim();
const bl99Esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The cards in a list the log never shows the player drawing, playing, searching or taking: [[name, count]]. */
function bl99Missing(f, cards) {
  const hay = ' ' + (f.text || []).map(bl99Norm).join(' | ') + ' ';
  const out = new Map();
  (cards || []).forEach(c => {
    const nm = String(c.name || c.apiName || '').trim();
    if (!nm) return;
    const keys = [...new Set([c.name, c.apiName].filter(Boolean).map(bl99Norm))].filter(Boolean);
    const seen = keys.some(k => new RegExp('(^|[^a-z0-9\'])' + bl99Esc(k) + '(?![a-z0-9])').test(hay));
    if (!seen) out.set(nm, (out.get(nm) || 0) + (Number(c.count) || 1));
  });
  return [...out.entries()].slice(0, BL99_MAX_LIST);
}

/** The opponent's deck type, from the Pokémon they put in play, when one fits well enough. */
function bl99Guess(f, data) {
  if (!data || !Array.isArray(data.decks) || !f.oppCounts || f.oppCounts.length < 2 || typeof mu60Best !== 'function') return null;
  try {
    const deck = { cards: f.oppCounts.map(([name, count]) => ({ name, count, section: 'pokemon' })) };
    const b = mu60Best(deck, data);
    return b && b.score >= BL99_GUESS ? b.deck : null;
  } catch (_) { return null; }
}

/** What a match keeps of a log (no names, no log text). */
function bl99Summary(f, deck, g) {
  const o = {
    v: 1, res: f.res, first: f.first, taken: f.taken, given: f.given, turns: f.turns, end: f.end, mull: f.mull,
    race: f.race, prz: f.prz, open: f.open, opp: f.opp,
  };
  if (deck && Array.isArray(deck.cards) && deck.cards.length) o.miss = bl99Missing(f, deck.cards);
  if (g != null) o.g = g;
  return o;
}

/** A saved summary, cleaned (a backup from elsewhere can hold anything). */
function bl99Clean(b) {
  if (!b || typeof b !== 'object') return null;
  const str = x => String(x == null ? '' : x).slice(0, BL99_MAX_NAME);
  const num = (x, hi) => Math.max(0, Math.min(hi, Number(x) | 0));
  const names = x => (Array.isArray(x) ? x : []).slice(0, BL99_MAX_LIST).map(str).filter(Boolean);
  const sideOk = s => (s === 'you' || s === 'them' ? s : '');
  return {
    res: ['W', 'L', 'T'].includes(b.res) ? b.res : '',
    first: ['first', 'second'].includes(b.first) ? b.first : '',
    taken: num(b.taken, 6), given: num(b.given, 6), turns: num(b.turns, 999),
    end: Object.prototype.hasOwnProperty.call(BL99_ENDS, b.end) ? b.end : '',
    mull: Array.isArray(b.mull) ? [num(b.mull[0], 20), num(b.mull[1], 20)] : [0, 0],
    race: (Array.isArray(b.race) ? b.race : []).slice(0, BL99_MAX_LIST).filter(x => x && typeof x === 'object').map(x => ({
      t: num(x.t, 999), w: sideOk(x.w),
      ko: (Array.isArray(x.ko) ? x.ko : []).slice(0, 6).filter(k => k && typeof k === 'object').map(k => ({ s: sideOk(k.s), n: str(k.n) })),
      l: Array.isArray(x.l) ? [num(x.l[0], 6), num(x.l[1], 6)] : [6, 6],
    })),
    prz: names(b.prz).slice(0, 6), open: names(b.open).slice(0, 20), opp: names(b.opp).slice(0, 20),
    miss: Array.isArray(b.miss) ? b.miss.slice(0, BL99_MAX_LIST).filter(x => Array.isArray(x) && x[0]).map(x => [str(x[0]), num(x[1], 60) || 1]) : null,
    g: b.g === 0 || b.g === 1 || b.g === 2 ? b.g : null,
  };
}
const bl99Of = x => (x && Array.isArray(x.blogs) ? x.blogs.map(bl99Clean).filter(Boolean).slice(0, 3) : []);

// ─── Log a Match: the paste box ───
let _bl99 = null;   // { list: [{ f, g, sum }], read: { r } while asking which player, open: bool }

const BL99_ERR = {
  empty: 'Paste a battle log first.',
  lang: 'For now RdyDeck reads battle logs in English only.',
  notlog: "That doesn't look like a TCG Live battle log.",
  players: "I couldn't find the two players in that log.",
};

function bl99Box() {
  const n = _bl99.list.length;
  const bo3 = typeof _tl28 !== 'undefined' && _tl28 && _tl28.bo === 3;
  let h = `<div class="field-label">Battle Log</div>`;
  if (n) {
    h += `<div class="bl99-have"><span class="bl99-ok">${n > 1 ? 'Battle logs attached' : 'Battle log attached'}</span><span class="bl99-n">${n > 1 ? n : ''}</span>
      <button type="button" class="tl-plan" onclick="bl99Remove()">Remove</button></div>`;
  }
  if (_bl99.read) {
    h += `<div class="bl99-ask"><div class="bl99-q">Which player were you?</div><div class="bl99-pick">${_bl99.read.r.names.map((nm, i) =>
      `<button type="button" class="btn btn-sm" data-no-tr onclick="bl99Pick(${i})">${esc(nm)}</button>`).join('')}</div></div>`;
  } else if (_bl99.open) {
    h += `<textarea id="bl99-text" class="nt-area sm bl99-text" rows="5" spellcheck="false" autocomplete="off" aria-label="Battle log" placeholder="Paste the battle log here"></textarea>
      <p class="bl99-help">In TCG Live, open Battle Log after a game and tap the export button at the top right to copy it.</p>
      <div class="bl99-acts"><button type="button" class="btn btn-ghost btn-sm" onclick="bl99Toggle(false)">Cancel</button><button type="button" class="btn btn-primary btn-sm" onclick="bl99Go()">Read Log</button></div>`;
  } else if (!n || (bo3 && n < 3)) {
    h += `<button type="button" class="btn btn-sm bl99-paste" onclick="bl99Toggle(true)">${typeof ic23 === 'function' ? ic23('plus') : ''}${n ? 'Paste the Next Game' : 'Paste a Battle Log'}</button>`;
  }
  h += `<div class="bl99-msg" id="bl99-msg" role="status"></div>`;
  return h;
}
function bl99Draw(msg) {
  const box = document.getElementById('bl99-box');
  if (!box || !_bl99) return;
  box.innerHTML = bl99Box();
  if (msg) { const el = document.getElementById('bl99-msg'); if (el) el.textContent = msg; }
}
function bl99Toggle(open) {
  if (!_bl99) return;
  _bl99.open = !!open; _bl99.read = null;
  bl99Draw();
  if (open) { const t = document.getElementById('bl99-text'); if (t) t.focus(); }
}
function bl99Remove() {
  if (!_bl99) return;
  _bl99.list = []; _bl99.read = null; _bl99.open = false;
  bl99Draw('Battle log removed. Save to keep the change.');
}
function bl99Go() {
  if (!_bl99) return;
  const t = document.getElementById('bl99-text');
  const r = bl99Read(t ? t.value : '');
  if (!r.ok) { bl99Draw(); _bl99.open = true; bl99Draw(BL99_ERR[r.err] || BL99_ERR.notlog); return; }
  if (r.me < 0) { _bl99.read = { r }; _bl99.open = false; bl99Draw(); return; }
  bl99Use(r, r.me);
}
function bl99Pick(i) {
  if (!_bl99 || !_bl99.read) return;
  const r = _bl99.read.r;
  _bl99.read = null;
  bl99Use(r, i === 1 ? 1 : 0);
}
/** Fill the form from one read log, from the player's side. */
function bl99Use(r, me) {
  const f = bl99Facts(r, me);
  const bo3 = typeof _tl28 !== 'undefined' && _tl28 && _tl28.bo === 3;
  let g = null;
  if (bo3) {
    const used = new Set(_bl99.list.map(x => x.g));
    g = [0, 1, 2].find(i => !used.has(i) && !_tl28.games[i].r);
    if (g == null) g = [0, 1, 2].find(i => !used.has(i));
    if (g == null) { _bl99.open = false; bl99Draw('All three games already have a log.'); return; }
    const gm = _tl28.games[g];
    if (f.res) gm.r = f.res;
    if (f.first) gm.t = f.first;
    gm.pt = String(f.taken); gm.pg = String(f.given);
    if (typeof tl28Draw === 'function') tl28Draw();
  } else {
    if (f.res && typeof tlSet === 'function') tlSet('result', f.res);
    if (typeof tlSet === 'function') { tlSet('taken', f.taken); tlSet('given', f.given); }
    if (f.first && typeof tl28Set === 'function') tl28Set('tl-turn', f.first);
    _bl99.list = [];
  }
  _bl99.list.push({ f, g });
  _bl99.list.sort((a, b) => (a.g || 0) - (b.g || 0));
  // The opponent's deck, only when the box is empty.
  const opp = document.getElementById('tl-opp');
  let guessed = false;
  if (opp && !opp.value.trim()) {
    const d = bl99Guess(f, typeof mu60Data !== 'undefined' ? mu60Data : null);
    if (d) { opp.value = d.name; guessed = true; if (typeof tlPlanHint === 'function') tlPlanHint(); }
  }
  _bl99.open = false;
  bl99Draw(!f.res ? "Filled in from the log, but it doesn't say who won. Pick the result before you save."
    : guessed ? "Filled in from the log, with a guess at the opponent's deck. Check it before you save."
    : 'Filled in from the log. Check it before you save.');
}

// ─── The Battle Log sheet ───
function bl99Chips(list, cls) {
  return `<div class="bl99-chips" data-no-tr>${list.map(x => Array.isArray(x)
    ? `<span class="bl99-chip ${cls || ''}">${esc(x[0])}${x[1] > 1 ? ` <b>x${x[1]}</b>` : ''}</span>`
    : `<span class="bl99-chip ${cls || ''}">${esc(x)}</span>`).join('')}</div>`;
}
function bl99Game(b) {
  const res = { W: 'Win', L: 'Loss', T: 'Tie' }[b.res] || 'Not Shown';
  const went = { first: 'First', second: 'Second' }[b.first] || 'Not Shown';
  let h = `<div class="pg-tiles bl99-tiles">
    <div class="pg-tile"><div class="pl">Result</div><div class="pv bl99-v ${b.res}">${res}</div><div class="ps">Prizes ${b.taken} to ${b.given}</div></div>
    <div class="pg-tile"><div class="pl">You Went</div><div class="pv bl99-v">${went}</div><div class="ps">${b.turns} turns</div></div>
    <div class="pg-tile"><div class="pl">How It Ended</div><div class="pv bl99-v bl99-end">${bl99End(b)}</div></div>
  </div>`;
  if (b.mull[0] || b.mull[1]) h += `<p class="bl99-p">Mulligans: you ${b.mull[0]}, them ${b.mull[1]}</p>`;
  if (b.race.length) {
    h += `<div class="hp-lbl">Prize Race</div><div class="o-table-wrap"><table class="o-table bl99-race"><thead><tr><th>Turn</th><th>Knocked Out</th><th>Prizes Left</th></tr></thead><tbody>`;
    b.race.forEach(x => {
      h += `<tr><td><b>${x.t || ''}</b><div class="bl99-w">${x.w === 'you' ? 'You' : x.w === 'them' ? 'Them' : ''}</div></td>
        <td>${x.ko.length ? x.ko.map(k => `<div class="bl99-ko"><span class="bl99-side ${k.s}">${k.s === 'you' ? 'Yours' : 'Theirs'}</span> <span data-no-tr>${esc(k.n)}</span></div>`).join('') : '<span class="bl99-dim">None</span>'}</td>
        <td><span class="bl99-left">${x.l[0]}</span> <span class="bl99-dim">/</span> <span class="bl99-left">${x.l[1]}</span></td></tr>`;
    });
    h += `</tbody></table></div><p class="bl99-cap">Prizes left: yours / theirs, after each turn.</p>`;
  }
  if (b.prz.length) h += `<div class="hp-lbl">Prize Cards You Took</div>${bl99Chips(b.prz)}`;
  if (b.miss && b.miss.length) h += `<div class="hp-lbl">Not Seen in the Log</div><p class="bl99-p">Cards in your list that the log never shows you drawing, playing or searching. Some of them were likely Prize cards.</p>${bl99Chips(b.miss, 'miss')}`;
  else if (b.miss) h += `<div class="hp-lbl">Not Seen in the Log</div><p class="bl99-p">Every card in your list shows up in the log.</p>`;
  if (b.open.length) h += `<div class="hp-lbl">Your Opening Hand</div>${bl99Chips(b.open)}`;
  if (b.opp.length) h += `<div class="hp-lbl">Their Pokémon</div>${bl99Chips(b.opp)}`;
  return h;
}
function bl99Open(id) {
  const x = (state.tlog || []).find(e => e.id === id);
  const bs = bl99Of(x);
  if (!x || !bs.length) return;
  let h = `<div class="modal-title">Battle Log</div><div class="bl99-sheet">`;
  bs.forEach((b, i) => { if (bs.length > 1 || b.g != null) h += `<div class="bl99-gh">Game ${(b.g != null ? b.g : i) + 1}</div>`; h += bl99Game(b); });
  h += `<p class="bl99-cap">Read from the TCG Live battle log on this device. The log itself and player names are not kept.</p></div>
    <div class="modal-actions"><button class="btn btn-primary" onclick="closeSheet()">Done</button></div>`;
  openSheet(h);
}

function bl99Rows() {
  const el = document.getElementById('tlog-body');
  if (!el) return;
  el.querySelectorAll('.tl-row').forEach(row => {
    if (row.querySelector('.bl99-row')) return;
    const btn = row.querySelector('button[onclick^="openTlogForm"]');
    const m = btn && /openTlogForm\('([\w.-]+)'\)/.exec(btn.getAttribute('onclick') || '');
    const x = m && (state.tlog || []).find(e => e.id === m[1]);
    const mid = row.querySelector('.tl-mid');
    if (!x || !mid || !bl99Of(x).length) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tl-plan bl99-row';
    b.setAttribute('onclick', `bl99Open('${esc(x.id)}')`);
    b.textContent = 'Battle Log';
    mid.appendChild(b);
  });
}

(function () {
  if (typeof openTlogForm !== 'function' || typeof saveTlog !== 'function' || typeof document === 'undefined') return;
  const _form = openTlogForm;
  openTlogForm = function (id) {
    const r = _form.apply(this, arguments);
    try {
      const x = id ? (state.tlog || []).find(e => e.id === id) : null;
      _bl99 = { list: bl99Of(x).map(b => ({ sum: b, g: b.g })), read: null, open: false };
      const top = document.querySelector('#x-modal .tl-two');
      if (top && !document.getElementById('bl99-box')) {
        const box = document.createElement('div');
        box.className = 'mb bl99'; box.id = 'bl99-box';
        top.before(box);
      }
      bl99Draw();
    } catch (e) { console.warn('[battle log]', e); }
    return r;
  };
  // Switching One Game and Best of Three: a one game log doesn't stand for game 1, so the list starts over.
  if (typeof tl28Set === 'function') {
    const _set = tl28Set;
    tl28Set = function (id) {
      const before = typeof _tl28 !== 'undefined' && _tl28 ? _tl28.bo : null;
      const r = _set.apply(this, arguments);
      try { if (id === 'tl-bo' && _bl99 && _tl28 && _tl28.bo !== before && _bl99.list.length) { _bl99.list = []; bl99Draw('Battle log removed: paste it again for this kind of match.'); } else if (id === 'tl-bo') bl99Draw(); } catch (_) {}
      return r;
    };
  }

  // Saving: the summaries go on the entry as the match itself is saved, as js/v96-event-review.js does it.
  const _save = saveTlog;
  saveTlog = async function (id) {
    if (!_bl99 || !document.getElementById('bl99-box') || typeof saveState !== 'function') return _save.apply(this, arguments);
    const pick = _bl99;
    const deckSel = document.getElementById('tl-deck');
    const deck = deckSel ? state.decks.find(d => d.id === deckSel.value) : null;
    const sums = pick.list.map(p => p.sum ? Object.assign({}, p.sum, p.g != null ? { g: p.g } : {}) : bl99Summary(p.f, deck, p.g)).slice(0, 3);
    const before = new Set((state.tlog || []).map(e => e.id));
    const t0 = Date.now();
    const find = () => id ? (state.tlog || []).find(e => e.id === id)
      : (state.tlog || []).filter(e => !before.has(e.id) && e.ts >= t0 - 1000).sort((a, b) => b.ts - a.ts)[0];
    const put = () => { const x = find(); if (!x) return; if (sums.length) x.blogs = sums; else delete x.blogs; };
    const _ss = saveState;
    saveState = function () { try { put(); } catch (_) {} return _ss.apply(this, arguments); };
    try { return await _save.apply(this, arguments); }
    finally {
      saveState = _ss;
      const m = document.getElementById('x-modal');
      if (!m || !m.classList.contains('active')) _bl99 = null;
    }
  };

  // Tournament Log rows: a Battle Log button on matches that have one.
  const _render = renderTlog;
  renderTlog = function () {
    const r = _render.apply(this, arguments);
    try { bl99Rows(); } catch (e) { console.warn('[battle log]', e); }
    return r;
  };
})();

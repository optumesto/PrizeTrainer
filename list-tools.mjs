// What top-lists.mjs, rogue-lists.mjs and refresh-matchups.mjs share for reading a Limitless decklist:
// clean names, the list text the app reads, and the check that a list is 60 cards and Standard legal.
export const clean = (v, max) => String(v == null ? '' : v).replace(/[<>`\u0000-\u001f]/g, '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim().slice(0, max);
export const slug = v => clean(v, 60).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
const BASIC_E = /^(?:basic\s+)?(grass|fire|water|lightning|psychic|fighting|darkness|metal)\s+energy$/i;
const nameKey = n => { const m = String(n).match(BASIC_E); return m ? m[1].toLowerCase() + ' energy' : clean(n, 60).toLowerCase(); };

/** A Limitless decklist as list text the app reads, or null when it is not 60 cards. */
export function listText(dl) {
  if (!dl || typeof dl !== 'object') return null;
  const parts = [];
  let total = 0;
  for (const [key, label] of [['pokemon', 'Pokémon'], ['trainer', 'Trainer'], ['energy', 'Energy']]) {
    const cards = Array.isArray(dl[key]) ? dl[key] : [];
    if (!cards.length) continue;
    const lines = [];
    let n = 0;
    for (const c of cards) {
      const count = Number(c && c.count);
      const name = clean(c && c.name, 60);
      if (!Number.isInteger(count) || count < 1 || count > 60 || !name) return null;
      const set = /^[A-Za-z0-9]{2,5}$/.test(String(c.set || '')) ? String(c.set).toUpperCase() : '';
      const num = /^[A-Za-z0-9]{1,8}$/.test(String(c.number || '')) ? String(c.number) : '';
      lines.push([count, name, set, set && num].filter(Boolean).join(' '));
      n += count;
    }
    parts.push(`${label}: ${n}\n${lines.join('\n')}`);
    total += n;
  }
  return total === 60 ? parts.join('\n\n') : null;
}

/** The legality check for today's card list (cards.json): a function giving why a list cannot be used, or ''. */
export function legalCheck(cardsFile) {
  // Standard legal names today, and the ACE SPEC ones.
  const legal = new Set(), ace = new Set();
  for (const c of cardsFile.cards || []) {
    if (!c || !c.n) continue;
    legal.add(nameKey(c.n));
    if (c.ace) ace.add(nameKey(c.n));
  }
  return function problem(text) {
    if (!legal.size) return 'no card list';
    const count = new Map();
    let total = 0;
    for (const line of text.split('\n')) {
      const m = /^(\d+) (.+?)(?: [A-Z0-9]{2,5} [A-Za-z0-9]{1,8})?$/.exec(line);
      if (!m) continue;
      const k = nameKey(m[2]), n = Number(m[1]);
      total += n;
      count.set(k, (count.get(k) || 0) + n);
    }
    if (total !== 60) return `${total} cards`;
    let aces = 0;
    for (const [k, n] of count) {
      if (!legal.has(k)) return `${k} is not Standard legal`;
      if (n > 4 && !/ energy$/.test(k)) return `${n} copies of ${k}`;
      if (n > 4 && / energy$/.test(k) && !BASIC_E.test(k)) return `${n} copies of ${k}`;
      if (ace.has(k)) aces += n;
    }
    return aces > 1 ? `${aces} ACE SPEC cards` : '';
  }
}

/** An event's Top 8 lists: [deck id, finish, list text], for every list that is 60 cards. */
export function topEight(standings) {
  const out = [];
  for (const s of Array.isArray(standings) ? standings : []) {
    const id = slug(s && s.deck && s.deck.id), place = Number(s && s.placing);
    if (!id || !Number.isInteger(place) || place < 1 || place > 8) continue;
    const text = listText(s.decklist);
    if (text) out.push([id, place, text]);
  }
  return out;
}

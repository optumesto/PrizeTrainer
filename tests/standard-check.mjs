// Standard check (3.6.29): fails when any guide, mode, tip, note or app text names a card that is not
// legal in Standard now. Card guides, deck guides, the FAQ and other pages, Goldfish, Sparring decks,
// the daily games, rulings and every app string in all 6 languages (card names stay English there).
//
// Legal names come from cards.json (regulation mark at or after data.json's rotation.firstLegal, plus
// Basic Energy); rotated names from rotated-cards.json (rotated-cards.mjs). Each file's text is read
// with HTML entities decoded and JS comments dropped, every legal name is blanked out first (so
// "Iono's Bellibolt ex" never reads as Iono), and what is left is searched for rotated names.
//
// Run: node tests/standard-check.mjs [--list]   (from the repo root; exit 1 on any hit)
// A real mention that is not advice (a card's own text that names another card, a data table) goes
// in ALLOW below with its reason. A rotated name that is also a plain word goes in WORDS.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = f => readFile(ROOT + f, 'utf8');

// Rotated card names that are also ordinary words or parts of other names in this app's text.
const WORDS = new Set(['N', 'Worker', 'Will', 'Lady', 'Spark', 'Lass', 'Rival', 'Defender', 'Seeker', 'Opal', 'Rosa',
  'Energy', 'Switch Cart', 'Sabrina', 'Ghetsis', 'Giovanni', 'Archer', 'Ariana', 'Petrel', 'Proton', 'Lillie', 'Nemona',
  'Penny', 'Jacq', 'Clavell', 'Geeta', 'Rika', 'Poppy', 'Larry', 'Katy', 'Grusha', 'Kofu', 'Ryme', 'Iris', 'Hop', 'Marnie',
  'Raihan', 'Cynthia', 'Ethan', 'Misty', 'Brock', 'Erika', 'Steven', 'Arven', 'Iono']
  .filter(n => !['Arven', 'Iono'].includes(n)));   // Arven and Iono are never plain words here: always checked

// [file, text on the line, reason]. Only for text that is not advice to play the card.
const ALLOW = [
  ['js/core.js', 'const PT_TAGS = ', 'Tera, Ancient and Future tags for every printing, so old lists a player pastes still read right'],
  ['js/core.js', 'Colress', 'Kyurem\'s own card text names Colress cards'],
  ['opponent/decks.js', 'Colress', 'Kyurem\'s own card text names Colress cards'],
  ['puzzle/daily.json', 'Colress', 'Kyurem\'s own card text names Colress cards'],
  ['cards/kyurem.html', 'Colress', 'Kyurem\'s own card text names Colress cards'],
  ['.github/card-notes.json', 'Colress', 'Kyurem\'s own card text names Colress cards'],
  ['js/tcg-enrich.js', "Tate & Liza", 'Tate & Liza\'s Training card text'],
  ['js/v29-rotation.js', 'Pocket', 'names Pokemon TCG Pocket cards to say they are never legal'],
  ['deck-guides.json', 'Riley McKay', 'a player\'s name in Watch Real Games (3.7.4), not the card'],
  ['deck-dragapult.html', 'Riley McKay', 'a player\'s name in Watch Real Games (3.7.4), not the card'],
  ['deck-dragapult-blaziken.html', 'Riley McKay', 'a player\'s name in Watch Real Games (3.7.4), not the card'],
  ['deck-sharpedo-toxtricity.html', 'Riley McKay', 'a player\'s name in Watch Real Games (3.7.4), not the card'],
];

async function files() {
  const out = [];
  const add = f => { if (existsSync(ROOT + f)) out.push(f); };
  for (const f of await readdir(ROOT)) if (f.endsWith('.html')) add(f);
  for (const d of ['cards', 'es', 'pt', 'fr', 'de', 'it', 'opponent', 'puzzle', 'js', 'worker']) {
    if (!existsSync(ROOT + d)) continue;
    for (const f of await readdir(ROOT + d)) if (/\.(html|js|json)$/.test(f)) add(`${d}/${f}`);
  }
  for (const f of ['deck-guides.json', 'rulings.json', '.github/card-notes.json', 'llms.txt', 'faq.html', 'sw.js']) if (!out.includes(f)) add(f);
  return out;
}

const decode = s => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\\u2019|[’]/g, "'").replace(/\\'/g, "'").replace(/\\"/g, '"');
// Drops /* */ and // comments, keeping line breaks so line numbers stay right. Strings are left alone
// (a // inside quotes, as in a web address, is kept).
function dropComments(s) {
  let o = '', i = 0, q = null;
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (q) { o += c; if (c === '\\') { o += d || ''; i += 2; continue; } if (c === q) q = null; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; o += c; i++; continue; }
    if (c === '/' && d === '*') { const e = s.indexOf('*/', i + 2); const body = s.slice(i, e < 0 ? s.length : e + 2); o += body.replace(/[^\n]/g, ' '); i += body.length; continue; }
    if (c === '/' && d === '/' && !/[:\w]$/.test(o.slice(-1))) { const e = s.indexOf('\n', i); i = e < 0 ? s.length : e; continue; }
    // A regex literal: skip to its end so quotes inside it don't open a string.
    if (c === '/' && /[=(,:;!&|?{}\[\n]\s*$/.test(o.slice(-20))) {
      let j = i + 1, cls = false;
      while (j < s.length && s[j] !== '\n') { if (s[j] === '\\') { j += 2; continue; } if (s[j] === '[') cls = true; else if (s[j] === ']') cls = false; else if (s[j] === '/' && !cls) break; j++; }
      o += s.slice(i, j + 1); i = j + 1; continue;
    }
    o += c; i++;
  }
  return o;
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cards = JSON.parse(await read('cards.json'));
const legal = new Set(cards.cards.map(c => c.n));
for (const e of ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal']) { legal.add(`Basic ${e} Energy`); legal.add(`${e} Energy`); }
const rotated = JSON.parse(await read('rotated-cards.json')).names.filter(n => !legal.has(n) && !WORDS.has(n));
const legalRe = new RegExp([...legal].sort((a, b) => b.length - a.length).map(esc).join('|'), 'g');
const rotRe = new RegExp(`(?<![\\w'-])(${rotated.sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\w'-])`, 'g');

const hits = [];
for (const f of await files()) {
  let t = decode(await read(f));
  if (/\.(js|mjs)$/.test(f)) t = dropComments(t);
  const lines = t.split('\n');
  lines.forEach((line, i) => {
    const masked = line.replace(legalRe, m => '\u0000'.repeat(m.length));
    for (const m of masked.matchAll(rotRe)) {
      if (ALLOW.some(([af, txt]) => af === f && line.includes(txt))) continue;
      hits.push({ f, line: i + 1, name: m[1], ctx: line.slice(Math.max(0, m.index - 50), m.index + m[1].length + 50).trim() });
    }
  });
}

// 3.6.29: card name tables in the app's code (the grader's overrides, damage boosters, Goldfish text) key cards
// by lower case name in quotes ('iono', "nest ball"). A quoted string that is exactly a rotated name, in any
// case, is a hit too, so a table can't keep crediting a rotated card.
const rotLower = new Map(rotated.map(n => [n.toLowerCase(), n]));
// Not card tables: translations (Mars, Dan are words there) and Sparring's effect keywords ('janine', 'az').
const QSKIP = f => /^js\/i18n/.test(f) || f === 'opponent/effects.js';
// Blocks that list names on purpose and credit no card: [file, first line text, last line text, reason].
const QBLOCKS = [['js/core.js', 'const CAT_TRAINER_NAMES', '].map(', 'Trainer names that contain a species, so an old card is not read as a Pokemon']];
for (const f of (await files()).filter(f => /\.(js|mjs)$/.test(f) && !QSKIP(f))) {
  const lines = dropComments(decode(await read(f))).split('\n');
  const skip = new Set();
  for (const [bf, a, b] of QBLOCKS) if (bf === f) { const i0 = lines.findIndex(l => l.includes(a)); if (i0 >= 0) for (let j = i0; j < lines.length; j++) { skip.add(j); if (lines[j].includes(b)) break; } }
  lines.forEach((line, i) => {
    if (skip.has(i)) return;
    for (const m of line.matchAll(/(['"])([^'"\n]{1,60}?)\1/g)) {
      const n = rotLower.get(m[2].toLowerCase());
      if (!n || legal.has(m[2])) continue;
      if (/^[a-z0-9-]+-ex$/.test(m[2])) continue;   // a deck's id, like 'greninja-ex'
      if (ALLOW.some(([af, txt]) => af === f && line.includes(txt))) continue;
      if (hits.some(h => h.f === f && h.line === i + 1 && h.name === n)) continue;
      hits.push({ f, line: i + 1, name: n, ctx: line.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).trim() });
    }
  });
}

// 3.6.29: a guide's card table or picture caption must show a Standard legal print. A rotated print of a
// card that has a legal reprint (Pokégear 3.0 SVI 186, now BLK 84) is still a hit on guide pages.
const oldPrint = new Map();
for (const r of JSON.parse(await read('prints.json')).rows) for (const o of r.o || []) oldPrint.set(o, r.n);
for (const f of (await files()).filter(f => /^(deck-[^/]*|cards\/[^/]*)\.html$/.test(f))) {
  (await read(f)).split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/<td>([A-Z0-9]{2,4}) (\d+[a-z]?)<\/td>|<figcaption>[^<]*, ([A-Z0-9]{2,4}) (\d+[a-z]?)<\/figcaption>/g)) {
      const pr = `${m[1] || m[3]} ${m[2] || m[4]}`;
      if (oldPrint.has(pr)) hits.push({ f, line: i + 1, name: `${oldPrint.get(pr)} ${pr}`, ctx: 'rotated print on a guide page' });
    }
  });
}

if (process.argv.includes('--list')) for (const h of hits) console.log(`${h.f}:${h.line}  ${h.name}  | ${h.ctx}`);
if (hits.length) {
  if (!process.argv.includes('--list')) for (const h of hits) console.error(`${h.f}:${h.line}: "${h.name}" is not legal in Standard (regulation ${cards.firstLegal} and later). ${h.ctx}`);
  console.error(`Standard check failed: ${hits.length} mention${hits.length === 1 ? '' : 's'} of cards outside Standard.`);
  process.exit(1);
}
console.log(`Standard check passed: no card outside Standard named in ${(await files()).length} files (${rotated.length} rotated names, ${legal.size} legal).`);

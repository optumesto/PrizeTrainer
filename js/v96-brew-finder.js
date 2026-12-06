// ═══════════ 3.7.4: Brew Finder ═══════════
// Mason, Dec 2026 (gap map): card search for deck builders. Searches every Standard legal card by name, card
// kind, Trainer kind, Pokémon type, Stage, HP range, Retreat Cost, Weakness, Ability or attack name, card text
// and ACE SPEC. Results show the card's name, set and number, kind, HP and the line that matched, best match
// first (name, then Ability or attack name, then card text), 25 at a time. Tapping a card opens the app's own
// card details (cd31Show in card-details.js). Add to Builder puts one copy in the deck builder's list (bldAdd
// in v68-deck-builder.js, which keeps to 4 with the same name).
// Works With: pick a Pokémon and see the cards whose text names it, its evolution line, its type ("Psychic
// Pokémon") or its Energy type ("Basic Psychic Energy"), each with the line that names it. This reads card text
// and nothing else: it is labeled "Cards Whose Text Names It" and is not a synergy grade.
// Data: cards.json (every Standard legal card, with Retreat Cost and Weakness since 3.7.4) and cards-text.json
// (the card text, read only when Brew Finder opens), both built weekly by build-cards.mjs from pokemon-tcg-data
// with SVP and MEP promos from TCGdex. Card names and card text stay English (data-no-tr). No ads, nothing saved,
// nothing sent. Display only: nothing here changes a grade.

const BF96_TYPE = { G: 'Grass', R: 'Fire', W: 'Water', L: 'Lightning', P: 'Psychic', F: 'Fighting', D: 'Darkness', M: 'Metal', Y: 'Fairy', N: 'Dragon', C: 'Colorless' };
const BF96_CSS = { G: 'grass', R: 'fire', W: 'water', L: 'electric', P: 'psychic', F: 'fighting', D: 'dark', M: 'metal', Y: 'fairy', N: 'dragon', C: '' };
const BF96_TK = { I: 'Item', S: 'Supporter', D: 'Stadium', O: 'Pokémon Tool' };
const BF96_STAGE = ['Basic', 'Stage 1', 'Stage 2'];
const BF96_PAGE = 25;
const bf96 = { mode: 'find', q: '', kind: '', tk: '', ty: '', st: '', hp0: '', hp1: '', rc: '', wk: '', ace: false, shown: BF96_PAGE, pick: null, wq: '', wshown: {} };
let bf96Cards = null, bf96Load = null, bf96Text = null, bf96TextLoad = null, bf96TextFail = false, bf96Timer = 0, bf96List = [];

const bf96Fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const bf96Key = e => e.s + ' ' + e.no;

function openBrewFinder() {
  showScreen('brew');
  bf96Render();
  bf96Data().then(() => bf96Render());
  bf96TextData().then(() => bf96Render());
}

/** cards.json, once. Offline the first time it fails, and the next open tries again. */
function bf96Data() {
  if (bf96Load) return bf96Load;
  bf96Load = fetch('cards.json').then(r => r.ok ? r.json() : null).catch(() => null).then(d => {
    const list = d && Array.isArray(d.cards) ? d.cards : null;
    if (!list) { bf96Load = null; return; }
    bf96Cards = list.filter(e => e && typeof e.n === 'string' && /^[PTE]$/.test(e.k)).map(e => Object.assign({}, e, { nf: bf96Fold(e.n), wf: bf96Fold(e.w || '') }));
    bf96Cards.byName = new Map();
    bf96Cards.forEach(e => { const k = e.n.toLowerCase(); if (!bf96Cards.byName.has(k)) bf96Cards.byName.set(k, e); });
  });
  return bf96Load;
}
/** cards-text.json, read only once Brew Finder opens. Without it, names, Abilities and attacks are still searched. */
function bf96TextData() {
  if (bf96TextLoad) return bf96TextLoad;
  bf96TextFail = false;
  bf96TextLoad = fetch('cards-text.json').then(r => r.ok ? r.json() : null).catch(() => null).then(d => {
    if (!d || !d.cards || typeof d.cards !== 'object') { bf96TextFail = true; bf96TextLoad = null; return; }
    const m = new Map();
    for (const k in d.cards) {
      const lines = d.cards[k];
      if (!Array.isArray(lines)) continue;
      m.set(k, lines.filter(l => Array.isArray(l) && typeof l[2] === 'string').map(l => {
        const x = { k: l[0], n: String(l[1] || '').normalize('NFC'), t: l[2].normalize('NFC'), c: String(l[3] || ''), d: String(l[4] || '') };
        x.tf = bf96Fold(x.t); x.nf = bf96Fold(x.n);
        return x;
      }));
    }
    bf96Text = m;
  });
  return bf96TextLoad;
}
const bf96Lines = e => (bf96Text && bf96Text.get(bf96Key(e))) || [];

// ── Search ──
function bf96Pass(e) {
  const f = bf96;
  if (f.kind && e.k !== f.kind) return false;
  if (f.kind === 'T' && f.tk && e.tk !== f.tk) return false;
  if (f.kind === 'E' && f.tk && (f.tk === 'B') !== !!e.be) return false;
  if (f.ace && !e.ace) return false;
  if (f.kind === 'P') {
    if (f.ty && String(e.ty || '').indexOf(f.ty) < 0) return false;
    if (f.st !== '' && e.st !== +f.st) return false;
    const hp = e.hp || 0;
    if (f.hp0 !== '' && hp < +f.hp0) return false;
    if (f.hp1 !== '' && hp > +f.hp1) return false;
    if (f.rc !== '' && (f.rc === '4' ? (e.rc || 0) < 4 : (e.rc || 0) !== +f.rc)) return false;
    if (f.wk && String(e.wk || '').indexOf(f.wk) < 0) return false;
  }
  return true;
}
/** How well a card matches the words: 0 the name is the words, 1 it starts with them, 2 it holds them, 3 an Ability
 *  or attack name, 4 card text. With the line that matched and where. */
function bf96Score(e, q) {
  if (!q) return { s: 5 };
  if (e.nf === q) return { s: 0 };
  if (e.nf.startsWith(q)) return { s: 1 };
  if (e.nf.indexOf(q) >= 0) return { s: 2 };
  const L = bf96Lines(e);
  for (const l of L) if (l.k !== 'R' && l.nf.indexOf(q) >= 0) return { s: 3, l, at: -1, an: l.nf.indexOf(q) };
  if (!L.length && e.wf.indexOf(q) >= 0) return { s: 3, w: true };
  for (const l of L) { const i = l.tf.indexOf(q); if (i >= 0) return { s: 4, l, at: i }; }
  return null;
}
function bf96Find() {
  if (!bf96Cards) return [];
  const q = bf96Fold(bf96.q).replace(/\s+/g, ' ').trim();
  const out = [];
  for (const e of bf96Cards) {
    if (!bf96Pass(e)) continue;
    const m = bf96Score(e, q);
    if (m) out.push({ e, m, ql: q.length });
  }
  out.sort((a, b) => a.m.s - b.m.s || a.e.n.localeCompare(b.e.n) || bf96Key(a.e).localeCompare(bf96Key(b.e)));
  return out;
}

// ── Drawing ──
/** Card text with the matched part marked; a long line is cut around it. */
function bf96Mark(t, at, len) {
  if (at == null || at < 0 || !len) return esc(t.length > 220 ? t.slice(0, 210) + '…' : t);
  let a = 0, b = t.length;
  if (t.length > 220) { a = Math.max(0, at - 90); b = Math.min(t.length, at + len + 120); }
  return (a ? '…' : '') + esc(t.slice(a, at)) + '<mark>' + esc(t.slice(at, at + len)) + '</mark>' + esc(t.slice(at + len, b)) + (b < t.length ? '…' : '');
}
function bf96LineHtml(l, at, len, an) {
  if (!l) return '';
  let h = '<span class="bf96-line" data-no-tr>';
  const nm = an != null && an >= 0 ? esc(l.n.slice(0, an)) + '<mark>' + esc(l.n.slice(an, an + len)) + '</mark>' + esc(l.n.slice(an + len)) : esc(l.n);
  if (l.k === 'A') h += `<span class="bf96-tag">Ability</span> <b>${nm}</b>${l.t ? ': ' : ''}`;
  else if (l.k === 'K') h += `<b>${nm}</b>${l.d ? ` <span class="bf96-dmg">${esc(l.d)}</span>` : ''}${l.t ? ': ' : ''}`;
  return h + bf96Mark(l.t, at, len) + '</span>';
}
function bf96Chips(e) {
  const c = [];
  const ch = (t, x) => `<span class="bf96-chip${x ? ' ' + x : ''}">${t}</span>`;
  if (e.k === 'P') {
    c.push(ch(BF96_STAGE[e.st || 0]));
    String(e.ty || '').split('').forEach(t => { if (BF96_TYPE[t]) c.push(`<span class="bf96-chip"><i class="bf96-dot" style="--t:${BF96_CSS[t] ? `var(--${BF96_CSS[t]})` : 'var(--text-3)'}"></i>${BF96_TYPE[t]}</span>`); });
    if (e.hp) c.push(ch(`<b>${e.hp}</b> <span>HP</span>`));
    if (e.rc != null) c.push(ch(`<span>Retreat</span> <b>${e.rc}</b>`));
    if (e.wk) c.push(ch(`<span>Weakness</span> ${e.wk.split('').map(t => BF96_TYPE[t] || '').join(' ')}`));
  } else if (e.k === 'T') {
    c.push(ch(BF96_TK[e.tk] || 'Trainer'));
  } else c.push(ch(e.be ? 'Basic Energy' : 'Special Energy'));
  if (e.ace) c.push(ch('ACE SPEC', 'ace'));
  return c.join('');
}
function bf96RowHtml(r, i) {
  const e = r.e, m = r.m || {};
  let line = '';
  if (m.l) line = bf96LineHtml(m.l, m.at, r.ql, m.an);
  else if (m.w && e.w) line = `<span class="bf96-line" data-no-tr>${esc(e.w)}</span>`;
  let h = `<div class="bf96-row"><button class="bf96-main" onclick="bf96Open(${i})"><span class="bf96-top"><b class="bf96-n" data-no-tr>${esc(e.n)}</b>`;
  h += `<span class="bf96-pr" data-no-tr>${esc(bf96Key(e))}</span></span><span class="bf96-chips">${bf96Chips(e)}</span>${line}</button>`;
  if (typeof bldAdd === 'function' && !e.meta) h += `<button class="btn btn-sm btn-ghost bf96-add" onclick="bf96Add(${i})">Add to Builder</button>`;
  return h + '</div>';
}
function bf96Sel(id, cur, opts, label) {
  return `<label class="bf96-f"><span>${label}</span><select id="${id}" onchange="bf96Set('${id.slice(5)}',this.value)">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
}
function bf96FiltersHtml() {
  const f = bf96;
  const seg = (v, t) => `<button class="${f.kind === v ? 'on' : ''}" aria-pressed="${f.kind === v}" onclick="bf96Set('kind','${v}')">${t}</button>`;
  let h = `<div class="bf96-search"><input id="bf96-q" type="search" autocomplete="off" spellcheck="false" placeholder="Name, attack, Ability or card text" value="${esc(f.q)}" oninput="bf96Type(this.value)"></div>`;
  h += `<div class="bf96-seg" role="group" aria-label="Card kind">${seg('', 'All')}${seg('P', 'Pokémon')}${seg('T', 'Trainer')}${seg('E', 'Energy')}</div>`;
  h += '<div class="bf96-fs">';
  const types = Object.keys(BF96_TYPE).map(t => [t, BF96_TYPE[t]]);
  if (f.kind === 'P') {
    h += bf96Sel('bf96-ty', f.ty, [['', 'Any Type']].concat(types), 'Type');
    h += bf96Sel('bf96-st', f.st, [['', 'Any Stage'], ['0', 'Basic'], ['1', 'Stage 1'], ['2', 'Stage 2']], 'Stage');
    const hps = [['', 'Any']].concat([30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250, 260, 270, 280, 300, 320, 340, 350, 360, 380].map(n => [String(n), String(n)]));
    h += bf96Sel('bf96-hp0', f.hp0, hps, 'HP From');
    h += bf96Sel('bf96-hp1', f.hp1, hps, 'HP To');
    h += bf96Sel('bf96-rc', f.rc, [['', 'Any'], ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4 or More']], 'Retreat');
    h += bf96Sel('bf96-wk', f.wk, [['', 'Any']].concat(types.filter(([t]) => !/[YNC]/.test(t))), 'Weakness');
  } else if (f.kind === 'T') {
    h += bf96Sel('bf96-tk', f.tk, [['', 'Any Kind'], ['I', 'Item'], ['S', 'Supporter'], ['D', 'Stadium'], ['O', 'Pokémon Tool']], 'Trainer Kind');
  } else if (f.kind === 'E') {
    h += bf96Sel('bf96-tk', f.tk, [['', 'Any Kind'], ['B', 'Basic Energy'], ['X', 'Special Energy']], 'Energy Kind');
  }
  if (f.kind !== 'P') h += `<label class="bf96-chk"><input type="checkbox"${f.ace ? ' checked' : ''} onchange="bf96Set('ace',this.checked)"><span>ACE SPEC Only</span></label>`;
  h += '</div>';
  return h;
}
function bf96FindHtml() {
  let h = bf96FiltersHtml();
  h += '<div id="bf96-results">' + bf96ResultsHtml() + '</div>';
  return h;
}
function bf96ResultsHtml() {
  if (!bf96Cards) return `<p class="bf96-note">${bf96Load ? 'Loading cards…' : 'The card list could not be loaded. It needs a connection the first time.'}</p>`;
  const list = bf96List = bf96Find();
  let h = '';
  if (bf96TextFail && bf96.q) h += '<p class="bf96-note">Card text could not be loaded, so names, Abilities and attacks are searched.</p>';
  h += `<div class="bf96-count"><span>Cards Found</span> <b>${list.length}</b>`;
  if (bf96.q || bf96.kind || bf96.ace) h += '<button class="btn btn-sm btn-ghost" onclick="bf96Clear()">Clear</button>';
  h += '</div>';
  if (!list.length) return h + '<p class="bf96-note">No card matches.</p>';
  h += '<div class="bf96-list">' + list.slice(0, bf96.shown).map(bf96RowHtml).join('') + '</div>';
  if (list.length > bf96.shown) h += '<button class="btn btn-block bf96-more" onclick="bf96More()">Show More</button>';
  return h;
}

// ── Works With ──
/** The Pokémon's evolution line: what it evolves from, back to its Basic, and what evolves from it. */
function bf96Line(e) {
  const names = new Set([e.n]);
  let cur = e;
  for (let i = 0; i < 2 && cur && cur.ef; i++) { names.add(cur.ef); cur = bf96Cards.byName.get(cur.ef.toLowerCase()); }
  let gen = new Set([e.n]);
  for (let i = 0; i < 2; i++) {
    const next = new Set();
    bf96Cards.forEach(x => { if (x.k === 'P' && x.ef && gen.has(x.ef)) { names.add(x.n); next.add(x.n); } });
    gen = next;
  }
  return names;
}
/** Where a name stands in the text as whole words, or -1. */
function bf96Word(t, w) {
  const ok = ch => !ch || !/[A-Za-z0-9À-ɏ]/.test(ch);
  for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) if (ok(t[i - 1]) && ok(t[i + w.length])) return i;
  return -1;
}
function bf96Terms(e) {
  const plain = n => n.replace(/ ex$/, '');
  const own = new Set([e.n, plain(e.n)]);
  const line = new Set();
  bf96Line(e).forEach(n => { [n, plain(n)].forEach(x => { if (!own.has(x)) line.add(x); }); });
  const tys = String(e.ty || '').split('').filter(t => BF96_TYPE[t]);
  const en = new Set(tys.concat(String(e.need || '').split('')).filter(t => BF96_TYPE[t] && !/[NCY]/.test(t)));
  return [
    { id: 'own', label: 'Names It', words: [...own] },
    { id: 'line', label: 'Names Its Evolution Line', words: [...line] },
    { id: 'type', label: 'Names Its Type', words: tys.map(t => BF96_TYPE[t] + ' Pokémon') },
    { id: 'energy', label: 'Names Its Energy Type', words: [...en].map(t => BF96_TYPE[t] + ' Energy') },
  ].filter(g => g.words.length);
}
function bf96WithFind(e) {
  const groups = bf96Terms(e).map(g => Object.assign({ rows: [] }, g));
  const me = bf96Key(e);
  for (const x of bf96Cards) {
    if (bf96Key(x) === me) continue;
    const L = bf96Lines(x);
    found: for (const g of groups) {
      for (const l of L) for (const w of g.words) {
        const at = bf96Word(l.t, w);
        if (at >= 0) { g.rows.push({ e: x, m: { l, at }, ql: w.length }); break found; }
      }
    }
  }
  groups.forEach(g => g.rows.sort((a, b) => a.e.n.localeCompare(b.e.n) || bf96Key(a.e).localeCompare(bf96Key(b.e))));
  return groups;
}
function bf96WithHtml() {
  if (!bf96Cards) return `<p class="bf96-note">${bf96Load ? 'Loading cards…' : 'The card list could not be loaded. It needs a connection the first time.'}</p>`;
  const p = bf96.pick;
  let h = `<div class="bf96-search"><input id="bf96-wq" type="search" autocomplete="off" spellcheck="false" placeholder="Pick a Pokémon" value="${esc(bf96.wq)}" oninput="bf96WType(this.value)"></div>`;
  h += '<div id="bf96-wsug">' + bf96SugHtml() + '</div>';
  if (!p) return h;
  h += `<div class="bf96-pick"><b class="bf96-n" data-no-tr>${esc(p.n)}</b><span class="bf96-pr" data-no-tr>${esc(bf96Key(p))}</span><span class="bf96-chips">${bf96Chips(p)}</span></div>`;
  if (!bf96Text) return h + `<p class="bf96-note">${bf96TextFail ? 'Card text could not be loaded. It needs a connection the first time.' : 'Loading card text…'}</p>`;
  const groups = bf96WithFind(p);
  bf96List = [];
  h += '<h3 class="bf96-h">Cards Whose Text Names It</h3>';
  let any = false;
  groups.forEach(g => {
    if (!g.rows.length) return;
    any = true;
    const n = bf96.wshown[g.id] || 10;
    h += `<div class="bf96-g"><div class="bf96-gh"><span>${g.label}</span> <b>${g.rows.length}</b></div><div class="bf96-list">`;
    g.rows.slice(0, n).forEach(r => { h += bf96RowHtml(r, bf96List.push(r) - 1); });
    h += '</div>';
    if (g.rows.length > n) h += `<button class="btn btn-sm bf96-more" onclick="bf96WMore('${g.id}')">Show More</button>`;
    h += '</div>';
  });
  if (!any) h += '<p class="bf96-note">No card text names it.</p>';
  return h;
}
function bf96SugHtml() {
  const q = bf96Fold(bf96.wq).trim();
  if (!q || !bf96Cards || (bf96.pick && bf96Fold(bf96.pick.n) === q)) return '';
  const hits = bf96Cards.filter(e => e.k === 'P' && e.nf.indexOf(q) >= 0)
    .sort((a, b) => (b.nf.startsWith(q) - a.nf.startsWith(q)) || a.n.localeCompare(b.n)).slice(0, 8);
  if (!hits.length) return '<p class="bf96-note">No Pokémon by that name.</p>';
  return '<div class="bf96-sug">' + hits.map(e => `<button onclick="bf96Pick('${esc(bf96Key(e))}')"><b data-no-tr>${esc(e.n)}</b><span data-no-tr>${esc(bf96Key(e))}</span></button>`).join('') + '</div>';
}

// ── Actions ──
function bf96Render() {
  const body = document.getElementById('brew-body');
  if (!body) return;
  const tab = (m, t) => `<button class="${bf96.mode === m ? 'on' : ''}" aria-pressed="${bf96.mode === m}" onclick="bf96Mode('${m}')">${t}</button>`;
  const focus = document.activeElement && body.contains(document.activeElement) ? document.activeElement.id : '';
  body.innerHTML = `<div class="bf96"><div class="bf96-tabs" role="group" aria-label="Brew Finder">${tab('find', 'Search')}${tab('with', 'Works With')}</div>`
    + (bf96.mode === 'with' ? bf96WithHtml() : bf96FindHtml()) + '</div>';
  if (focus) { const el = document.getElementById(focus); if (el && el.focus) { el.focus(); if (el.setSelectionRange && el.value) try { el.setSelectionRange(el.value.length, el.value.length); } catch (_) {} } }
}
function bf96DrawResults() { const b = document.getElementById('bf96-results'); if (b) b.innerHTML = bf96ResultsHtml(); else bf96Render(); }
function bf96Mode(m) { bf96.mode = m; bf96Render(); }
function bf96Type(v) {
  bf96.q = String(v).slice(0, 80); bf96.shown = BF96_PAGE;
  clearTimeout(bf96Timer); bf96Timer = setTimeout(bf96DrawResults, 140);
}
function bf96Set(k, v) {
  if (k === 'kind') { if (bf96.kind === v) return; bf96.kind = v; bf96.tk = ''; if (v === 'P') bf96.ace = false; }
  else if (k === 'ace') bf96.ace = !!v;
  else if (k in bf96) bf96[k] = v;
  bf96.shown = BF96_PAGE;
  bf96Render();
}
function bf96Clear() { Object.assign(bf96, { q: '', kind: '', tk: '', ty: '', st: '', hp0: '', hp1: '', rc: '', wk: '', ace: false, shown: BF96_PAGE }); bf96Render(); }
function bf96More() { bf96.shown += BF96_PAGE; bf96DrawResults(); }
function bf96WType(v) {
  bf96.wq = String(v).slice(0, 60);
  clearTimeout(bf96Timer);
  bf96Timer = setTimeout(() => { const b = document.getElementById('bf96-wsug'); if (b) b.innerHTML = bf96SugHtml(); }, 120);
}
function bf96Pick(key) {
  const e = bf96Cards && bf96Cards.find(x => bf96Key(x) === key);
  if (!e) return;
  bf96.pick = e; bf96.wq = e.n; bf96.wshown = {};
  bf96Render();
}
function bf96WMore(id) { bf96.wshown[id] = (bf96.wshown[id] || 10) + 20; bf96Render(); }

/** The card for the app's card details sheet, from what cards.json and cards-text.json hold. */
function bf96Card(e) {
  const L = bf96Lines(e), low = t => (BF96_TYPE[t] || '').toLowerCase();
  const c = { name: e.n, set: e.s, num: e.no, count: 0, supertype: e.k === 'P' ? 'Pokémon' : e.k === 'T' ? 'Trainer' : 'Energy', ace: !!e.ace };
  if (e.k === 'P') {
    Object.assign(c, { hp: e.hp, types: String(e.ty || '').split('').map(low).filter(Boolean), evolvesFrom: e.ef || '',
      stage: e.st === 2 ? 'stage2' : e.st === 1 ? 'stage1' : 'basic', sub: e.tera ? ['tera'] : [],
      atext: L.filter(l => l.k === 'A').map(l => [l.n, l.t]),
      attacks: L.filter(l => l.k === 'K').map(l => ({ name: l.n, cost: l.c.split('').map(low), dmg: l.d })),
      retreat: e.rc, weak: e.wk ? low(e.wk[0]) : '' });
  } else if (e.k === 'T') {
    Object.assign(c, { ttype: { I: 'item', S: 'supporter', D: 'stadium', O: 'tool' }[e.tk] || 'item', rtext: L.filter(l => l.k === 'R').map(l => l.t).join(' ') });
  } else Object.assign(c, { basic: !!e.be, etext: L.filter(l => l.k === 'R').map(l => l.t).join(' ') });
  return c;
}
function bf96Open(i) {
  const r = bf96List[i];
  if (!r || typeof cd31Show !== 'function') return;
  cd31Show(null, bf96Card(r.e));
}
function bf96Add(i) {
  const r = bf96List[i];
  if (!r || typeof bldAdd !== 'function') return;
  if (typeof bld === 'undefined' || !bld || !Array.isArray(bld.rows)) return;
  const n = bldAdd(r.e, 1);
  if (n && typeof bldWrite === 'function') bldWrite();
  if (typeof showToast === 'function') showToast(n ? 'Added to Builder' : 'The Builder already has 4 of this card.');
}

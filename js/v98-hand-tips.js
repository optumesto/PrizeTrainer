// 3.8.0: How to Play This Hand (Hand tab, after Lock In). Mason Dec 11: "the other two sound like a great idea"
// (Top 8 rate and hand advice, from the TCG Tools feature check). Reads only this hand and the deck list:
// which line to build, which Basic to bench, which search card fetches which piece, what is still missing,
// and a few fixed tips. Search limits come from each card's own text (HP caps, Stage, rule box, type, "up to N").
// Card names stay English (data-no-tr); every label and tip is a fixed sentence so all 6 languages translate it.

function hp98Pc(c) {
  if (!c) return null;
  const sub = (c.subtypes || []).concat((typeof gfInfo === 'function' ? gfInfo(c).sub : []) || []).map(s => String(s).toLowerCase());
  const st = String(c.stage || '').toLowerCase();
  return {
    st: st === 'stage1' || st === 'stage2' ? st : 'basic',
    hp: +c.hp || 0,
    ex: sub.includes('ex') || / ex$/i.test(c.name || ''),
    rule: sub.some(s => G115_RULE.has(s)) || / (ex|v|vstar|vmax|gx)$/i.test(c.name || ''),
    types: (c.types || []).map(s => String(s).toLowerCase()),
  };
}

/** What one search card can fetch: a list of slots, each a test on a piece. Only a Trainer whose own text says
 *  "search your deck for" counts, since a card that looks at the top few cards may find nothing. */
function hp98Slots(c, g) {
  const rt = gtNorm(typeof gfInfo === 'function' ? gfInfo(c).rtext : c.rtext || '');
  const m = rt.match(/search your deck for ([^.]*)/);
  if (!m) return [];
  const q = m[1];
  const pk = (f) => p => p.kind === 'pkmn' && p.pc && (!f.st || (f.st === 'evolution' ? p.pc.st !== 'basic' : p.pc.st === f.st))
    && (!f.hp || !p.pc.hp || p.pc.hp <= f.hp) && (!f.noRule || !p.pc.rule) && (!f.ex || p.pc.ex) && (!f.type || p.pc.types.includes(f.type));
  const out = [];
  // Dawn: one of each Stage.
  if (/basic pokemon, a stage 1 pokemon,? and a stage 2 pokemon/.test(q)) return ['basic', 'stage1', 'stage2'].map(st => pk({ st }));
  if ((g.sBasic || g.sAny) && /pokemon/.test(q)) {
    const f = {};
    const ks = (q.match(/\b(?:basic|stage 1|stage 2|evolution) pokemon/g) || []).map(x => x.replace(/ pokemon$/, ''));
    if (ks.length === 1) f.st = ks[0] === 'stage 1' ? 'stage1' : ks[0] === 'stage 2' ? 'stage2' : ks[0];
    else if (!ks.length && g.sBasic) f.st = 'basic';
    const hp = q.match(/with (\d+) hp or less/); if (hp) f.hp = +hp[1];
    if (/(?:doesn't|does not) have a rule box/.test(q)) f.noRule = true;
    if (/pokemon ex\b/.test(q)) f.ex = true;
    const ty = q.match(/\b(grass|fire|water|lightning|psychic|fighting|darkness|metal|dragon|fairy|colorless) pokemon/); if (ty) f.type = ty[1];
    const n = ks.length <= 1 ? +((q.match(/up to (\d+)/) || [])[1] || 1) : 1;
    for (let i = 0; i < Math.min(n, 3); i++) out.push(pk(f));
  }
  if (g.sItem && /\b(item|trainer) card/.test(q)) out.push(p => p.kind === 'candy');
  return out;
}

function hp98Tips(deck, groups, handCount, hand, line, isPick) {
  try {
    if (!line || line.basic < 0) return '';
    const cardOf = i => (deck.cards || []).find(c => String(c.name || '').toLowerCase() === groups[i].key);
    const inH = i => i >= 0 && handCount[i] > 0;
    const nm = i => esc(groups[i].name);
    const candyIdx = groups.map((g, i) => g.candy ? i : -1).filter(i => i >= 0);
    const pkP = i => ({ kind: 'pkmn', i, pc: hp98Pc(cardOf(i)) });
    const need = [];
    if (!inH(line.basic)) need.push([pkP(line.basic)]);
    if (line.stage === 'stage2') {
      const candyIn = candyIdx.some(inH);
      if (!inH(line.s1) && !candyIn) {
        const alt = [];
        if (line.s1 >= 0) alt.push(pkP(line.s1));
        candyIdx.forEach(i => alt.push({ kind: 'candy', i }));
        if (alt.length) need.push(alt);
      }
    }
    if (line.top >= 0 && !inH(line.top)) need.push([pkP(line.top)]);

    // Search slots from the Trainers in hand. One Supporter a turn, so only one Supporter's slots are used.
    const slots = [];
    groups.forEach((g, gi) => {
      if (!inH(gi) || !(g.sBasic || g.sAny || g.sItem)) return;
      const c = cardOf(gi);
      if (!c || String(c.supertype || '').toLowerCase() !== 'trainer') return;
      const sup = (c.subtypes || []).concat(gfInfo(c).sub || []).some(s => /supporter/i.test(s));
      const per = hp98Slots(c, g);
      const copies = sup ? 1 : handCount[gi];
      for (let k = 0; k < copies; k++) per.forEach(t => slots.push({ gi, sup, t, used: false }));
    });
    const fits = (alt, s) => alt.find(p => s.t(p));
    const order = need.map(alt => ({ alt, n: slots.filter(s => fits(alt, s)).length })).sort((a, b) => a.n - b.n);
    const found = [], missing = [];
    let supUsed = -1;
    order.forEach(({ alt }) => {
      const ok = slots.filter(s => !s.used && fits(alt, s) && (!s.sup || supUsed < 0 || supUsed === s.gi))
        .sort((a, b) => a.sup - b.sup);
      if (!ok.length) { missing.push(alt); return; }
      const s = ok[0]; s.used = true; if (s.sup) supUsed = s.gi;
      found.push({ by: s.gi, sup: s.sup, p: fits(alt, s) });
    });

    const row = (k, v) => `<div class="hp98-r"><span class="hp98-k">${k}</span><span class="hp98-v" data-no-tr>${v}</span></div>`;
    let h = `<div class="g-sec hp98" style="margin-top:1rem"><div class="g-sec-t">How to Play This Hand</div>
      <div class="g-sec-i">${isPick ? 'Built around your pick, which matches the best odds from this hand.' : 'Built around the line with the best odds from this hand.'}</div>`;
    h += row('Commit to:', nm(line.top >= 0 ? line.top : line.basic));
    if (inH(line.basic)) h += row('Bench now:', nm(line.basic));
    if (found.length) h += row('Search first:', found.map(f => `${nm(f.by)} → ${nm(f.p.i)}`).join(', '));
    if (missing.length) h += row('Still missing:', missing.map(alt => alt.map(p => nm(p.i)).join(' / ')).join(', '));
    const dig = groups.map((g, i) => g.drawT1 && inH(i) ? i : -1).filter(i => i >= 0);
    if (missing.length && dig.length) h += row('Dig with:', dig.map(nm).join(', '));

    const tips = [];
    const handTrainers = groups.map((g, i) => inH(i) ? cardOf(i) : null).filter(c => c && String(c.supertype || '').toLowerCase() === 'trainer');
    const isSup = c => (c.subtypes || []).concat(gfInfo(c).sub || []).some(s => /supporter/i.test(s));
    const wipes = handTrainers.some(c => isSup(c) && /\b(discard|shuffle)s? (your|their) hand\b/.test(gtNorm(gfInfo(c).rtext || c.rtext || '')));
    const itemsFind = found.some(f => !f.sup);
    if (wipes && (found.length || inH(line.basic))) tips.push('Play your search cards and bench your Basics before a Supporter that discards or shuffles away your hand.');
    else if (itemsFind && handTrainers.some(isSup)) tips.push('Play search cards before your Supporter, so you know what you still need.');
    if (found.some(f => f.sup)) tips.push('If you go first, you cannot play a Supporter on your first turn, so that search waits for turn 2.');
    if (line.stage === 'stage2' && (candyIdx.some(inH) || found.some(f => f.p.kind === 'candy'))) tips.push('Rare Candy says it cannot be used on your first turn or on a Basic put into play that turn, so bench the Basic now and Candy next turn.');
    if (!need.length) tips.push('Every piece of this line is already in your hand.');
    else if (!missing.length) tips.push('Everything this line still needs can be searched out from this hand.');
    else if (dig.length) tips.push('Nothing in this hand finds the missing pieces, so draw cards are your way in.');
    else tips.push('Nothing in this hand finds or draws the missing pieces, so it rests on your draw each turn.');
    h += `<ul class="hp98-tips">${tips.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
    return h;
  } catch (_) { return ''; }
}

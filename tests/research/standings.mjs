// Reads the standings of a fixed list of events once (public API, 30 seconds apart) for a check of deck lists
// against their own results. No player names are kept.
import fs from 'node:fs';
import zlib from 'node:zlib';
const ids = JSON.parse(fs.readFileSync(new URL('./events.json', import.meta.url)));
const out = {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const save = () => fs.writeFileSync('research-standings.json.gz', zlib.gzipSync(JSON.stringify(out), { level: 9 }));
for (const id of ids) {
  await sleep(30000);
  let r;
  try { r = await fetch(`https://play.limitlesstcg.com/api/tournaments/${id}/standings`, { headers: { 'User-Agent': 'RdyDeck-data-refresh/1.0 (+https://rdydeck.com/)', Accept: 'application/json' }, signal: AbortSignal.timeout(30000) }); }
  catch (e) { console.log(id, String(e)); continue; }
  if (r.status === 429) { console.log('rate limited, stopping'); break; }
  if (!r.ok) { console.log(id, r.status); continue; }
  const s = await r.json();
  out[id] = s.filter(x => x && x.deck && x.deck.id && x.decklist).map(x => [x.deck.id, x.placing, [x.record && x.record.wins, x.record && x.record.losses, x.record && x.record.ties],
    ['pokemon', 'trainer', 'energy'].flatMap(p => (x.decklist[p] || []).map(c => [p[0], c.count, c.name, c.set, c.number]))]);
  console.log(id, s.length, out[id].length);
  if (Object.keys(out).length % 10 === 0) save();
}
save();

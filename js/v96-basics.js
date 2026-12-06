// ═══════════ 3.7.4: Tournament Basics ═══════════
// Mason, 6 Dec 2026, from the gap map: a short guide for a player going to a first Play! Pokémon event
// (League Challenge, League Cup, Regional). His rule for it: "We can use anything that pokemon allows us
// to use." So every line here comes from an official Pokémon source, and each card names its sources
// (document, section number where there is one, and a link):
//   Play! Pokémon Tournament Rules Handbook and Play! Pokémon TCG Tournament Handbook, both the revision
//     dated 21 May 2026, read 6 Dec 2026 from Pokémon's own file host (mcdn.pokemon.com) because
//     www.pokemon.com turned the reader away. The links point to the files that Pokémon's documents page
//     (play.pokemon.com/en-us/resources/documents) links, which may be a newer revision.
//   Play! Pokémon Penalty Guidelines, revision dated 21 May 2026, read the same way.
//   play.pokemon.com: Local Pokémon TCG Tournaments, Competitive Pokémon Rules and Formats, How to Get a
//     Player ID. championships.pokemon.com: the Regional and Special Championships and International
//     Championships pages. events.pokemon.com: the Event Locator (linked, not read).
// A rule that could not be read in an official source is left out, not guessed. The birth years for each
// age division are left out on purpose: the revision read lists the 2026 season, and the 2027 season began
// on 1 Sep 2026.
// Deck legality, the deck list sheet and What to Bring are the Event Day Kit's (js/v96-event-kit.js), so
// this only points to it, and only when it is in the build.
// Display only: nothing here changes a grade. Nothing is saved or sent. No ads on this screen.
// rdydeck.com/#basics opens it.

const TB96_SRC = {
  rules: ['Play! Pokémon Tournament Rules Handbook', 'https://www.pokemon.com/static-assets/content-assets/cms2/pdf/play-pokemon/rules/play-pokemon-tournament-rules-handbook-en.pdf'],
  tcg: ['Play! Pokémon TCG Tournament Handbook', 'https://www.pokemon.com/static-assets/content-assets/cms2/pdf/play-pokemon/rules/play-pokemon-tcg-tournament-handbook-en.pdf'],
  pen: ['Play! Pokémon Penalty Guidelines', 'https://www.pokemon.com/static-assets/content-assets/cms2/pdf/play-pokemon/rules/play-pokemon-penalty-guidelines-en.pdf'],
  local: ['Local Pokémon TCG Tournaments', 'https://play.pokemon.com/en-us/local-tournaments/tcg/'],
  formats: ['Competitive Pokémon Rules and Formats', 'https://play.pokemon.com/en-us/resources/rules/'],
  regionals: ['Pokémon Regional & Special Championships', 'https://championships.pokemon.com/en-us/about/pokemon-regional-and-special-championships'],
  intl: ['The Pokémon International Championships', 'https://championships.pokemon.com/en-us/about/international-championships'],
  pid: ['How to Get a Player ID', 'https://play.pokemon.com/en-us/resources/documents/player-id-generation-article/'],
};
const TB96_LOCATOR = 'https://events.pokemon.com/EventLocator/?locale=en-us';

// Each card: title, rows (a row is plain text, or [English event name, text]), sources [[doc, sections]].
const TB96_CARDS = [
  { t: 'Kinds of Events', rows: [
    ['League Challenge', 'Entry level events at a local League that award a small amount of Championship Points.'],
    ['League Cup', 'Similar in size to a League Challenge, but often with more players and more Championship Points.'],
    ['Regional and Special Championships', 'The largest events for attendance and Championship Point payouts.'],
    ['International Championships', 'Draw players from around the globe during the Championship Series season.'],
    ['World Championships', 'Championship Points count toward an invitation.'],
    'Championship Series events award Championship Points to players who place highly in the final standings.',
  ], src: [['local', ''], ['rules', '4.1.2, 4.1.2.1, 4.1.2.2'], ['regionals', ''], ['intl', '']] },
  { t: 'How Rounds Work', rows: [
    'Swiss rounds come first. Round 1 is paired at random, then you play people with the same or a similar record.',
    'At Championship Series events, a match is a single game or best of three. Top cut matches are best of three.',
    'Championship Series rounds get at least 30 minutes for a single game and 50 minutes for best of three.',
    'When the timer hits 0, time is called. Players then have 15 more minutes to play three more turns, and the round ends when those 15 minutes run out.',
    'In Swiss, a match that is not finished can end in a tie. In best of three, if one player won game 1 and game 2 is not over, that player wins the match.',
    'After Swiss, the top players are seeded into a single elimination top cut and play until one is left. Top cut matches cannot end in a tie.',
    'You can ask a judge for a time check.',
  ], src: [['rules', '5.5.1, 5.5.3, 5.5.6'], ['tcg', '7.4.3, 7.4.4.2, 7.4.4.3']] },
  { t: 'Age Divisions', names: ['Junior', 'Senior', 'Masters'], rows: [
    'Players are split into three age divisions.',
    'Your division is set by your year of birth at the start of the season, and it does not change during that season.',
    'The season starts on September 1 each year, so divisions change over on that day.',
    'The birth years for each division are in the age division table of the current handbook.',
  ], src: [['rules', '5.1.3']] },
  { t: 'Your Deck at an Event', rows: [
    'Championship Series events need a deck list with the exact cards in your deck. Depending on the event, you bring a legible copy or submit it online before Round 1.',
    'Standard is the most common format. Cards leave Standard by their regulation mark, the letter at the bottom left of the card.',
    'Every sleeve in your deck must be the same color and design, condition, size and texture.',
  ], kit: true, src: [['tcg', '2.2, 3.1'], ['formats', '']] },
  { t: 'Good Habits at the Table', rows: [
    'Shuffle in front of your opponent, then offer your deck to be cut once. Your opponent may shuffle it instead.',
    'If a deck does not look shuffled enough, call a judge.',
    'Announce your actions and changes to public information as they happen. If you notice a mistake in that information, point it out right away.',
    'Judges act as a neutral party in each game. When a mistake happens, call a judge.',
    "Answer a judge's questions fully and honestly.",
    'Keep a steady pace. Stalling can be penalized.',
    "This is a summary, not a ruling. The Head Judge's ruling is final.",
  ], src: [['tcg', '6.2, 6.2.1, 6.3.4, 7.4.5'], ['pen', '2.1, 4.2.1'], ['rules', '4.3.3']] },
  { t: 'Getting Started', rows: [
    'You need a Player ID to play in a Play! Pokémon tournament. It is best to make one in your Pokémon Trainer Central account before the event. An organizer can also make one for you there.',
    'A guardian of a child under 13 sets up the account with their own information.',
    "Find events near you with Pokémon's Event Locator.",
  ], locator: true, src: [['rules', '2.2'], ['pid', '']] },
];

function openTournamentBasics() {
  tb96Render();
  showScreen('basics');
}

function tb96Src(list) {
  const items = list.map(([k, sec]) => {
    const [name, url] = TB96_SRC[k];
    return `<span class="tb96-si"><a href="${esc(url)}" target="_blank" rel="noopener" data-no-tr>${esc(name)}</a>${sec ? ` <span data-no-tr>§ ${esc(sec)}</span>` : ''}</span>`;
  }).join('');
  return `<div class="tb96-src"><span>Sources:</span>${items}</div>`;
}

function tb96Row(r) {
  if (Array.isArray(r)) return `<li class="tb96-ev"><b data-no-tr>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`;
  return `<li><span>${esc(r)}</span></li>`;
}

function tb96Render() {
  const body = document.getElementById('basics-body');
  if (!body) return;
  const hasKit = typeof openEventKit === 'function';
  const hasCal = typeof openEventCalendar === 'function';
  const hasTable = typeof openTableTools === 'function';
  const cards = TB96_CARDS.map((c, i) => {
    let extra = '';
    if (c.names) extra += `<div class="tb96-names" data-no-tr>${c.names.map(n => `<span>${esc(n)}</span>`).join('')}</div>`;
    if (c.kit && hasKit) extra += `<div class="tb96-go"><p>The Event Day Kit checks your deck for the event date, makes the deck list sheet and has a What to Bring list.</p><button type="button" class="btn btn-sm" onclick="if (typeof openEventKit === 'function') openEventKit()">Open Event Day Kit</button></div>`;
    if (c.locator) extra += `<div class="tb96-go"><a class="btn btn-sm btn-primary" href="${esc(TB96_LOCATOR)}" target="_blank" rel="noopener">Find an Event</a></div>`;
    return `<details class="tb96-card"${i === 0 ? ' open' : ''}><summary><span>${esc(c.t)}</span><svg class="ic tb96-chev" aria-hidden="true"><use href="#i-next"/></svg></summary>
      <div class="tb96-in">${c.names ? extra : ''}<ul class="tb96-rows">${c.rows.map(tb96Row).join('')}</ul>${c.names ? '' : extra}${tb96Src(c.src)}</div></details>`;
  }).join('');
  const more = [
    hasCal ? `<button type="button" class="btn btn-sm" onclick="if (typeof openEventCalendar === 'function') openEventCalendar()">Open Event Calendar</button>` : '',
    hasTable ? `<button type="button" class="btn btn-sm" onclick="if (typeof openTableTools === 'function') openTableTools()">Open Table Tools</button>` : '',
  ].join('');
  body.innerHTML = `<div class="tb96-wrap">
    <p class="tb96-note">Rules change. Check the linked Pokémon documents for the latest version.</p>
    ${cards}
    ${more ? `<div class="tb96-more">${more}</div>` : ''}
    <p class="r29-note">Checked 6 Dec 2026, against the handbooks and Penalty Guidelines dated 21 May 2026.</p>
  </div>`;
}

// rdydeck.com/#basics opens the guide.
(function () {
  const go = () => { if (location.hash === '#basics') { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {} openTournamentBasics(); } };
  window.addEventListener('hashchange', go);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(go, 0)); else setTimeout(go, 0);
})();

# RdyDeck 3.8.0 (build 233): Top Cut Prep, Tournament Rules, Top 8 Rate, Opening Hand tips and Card Strength for draw Abilities (12 Dec 2026)

- Mason, 12 Dec 2026: "Push it", after choosing to leave the guides work for 3.8.1 ("Lets do #4").
- Top Cut Prep (js/v98-top-cut.js, top-cut.json from top-cut-data.mjs): your deck and your next opponent, the matchup and a plan to win from the deck guides, for use between rounds. Home tile, Practice button, Deck Compare, #topcut.
- Tournament Rules in Rulings: 10 entries (tr-*) from the Tournament Rules Handbook and Penalty Guidelines (21 May 2026 versions), each citing its section, in our own words.
- Top 8 Rate (js/v98-top8.js) in Meta Stats, Expert Mode, online events only. How to Play This Hand (js/v98-hand-tips.js) on the Hand tab after Lock In.
- Card Strength: the change held below, now live.
- Also: What's New (generation list, Top Cut Prep opens from it) in all 6 languages, PT_VERSION v3.8.0, PT_BUILD 233, softwareVersion 3.8.0, sw.js cache v233, stamps. N's Zoroark guide and meta page rebuilt for the new grade. Guides work moved to 3.8.1.

# Part of RdyDeck 3.8.0: draw Ability and Night Joker lock in Card Strength (11 Dec 2026)

- Mason, 11 Dec 2026 (voice): decks that "channel attacks through Pokemon" (Night Joker, Seek Inspiration) and N's Zoroark ex, "one of the relatively stronger ... draw engines in the entire format", read low. Narrowed: Card Strength only, Tournament Strength stays as it is, nothing tuned to results. His release plan (11 Dec): this goes in the larger 3.8.0 update, after a small 3.7.x for AdSense, socials, privacy policy and pre rendering. Held branch held/card-strength-3.8; no push until he says yes.
- Audit: every score for N's Zoroark, Slowking and the other copy decks read from card text. Copied attacks count at the best attack they can copy (Night Joker: N's Zekrom's Rampaging Thunder, 250; Seek Inspiration: Kyurem's Trifrost with Ciphermaniac's Codebreaking and Academy at Night to set the top card). N's Zoroark Card Strength was 8.0 to 9.0 (16th of 40 decks), Rocket's Honchkrow 9.1; the gap was the draw count and the lock, not the attack.
- Draw (js/core.js g351Factors): each Trainer or Pokémon that draws counted as 1 card. A Pokémon whose Ability draws every turn with no condition, stays in play (not evolved further in the list, does not shuffle or discard itself) and stacks (no "can't use more than 1" line) now counts as 2 per copy, since it draws again each turn and with each copy in play. In the test lists only N's Zoroark ex's Trade fits; Mega Kangaskhan ex, Fezandipiti ex, Lunatone, Teal Mask Ogerpon ex (a condition or one per turn), Dudunsparce (shuffles itself) and Drakloak or Kadabra (evolve further, or only on evolving) stay at 1.
- Lock (gViability twinF): the second copy that takes the turn after a lock (3.7.8) counted at 80% of the hit for every attack. It now counts by the Energy the attack costs as the Pokémon pays it: 1 minus 5% per Energy, between 80% and 90% (G350.lockTwinPer, lockTwinMax). Night Joker costs 2 Darkness, so 90%, and the lock 95%; a 4 Energy attack stays at 80%.
- N's Zoroark test lists, overall grade: 021, 028 and 132 Moujii's Dojo 8.3 -> 8.6, 049 Vault of Games #10 8.5 -> 8.8, 116 SEASAC 8.5 -> 8.8, 084 Pumpkaweekly 8.0 -> 8.3. Card Strength 8.5 -> 9.1, 8.9 -> 9.5, 9.0 -> 9.6, 8.0 -> 8.6. Power 8.53 to 8.59 -> 8.66 to 8.71. No other test list moved. Scenario grades and Tournament Strength unchanged. tests/grade-baseline.json updated.
- Also: What's New lines (Draw Ability Card Strength Bug Fixed, Night Joker Lock Grading Bug Fixed) translated in all 6 languages, ready for the 3.8.0 list. Version, build, cache and stamps are set when 3.8.0 is put together.

# RdyDeck 3.7.12, pages only: search snippets for two deck guides (12 Dec 2026)

- Search Console, 28 days to 8 Dec 2026: Talonflame Dusknoir had 89 views at about position 8 and Rocket's Honchkrow 57 at about position 9, both with 0 clicks. Mason, 11 Dec 2026: "Push now".
- build-pages.mjs: a deck guide in deck-guides.json may carry searchName (the name people search, used in the page title and description) and snippetHook (one plain sentence on what the deck does, from the guide's own card text). Without them a guide's title and description are unchanged.
- Rocket's Honchkrow: searchName "Team Rocket's Honchkrow", since most of its searches say "Team Rocket's"; title is now "Team Rocket's Honchkrow Deck List, Dec 2026 | RdyDeck". Hook: Rocket Feathers does 60 for each Team Rocket Supporter you discard.
- Talonflame Dusknoir: title unchanged (it already matched the searches). Hook: Talonflame ex dives in with Mega Kangaskhan ex, and Cursed Blast adds 130.
- Only these two pages are rebuilt. App unchanged, so the app version stays 3.7.11 (build 232).

# RdyDeck 3.7.11 (build 232): language pages arrive translated, and who runs RdyDeck (11 Dec 2026)

- Mason, 11 Dec 2026 (voice): "Let's do those, the ... AdSense and socials and privacy policy and the pre rendering. all in a smaller update. And then we can do a larger 3.8 update". Held for his push.
- Pre-rendering: the five language home pages (/es/, /pt/, /fr/, /de/, /it/) used to arrive with English text in the HTML and were translated only once i18n.js ran, so a crawler without JavaScript read English under a Spanish (and so on) page. lang-pages.mjs now runs the app's own dictionaries over the home screen and the no-script note (prerender-lang.mjs), so each page arrives in its own language. The page also carries the English behind each translated text (#i18n-pre); i18n.js reads it, so switching language and anything that asks for the English still work as before. Checked in a browser emulator for all 5: the page looks the same after the script runs, switching to English gives the English home word for word, and switching back gives the same translation.
- Every English page in the sitemap (66) already served its text without JavaScript; the smallest is Contact at about 430 words. No internal link on any page points to a missing file.
- Socials, Mason (voice, 11 Dec 2026): "mention the fact that my YouTube is a promoter of the app. not the owner of the app, as RDY Deck is run through my LLC. Not owned by me personally." About: Who Makes It now says RdyDeck is owned and run by Optume Ventures LLC and that Mason builds it and writes its deck guides for the company; Follow RdyDeck lists email, Instagram (@rdydeck, official account) and YouTube (M3ttle, @m3ttle_yt, a promoter of RdyDeck, not its owner). Contact gains RdyDeck on Social Media with the same two links. Both links keep the rd-social class, so they stay hidden for players under 13 and ask the age question in the Play app, as before. The in-app About on home gains one line, in all 6 languages: "RdyDeck is owned and run by Optume Ventures LLC. M3ttle on YouTube makes videos that promote RdyDeck and does not own it." YouTube is not added to the site's structured data (sameAs), since that list is for RdyDeck's own accounts.
- Privacy policy: read in full; it already matches what the site does (hosting, Cloudflare Web Analytics, no ads loaded yet, AdSense cookie wording, children, Instagram and YouTube age gate). No change in this release.
- Ad placement check (tests/ads-where-check.mjs) stopped partway on 3.7.10 too: its All rules link step copies cd31RulHtml out of js/card-details.js, which now calls rdFile, and the step did not supply it. It now passes rdFile through as it is on rdydeck.com. All 63 ad checks pass (US only, age question, no ads in the Play app or offline, placeholders kept); no ad code or placement changed. The language, headers and Tournament Basics checks pass too.
- Also: What's New (Language Pages Now Open Already Translated, About RdyDeck Now Says Who Runs It) in all 6 languages, PT_VERSION v3.7.11, PT_BUILD 232, softwareVersion 3.7.11, sw.js cache v232, stamps.

# RdyDeck 3.7.10 (build 231): move and sort cards when checking prizes and in Quickest Win (9 Dec 2026)

- Mason, 9 Dec 2026: "A new feature: Allow cards to be moved/sorted during prize checking and mini game". Held for his push.
- Prize game screen (Prize Check, deck Play, drills, Table Check and tournaments): a Sort button and a Move button sit on each side of the card count, in the same row, so the card art keeps its size. Under 380px wide they show only their icons.
- Sort steps through Shuffled, Deck List (Pokémon, then Trainer, then Energy, in the deck's own list order) and A to Z, and back to Shuffled, which puts back the dealt order. Each sort starts at the first card.
- Move picks up the middle card. Swiping, the arrows or the dot track carry it along, and Place, a tap on it, or Escape puts it down. A tap on a side card puts it down there. On a computer, M picks up or puts down, and the middle card can be dragged left or right with the mouse. The count reads "Moving Card N of M" while a card is picked up, and the card sits a little higher with an outline. No animation or flashing was added.
- Quickest Win: Sort (As Dealt, Pokémon First, A to Z) and Move beside "Your hand". In Move mode a tap picks a card and the next tap puts it in that spot; outside Move mode a tap still opens the card. On a computer a card can be dragged onto another at any time. The face down Prize card tile stays last.
- Only the order cards are shown in changes. Prize Check scoring reads pile totals and guesses, and Quickest Win counts plays, so neither can change, and no Prize card is shown. A new deal or a new puzzle starts as dealt.
- New words in all 6 languages; card names stay English. New file js/v97-move-sort.js; core.js gains a slot number on each carousel card and a hook in the Quickest Win hand.

# RdyDeck 3.7.9, pages only: card guides out of search for AdSense (9 Dec 2026)

- AdSense turned rdydeck.com down a second time on 9 Dec 2026 with no named reason. Mason asked to work out the likely cause and fix what can be fixed, held for his push.
- Checked against Google's four reasons: the verification tag (ca-pub-9707407610376267) is on every home page and ads.txt is live; robots.txt allows every crawler and Search Console shows 203 pages in Google search, so the site is reachable; deck guides, How Grading Works, FAQ and About serve their text in plain HTML; every guide links to About, Privacy and Contact; no page in the sitemap carries noindex.
- Likely cause: card guides. 166 of the 232 sitemap pages were card guides built from one template; about 69% of their sentences repeat on 5 or more other card guides (draw odds, rulebook answers, the byline), with a median of about 190 words of their own. That is the pattern AdSense calls low value content. Deck guides repeat 37%, with a median of about 575 words of their own.
- build-pages.mjs: CARD_GUIDES_IN_SEARCH = false. All 180 card guides stay up and linked, with noindex, follow, and leave the sitemap (232 to 66 pages). The card guide list (cards/) stays in search. In the 28 days to 9 Dec, card guides drew about 11 of the site's roughly 125 search clicks.
- The full build also brings deck guides, card guides, Meta Decks and Improve Your Deck up to the 8 Dec data.
- App unchanged, so the app version stays 3.7.8 (build 230).

# RdyDeck 3.7.8 (build 230): N's Zoroark grading and search card setup speed (9 Dec 2026)

- Mason, 9 Dec 2026: "we need to make sure that N's Zoroark is properly understood for the deck power." Held for his push.
- Card data for N's Zoroark ex, N's Zorua, N's Zekrom, N's PP Up, N's Castle, Buddy-Buddy Poffin, Poké Pad, Cyrano and Ultra Ball matches the official card text. Four misreads in how the grade used it, each fixed for every deck:
- Lock (js/core.js gViability, g350Lock): Rampaging Thunder (copied by Night Joker) stops that Pokémon attacking next turn, and the grade counted only another attacker for the turn between (75% of the hit). A second copy of the same Pokémon now takes that turn when the list runs 2 or more of it and 2 or more ways to switch it in (switching cards and Abilities, or a Stadium that takes away the Retreat Cost, like N's Castle for N's Pokémon). It needs its own Energy, so it counts at 80% (G350.lockTwin), and the lock at 90%.
- Copied attacks (g80Speed, g80Row): setup speed now needs the Pokémon an attack is copied from on the Bench (N's Zekrom for Night Joker's Rampaging Thunder, the Benched Pokémon for Memory Helix), played out next to the attacker like the Wild Growth line.
- Search cards (g80Speed): a card is read for what its text lets it find: Basic only (Nest Ball), an HP cap (Buddy-Buddy Poffin, 70 HP or less), no Rule Box (Poké Pad), Pokémon ex only (Cyrano), Evolution only, or one type. Buddy-Buddy Poffin was read as finding any Pokémon, Stage 1 and Stage 2 included. A Supporter that searches (Cyrano) is the turn's one Supporter.
- Discard pile Energy (g80Speed): N's PP Up and cards like it (Wondrous Patch) attach Basic Energy from the discard pile once one is there, when the attacker fits who it may go to. A spare Energy gets there through a card that discards from hand to play it (Ultra Ball) or the attacker's own discard Ability (Trade).
- N's Zoroark test lists: 049 Vault of Games #10 1st 8.4 -> 8.5, 116 SEASAC 8.4 -> 8.5, 021, 028 and 132 Moujii's Dojo 8.1 -> 8.3, 084 Pumpkaweekly 7.9 -> 8.0 (Power up about 0.3 from the lock). Night Joker on your second turn going first, Best Case: about 15% (was 37%), since N's Zekrom has to be on the Bench and Poffin cannot find N's Zoroark ex or N's Zekrom.
- Other decks: 69 of the 132 test lists lose 0.01 to 0.09 Power (search cards no longer find Evolution Pokémon outside their text), 13 of them 0.1 on the grade (Alakazam Dudunsparce, Sharpedo Toxtricity, Mega Excadrill, Dragapult Blaziken, Cynthia's Garchomp, Lopunny Dudunsparce, Mega Chandelure, Ethan's Typhlosion, Mega Lucario). No other deck went up. tests/grade-baseline.json updated.
- Also: What's New (N's Zoroark Grading Bug Fixed, Search Card Setup Speed Bug Fixed) in all 6 languages, PT_VERSION v3.7.8, PT_BUILD 230, softwareVersion 3.7.8, sw.js cache v230, stamps.

# RdyDeck 3.7.7 (build 229): Goldfish Special Energy fix (9 Dec 2026)

- In-app feedback, 9 Dec 2026 (Bug, v3.7.6 build 228, Windows, English, Talonflame Dusknoir list): "In goldfish mode, The app incorrectly shows insufficient energy to use Talon Hunt on Talonflame ex with Neo Upper Energy attached." Held for Mason's push.
- Cause (js/core.js gfEProv): Goldfish read every Special Energy as 1 Energy and ignored "If this card is attached to a ... Pokémon". Neo Upper Energy gave 1 Energy of any type on every Pokémon, so Talon Hunt (Colorless Colorless) on Talonflame ex (Stage 2, 280 HP, DLR 88) showed "Not enough Energy attached." Benching it with Excited Dive does not change its Stage.
- Goldfish now reads the Pokémon the Energy is on: Neo Upper Energy gives 2 Energy of every type on a Stage 2 and Colorless on anything else; Ignition Energy gives 3 Colorless on an Evolution Pokémon (it gave 1) and 1 on a Basic; Prism Energy gives every type on a Basic only (it gave every type on any Pokémon); Luminous Energy gives Colorless while another Special Energy is attached; Team Rocket's Energy gives 2, each Psychic or Darkness (it gave 1). Attacks that discard Energy of one type read the same.
- Sparring and Quickest Win (puzzle/engine.js, opponent/effects.js) already read Neo Upper, Ignition, Prism and Team Rocket's Energy by the Pokémon they are on; checked on the reported board. Luminous Energy now gives Colorless there too while another Special Energy is attached (it always gave every type).
- tests/goldfish-check.cjs: the reported board (Talonflame ex, Neo Upper Energy, Talon Hunt) and each Energy above on a Basic, Stage 1 and Stage 2, card text copied word for word. Its Sparring link check now reads the link's path, since 3.7.5 made it a full address with ?deck= (the check failed on 3.7.6 too).
- Also: What's New (User Reported Bug Fixed: Goldfish Special Energy; Mason, 9 Dec 2026: "I wanted it to note that that was a User Reported Bug Fix, that way it shows we are responsive") in all 6 languages, PT_VERSION v3.7.7, PT_BUILD 229, softwareVersion 3.7.7, sw.js cache v229, stamps.

# RdyDeck 3.7.6 (build 228): Sparring fixes for Night Joker and N's Castle (8 Dec 2026)

- Mason, 8 Dec 2026, from a Sparring game (N's Zoroark ex vs Aggressive Dragapult): "It did not allow me to choose an attack for my Night Joker, lit just said N's Zekrom, which chose shred", then "I cannot retreat my n;s zekrom with N's castle in play". Held for his push.
- Night Joker (opponent/play.js copyLabel): the game did ask which attack to use, one button per attack, but every button read "A card from your N's Zekrom" (or N's Reshiram), so the attack could not be told apart. Each button now names the attack, its printed damage and whose it is: "Powerful Rage (20×) from your N's Reshiram". The same flaw and fix for Seek Inspiration (Slowking: the attack of the Pokémon it discarded, "Shadow Bind (150)") and Gemstone Mimicry (Team Rocket's Mimikyu: "Crown Opal (180) from their Terapagos ex"). All 6 languages (the existing "from your" row); attack and card names stay English.
- Game log (opponent/effects.js): a copied attack reads "Used N's Reshiram's Powerful Rage" instead of "Used Powerful Rage".
- N's Castle (puzzle/engine.js retreatCost): "N's Pokémon in play (both yours and your opponent's) have no Retreat Cost" was counted as read but never applied, so N's Pokémon kept their printed Retreat Cost and could not retreat without Energy. N's Pokémon on both sides now have no Retreat Cost while it is in play; the board, the Retreat buttons and the opponent all use it. Other Pokémon keep theirs.
- opponent/test/rules.mjs: Night Joker offers all 4 attacks of N's Zekrom and N's Reshiram, Powerful Rage counts Zoroark's damage counters, Rampaging Thunder locks Zoroark, Shred does not, the Aggressive opponent picks Powerful Rage when it Knocks Out, Seek Inspiration's log names the discarded Pokémon's attack, N's Castle on both sides, Dusknoir keeps its cost, and no retreat without N's Castle.
- Also: What's New (Sparring Night Joker Bug Fixed, Sparring N's Castle Bug Fixed) in all 6 languages, PT_VERSION v3.7.6, PT_BUILD 228, softwareVersion 3.7.6, sw.js cache v228, stamps.

# RdyDeck 3.7.5 (build 227): search indexing fixes (7 Dec 2026)

- Mason, 7 Dec 2026: Search Console emailed a new not-indexed reason (Alternate page with proper canonical tag) and showed the Page indexing table. Full SEO permission from Nov 28; held on branch seo-index-375 for his push.
- Page with redirect: links the app builds while it runs (Terms, Privacy, All Rules, Read the Guide on cards and decks, How Grading Works accuracy link, Sparring from the Hand tab, How to Practice and After Event Review) were relative, so on the language home pages (/es/ and the rest) they pointed at /es/terms.html and the like, which the Worker moves to the root page with a 301. They now use rdFile, so every language links the root page straight away.
- Not found (404): Google read the string '/10' in the share card drawing code (js/v45-sample-share-daily.js) as an address and tried rdydeck.com/10. The text drawn is the same; the string no longer looks like an address.
- What's New: the seen mark now stores the What's New version, not the app version, so this release keeps the 3.7.4 card for players who have not seen it yet and does not show it again to those who have.
- Not changed on purpose: the 14 thin card guides keep noindex, follow (3.4.35); offline.html and opponent/play.html keep noindex; http, www and rdydeck.app keep their 301s to https://rdydeck.com; ?src=play, ?ref= and the like keep the home page as canonical.
- Also: PT_VERSION v3.7.5, PT_BUILD 227, softwareVersion 3.7.5, sw.js cache v227, stamps.

# RdyDeck 3.7.4 (build 226): Playing Tips in 9 more deck guides, How to Practice in Casual mode, Sparring drills from guide tips, Event Day Kit, and the gap map: Copy Counts by opponent, Prize Map Planner, Brew Finder, Event Calendar, Table Tools, Tournament Basics, After Event Review, Buy List, Watch Real Games (6 Dec 2026)

- Mason, 6 Dec 2026: "Is there anything else we earned from the data? Like sequencing, deck building, etc?", then "Do all 3". Held on branch drills-tips-374 for his yes.
- Deck guide pages (deck-guides.json tips and vs): Playing Tips for Dragapult Blaziken, Dragapult Dusknoir, Dragapult Dudunsparce, Mega Lucario, Lopunny Dudunsparce, Talonflame Dusknoir, Crustle, Ogerpon Meganium Arboliva and Rocket's Honchkrow; Matchup Notes for Dragapult Blaziken, Mega Lucario, Lopunny Dudunsparce and Crustle; two list ideas (Kieran in Mega Rayquaza, Bug Catching Set in Festival Lead). Every card claim checked against the card's own text; ideas only, no wording copied.
- How to Practice (js/v94-meta-stats.js hp95Sec, Casual mode only, Grade tab): five habits (Search Before You Draw, Plan the Turn Backwards, Check Your Prizes, Ahead or Behind, Test Before You Change) with buttons to Odds, Prize Game, Practice Hands and Sparring (5 Turns). All 6 languages.
- Try It in Sparring (opponent/drills.js): 6 drills, each a preset board from a guide tip with one play that solves it, opened with opponent/play.html?drill=<id> and linked from 7 guides. One turn, no opponent turn, scored on Prize cards taken; never saved and never counted as a game, and a Sparring game in progress stays as it was. opponent/test/drills.mjs checks that each drill builds, that attacking at once falls short and that a solving line exists; opponent/test/i18n.mjs plays every drill in 5 languages.
- Sparring fix (opponent/effects.js, puzzle/engine.js): a hit that skips Weakness (Oil Salvo) no longer treats the Active Pokémon as Benched, so a Tera Pokémon ex in the Active Spot takes the damage.
- Event Day Kit (js/v96-event-kit.js, screen-kit, #kit). Mason, 6 Dec 2026, from the gap map: "Event Day Kit instead". Pick a saved deck and an event date: (1) Legality on Your Event Date: the Rotation check moved to that date (cards whose mark rotates before it, marked "may rotate" while Pokémon has not announced the date; cards from the newest set before it is legal, the second Friday after its US release per the TCG Tournament Handbook 4.1.2, May 21, 2026), plus the deck rules (60 cards, 4 copies, 1 ACE SPEC); banned cards from Pokémon's banned card list (read 6 Dec 2026: none in Standard), linked on screen to check again; cards the data cannot confirm listed to check by hand. (2) Deck List: a deck registration sheet (Pokémon with set, number and regulation mark, Trainer, Energy, totals) to print, save as PDF from the print screen, or save as a picture (rdydeck-decklist-<deck name>.png); Player Name, Player ID, Date of Birth and Age Division left blank to write by hand, card names in English. (3) What to Bring: 13 items ticked on the device, citing the TCG Tournament Handbook (1.2, 2.2, 6.1.3). Saved on the device: the event date and ticks (rd_ek96) only. No ads on the screen. Tiles under More (New label) and Practice on home; What's New line opens it. All 6 languages.
- Gap map (Doc NbwHNEdS2Z91H2UYtAAyG4). Mason, 6 Dec 2026: "Add all the suggestioan except for the What should I play option", and "Lets wait fkr the new gap fillers" (3.7.4 held for them); "We can use anything that pokemon allows us to use" (official Pokémon sources, exact source cited). Next Set Impact not built: Mason, 6 Dec 2026, "Skip Next Set Impact".
- Copy Counts by opponent (js/v96-tech-finder.js, meta-cards.mjs COPY_VERSION 2): an Against picker on Meta Stats > Copy Counts and the Grade tab's Copy Count (Expert), win rate at each count against one deck, N/A under 20 matches. meta-cards.json gains vs, vsEvents, vsFull from the weekly job; until then it falls back to the existing Runs It vs Doesn't records and says so. tests/tech-finder-check.mjs, tests/tech-finder-ui-check.mjs.
- Prize Map Planner (js/v96-prize-map.js, screen-prizemap, #prizemap): a saved deck vs a top deck from printed card text only (HP, attack cost and damage, Weakness x2 then Resistance, Prize value), cheapest Prize trade and turns to take 6 Prize cards from the first attack; damage with +, x or text shown as Varies at its printed base; Abilities, Tools and Stadiums left out, said on screen. Buttons from Deck Compare and the Odds tab. No grade changes. tests/prize-map-check.mjs.
- Brew Finder (js/v96-brew-finder.js, screen-brew): search Standard cards by name, Ability or attack, card text, kind, type, Stage, HP, Retreat, Weakness, ACE SPEC; Works With lists cards whose text names a Pokémon, its line, its type or Energy. cards.json adds rc (Retreat) and wk (Weakness); new cards-text.json (379 KB, 70 KB gzipped) built by build-cards.mjs, fetched only when Brew Finder opens, added to the weekly job.
- Event Calendar (js/v96-calendar.js, screen-calendar, calendar.json): set release and prerelease dates, tournament legal dates and rotation ("Not announced yet" where Pokémon has not said), 2027 Championship Series events, countdowns, each with its official pokemon.com source, checked 6 Dec 2026. No RK9 data.
- Table Tools (js/v96-table-tools.js, screen-table): coin flip, Prize cards, damage on Active and Bench, Special Conditions and Pokémon Checkup per the rulebook, turn counter, screen kept awake. Session only, no ads, nothing sent.
- Tournament Basics (js/v96-basics.js, screen-basics, #basics): six cards for a first event (kinds of events, rounds and time, age divisions, your deck, habits at the table, getting started), each citing the Play! Pokémon Tournament Rules Handbook, TCG Tournament Handbook or Penalty Guidelines (revised 21 May 2026) or a play.pokemon.com or championships.pokemon.com page. tests/basics-check.mjs.
- After Event Review (js/v96-event-review.js): reasons and a short note on a logged loss or tie (Brick Hand, Key Card Prized, Bad Matchup, Misplay, Opponent Drew Well, Other), a Why You Lost count in Your Results with pointers from 3 reviews, Why columns in the CSV export. On the device only.
- Buy List (js/v96-buy-list.js): cards not marked as owned, with TCGplayer market prices and a total when prices are on, Copy Buy List as plain text. No buy links. tests/review-buy-check.mjs.
- Watch Real Games (deck-guides.json watch, build-pages.mjs): links to 24 Play Pokémon finals and top cut videos on 16 guides and 1 list page, each deck checked against Limitless standings; links only, no embeds, no timestamps.
- French: the Event Day Kit text now uses "vous" like the rest of the app. sw.js precaches calendar.json; cards-text.json and calendar.json load network first.
- Also: What's New dated Dec 6, 2026 in all 6 languages, PT_VERSION v3.7.4, PT_BUILD 226, softwareVersion 3.7.4, sw.js cache v226, stamps.

# RdyDeck 3.7.3 (build 225): Playing Tips and Matchup Notes in 7 deck guides (6 Dec 2026)

- Mason, 6 Dec 2026: guides from their authors, given to him to use ("the authors of those guides on metafy gave them to me"); ideas and facts only, no wording copied. "Draft the top 6", "Add Hydrapple first", then "Push".
- Deck guide pages (build-pages.mjs, deck-guides.json tips and vs): a Playing Tips list after the plan and Matchup Notes under the matchup table, for Dragapult, Mega Rayquaza, Basic Box, Slowking, N's Zoroark, Festival Lead and Ogerpon Meganium Hydrapple (30 tips, 24 notes). Every card claim checked against the card's own text; no Iono, no rotated cards. Other guides show neither section.
- Also: What's New dated Dec 6, 2026 in all 6 languages, PT_VERSION v3.7.3, PT_BUILD 225, softwareVersion 3.7.3, sw.js cache v225, stamps.

# RdyDeck 3.7.2 (build 224): Deck Compare for any two decks (5 Dec 2026)

- Mason, 4 Dec 2026: "Lets look into doing direct deck comparisons that are not just decks that were uploaded". Held on branch deck-compare-3.7.2; Mason, 5 Dec 2026, answering whether to push it live: "Psi it" (push it). Pushed with the five defaults as reported: no ads on the screen, pasted lists kept only while the app is open, New label on the home tile, no Compare link on guide pages yet, no Typical List.
- Deck Compare (js/v95-deck-compare.js, screen-compare, #compare): pick any two of your saved decks (or an earlier version of one), the 90 top lists (guide decks marked Guide) or a pasted list. Shows Overall, Card Strength and Tournament Strength side by side, Head to Head from the same tournament data as Meta Stats and Matchups, and Card Differences (only in A, only in B, different counts). Expert adds Opening Odds, the six scenarios (Best Case, Slight Deviation, Catastrophic and the rest), Tournament Results and Against the Meta. Casual shows a short note pointing to Expert.
- Ways in: Deck Compare tile under More (New label) and Learn on home, a Compare button on every top list, Compare With Any Deck on the Notes tab's compare, #compare links for top lists.
- Nothing is saved: pasted lists stay in memory while the app is open; both decks are graded on the device. No network call of its own (it uses the meta-stats.json, matchups.json and top-lists.json the app already loads). No ads on the screen.
- Translations: every new string in Spanish, Portuguese, French, German and Italian; card names stay English. tests/i18n-check.mjs covers 11 new Deck Compare screens.
- Also: What's New dated Dec 5, 2026, the day it went live, in all 6 languages, PT_VERSION v3.7.2, PT_BUILD 224, softwareVersion 3.7.2, sw.js cache v224, stamps.

# RdyDeck 3.7.1 (build 223): tier list name reminder, tier list pictures save straight to the phone, privacy policy clarified (3 Dec 2026)

- Mason, 3 Dec 2026: Muse's privacy check of 3.7.0; his rule is that Muse's points are suggestions, clear bugs get fixed and product calls go to him. On tier list sharing he chose "Warning only" (no age gate).
- Tier List Maker (js/v93-results-tiers.js): under the Name box, "Anyone who gets your link or picture sees this name. Don't put your real name in it." In all 6 languages. Nothing else changes; sharing works as before.
- Privacy policy (privacy.html, all 6 languages): the Children section no longer says children cannot make anything public; it says RdyDeck has no public list, feed or profile, that a player shows something to others only by sharing a link or picture, and that names travel with what is shared. The tier list and deck share link sentences now say browsers do not send the part after # to RdyDeck or its host (not "any server"), and that the full link is seen by the app it is pasted into and by anyone who has it, and cannot be taken back. New sentence on the one time local check that picks Casual or Expert. The Short Version lists Bracket picks. The fan disclaimer is translated in each language. Effective date Dec 3, 2026, the day it went live (same as 3.7.0).
- Tier List Maker, Save Image (Mason, 3 Dec 2026: "We need an easier way to download straight to phone"): Android phones, the Play app and computers now download the picture straight away; before, phones opened the share sheet, which on Android has no plain save. iPhones and iPads keep the share sheet, whose Save Image puts it in Photos.
- Easier to find (Mason, 3 Dec 2026: "Add all three"): a Tier List Maker tile right under Top Decks on home (out of the phone Practice list; the More tile on tablets and computers stays), a New label on both tiles until Jan 1, 2027 US Eastern, and What's new items with go: 'tier' open it with one tap from the home card and the What's new sheet (3.7.1 "Tier List Maker Now Under Top Decks" and 3.7.0 "Added: Tier List Maker"). Language home pages rebuilt with lang-pages.mjs.
- Fixed: Italian "Modalità statistiche" is "Modalità statistica" in the app and the policy.
- Code check for Muse's open point: the Tournament Log, Your Results, Tier List Maker, Bracket and Stats Mode make no network call of their own. The only fetch in js/v94-meta-stats.js downloads meta-stats.json; js/v93-results-tiers.js has none (share goes through the device's share sheet or clipboard). Usage counts take only grade, game, share and back from fixed lists, none from these screens, and error reports strip web addresses and quoted text.
- Also: What's new in all 6 languages, dated Dec 3, 2026, the day it went live, PT_VERSION v3.7.1, PT_BUILD 223, softwareVersion 3.7.1, sw.js cache v223, stamps.

# RdyDeck 3.7.0 (build 222): Casual and Expert, Meta Stats, Your Results, Tier List Maker (3 Dec 2026)

- Mason, 3 Dec 2026: "Build both" (match log, tier list maker), "Dont push them after building yet, I want this to be a part of a larger jump", then "Build all four" (Matchup Grid, Copy Count Win Rates, Bracket Predictor, Trend Charts), "Add it to the release" (Casual and Expert modes) and "the next update will be the big 3.7.0 update". Ideas only from Trainer Hill; our own data, design and wording.
- Casual and Expert (js/v94-meta-stats.js): New players start in Casual; players who used RdyDeck before 3.7.0 start in Expert (Mason, Dec 4: "Expert for them"), decided once on the first 3.7.0 load from the seen What's New version, the tour or saved decks and scores, then kept. Casual keeps the grade, the breakdowns and tips, and a note on the Grade and Odds tabs names what Expert adds. Expert shows everything: Against the Meta, Grade vs Win Rate, Core and Flex, Copy Count, Your Results, Going First or Second, Every Attacker by Scenario, Copy Counts on the Odds tab, and Meta Stats. One switch in Settings (Stats Mode) and on the Grade and Odds tabs, saved on the device (rd_mode94). The grade is the same in both.
- Meta Stats (Expert, from More and Learn on home, #stats): Matchup Grid (the 16 decks played most since the newest set, every pair's win rate, tap a square for its record, under 20 matches left blank), Trends (each deck's weekly share of lists, up to 6 lines, Rising and Falling), Copy Counts (any meta deck: win rate at each count of a card, from meta-cards.json) and Bracket (Top 8 or Top 16, filled by Most Played or Random Top Cut, played out 10,000 times from the matchup records; few games lean toward even). No ads on the screen.
- Data: meta-stats.mjs builds meta-stats.json from the same cached Limitless events as matchups.json (nothing new is fetched), run by refresh-matchups.mjs each week and committed by the workflow. Nothing in it feeds the grade. sw.js precaches it, network first.
- Your Results (Grade tab) and Tier List Maker (More): see the commit "Your Results on the Grade tab and the Tier List Maker".
- Translations: every new string in Spanish, Portuguese, French, German and Italian; the i18n check passes with no English left.
- Privacy policy (privacy.html, all 6 languages): Information Saved on Your Device now lists tier lists, Stats Mode and Bracket picks, and a new paragraph says Your Results is worked out on the device, and that a shared tier list link holds its name and decks after the # sign, which browsers never send to a server but anyone with the link can see. Effective date Dec 3, 2026, the day it went live. Sitemap lastmod moved to match.
- Fixed: Mega Rayquaza ex's Main Attacker paragraph ("Its Ruler's Roar attaches a Basic Energy from...") came out half English in Spanish, Portuguese, French, German and Italian; the puzzle line rule (I18N_PZ_PRE) no longer takes a grade note that starts "Its " or a match across sentences. The i18n check gains that paragraph as a screen.
- Checks: tests/extras-check.mjs now compares against this build without js/v80-extras.js (the old default base was 3.0), and the 11 site pages that were out of date are rebuilt, so build-pages.mjs --check passes.
- Also: What's new (generation) in all 6 languages, PT_VERSION v3.7.0, PT_BUILD 222, softwareVersion 3.7.0, sw.js cache v222, stamps. What's new is dated Dec 3, 2026, the day it went live.

# RdyDeck 3.6.34 (build 221): Google Play bar for Android browsers (3 Dec 2026)

- Mason, 3 Dec 2026: "Build the Play banner".
- Home (index.html): a slim bar under the grade line, "RdyDeck for Android, Free on Google Play", with Get the App (the Play listing for com.rdydeck.app) and a close button. On Android browsers only, in place of the Android app pill. Never in the Play app (?src=play, the app's referrer, or a page opened from it), never in an installed copy (standalone display), and never again on that device once closed (rd_playbar_off, shared with the site's pages). Decided in <head> before home draws, so nothing moves. Home screen only, so it never shows over a game.
- Site pages (build-pages.mjs): the same bar, in the pages' own look, at the top of every deck guide, card guide and info page. English, like the rest of those pages. The built pages were patched with the same text, not rebuilt, so the 11 pages already out of date stay as they were.
- Translations: the bar and What's new in Spanish, Portuguese, French, German and Italian (German also gains Close).
- Also: What's new in all 6 languages ("Google Play Bar for Android Browsers"), PT_VERSION v3.6.34, PT_BUILD 221, softwareVersion 3.6.34, sw.js cache v221, stamps.

# Guide bylines, pages only (3 Dec 2026)

- Mason, 3 Dec 2026: "do whatever final things needed for the adsense application", then his own wording for the byline: Standard, Expanded and Prerelease events at his Local Card Shop, the occasional tournament, daily on TCG Live.
- AdSense Community experts say sites with no named author read as low value. build-pages.mjs now puts a byline under the heading of every deck guide and card guide, linking About, and their Article data names Mason (a Person) as author. Guide pages only; the app is unchanged, so no new app version.

# RdyDeck 3.6.33 (build 220): Core and Flex, Copy Count, What's Changing, view links, deck list pages (3 Dec 2026)

- Mason, 3 Dec 2026: "All five", on five ideas: core and flex cards, win rate by copy count, a weekly view of what is changing, share links that keep the view, and a page per deck.
- Core and Flex (Grade tab, js/v92-meta-views.js): the closest meta deck's top lists split your cards into Core (in 75% or more of top lists, with your count next to the usual one and missing core cards in red), Flex (5% to 75%, plus the common flex cards you skip) and Own Picks (under 5%). N/A under 20 top lists. Does not change the grade.
- Copy Count (Grade tab): for each card you play whose count varies in top lists, the win rate of lists at 0, 1, 2, 3 and 4 copies against other decks, mirrors left out. N/A under 20 matches. Shown only once the weekly job has read events with copy records.
- Card data (meta-cards.mjs, refresh-matchups.mjs): each event digest now keeps every deck's record and the record at each count of each card (qv 1). The cards_only run re-reads events without it. meta-cards.json gains copyMin, each deck's rec and copyEvents, each card's record by count, and changes (the last 7 days of events against the 7 before, for deck and card shares). tests/copy-count-check.mjs.
- What's Changing (Top Decks, third tab): the decks and cards whose share moved most this week, with Up from / Down from and the move in percentage points. A deck opens its top list. #changes opens it.
- View links: Share Deck adds the tab you are on (&v=grade, cards, odds or hand), and opening the link lands on that tab.
- Deck pages (build-pages.mjs): each guide gains What's Changing (card shares before and in the last two weeks) and, once the data has it, Copy Count. 14 new list pages for decks at 0.5% or more of the field with no guide (numbers only, no written game plan), linked from Deck Guides under More Deck Lists and added to the sitemap. All guide and card pages rebuilt from the Dec 1 data.
- Translations: all new text in Spanish, Portuguese, French, German and Italian. Card and deck names stay English.
- Also: What's new in all 6 languages, PT_VERSION v3.6.33, PT_BUILD 220, softwareVersion 3.6.33, sw.js cache v220, stamps.

# RdyDeck 3.6.32 (build 219): Prize Check bug fixed (2 Dec 2026)

- Mason, 2 Dec 2026: "Fix the checkmark bug".
- Prize Check results (js/dg-look.js): a missed Prize card stays face down until tapped, and its back showed the logo's red check, so missed cards read as correct answers. A missed card's back now shows an X; a found card keeps the check.
- Also: What's new in all 6 languages ("Prize Check Bug Fixed"), PT_VERSION v3.6.32, PT_BUILD 219, softwareVersion 3.6.32, sw.js cache v219, stamps.

# RdyDeck 3.6.31 (build 218): Quality of life fixes (2 Dec 2026)

- Mason, 2 Dec 2026: "What other quality of life things can we do?", then "All 8".
- Edit Deck (js/edit-rows.js): Back, Escape or a tap outside asks "Discard Your Changes?" when the name, format or list changed; Escape first clears the Add a card search. After Save a message gives the grade change ("Grade 7.8 to 8.1") or says it stays.
- Save as New Deck (was Duplicate, js/core.js): saves the list as edited, with the typed name or the old name plus "(copy)".
- Try It (js/upgrades.js, js/easier-first-visit.js): each swap on Upgrades and Top Fixes, and the Best swaps together row, opens Edit Deck with the swap made and the changed rows marked. Nothing is kept until Save.
- Cards tab: Copy List for TCG Live next to Edit list, for a deck saved on this device.
- Delete deck (js/v65-hide-delete.js): deletes at once and shows Undo for 8 seconds; Undo puts the deck back in its place.
- Sparring (opponent/play.js): opened from a deck, it starts with that deck picked.
- Add a card on an Expanded deck searches every Expanded card: expanded-cards.json (10,052 cards from 90 sets, reprints once, banned cards left out), built by expanded-cards.mjs from pokemon-tcg-data. Loaded only when an Expanded deck is edited.
- Translations: all new text in Spanish, Portuguese, French, German and Italian, plus the "created!" message. Card names stay English.
- Also: What's new in all 6 languages, PT_VERSION v3.6.31, PT_BUILD 218, softwareVersion 3.6.31, sw.js cache v218, stamps.

# RdyDeck 3.6.30 (build 217): Easier deck editing (2 Dec 2026)

- Mason, 2 Dec 2026: "we need to make editing the list easier, being faced with a wall of text is not easy to work with", then "Push live".
- Edit Deck (js/edit-rows.js, index.html): opens on Cards, a row for each card grouped by Pokémon, Trainer and Energy with section counts. Each row has the card picture (tap for the full card), name, set and number, minus, count, plus and remove. Plus stops at 4 copies of a name (Basic Energy excepted; Legendary Stadium halves share their cap). Remove dims the row so plus brings it back. A bar at the bottom shows the total out of 60 ("Ready to save.", or how many short or over) and an Add a card search (Standard cards; Enter adds the first match). The Text tab keeps the raw list; going back to Cards refuses with a message if a line can't be read. The app remembers whether Cards or Text was used last. Duplicate still copies the saved deck.
- Translations: all new text in Spanish, Portuguese, French, German and Italian. Card names stay English.
- Also: What's new in all 6 languages ("Easier Deck Editing"), PT_VERSION v3.6.30, PT_BUILD 217, softwareVersion 3.6.30, sw.js cache v217, sitemap lastmod for the home pages, stamps.

# RdyDeck 3.6.29 (build 216): Full audit, rotated cards and translations (1 Dec 2026)

- Mason, 1 Dec 2026: "Iono isnt in the format", "We need a full audit for the guides aswell. This is recurring, so I am worried", "Lets do a full audit, we need this to be up to date on a counts", then "Push both".
- Grader (js/core.js, js/tcg-enrich.js, js/v29-rotation.js): no credit for rotated cards. Overrides for Professor's Research, Iono, Arven, Nest Ball, Earthen Vessel, Super Rod and Counter Catcher removed; Defiance Band and Vitality Band out of the damage boosters; Goldfish Supporter, Stadium and Tool lists read the legal names from cards.json; 19 rotated Goldfish text entries removed. A Trainer printed only in G sets and off the legal list is now flagged (Professor's Research SVI 189 never was). Delta Reign set code mapped. One Legendary Stadium half or one Transformation Tome shows as dead in Trainer fit.
- Guides and tips: the Arven tip (all 6 languages) now names Lillie's Determination, the Nest Ball hint names Buddy-Buddy Poffin, Core Lists and card pages show the legal print (Pokégear 3.0 BLK 84, Energy Retrieval WHT 82, 8 guides), plus Air Balloon, Skyliner, Latias ex and Cynthia's Roserade wording. FAQ grade range fixed.
- Weekly data refresh (refresh-data.yml): it failed from 30 Nov ("cannot pull with rebase: You have unstaged changes"); it now commits the 5 language home pages and pulls with autostash. Limitless's "Other" bucket is skipped, so no Other deck in the meta.
- Standard check (tests/standard-check.mjs, rotated-cards.mjs, rotated-cards.json, standard-check.yml): fails the build on any rotated card named in a guide, page, mode, tip or app string in all 6 languages, on a quoted rotated name in the grader's card tables, and on a rotated print in a guide's card table or caption. Runs on every change and in the weekly refresh.
- Translations: the English left on Tournament Log, Best of Three, Ask the Odds picker, deck menu moves, delete deck, prize game tournament mode, Save and Open Decks, builder notes, placeholders, titles and aria-labels is now in Spanish, Portuguese, French, German and Italian. French uses vous throughout. Card names stay English.
- Also: What's new in all 6 languages ("Rotated Cards Fixed", "Guide Fixes", "More Translations"), PT_VERSION v3.6.29, PT_BUILD 216, softwareVersion 3.6.29, sw.js cache v216, stamps.

# RdyDeck 3.6.28 (build 215): Every attacker graded in 6 scenarios (1 Dec 2026)

- Mason, 1 Dec 2026: "I dont understand how Dhelmise is at 0 and Dragapult is at 24", then "we need to grade/rank everything that a deck has, in different scenrios", "We go for typical situations, like the: Best Case, Slight Deviation (important card prized), Catastrophic (2 or more important cards prized), etc", "Add scenarios first", "Iono isnt in the format", then "Push both".
- Going First or Second (js/core.js): the panel measured the hardest hitter in the list (a single Bloodmoon Ursaluna ex in the HnS Dhelmise list, so it read 0); it now measures the deck's main attacker and names it.
- Odds tab: Every Attacker by Scenario, going first / going second out of 100 games, in two tables. Best Case (no key card prized), Slight Deviation (1), Catastrophic (2 or more), then No Supporter (none in the opening hand), Hand Disruption (Judge, Xerosic's Machinations or Unfair Stamp before your second turn; Unfair Stamp only when you go second) and Main Attacker Knocked Out (a backup ready 2 turns later). Key cards are read from the games: a card is key when a prized copy costs the main attacker 3 or more games in 100.
- Card Strength's setup speed reads the whole deck across the scenarios: the prize scenarios as often as they come up for 7 parts in 10, and the other three for 1 part each. It only ever raises Power. Grade check: 35 of 132 lists rise 0.1 or 0.2, none drop (Dhelmise 8.3 to 8.5, Hydrapple 9.5 to 9.7).
- Also: What's new in all 6 languages ("Every Attacker Graded in 6 Scenarios", "Going First or Second Fixed"), PT_VERSION v3.6.28, PT_BUILD 215, softwareVersion 3.6.28, sw.js cache v215, sitemap lastmod (already Dec 1), stamps, grade baseline.

# RdyDeck 3.6.27 (build 214): Sparring layout for desktop (1 Dec 2026)

- Mason, 1 Dec 2026: "Sparring also looks awkward still on deskop" (with a screenshot), then "Push Sparring".
- Sparring (opponent/play.html, opponent/play.js): the page grows on wide screens (1240px from 1280, 1440px from 1600) and the side column widens (380px, then 420px). Once a side of the board is 600px wide, the Bench shows two Pokémon side by side, so both Active Pokémon fit on a 1280 screen; phones still show one per row. Card art is bigger on a computer (Active 92px, Bench 58px), your hand is a grid four cards wide that fills its column, and the opponent's turn list uses the game log's text size. Free attacks (Budew's Itchy Pollen) show no "0" mark, and taken Prize card slots are full dim outlines instead of a thin sliver.
- Also: What's new in all 6 languages ("Sparring Layout for Desktop"), PT_VERSION v3.6.27, PT_BUILD 214, softwareVersion 3.6.27, sw.js cache v214, sitemap lastmod, stamps.

# RdyDeck 3.6.26 (build 213): Stage 2 setup speed counts turn 3 (30 Nov 2026)

- Mason, 30 Nov 2026: "we have 2 grades for a reason", on whether to count turn 3 setup speed for Stage 2 attackers when it fit win rates worse. Card Strength reads the cards; Tournament Strength carries event results.
- Grader (js/core.js): when the attacker setup speed is measured for is a Stage 2 Pokémon, Setup speed reads the better of turn 2 and turn 3. Power and Card Strength move; Tournament Strength does not.
- 18 of 132 test lists moved (Card Strength, Overall): Ogerpon Meganium Hydrapple 9.1 to 9.5, 9.2 to 9.4 (four lists, Card Strength up 0.4 to 0.5); Alakazam Dusknoir 8.9 to 9.2, 7.8 to 8.0 (three lists); Mega Venusaur 9.0 to 9.3, 7.9 to 8.0; Grimmsnarl Froslass 9.2 to 9.5, 8.9 to 9.1; Alakazam Dudunsparce 8.1 to 8.3, 8.2 to 8.3 (four lists); Cynthia's Garchomp up 0.1 (two lists); Ethan's Typhlosion 7.8, 7.5; Archaludon 6.8 to 7.2 and Mega Chandelure 7.1 to 7.2 (no event results, so Overall is Card Strength).
- Guides: grades rebuilt for Hydrapple, Alakazam Dudunsparce, Alakazam Dusknoir, Cynthia's Garchomp and Grimmsnarl Froslass, and the Hydrapple guide's grade note now says Setup speed is scored by the third turn.
- Also: What's new in all 6 languages ("Stage 2 Setup Speed Counts Turn 3"), PT_VERSION v3.6.26, PT_BUILD 213, softwareVersion 3.6.26, sw.js cache v213, grade baseline, sitemap lastmod, stamps.

# RdyDeck 3.6.25 (build 212): Sparring rules, Sparring decks, 5 new deck guides (29 Nov 2026)

- Mason, 29 Nov 2026: "All 10" to the audit's 10 fixes, then "Push". Fix 9 (count turn 3 setup for Stage 2 attackers) was measured and held: it moved 10 to 18 lists up 0.1 to 0.4 and fit real win rates worse (correlation 0.869 now, 0.860 to 0.867 with it), so no grade moved.
- Sparring rules (puzzle/engine.js, opponent/effects.js, opponent/game.js): Knock Outs are checked after the attack or card finishes, before Checkup, and Prize cards are taken after Knock Out triggers. A double win goes to whoever meets more win conditions, and an even count is a tie decided by a tiebreaker game (Sudden Death is gone). "During your next turn, this Pokémon can't attack" or "can't use" locks work (Mega Brave). Turn wide type boosts are added before Weakness (100 plus 30 against Weakness is 260). Shuffling 0 cards does not shuffle; "up to" on Trainers and Abilities needs at least 1; a Pokémon benched by a search is not played from hand; attack effects end on the Bench or on evolving; mulligan draws happen during setup and are optional; Energy checks count what the Energy provides.
- Goldfish (js/core.js): retreat and switch clear the next turn attack lock, and the mulligan loop always ends on a hand with a Basic.
- Own decks (opponent/own.js): more than 4 cards of one name (Basic Energy exempt, Legendary Stadium halves counted together) or more than 1 ACE SPEC blocks the deck.
- Sparring decks (opponent/test/cards.mjs, opponent/build-decks.mjs, opponent/decks.js): each card now carries the print its list plays, by set and number. 30 of 323 cards had another print's data, including Greninja ex TWM 106 (now 310 HP, Shinobi Blade, Mirage Barrage), Frogadier CRI 21 (Summoning Jutsu), Applin, Buneary, Chi-Yu and Beldum. New effects for Ground Melter, Coordinated Throwing, Love Resonance, Spirited Tackle, Flower Shower, Tantrum, Destined Fight, Alluring Light and Victory Cheer. Attacks that hit 2 or 3 Pokémon treat the Active as Active.
- Daily list (js/core.js DAILY_LIST): the Charizard ex Pidgeot ex list had 18 rotated rows (Iono, Arven, Professor's Research and more) and is now a Lopunny Dusknoir top list in the same slot. The other 40 lists are Standard legal.
- Card notes: Goldeen (a Knock Out is not needed for the second attack), Legendary Pyroduct (two halves, one Stadium, shared 4 copy limit), new notes and pages for Arboliva ex and Greninja ex. The Hydrapple guide's 330 line cites the Advanced Player's Rulebook Ver. 3.4, C-10 and B-02.
- New deck guides: Alakazam Dusknoir, Lopunny Dusknoir, Cynthia's Garchomp, Lucario Hariyama, Grimmsnarl Froslass. Skipped: Mega Greninja and Kangaskhan Bouffalant (no card text in the data), Mega Golisopod (18 lists), Mega Charizard Y (not in the meta data). llms.txt lists the 7 guides it lacked.
- Also: What's new in all 6 languages ("Sparring Rules Fixed", "Sparring Decks Fixed", "5 New Deck Guides", "Text Fixes"), new Sparring strings in all 6 languages, PT_VERSION v3.6.25, PT_BUILD 212, softwareVersion 3.6.25, sw.js cache v212, sitemap lastmod, stamps.

# RdyDeck 3.6.24 (build 211): Goldfish text fix (29 Nov 2026)

- Mason, 29 Nov 2026: "Yes, swap it" to taking the rotated Iono out of the Goldfish page, then "Push it".
- goldfish.html: the hand disruption example now reads Judge and Unfair Stamp. The page is English only; the app's Goldfish screen and the 5 translations had no Iono line.
- Also: What's new in all 6 languages ("Text Fixes"), PT_VERSION v3.6.24, PT_BUILD 211, softwareVersion 3.6.24, sw.js cache v211, sitemap lastmod, stamps.

# RdyDeck 3.6.23 (build 210): Hydrapple damage, Wild Growth in Sparring and setup odds (29 Nov 2026)

- Mason, 29 Nov 2026: a Syrup Storm resolution from the Advanced Player's Rulebook Ver. 3.4 (C-10, B-02): with Meganium's Wild Growth in play each Basic Grass Energy provides 2 Grass Energy, so 5 Basic Grass Energy make Syrup Storm 330 (180 without). Then "Both and for the guides", and "Once all of this, and the logic for the grades is also taken into account, push it".
- Sparring (puzzle/engine.js, opponent/effects.js): attacks that count Energy now count the Energy each card provides. Syrup Storm with 5 Basic Grass Energy and Wild Growth does 330 (was 180), Myriad Leaf Shower counts both Active Pokémon the same way, and Retreat Costs can be paid with Wild Growth Energy (Hydrapple ex retreats with 2 Basic Grass Energy). Wild Growth does not stack, only doubles its owner's Energy, and moving or discarding Energy still counts cards.
- Grader (js/core.js): damage already counted Wild Growth. The setup odds now count it too, so a Meganium line in play can pay attack costs with fewer Basic Grass Energy. No grade moved; turn 3 odds for Ogerpon Meganium Arboliva lists went up (about 0.40 to 0.57).
- Guides: the Ogerpon Meganium Hydrapple guide again shows the worked 330 example, now from the rulebook, and the Meganium lines say each Basic Grass Energy on your Pokémon.
- Also: What's new in all 6 languages ("Hydrapple Damage Fixed", "Wild Growth Odds Updated", "Ogerpon Meganium Hydrapple Guide Updated"), PT_VERSION v3.6.23, PT_BUILD 210, softwareVersion 3.6.23, sw.js cache v210, sitemap lastmod, stamps, opponent/test/rules.mjs Wild Growth cases.

# RdyDeck 3.6.22 (build 209): card guide and Meta Decks search titles (29 Nov 2026)

- Mason, 29 Nov 2026: "I would like to see what we can do to make RDY deck easier to find on SEO and, well, basically rank higher on Google and on Bing." Then: "you have a go ahead, uh, full permission to do whatever necessary to get that to work best."
- Search Console showed about 140 card guides at positions 5 to 10 with almost no clicks, so build-pages.mjs now gives each card guide a title that leads with the card name and "Pokémon Card: What It Does", and a snippet that names the deck that plays it most, the usual count, and the free grader.
- Each card guide now has a line linking the Pokémon Deck Grader.
- meta-decks.html: the title and heading carry the month (Nov 2026), the snippet names the top three decks by field share, and the table is sorted by field share.

# RdyDeck 3.6.21 (build 208): audit text fixes, privacy policy in 6 languages, home intro (28 Nov 2026)

- Mason, 28 Nov 2026: the 3.6.20 audit, asking to fix its clear bugs; then "Go with your plans" to translating the privacy policy, a short intro on the home page and redirecting /en/.
- deck-guides.json and deck-ogerpon-meganium-hydrapple.html: removed the 330 damage total and the line that the deck can reach 330. The guide keeps only what the card text says.
- how-grading-works.html: the worked example now matches the formula. The fit loss does not lower that grade, so Synergy counts as 10 and the card grade is 8.1.
- privacy.html and delete-data.html: Shared Event Results now say it is a planned design, not yet turned on (delete-data in all 6 languages). German heading now "Geteilte Event-Ergebnisse".
- contact.html: Send feedback is described as sent through rdydeck.com, with your email app or copy as the fallback.
- What's new 3.6.20 entry renamed "Ogerpon Meganium Arboliva Guide Updated" in all 6 languages.
- privacy.html: full policy in Spanish, Portuguese, French, German and Italian, with a language bar and a line that the English version governs. delete-data.html now links each language straight to its section.
- index.html: short How RdyDeck Works paragraph above Your Decks, in all 6 languages, hidden once a deck is saved.
- worker/rdydeck-worker.js: /en and /en/... redirect (301) to the same page without /en. Deploy before the app.
- Skipped: the FAQ and How Grading Works reprint rule. No TPCi document in rulings.json states it, and the handbook could not be read from here, so the text is left as is.
- Also: What's new in all 6 languages ("Ogerpon Meganium Hydrapple Guide Updated", "Privacy Policy in 6 Languages", "Home Page Intro Added", "Text Fixes"), PT_VERSION v3.6.21, PT_BUILD 208, softwareVersion 3.6.21, sw.js cache v208, sitemap lastmod, stamps, tests/seo-check.mjs /en cases.

# RdyDeck 3.6.20 (build 207): deck guide and rules record cleanup (28 Nov 2026)

- Mason, 28 Nov 2026: "Remove both and push", after a check of the site, repo and drafts for sources other than TPCi behind any rules text.
- deck-guides.json and deck-ogerpon-meganium-arboliva.html: the Game Plan no longer says how Wild Growth's extra Energy works with Myriad Leaf Shower, since no TPCi document is cited for it.
- rulings-sources.md: removed the card rulings search section. The record now lists only the TPCi documents rulings.json cites.
- Unchecked, left as is: the Ogerpon Meganium Hydrapple guide's 330 damage example rests on the same Wild Growth counting question.
- Also: What's new in all 6 languages ("Deck Guide Updated"), PT_VERSION v3.6.20, PT_BUILD 207, softwareVersion 3.6.20, sw.js cache v207, stamps.

# RdyDeck 3.6.19 (build 206): Anonymous usage counts (28 Nov 2026)

- Mason, 28 Nov 2026: "Do the suggested things in the main channel pertaining to rdydeck", to the brief's offer to turn on the anonymous usage counts now that Google Play's public Data safety page lists App interactions for Analytics (checked Nov 27 and Nov 28).
- The counts branch (first built Nov 20 as 3.4.26, last rebuilt Nov 21 as 3.4.33) moved onto 3.6.18 and renumbered 3.6.19, build 206. The 3.6.16 to 3.6.18 changes are kept, including the 3.6.18 Shared Event Results text.
- js/anon-counts.js (new): counts a grade shown, a game finished, a share sheet opened and a return on a new day. A count holds only the event, the game or share name from a fixed list, and web or play. Only from rdydeck.com, online, at most 50 a page load. The only thing kept on the device is the last visit date (rd_last_visit); Clear all data deletes it.
- worker/rdydeck-worker.js: kind 'count' at /api/report, the counts table (daily totals, no IP or header), its own rate limit and daily cap, Usage counts on the reports page. Deployed before the app.
- privacy.html: Usage Counts section and the lines that name what is stored (effective date stays Nov 28, 2026). delete-data.html: usage counts under Visit Counts, all six languages.
- opponent/play.html and play.js: a finished Sparring game counts once.
- Also: What's new in all 6 languages ("Anonymous Usage Counts"), PT_VERSION v3.6.19, PT_BUILD 206, softwareVersion 3.6.19, sw.js cache v206, stamps, tests/anon-counts-check.mjs (new).

# RdyDeck 3.6.18 (build 205): privacy policy ready for shared event results (28 Nov 2026)

- Mason, 28 Nov 2026: "Do the suggested things in the main channel pertaining to rdydeck", answering the brief's offer to put the privacy policy update for player results live first. Player results themselves stay off (Worker and repo switches untouched, branch player-results not merged).
- privacy.html (English only, as before): new Shared Event Results section, saying the feature is not turned on yet and what it will send, keep and delete (one-way IP codes 45 days, results 400 days, totals only from 5 results, half weight, 13 and older only, optional Turnstile). Lines added to The Short Version, the age group item, Children, Security and Retention, Google Play and Users in Brazil. Effective date November 28, 2026.
- delete-data.html: Shared Event Results section in all 6 languages; effective date updated in all 6.
- sitemap.xml lastmod for both pages.
- Also: What's new in all 6 languages ("Privacy Policy Updated"), PT_VERSION v3.6.18, PT_BUILD 205, softwareVersion 3.6.18, sw.js cache v205, stamps.

# RdyDeck 3.6.17 (build 204): Install App button translated (27 Nov 2026)

- Mason, 27 Nov 2026: "Fix Install App text", after the 3.6.16 live check showed the Install app button in English on /es/.
- js/i18n.js, i18n-fr/de/it: "Install App" added (English button now Title Case too) next to the existing Install entries: Instalar la app, Instalar o app, Installer l'appli, App installieren, Installa l'app.
- Checked home in the 5 other languages at 390 and 1366 wide, with the Install button and the welcome window showing: nothing else is left in English apart from names kept on purpose (deck names, Rare Pull, Sparring) and words that are the same in that language (FAQ, Contact, Credits).
- Also: What's new in all 6 languages ("Install App Button Translated"), PT_VERSION v3.6.17, PT_BUILD 204, softwareVersion 3.6.17, sw.js cache v204, stamps.

# RdyDeck 3.6.16 (build 203): phones reach the guides, FAQ and worked example faster (27 Nov 2026)

- Mason, 27 Nov 2026: "Build it", to three fixes after a check of the paths an AdSense Community member named (deck guide, How Grading Works, worked example, reachable on a phone without entering a deck).
- index.html: phones get a short Learn row right under Import, Starter decks and Build a deck: How Grading Works, Deck Guides, FAQ (plain links, translated like the Learn tiles). Hidden on wider screens, which already show these links.
- index.html: on phones the About RdyDeck and FAQ tiles in the More group now open about.html and faq.html. Before, they only opened the short in-page text, and the links to the full pages sat in a row phones hide.
- how-grading-works.html (source in .github/pages): a See a Worked Example button next to Grade my deck jumps to the A Worked Example section (#worked-example). The page is English only, like the other reading pages.
- Welcome window unchanged, as Mason asked.
- No change to ads, grades or any other page. No Worker change.
- Also: What's new in all 6 languages ("Phones: Easier Links to Guides and FAQ"), PT_VERSION v3.6.16, PT_BUILD 203, softwareVersion 3.6.16, sw.js cache v203, stamps.

# RdyDeck 3.6.15 (build 202): How RdyDeck Works, a short visible text block on the home page (27 Nov 2026)

- Mason, 27 Nov 2026: "Build it", to a short visible How RdyDeck Works block on home, in all 6 languages, after the AdSense content check found home has about 150 visible words and the About text sits behind a toggle on phones.
- index.html: new section .hw44 at the top of the About section, so on phones it sits right under the Practice, Learn and More buttons and the top of the screen does not change. A heading and three short paragraphs (about 200 words): what the grade reads (Card Strength, Tournament Strength), the fixes, odds and rotation check, and the practice modes. Always visible, no toggle. On wide screens it spans the full width in three columns above the About and FAQ columns (the About grid gains one row; everything else keeps its place).
- Translations for the heading and paragraphs in Spanish, Portuguese, French, German and Italian, using the terms the app already uses (Fuerza de las cartas, Kartenstärke, mano morta and so on).
- No change to ads, grades or any other page. No Worker change.
- Also: What's new in all 6 languages ("Home Page: How RdyDeck Works Section"), PT_VERSION v3.6.15, PT_BUILD 202, softwareVersion 3.6.15, sw.js cache v202, stamps.

# RdyDeck 3.6.14 (build 201): Odds tab says games out of 100, adds Brick Hand, Going First or Second and Copy Counts (26 Nov 2026)

- Mason, 26 Nov 2026: "Build it on a branch", to four Odds tab additions after a look at TCG Tools' hand odds (brick rate, copy count swaps, "X of 100 games" wording).
- js/core.js renderOdds: the top tiles read as games out of 100 ("14 of 100", a range reads "31-83 of 100"), and a fourth tile, Brick Hand: kept hands with no draw or search card in the first 8 cards (opening 7 plus the first draw). Four tiles sit two by two on a phone.
- Going First or Second (new section, open): the setup speed the grade already works out (g80Speed), split by who goes first. By your second turn, or by your third when the attacker cannot be ready sooner (a Stage 2 with no Rare Candy, a three Energy attack). g80Speed also returns first3 and second3 for this; the grade still reads t2 only.
- Copy Counts (new section, folded): pick a card that matters for the opening and see Brick Hand, the attacker odds and Mulligan (for a Basic) or Draw card T1 (for a draw card) for fewer and more copies (up to 4, 1 for an ACE SPEC or Radiant). A copy cut becomes a card that does nothing for setup, and a copy added takes the place of one, so the list keeps its size. The attacker line stays the grade's pick for the list as it is (simulateOdds takes it as keep). Fills in only once opened, so the tab draws as fast as before.
- simulateOdds: counts brick hands (from their own check of the shuffle, so every other number stays the same) and takes an optional keep line.
- Grade math unchanged: grade check passes with no grade moved. The Main Attacker details keep their percents.
- Translations for every new label in Spanish, Portuguese, French, German and Italian. Card names stay English.
- Also: What's new in all 6 languages ("Odds Tab: Brick Hand, Copy Counts and Going First or Second"), PT_VERSION v3.6.14, PT_BUILD 201, softwareVersion 3.6.14, sw.js cache v201, stamps. No Worker change.

# RdyDeck 3.6.13 (build 200): deck guide titles lead with the deck list, and the Deck Grader page grows into a full guide (25 Nov 2026)

- Mason, 25 Nov 2026: "Start both", to (1) guide titles and snippets that earn clicks, with a link to grade your own list, and (2) a real text page for "Pokémon Deck Grader".
- Search Console, last 28 days: the guides rank on page 1 for deck names (Talonflame Dusknoir, Rocket's Honchkrow) with few clicks, and people search "<deck> deck list".
- build-pages.mjs: guide titles read "<Deck> Deck List and Guide, <Mon YYYY> | RdyDeck" (shorter forms past 60 characters), with the month of the latest results. Descriptions are built from the data: lists, date, win rate over games, and "Grade your own list free." H1 and breadcrumb read "<Deck> Deck List and Guide". Under the top buttons, a line links the Pokémon Deck Grader page; the button under How RdyDeck Grades It reads Grade Your List and goes there. Buttons in Title Case.
- deck-grader.html: title "Pokémon Deck Grader: Rate Your TCG Deck Free | RdyDeck", H1 "Pokémon Deck Grader", new description. New sections: What It Grades, How to Grade Your Deck (three steps), Free, With No Account, and Questions (five, also as FAQPage data). WebApplication data for the app (same values as the home page). Event wording now says Limitless online and local in-person events.
- Also: What's new in all 6 languages ("Deck Guides and Deck Grader Page Updated"), PT_VERSION v3.6.13, PT_BUILD 200, softwareVersion 3.6.13, sw.js cache v200, stamps. No Worker change.

# RdyDeck 3.6.12 (build 199): Crispin's choice buttons name their card (25 Nov 2026)

- Mason, 25 Nov 2026, Quickest Win #17: "when playing Crispin it doesnt say which energy. Now it didnt matter, but it may in the fututr". Both buttons read "Put a card into your hand".
- Cause: js/core.js pzRefName looked for a card in hands, decks, discard piles and attached Energy only. Crispin's two found cards wait in the effect while you choose (pending.ctx.splitPair), so the name fell back to "a card". Sparring's cardRef (opponent/play.js) already looked there.
- js/core.js: pzRefName also reads the cards an effect holds. The buttons read "Basic Grass Energy to Hand" (Title Case), and Sparring's the same. The question is the one Sparring asks ("Choose the card that goes into your hand. The other one gets attached."), set apart from the card's name so it is translated.
- Also found by a sweep of all 245 Quickest Win boards: two different cards with one name in the same choice gave two buttons or chips that read the same (two Riolu prints on #3, the two Legendary Pyroduct halves on #19, two Applin on #217). Each now gets a tag: the half ("Left Half", "Right Half"), the Pokémon's attacks and Abilities, or else the set code and number (pzShownName; chips in js/puzzle-extras.js too).
- js/i18n.js: the Crispin question, "X to Hand", "Attach X to which Pokémon?" (it came out half translated) and the half tags in Spanish, Portuguese, French, German and Italian (I18N_PZ). Card names stay English.
- Also: What's new in all 6 languages ("Crispin Choice Labels Fixed"), PT_VERSION v3.6.12, PT_BUILD 199, softwareVersion 3.6.12, sw.js cache v199, stamps. No Worker change.

# RdyDeck 3.6.11 (build 198): app files read from the app's own folder after a language switch (25 Nov 2026)

- Found by the card details check on 3.6.8 and later: in French, German and Italian the card sheet kept the previous language's labels. Card names and card text stay English in every language on purpose (since 3.1). Mason, 25 Nov 2026: "Look into it", then "Push it".
- Cause: picking a language moves the address to /es/ and so on (3.6.8), so files the app reads by relative address later (js/i18n-fr.js, cards.json, rulings.json, card-guides.json, prints.json, builder.json, meta-cards.json, the photo import index, the puzzle files) were asked for under the language folder. Online the Worker answers those from the root; offline the service worker has them only under the root, so French, German and Italian did not load after a switch from another language.
- js/core.js: RD_ROOT (the app's folder, read as the page opens; the parent folder on a language home page) and rdFile(). js/i18n.js (guarded: opponent/play.html has no core.js), card-details.js, debling.js, photo-import.js, v29-rotation.js, v69-grade-blend.js and the puzzle kit read through it.
- Also: What's new in all 6 languages, PT_VERSION v3.6.11, PT_BUILD 198, softwareVersion 3.6.11, sw.js cache v198, stamps. No Worker change.

# RdyDeck 3.6.10 (build 197): the welcome sheet opens with the page (25 Nov 2026)

- Mason's PageSpeed run, 24 Nov 2026 (mobile, rdydeck.com): Performance 74, Largest Contentful Paint 7.6 s. Then "Push it", 25 Nov 2026. The filmstrip shows the home page drawn by 1.2 s, then the first visit's welcome sheet arriving last: it opened 0.9 s after every script had loaded (v24AfterLoad), and as the largest thing on screen it set the time.
- index.html: an inline script right after the tour sheet opens step 1 of the welcome tour while the page is drawn, on the same tests as v24AfterLoad (no tour seen, no saved decks, no hash, no query but lang or src). A tap on it before the app is ready is held and replayed.
- js/core.js: startTour keeps the early sheet as it is and marks the tour ready; v24AfterLoad closes the early sheet whenever it decides not to show the tour (decks found in IndexedDB, another screen opened).
- tests/grade-check.mjs: the early sheet's words, icons and buttons must match step 1 in js/v29-rotation.js and the buttons in js/easier-first-visit.js.
- Also: What's new in all 6 languages, PT_VERSION v3.6.10, PT_BUILD 197, softwareVersion 3.6.10, sw.js cache v197, stamps. No Worker change.

# RdyDeck 3.6.9 (build 196): Bench count attacks show their full hit (25 Nov 2026)

- Mason, 25 Nov 2026: "Why does it say that Clefrairy hits for at most 180? its max hit amount is 220, but that deppends on menches being full", then "Push it".
- js/tcg-enrich.js: board366 reads attacks that count Benched Pokemon (both sides, yours or your opponent's) or your Pokemon in play, with the count the grade uses and the full board count.
- js/core.js: the hit sentence says the full board number ("hits for at most 220") and g366Board says what it needs and what the grade counts ("so 220 needs both Benches full, and the grade counts 180, for 4 on each Bench"). The plan sentence says the same. Other board estimates say "hits for about", not "at most". No grade moves.
- js/i18n.js, js/i18n-de.js, js/i18n-fr.js, js/i18n-it.js: the new sentences and "about" in all 6 languages.
- Also: What's new in all 6 languages, PT_VERSION v3.6.9, PT_BUILD 196, softwareVersion 3.6.9, sw.js cache v196, stamps.

# RdyDeck 3.6.8 (build 195): a home page for each language (25 Nov 2026)

- Mason, 25 Nov 2026: "Push it" for the language pages (rdydeck.com/es/, /pt/, /fr/, /de/, /it/), after "Keep building for the seo".
- lang-pages.mjs (new) writes es/index.html, pt/index.html, fr/index.html, de/index.html and it/index.html from index.html: own html lang, canonical, title, description, og and twitter text, image alt and structured data language. The page body is the same app, which opens in that language. node app-file.mjs --stamp writes them and --check (and tests/grade-check.mjs) fails if one is out of date.
- index.html (and so every copy): hreflang links for all six plus x-default.
- js/i18n.js: a language home page opens in its language (after ?lang); picking a language on the home page at rdydeck.com moves the address to that language's home page (not in the Play app). js/core.js and js/v40-audit-fixes.js: the service worker, shared links and the download link use the site root from a language page.
- worker/rdydeck-worker.js (deployed to Cloudflare with this release): files under a language folder are answered from the site root (langFile); other pages under one move to the root page with a 301.
- sitemap.xml lists the five pages; tests/seo-check.mjs checks them and langFile. The grade-check workflow also runs on lang-pages.mjs and the five folders.
- The translated titles and descriptions wait on a native speaker check.
- Also: What's new in all 6 languages, PT_VERSION v3.6.8, PT_BUILD 195, softwareVersion 3.6.8, sw.js cache v195, stamps.

# RdyDeck 3.6.7 (build 194): Deck Checker is now called Deck Grader (25 Nov 2026)

- Mason, 25 Nov 2026: "This is our next goal" (rdydeck.com on Google for "deck grader"), then "Build it" for the plan: the grader page and the home title say Deck Grader. Baseline he gave: bottom of page 2 for "pokemon deck grader", not in the first 5 pages for "deck grader".
- deck-grader.html: title, og and twitter titles, JSON-LD page and breadcrumb names, H1 and image alt say Pokémon TCG Deck Grader. Description and lead name it a free deck grader; the lead keeps "deck checker" as a second term. Address unchanged.
- index.html: title "RdyDeck: Pokémon TCG Deck Grader, Rate My Deck Free" (og and twitter too), hidden H1 "Free Pokémon TCG Deck Grader", "RdyDeck Pokémon TCG Deck Grader" added to alternateName, noscript line says deck grader. Home button and links say Deck Grader.
- Every link to the grader page that said Deck Checker now says Deck Grader (guide nav in build-pages.mjs, hand pages, card guides, 404). Prose that says deck checker is unchanged, and the FAQ and About titles are unchanged.
- Translations: "Deck grader" and "Free Pokémon TCG Deck Grader" reuse the existing deck checker wording in es, pt, fr, de and it, which already means grader, so other languages read the same as before.
- Fix: Spanish and Portuguese rows added after the dictionary is read in js/i18n.js (Card guides from the SEO update, the 3.6.4 to 3.6.6 Google Play and What's new rows) never loaded; moved above it.
- Also: What's new in all 6 languages, PT_VERSION v3.6.7, PT_BUILD 194, softwareVersion 3.6.7, sw.js cache v194, stamps. No Worker change.

# RdyDeck 3.6.6 (build 193): links to other sites open again (25 Nov 2026)

- Mason, 25 Nov 2026: "when i clickl the andorid link, nothing happens. IT says it leaves, but it doesnt".
- Cause: on the app's pages, the "This link takes you out of RdyDeck" dialog adds a Back step while it is open (js/v38-settings-home.js) and takes it back with history.back() just after it closes. js/leave.js went to the other site in the same moment, and the step back cancelled that trip, so Continue did nothing. Every link to another site on the home page was hit, the Google Play link included.
- Fix, js/leave.js: after Continue, go once that step back is done (its popstate), or after 600 ms when there was none. Links that open a new tab are unchanged.
- Also: What's new in all 6 languages, PT_VERSION v3.6.6, PT_BUILD 193, softwareVersion 3.6.6, sw.js cache v193, stamps.

# RdyDeck 3.6.5 (build 192): privacy pages say the app is on Google Play (25 Nov 2026)

- Mason, 25 Nov 2026: "Yes, fix those" (the privacy and delete data pages, which still described the Play app as not released).
- privacy.html: "The Google Play app, once released, shows no ads." is now "The Google Play app shows no ads." (twice), and "If RdyDeck is released on Google Play, that version will be the same app" is now "RdyDeck is also on Google Play. That version is the same app".
- delete-data.html, all 6 languages: "(once released)" and "once released" taken out of the two lines that name the Play app (es cuando se publique, pt quando for lançado, fr une fois publiée, de sobald sie erscheint, it una volta pubblicata). Nothing else changed; effective dates kept.
- Also: What's new in all 6 languages, PT_VERSION v3.6.5, PT_BUILD 192, softwareVersion 3.6.5, sw.js cache v192, stamps.

# RdyDeck 3.6.4 (build 191): the Play listing is live, linked from the site (25 Nov 2026)

- Mason, 25 Nov 2026: "I checked in an incognito tab, it showed up", then "Push the Play link". Brief change 8. The listing was checked signed out first: it loads as RdyDeck for com.rdydeck.app.
- index.html: a SoftwareApplication node in the home JSON-LD (Android, GameApplication, price 0 USD, the Play listing URL), and the Play URL added to the sameAs lists of the WebApplication and Organization nodes next to Instagram.
- The header note "Android app coming soon to Google Play" is now the link "Android app on Google Play" to the listing. It stays hidden inside the Play app (pt-play), as before. "on Google Play" in all 6 languages.
- Not changed: privacy.html and delete-data.html still describe the Play app as not released yet (left for Mason).
- Also: What's new in all 6 languages, PT_VERSION v3.6.4, PT_BUILD 191, softwareVersion 3.6.4, sw.js cache v191, stamps. No Worker change.

# RdyDeck 3.6.3 (build 190): SEO update (25 Nov 2026)

- Mason, 24 Nov 2026: "3. Build it." (the SEO plan), then 25 Nov: "Push those new ones."
- New daily-games.html: what Prize Check, Quickest Win, Rare Pull and Guess the Grade are, how the daily reset works, 5 questions with FAQ markup. In the sitemap, the guide footers and llms.txt.
- rotation.html, prize-trainer.html and opening-odds.html: real guide text (regulation marks, Standard and Expanded, checking a list before an event; prize mapping and how to practice it; how mulligan and first draw odds are worked out, with a table) and questions on each.
- meta-decks.html: title "Pokémon TCG Meta Decks: Top Decks, Lists and Guides", a summary of the most played decks and the best win rate (300 games or more) built from the same numbers as the table, What the Meta Is, How to Pick a Meta Deck, ItemList markup.
- Preview images: og/ holds one per deck guide (22) and one per page type, built by a Pillow script; og:image:alt on built pages. og-app.png now shows the current Grade screen. Home og and twitter titles match the page title.
- Home: Card Guides and Daily Games in Learn, the wide screen tiles, the About links and the noscript links. 404: Page Not Found heading, line and button in all 6 languages, plus Card Guides and Daily Games links.
- Full rebuild of the built guide pages (they were behind their data).
- Also: What's new in all 6 languages, PT_VERSION v3.6.3, PT_BUILD 190, softwareVersion 3.6.3, sw.js cache v190, stamps. No Worker change. Not done: script defer, Play link, language URLs.

# RdyDeck 3.6.2 (build 189): Transformation Tome needs 2 copies (25 Nov 2026)

- Mason, 25 Nov 2026, after "There are also some items that require that": "Item is Transformation Tome."
- Card text (Transformation Tome, Crimson Rift 83, tests/card-text.json): "You must play 2 Transformation Tome cards at once. (This effect works one time for 2 cards.)" Any 2 copies, not a left and right half.
- puzzle/engine.js (Sparring): one Tome in hand can't be played and shows "Needs 2 copies in hand."; with 2 or more, one play takes 2 from the hand, both go to the discard pile, and the log says "Played 2 Transformation Tome". Legendary Stadium halves work as before.
- js/core.js (Goldfish): the same rule and message.
- Not changed: Sparring still can't play the Tome's swap (a Basic from the discard pile switched with a Basic in play); its log says so. No tournament deck in Sparring runs Tome.
- Tests: opponent/test/halves.mjs 30 checks (10 new), tests/goldfish-check.cjs section 11; section 10 now puts back a half drawn by the turn's draw (it failed about 1 run in 6).
- Spanish fix: the 3.6.1 What's new line said "presenciais" (Portuguese); now "presenciales".
- Also: "Needs 2 copies in hand." and What's new in all 6 languages, PT_VERSION v3.6.2, PT_BUILD 189, softwareVersion 3.6.2, sw.js cache v189, stamps.

# RdyDeck 3.6.1 (build 188): Tournament Strength counts local in-person events (24 Nov 2026)

- Mason, 24 Nov 2026: "people place heavy emphasis on the inperson and online divide, so i would like to weigh them both". The test at 50% moved grades too far ("that seems to skew sigificantly against what we have already"), so it goes live at 20% ("Push it at 20%").
- js/v69-grade-blend.js: online and in-person results each get their own index against their own field, then blend with in person at 20% (G68_IP_SHARE), reaching the full 20% once a deck has 300 in-person games (G68_IP_FULL, newest set counted three times). Below that it leans on online results, so a few store games cannot swing a deck.
- refresh-matchups.mjs: Limitless store events of 8 or more players (was 16 to 63) with decklists, each event's details checked for online or in person; an organizer is skipped only after 3 online events and none in person; big events are checked too. Limitless API only, no scraping, 30 second pace kept. refresh-data.yml: PT_IP_MIN 8.
- Data: in-person 89 events and 2,794 games (was 44 and 1,925); online 277 events and 65,556 games.
- Tournament Strength, live before and after: Dragapult 9.4 to 9.1, Basic Box 8.9 to 9.1, Slowking 8.0 to 8.1, N's Zoroark 8.2 to 8.1, Dhelmise 8.2 to 8.3. No top 25 deck moves more than 0.4.
- Also: What's new in all 6 languages, PT_VERSION v3.6.1, PT_BUILD 188, softwareVersion 3.6.1, sw.js cache v188, stamps. Test read workflow removed. No Worker change.

# RdyDeck 3.6.0 (build 187): quick add the top tournament list (24 Nov 2026)

- Mason, 24 Nov 2026: "The guides should have a deck that is able to be quick added to the Your Decks section, the one that has the best tourney results, same with the top and up and coming decks". And: every Top decks entry should open the same screen (before, some opened a guide and some the deck builder).
- New top-lists.mjs, run weekly in refresh-data.yml after refresh-matchups.mjs: one list per archetype, the best finish in the grade's window (back two sets), lists since the newest set first, then the best place, the bigger event, the newer one, the event id. Online and local in-person weighed the same. Every list 60 cards, Standard legal, at most 4 of a card and 1 ACE SPEC. Reads only the standings of the events it needs, cached in .github/top-lists-cache.json, 30 s apart. First fill: 77 of 78 decks (Raging Bolt had no top 16 finish in the window).
- js/v91-quick-add.js: a Top decks row opens a sheet with the best finish, the event and date, the grade worked out on the device (Overall, Card Strength, Tournament Strength), the 60 cards, Add to your decks, and Read the guide when there is one. The + on each row adds in one tap. Saved as "<deck> (top list)"; a list you already have opens your copy. No ads in the sheet.
- Deck guides: all 22 have "Add the top list to my decks" (rdydeck.com/#add=<deck>), build-pages.mjs to match.
- All 6 languages. Also: What's new, PT_VERSION v3.6.0, PT_BUILD 187, softwareVersion 3.6.0, sw.js cache v187 (top-lists.json precached, network first), stamps.

# RdyDeck 3.5.15 (build 186): deck guides fixed, main attacker for Ogerpon engine decks (24 Nov 2026)

- Mason, 24 Nov 2026: "this deckguide is incorrect, tthe main attacker is arboliva. We need to audit all of the deckguides to make sure they are correct". All guides except Arboliva and Okidogi Barbaracle (already fixed) checked against card text and Limitless lists.
- Ogerpon Meganium Hydrapple now names Hydrapple ex as the main attacker and Teal Mask Ogerpon ex as the engine. Dragapult Blaziken leads with Dragapult ex, Blaziken ex supplies Energy and has a backup attack.
- Card fixes: Basic Box (Talonflame ex is not Basic, Mega Kangaskhan ex added as an attacker), Slowking (Kyurem and Metagross copy targets), Greninja (Mirage Barrage hits two Pokemon for 120 each, Summoning Jutsu is an attack), N's Zoroark (Rampaging Thunder stops the copier attacking next turn), Dhelmise (Lillie's Clefairy ex Fairy Zone), Mega Rayquaza, Dragapult Dudunsparce, Crustle, Rocket's Honchkrow.
- Grader: gMainAttacker gives way from a named engine whose Ability attaches Energy and draws (Teal Mask Ogerpon ex) to a named Pokemon ex that two hit Knock Outs the format's threats. Arboliva, Hydrapple and Raging Bolt Ogerpon decks now pick Arboliva ex, Hydrapple ex and Raging Bolt ex. No grade moved in the 132 list check.
- tests/grade-check.mjs: new guide roles check, the first Pokemon key card of each guide must be the grader's main attacker.
- Also: What's new in all 6 languages, PT_VERSION v3.5.15, PT_BUILD 186, softwareVersion 3.5.15, sw.js cache v186, stamps.

# RdyDeck changelog

Versions: 2.0, 2.1 and so on for feature releases, 2.1.1 for small fixes. Each release also has a build number, which keeps counting from the 1.x builds and names the update cache in sw.js.

# RdyDeck 3.5.14 (build 185): Legendary Stadiums need both halves (24 Nov 2026)

- Mason, 24 Nov 2026: "legendary pyroduct is incorrect in how it works, it has 2 sides, it needs both sides to play it. (this is in sparring)", then "That goes for all legendary stadiums". Sparring offered Play Legendary Pyroduct with one half in hand.
- Source, the printed card text of Legendary Pyroduct (Delta Reign 94, left half; 95 is the right half): "You cannot play this card by itself. You must combine 2 different Legendary Pyroduct from your hand to play as 1 Stadium card." Legendary Summit (96 and 97) and Legendary Trench (98 and 99) print the same rule. No rulebook text covers it, and the card data omits this line.
- Sparring (puzzle/engine.js): each copy is a left or right half (the print number, or alternating when a deck lists them by name). Play is offered only with one left and one right half in hand; otherwise it shows "Needs both halves in hand." Both halves leave the hand together, count as one Stadium in play, and go to the discard pile together (a new Stadium, Blowtorch and the like). The log still reads "Played Legendary Pyroduct". Saved decks keep their print numbers (opponent/own.js).
- Goldfish (3 Turns) (js/core.js): the same rule, the same reason and both halves discarded together.
- The same check covers any Trainer marked as a half, for two half Items. None are in the card data now.
- Not changed: the grader and the Odds tab count copies by name, as before. No grade moved.
- tests: opponent/test/halves.mjs (new), tests/goldfish-check.cjs section 10, opponent/test/count.mjs counts both halves.
- Also: "Needs both halves in hand." and What's new in all 6 languages, PT_VERSION v3.5.14, PT_BUILD 185, softwareVersion 3.5.14, sw.js cache v185, stamps. No Worker change.

# RdyDeck 3.5.13 (build 184): De-bling is now Cheapest Version (24 Nov 2026)

- Mason, 24 Nov 2026: "debling actually does the opposite when the cards are already deblinged", with his Mega Rayquaza list at $84.18 before and $81.44 after. Cause: no price bug. De-bling always took the lowest TCGplayer market price, and for Latias ex that was SSP 220, the full art ($10.61), under the SSP 76 regular ($11.23), so a list of plain cards came back cheaper but with a full art in it. Ethan's Ho-Oh ex (DRI 39 to ASC 26), Fezandipiti ex and Iron Thorns ex went to same art reprints.
- His call: "we can rename it to Cheapest Version not debling." Button Cheapest Version, Undo Cheapest Version, sheet title, toasts, in all six languages (es Versión Más Barata, pt Versão Mais Barata, fr Version la Moins Chère, de Günstigste Version, it Versione Più Economica). The sheet adds: "The cheapest printing can have different art, even a full art."
- tests/debling-check.mjs: new checks with real 23 Nov prices for Latias ex (SSP 76 goes to SSP 220, the total goes down, a second run changes nothing, a list already at its cheapest stays as it is and says so, Undo puts back exactly the list before). 132 top lists rerun: no grade moved, every swap cheaper.
- Also: What's new in six languages, PT_VERSION v3.5.13, PT_BUILD 184, softwareVersion 3.5.13, sw.js cache v184, stamps.

# RdyDeck 3.5.12 (build 183): one capitalization rule (24 Nov 2026)

- Mason, 24 Nov 2026: "Lets work on capitalization consisency" and "Topics and Title should be all capitalized, exclaimations like "Won" should be capitalized".
- English rule: Title Case for headings, section titles, page titles, sheet titles, menu tiles, settings and help rows, deck menu rows, tabs, mode names and footer and nav links (Tournament Log, Share the App, Deck Guides, Opening Odds, Terms of Service). Small words (a, an, the, and, or, of, in, on, at, to, by, for, from, with, vs) stay lowercase unless first. Descriptions, hints, form labels, questions, body text and action buttons stay in sentence case.
- Result words lead with a capital: Today: Won in 2 plays, No win, You looked at the answer, Got it in 1 of 4, Not solved in 4, Not this time.
- Score names in every sentence: Overall, Card Strength, Tournament Strength. Card terms as printed: Prize card, Energy, Abilities.
- Static pages: every English h1 to h3 on the site and card guides in Title Case, nav and footer links too, build-pages.mjs to match. delete-data.html title Delete Your Data. Questions keep sentence case.
- Other languages keep their own norms. A dictionary key that differs only in case now finds its translation (js/i18n.js, lowKey), so no key renames. Patterns for the result lines and Top N decks match either case. Spanish Premio(s) and Portuguese Prêmio(s) now capitalized like French Récompense, German Preiskarte and Italian Premio; Spanish Habilidades.
- Also: What's new, PT_VERSION v3.5.12, PT_BUILD 183, softwareVersion 3.5.12, sw.js cache v183, stamps.

# RdyDeck 3.5.11 (build 182): faster card loading on school wifi (24 Nov 2026)

- Mason, 24 Nov 2026: "guess the grade buffers for a long time on school wifi, but eventually works". His school network lets requests to the card databases hang instead of refusing them, so each read waited out its 10 second timeout (and card reads retry once) before 3.5.7's switch to rdydeck.com.
- js/card-route.js: a card database request with no answer after 2.5 seconds is also sent through rdydeck.com, and the first card answer is used. The rest of the visit then goes through rdydeck.com.
- Once a card database is seen blocked on a device (a network error, a timeout or a filter's block page, while rdydeck.com answered), the device remembers it for 7 days (localStorage cardRoute), so later visits go straight through rdydeck.com with no wait. If rdydeck.com stops answering card requests, the device goes back to the databases and forgets.
- Through rdydeck.com, a card database's own error (pokemontcg.io is often down) is now the answer, instead of a second try straight at the blocked database.
- Checked: every card data read in the app (grades, Guess the Grade, Upgrades, prices, prerelease, share pictures, evolutions) goes through the same route. Card pictures still load straight from their sites.
- tests/card-route-check.mjs: a hanging network with real timeouts (opens in 2.5 s, was 10 s), the device memory on a later visit, and a card database error through rdydeck.com.
- Also: What's new in all 6 languages, PT_VERSION v3.5.11, PT_BUILD 182, softwareVersion 3.5.11, sw.js cache v182, stamps. No Worker change.

# RdyDeck 3.5.10 (build 181): deck guides for every Top deck (24 Nov 2026)

- Mason, 24 Nov 2026: Top decks sent Dragapult Dudunsparce to its guide but Ogerpon Meganium Arboliva to the deck builder; he picked both a consistent screen and guides for all. Every deck now on Top rated and Up and coming has a guide: new deck-ogerpon-meganium-arboliva.html and deck-okidogi-barbaracle.html (deck-guides.json), English like the other guides, card claims from each card's text. Myriad Leaf Shower counting Wild Growth Energy twice follows the TPCi Rules Team ruling of 23 Oct 2025.
- build-pages.mjs --guides: rebuilds only meta-decks.html, deck-*.html and cards/*.html (hand edited pages untouched) and writes TD90_GUIDES in js/v90-top-decks.js from deck-guides.json. This run also brought those pages to this week's data. A deck graded from one list now reads "the one X list".
- tests/top-decks-guides-check.mjs: fails if Top decks' guide links and deck-guides.json disagree; lists Top decks without a guide, which the weekly refresh prints as a notice. To add a guide: one entry in deck-guides.json, then node build-pages.mjs --guides.
- Same day fix (Mason: "the main attacker is arboliva"): the Ogerpon Meganium Arboliva guide now leads with Arboliva ex as the main attacker and Teal Mask Ogerpon ex plus Meganium as its Energy engine, Ogerpon as a backup attacker. Okidogi Barbaracle guide rechecked; its lead now names Okidogi as the main attacker. Guide pages only, no app change.
- Also: What's new in six languages, PT_VERSION v3.5.10, PT_BUILD 181, softwareVersion 3.5.10, sw.js cache v181, stamps, sitemap.

# RdyDeck 3.5.9 (build 180): Top decks on home (24 Nov 2026)

- Mason, 24 Nov 2026: "Lets add a section to the homepage of the top rated decks and up and coming decks (based off tourney results)". New section under Daily games (js/v90-top-decks.js, markup and #td90-css in index.html), two tabs, the last one picked kept on the device.
- Top rated: the 5 archetypes with the highest Tournament strength (g68Strength on matchups.json, the same score the grade shows), with 250 games or more (G68_FULL).
- Up and coming: since the newest set, 100 games or more, index 100 or more and 50% wins or more, index higher than before the newest set and share of lists higher than before. Top rated decks left out, ranked by index gain, up to 5. Before and since are each scored by g68Strength on that window alone, so a change to how sources are weighed (the in-person split) carries over.
- Tap: the deck guide page when there is one, otherwise the deck builder started from the cards most top lists run. No ads in the section.
- Phones show 3 rows and Show more; desktop shows all 5 in the right column (grid row 6).
- All 6 languages. Also: What's new, PT_VERSION v3.5.9, PT_BUILD 180, softwareVersion 3.5.9, sw.js cache v180, stamps.

# RdyDeck 3.5.8 (build 179): the daily games get their own names (24 Nov 2026)

- Icons (Mason, 24 Nov 2026: "we also need to change the small icon for the minigames we changed the names of"): Prize Check now shows a prize card with a check (was a calendar), Quickest Win a lightning bolt (was a target). Two new sprite symbols in index.html, i-prizecheck and i-bolt; the calendar and target symbols stay for their other uses.
- Mason, 24 Nov 2026: the two first daily games no longer repeat "Daily", since they already sit under Daily games. "Daily challenge" is now Prize Check and "Daily puzzle" is now Quickest Win, numbers kept (Prize Check #16, Quickest Win #16). Changed everywhere they show: the home rows and their button labels, the intro sheets a shared link opens, the score banner, the Quickest Win game screen title, the loading line, the share sheets, share pictures and share text (RdyDeck Prize Check #16, RdyDeck Quickest Win #16), the first visit tour, the Prize trainer page and both Goldfish guide pages. Puzzle mode, Challenge modes and the Prize trainer keep their names. Links, storage and file names stay (#daily, #puzzle).
- Other languages: Spanish Revisión de Premios and Victoria relámpago, Portuguese Checagem de Prêmios and Vitória relâmpago, French Contrôle des Récompenses and Victoire éclair, German Preiskarten-Check and Blitzsieg, Italian Controllo Premi and Vittoria lampo. The loading line is translated now too.
- Numbered 3.5.8 so a 3.5.7 Guess the Grade fix can go first. If 3.5.7 is not live when this goes, it can ship as is; if it is, rebase and keep 3.5.8 with 3.5.7 at the top of WHATS_PREV.
- Also: What's new in five languages, PT_VERSION v3.5.8, PT_BUILD 179, softwareVersion 3.5.8, sw.js cache v179, stamps. Tests updated for the new names (puzzle/test/screen.cjs, tests/i18n-check.mjs).

# RdyDeck 3.5.7 (build 178): card data loads on school and work networks (24 Nov 2026)

- Mason, 24 Nov 2026, on school wifi: Guess the Grade #5 said it "needs a connection", his Dragapult grade stayed Not final and Upgrades said it needed a connection, while he was online. Card data comes from two outside card databases (api.tcgdex.net, then api.pokemontcg.io) read straight from the browser, and a network filter that blocks both makes every card read fail. Reproduced in jsdom with both hosts failing: the same toast; with only TCGdex failing, pokemontcg.io covers it.
- New js/card-route.js, loaded first: each card database request still goes straight there; when it cannot get through (a network error, or an HTML block page in place of the JSON answer), the same request goes to rdydeck.com/api/cards/ (tcgdex or ptcg), and once that works the rest of the visit goes through rdydeck.com. If rdydeck.com later stops answering card requests (a network error, its HTML 404 page or a 5xx), it goes back to the database itself. The one-file app uses the full https://rdydeck.com address.
- Worker 3.5.7 (worker/rdydeck-worker.js): GET /api/cards/tcgdex/en/(cards|sets)... and /api/cards/ptcg/(cards|sets)... are passed on unchanged to the two databases, edge cached a day (404 an hour, errors never), CORS open, nothing of the visitor sent on or kept. Anything else under /api/cards/ is a 404. Needs the Worker deployed; until then the app works as before (a 404 there keeps it reading direct).
- Guess the Grade: a list the read could not finish is no longer kept for the visit, so Try again reads it again (before, a failed open could not succeed until a reload), and a new try asks TCGdex and pokemontcg.io again even inside their skips (10 and 30 minutes; new TCGEnrich.ptcgUp). "Needs a connection" shows only when the device is offline; online it says the game could not read every card in today's list.
- Upgrades: the same split (offline: needs a connection; online: could not read the cards to try yet), and a failed read is tried again on the next draw instead of being kept for the visit.
- New tests/card-route-check.mjs: open network (no relay used), both databases failing with the relay up (same answer, 8.8), a filter block page, no relay yet (honest toast, then Try again works once the network opens) and offline (needs a connection). gtg, headers, reports, seo, feedback, ads-where and card-details checks pass. extras-check fails the same two lines on unchanged main (grade 9.4 vs 9.0), so not from this change.
- Mason, 24 Nov 2026: note that school type wifi can block parts of the site. faq.html has a new question (and its FAQPage markup, sitemap lastmod) on school or work wifi; the online Guess the Grade toast and the Upgrades line add "School or work wifi can block card data" in all six languages. Update log line: School wifi card loading fixed.
- Also: What's new in five languages, PT_VERSION v3.5.7, PT_BUILD 178, softwareVersion 3.5.7, sw.js cache v178, stamps.

# RdyDeck 3.5.6 (build 177): the logo matches the Instagram picture (24 Nov 2026)

- Mason, 24 Nov 2026: match the @rdydeck Instagram profile picture, where the check runs into the right side of the frame. The mark is rebuilt from rdydeck-social/pfp/rdydeck-pfp.png (frame 380 by 556 outer, stroke 50, corner 26; check 88.5,303.5 to 164.5,392 to 304.5,189.5, stroke 63, round caps; drawn over the frame). Same height as before everywhere, so nothing around it moves. Changed: home header mark (index.html SVG and its sizes, js/v38-settings-home.js width ratio), the grade, daily game and puzzle share pictures (one shared rdMarkCanvas in js/core.js used by js/v45-sample-share-daily.js, js/dg-look.js, js/puzzle-extras.js), icon.svg, every app icon PNG, apple-touch-icon.png and the six og-*.png link pictures. Left as they are: the spinning logo GIF, the social profile pictures and the 3D printer files. The small result ticks (prize guesses, Guess the Grade, owned cards, the install message) are not the logo and stay as they are. No grade changed.
- New tests/card-route-check.mjs: open network (no relay used), both databases failing with the relay up (same answer, 8.8), a filter block page, no relay yet (honest toast, then Try again works once the network opens) and offline (needs a connection). gtg, headers, reports, seo, feedback, ads-where and card-details checks pass. extras-check fails the same two lines on unchanged main (grade 9.4 vs 9.0), so not from this change.
- Also: What's new in five languages, PT_VERSION v3.5.6, PT_BUILD 177, softwareVersion 3.5.6, sw.js cache v177, stamps.

# RdyDeck 3.5.5 (build 176): What to fix first sits under the grade (24 Nov 2026)

- Grade tab, from the Muse layout brief (Mason, 24 Nov 2026: "Go with your picks"): one fixed order. Under the scores come Fix first, Upgrades (open) and Watch out for (open when it lists anything), then How this grade was worked out with Why Synergy and Why Power, then Main attacker, Grade history, Rotation, Grade vs win rate, Against the meta, Working well, How it plays and Trainers. Share grade and This grade looks off move to the end. The ad spot moves under the working out. Every folded row has a line with a number or a name: the Overall blend, the biggest Synergy cut, the weakest Power part, who picked the attacker, cards and win rate side by side, the card behind each threat with its share of top lists, the first item in Working well and How it plays, and how many Trainers do little plus the ACE SPEC. How it plays points to Trainers for the ACE SPEC note instead of repeating it. A note every card in a Rotation list shares shows once under the list heading. Folded lines read at body size with stronger contrast. Odds tab: Main attacker shows its chance on the folded heading; table heads and the shuffles note read larger. No grade or card data changed.
- Changed files: index.html (CSS, script tag, softwareVersion, stamps), js/grade-order.js (new), js/v29-rotation.js, js/main-attacker.js, js/v83-watch-out.js, js/v69-grade-blend.js, js/upgrades.js, js/v32-ads.js, js/core.js (Odds line, What's new, PT_VERSION v3.5.5, PT_BUILD 176), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache v176).

# RdyDeck 3.5.4 (build 175): Tidier deck tabs (24 Nov 2026)

- Grade tab: the long grade working out (Synergy times Power, the tournament share, the wrong deck note) folds under "How this grade was worked out". What holds the grade back stays in view. Main attacker, Grade history, Watch out for, Grade vs win rate, Against the meta and Upgrades start folded, each with one line under its heading that says what is inside (the picked attacker, the grade range, the threats, the verdict, the win rate). The separate "Nothing to fix" box is gone when the headline already says no problems were found. Open or closed state is remembered, and jump chips open what they point at. Odds tab: Main attacker starts folded. All screen sizes. (Mason, 24 Nov 2026: "Lets do more drop downs/collapsible sections".)
- Changed files: index.html (fold CSS, softwareVersion, stamps), js/v29-rotation.js, js/main-attacker.js, js/grade-history.js, js/v83-watch-out.js, js/v69-grade-blend.js, js/matchups.js, js/upgrades.js, js/fold-sections.js, js/core.js (What's new, PT_VERSION v3.5.4, PT_BUILD 175), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache v175).

# RdyDeck 3.5.3 (build 174): A reordered home screen on phones (24 Nov 2026)

- Phones (under 560px): home shows 4 decks before Show all (was 8), Daily games right after Import, Starter decks and Build a deck, then tiles grouped as Practice (Sparring, Tournament log, Improve your deck, Prize trainer, Goldfish guide, Opening odds), Learn (Deck guides, How grading works, Rotation checker, Rules) and More (Save and open decks, Share the app, Help and feedback, Contact, About RdyDeck, FAQ). Sparring gets a home tile. The Deck checker tile is dropped on phones; its text link stays. Wider screens unchanged (Mason, 24 Nov 2026: "I like it, push it").
- Changed files: index.html (home42 tiles, phone CSS, softwareVersion, stamps), js/v67-edit-cards.js (phone deck cap 4), js/core.js (What's new, PT_VERSION v3.5.3, PT_BUILD 174), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache v174).

# RdyDeck 3.5.2 (build 173): A tidier home screen on phones (24 Nov 2026)

- Phones (under 560px): the bottom of home is one grid of tiles that runs on from More (Deck checker, Opening odds, Prize trainer, Goldfish guide, Rotation checker, Rules, Improve your deck, Contact, About RdyDeck, FAQ). About and FAQ open in place, so their text stays on the page. The disclaimer and the Terms, Privacy, Delete your data and Credits links stay. Tighter gaps between home sections and on deck rows. Wider screens unchanged (Mason, 24 Nov 2026: "Lets compress it a bit for mobile").
- Settings version line reads "RdyDeck 3.5.2 (Web)" or "(Google Play)", with no build number (Mason, 24 Nov 2026: "Trim it"). The feedback email still carries the build.
- Changed files: index.html (tiles, phone CSS, softwareVersion, stamps), js/v38-settings-home.js, js/core.js (What's new, PT_VERSION v3.5.2, PT_BUILD 173), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache v173).

# RdyDeck 3.5.1 (build 172): Card strength (24 Nov 2026)

- Deck strength (cards based) is now Card strength (Mason, 24 Nov 2026: "Lets fix this to only say Card Strength"): the Grade tab, the note when the two scores disagree, the share card, the saved grade image and the shared text, in all 5 languages. The score itself is unchanged. Changed files: js/v29-rotation.js, js/v45-sample-share-daily.js, js/core.js (What's new, PT_VERSION v3.5.1, PT_BUILD 172), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (softwareVersion, stamps), sw.js (cache v172).
- Grade check: --record-text reads SVP and MEP promos that pokemon-tcg-data lacks from TCGdex, so Celebratory Fanfare (MEP 028, added in 3.5) has saved text and the card read check passes again. Changed files: tests/grade-check.mjs, tests/card-text.json.

# RdyDeck 3.5 (build 171): Deck strength reads the cards more closely (24 Nov 2026)

Includes 3.4.42 (build 170), which never went live on its own. Changed files: js/core.js (G350 repeat rules for discard, lock and self damage hits; g351Factors, the card factor registry, and G351 with the four kept factors; PT_VERSION now v3.5, What's new, PT_BUILD now 171), js/v29-rotation.js (the grade sum names what the card factors add or take off; a third decimal when two would not add up), build-cards.mjs (SVP and MEP promos missing from pokemon-tcg-data read from TCGdex's open card files; a weekly check that every card in meta-cards.json is in cards.json), cards.json and prints.json (rebuilt), index.html and deck-grader.html (How grading works names the card factors, softwareVersion, stamps), sw.js (cache v171), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (every new sentence in 5 languages), tests/grade-baseline.json.

- Hits that cannot repeat count at what they can do every turn: an attack that discards Energy it needs again, one that cannot be used two turns running, and one that also hurts the attacker (Mason, 24 Nov 2026: "Start the fixes").
- Card factors (Mason, 24 Nov 2026: "Build it"): 32 counts read from card text (mulligans, pivots, Stadiums, disruption, hand size pairings, prize count and knockout payoffs, Special Energy and Tool exposure and more). Each was tested on 128 top lists over 40 decks, weight fitted on games before the newest set and checked on games since. Kept only when it brought card-only grades closer to win rates on both, and beat shuffled data at least 9 times in 10. Four were kept: draw and search (0.3 per spread), knockout payoffs (0.3), damage cuts (0.1), gusts (0.05), each capped at 3 spreads either way. Card grades against win rates (rank match): older games +0.10 to +0.49, newest set +0.23 to +0.52, all +0.18 to +0.55.
- A list with few draw or search cards gets a line under What to fix that says how much it costs.
- 53 SVP and MEP promos added to cards.json (2,191 cards). The weekly build warns when a card in a top list is missing.

# RdyDeck 3.4.42 (build 170): a note when the two scores disagree (24 Nov 2026)

Changed files: js/v29-rotation.js (g342Gap note under the scores), index.html (note style, softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.42, What's new, PT_BUILD now 170), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (note and What's new), sw.js (cache name prize-trainer-v170).

- When Deck strength (cards based) and Tournament strength are 1.5 or more apart, one line under them says which is higher and that Deck strength reads only the cards (how hard they hit, how they trade prizes), not matchups or the field (Mason, 24 Nov 2026: the card based grade stays distinct from event results). No grade moves.

# RdyDeck 3.4.41 (build 169): Overall, Deck strength and Tournament strength (24 Nov 2026)

Changed files: js/v29-rotation.js (Overall label on the big grade, score labels), js/v45-sample-share-daily.js (share card and shared text labels, label fitted beside its value), index.html (label spacing, softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.41, What's new, PT_BUILD now 169), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new labels and What's new), sw.js (cache name prize-trainer-v169).

- Every grade now names its three scores (Mason, 24 Nov 2026): the big grade is labeled Overall (it already blends the other two), then Deck strength (cards based) and Tournament strength (was Tourney strength). No grade moves.
- The share card and the shared text use the same names.

# RdyDeck 3.4.40 (build 168): Top decks score higher on Tourney strength (24 Nov 2026)

Changed files: js/v69-grade-blend.js (results scale above an average record, grade note wording), tests/grade-baseline.json (64 lists move up), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.40, What's new, PT_BUILD now 168), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (grade note and What's new), sw.js (cache name prize-trainer-v168).

- Above an average record, the results score now rises 0.115 for each point of the results index (was 0.07), so the best deck in the field reads about 10. Before, the best index anywhere scored 9.2, and Dragapult (55.2% wins over 14,628 games) read 8.8. Tourney strength on 23 Nov data: Dragapult 8.8 to 9.4, Ogerpon Meganium Hydrapple 8.9 to 9.4, Dragapult Blaziken 8.7 to 9.2, Basic Box 8.5 to 8.9, Dragapult Dudunsparce 9.2 to 10.
- Checked on two past splits (results up to 9 and 16 Nov, against the weeks after): an above-average edge held up the next week as well as a below-average gap did, so the old half-size slope above average undercounted winning decks. Decks with a losing record do not move, and no deck with under 500 games reaches 9.
- On the 132 test lists, 64 move up by 0.1 to 0.4 (Dragapult 8.8 to 9.0, Dragapult Dudunsparce 9.0 to 9.4); none move down.
- When the results leave the grade where the cards put it, the note now says the list stays at that grade, not that 8.8 becomes 8.8.

# RdyDeck 3.4.39 (build 167): Card guide search listing fixed (24 Nov 2026)

Changed files: build-pages.mjs (sitemap follows the noindex line on the page as served), sitemap.xml (Strange Timepiece out, 196 pages), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.39, What's new, PT_BUILD now 167), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (What's new string), sw.js (cache name prize-trainer-v167).

- The weekly data refresh put the Strange Timepiece guide back in sitemap.xml while the page still told search engines to skip it. New data took the page from just under to just over the length cutoff (576 words, cutoff 560), so the refresh judged it no longer thin, but the refresh rebuilds only How grading works, so the guide on the site kept its noindex line.
- build-pages.mjs now decides each page's place in the sitemap from the page as it will be served (the page it writes, or the one already on disk), so the sitemap and the noindex line always agree. A guide that grows past the cutoff joins search and the sitemap together at the next full build.

# RdyDeck 3.4.38 (build 166): Deck strength and Tourney strength (23 Nov 2026)

Changed files: js/v69-grade-blend.js (split scores, 20 game rule, match threshold on the best fit), js/matchups.js (archetype matching counts copies, near ties go to the more played archetype), tests/grade-baseline.json (5 intended moves), js/v29-rotation.js (grade screen), js/v45-sample-share-daily.js (share card and shared text), index.html (styles, softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.38, What's new, PT_BUILD now 166), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new labels and What's new), sw.js (cache name prize-trainer-v166).

- Every grade now shows two scores under the overall grade: Deck strength (the card grade: Synergy times Power, less any build check, so how the list plays on its own) and Tourney strength (the results score alone for the archetype the list matches, the same score the grade blends in). Synergy and Power stay on the screen as one line under Deck strength.
- Tourney strength shows N/A when no archetype with results matches the list, or the matched archetype has fewer than 20 games. Under 20 games the grade also takes nothing from those results and reads the cards alone (no archetype in this week's results is that small, so no current grade moves).
- The share card shows Deck strength and Tourney strength in place of Synergy and Power, with an empty bar for N/A.
- A list held at the legality cap still shows its Tourney strength.
- Archetype matching (which archetype's results a list borrows) now counts copies, not only which Pokemon a list plays, and when two archetypes fit within 0.02 the one with more lists wins. On the 132 test lists with live data, 131 now match the archetype Limitless gives them (was 128): Lopunny Dudunsparce lists no longer borrow Mega Lopunny (tourney 3.5) or Froslass Dudunsparce, and Dragapult lists with one Dudunsparce line match Dragapult, not Dragapult Dudunsparce. One Raging Bolt Ogerpon list (2 Raging Bolt ex) now matches Basic Box, a near tie. On the pinned test data Mega Charizard X list 059 now matches Mega Charizard X, not Y.
- Newest-set weight tested at 1x, 2x and 3x against the week of 16 to 22 Nov: a tie, so it stays at 3x.
- Anonymous usage counts move to 3.4.39 or later.

# RdyDeck 3.4.37 (build 165): Grade image named after deck (22 Nov 2026)

Changed files: js/v45-sample-share-daily.js (saved and shared grade picture file name), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.37, What's new, PT_BUILD now 165), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (What's new string), sw.js (cache name prize-trainer-v165).

- Save image and Share now name the grade picture after the deck, e.g. rdydeck-grade-dragapult-ex.png, for Wide and Square alike. Accents and apostrophes are dropped, anything else that is not a letter or number becomes a hyphen, and the name stops at 60 characters. A deck with no usable name keeps rdydeck-grade.png.
- Anonymous usage counts move to 3.4.38 or later.

# RdyDeck 3.4.36 (build 164): Card pictures in the deck guides (22 Nov 2026)

Changed files: build-pages.mjs (deck guides get the lead Pokémon's picture at the top and a small picture beside each card in the core and flex lists), deck-*.html (all 20 deck guides rebuilt; the hand-set grades on Greninja, Mega Rayquaza and Talonflame Dusknoir kept as they were), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.36, What's new, PT_BUILD now 164), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (What's new string), sw.js (cache name prize-trainer-v164).

- Deck guides had no card pictures, unlike the card guides. Each one now shows its first key Pokémon at the top, with the card's set and number, and a small picture beside every card in its lists.
- Pictures come from Limitless TCG, the same source as the app and the card guides. The list pictures are the small size, sized ahead so the page does not jump, and loaded lazily. A picture that fails tries the next size, then is hidden.
- Anonymous usage counts move to 3.4.37 or later.

# RdyDeck 3.4.35 (build 163): Thin card guides out of search, Read the guide, rulebook notes (21 Nov 2026)

Changed files: build-pages.mjs (thin card guides get noindex, follow and leave sitemap.xml; card-guides.json; Mega ex, ACE SPEC Special Energy and Trainers that evolve get their rules), cards/ (21 thin guides marked, 10 gain a rule for that card, Mega ex and ACE SPEC pages gain their rule), card-guides.json (new: card name to guide page), rulings.json and rulings.html (10 card questions answered from the rulebook, new topic Cards, by the rulebook), sitemap.xml (196 URLs), tests/seo-check.mjs (only card guides may be noindex, and those must be out of the sitemap), js/card-details.js (Read the guide link, same rule tags as the pages), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.35, What's new, PT_BUILD now 163), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (Read the guide and What's new strings), sw.js (cache name prize-trainer-v163, card-guides.json kept offline).

- Thin card guides: a guide played by 2 decks or fewer whose own text is under 560 words is kept out of search (noindex, follow) and out of sitemap.xml. That is 21 of 178, mostly Basic Pokémon that only evolve and one-deck techs. They stay up and linked, and join search again on their own once they have more to say.
- Read the guide: tapping a card in a deck opens its details; cards with a guide now show Read the guide, which opens the guide in a new tab. In the Play app the link carries ?src=play, so the guide shows no ads there.
- Rulebook notes: 10 cards that are often misread get a question answered from the rulebook's general rules, citing the page (Rare Candy, Salvatore, Forest of Vitality, Dusknoir and Dusclops, Alakazam, Dragapult ex, Pecharunt ex, Annihilape, Buddy-Buddy Poffin, Boss's Orders). They use the rulebook pages already cited and checked on 16 Nov 2026, not card by card rulings.
- Mega Evolution Pokémon ex now show the Prize card rule, ACE SPEC Special Energy the ACE SPEC rule, and Trainers that evolve (Rare Candy) the evolving rule, in the guides and in the app.
- Anonymous usage counts move to 3.4.36 or later.

# RdyDeck 3.4.34 (build 162): Card guides built out and back in search (21 Nov 2026)

Changed files: build-pages.mjs (card picture, plain words notes, draw odds, trend, win records, evolution line, partner cards; card guides indexable and in sitemap.xml again), .github/card-notes.json (new: two short plain words paragraphs for each of the 178 cards, written for RdyDeck), cards/ (all 179 pages rebuilt), sitemap.xml (card guides back, 217 URLs), tests/seo-check.mjs (every page must be indexable and in the sitemap), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.34, What's new, PT_BUILD now 162), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (What's new string), sw.js (cache name prize-trainer-v162).

- For the AdSense review. 3.4.33 took the thin card guides out of search; this release makes them worth reading and puts them back.
- Each card guide now has the card picture (from Limitless TCG, the same source the app uses, loaded lazily), an at-a-glance table (card type, set, share of all 3,899 top lists, decks, usual count), an In plain words section written for RdyDeck, opening hand and prize odds for 1 to 4 copies, how its count moved in recent events when it moved, win records with and without it in a matchup when there are at least 30 matches each way, its evolution line and the cards top decks pair it with.
- The ad spots already on these pages stay inert until AdSense approves.
- Anonymous usage counts move to 3.4.35 or later.

# RdyDeck 3.4.33 (build 161): Guide buttons in More, card guides kept out of search (21 Nov 2026)

Changed files: index.html (two More tiles and their layout, softwareVersion, stamps), build-pages.mjs (card guides get a noindex, follow line and leave sitemap.xml), cards/ (all 179 pages: one new robots line), sitemap.xml (card guides removed, 38 URLs left), tests/seo-check.mjs (card guides must be noindex and out of the sitemap; every other page indexable and in it), js/core.js (PT_VERSION now v3.4.33, What's new, PT_BUILD now 161), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (What's new string), sw.js (cache name prize-trainer-v161).

- For the AdSense review. The 178 card guides were about 80% of the sitemap, and each is mostly the card's own printed text with a short list of decks. To Google that reads as many short look-alike pages, which AdSense counts as low-value content. They now carry noindex, follow and are out of sitemap.xml, so Google judges the site by the deck guides, tools and help pages. The pages still work and the deck guides still link to them.
- Home, More: two new tiles, Deck guides (meta-decks.html) and How grading works (how-grading-works.html), as real links so Google and the AdSense review can follow them. Before this, the only way to the guides was a small text link at the bottom of the home screen. Six tiles sit two across on phones and three across on wider screens. Labels already had translations in all five languages.
- The github.io-only noindex line is unchanged; the Worker still takes it out, and the card guides' own noindex line stays.
- Anonymous usage counts stay 3.4.30 (build 158).

# RdyDeck 3.4.32 (build 160): Rare Pull colors and score picture (21 Nov 2026)

Changed files: js/rare-pull.js (top row colors), js/dg-look.js (share picture, Share score opens the picture sheet), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.32, What's new, PT_BUILD now 160), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new strings), sw.js (cache name prize-trainer-v160).

- Rare Pull's row of seven tiles at the top keeps each played prompt's rarity color (Common gray, Uncommon green, Rare blue, Ultra Rare purple, Secret Rare gold), the same colors as the result card and the end screen. A miss or pass stays a dim outline. No animation.
- Share score opens the same sheet as the other daily games: a picture in Wide or Square, Save image (downloads it), Copy link and Share. The picture shows the score out of 700, the best pull's rarity and points, the streak, and the seven pulls in their colors, with no card names or art so the day's prompts are not spoiled. The square one adds a rarity key.
- Anonymous usage counts stay 3.4.30 (build 158).

# RdyDeck 3.4.31 (build 159): Photo import fixed (21 Nov 2026)

Changed files: js/photo-scan.js (box finding and count reading), tests/photo-scan-check.mjs (new check), .github/workflows/art-index.yml (runs the new check), index.html (softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.31, What's new, PT_BUILD now 159), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (What's new string), sw.js (cache name prize-trainer-v159).

- A deck image with cards in a tight grid and a red count badge read 65 cards for 60. Two cards were found twice and counted twice; now a box that mostly covers one already found is the same card.
- A faint mark read first could hide the badge (a 3 read as 4); now the clearer read of a spot wins.
- A badge digit beside a bright edge read as two digits (a 2 read as 24); each digit is now also a read of its own, so the badge digit wins on its spot. A real 10 or 13 still reads.
- That deck image now reads 60 cards with every count right. The TCG Live screenshot tests read the same as before.
- Anonymous usage counts stay 3.4.30 (build 158).

# RdyDeck 3.4.29 (build 157): Grade source in About (20 Nov 2026)

Changed files: index.html (About RdyDeck paragraph, the header line fits one row on wide screens, softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.29, What's new, PT_BUILD now 157), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (About paragraph, new string), sw.js (cache name prize-trainer-v157).

- The About RdyDeck paragraph on the home page ends with the same sentence as the header line: "Grades are based on your cards and, for known decks, results from online and local in-person events."
- On a computer the header line no longer wraps with one word on its own row. The grade does not change.
- Anonymous usage counts (built as 3.4.26) now ship as 3.4.30 (build 158).

# RdyDeck 3.4.28 (build 156): Grade source on home page (20 Nov 2026)

Changed files: index.html (a line under the header, meta, Open Graph, Twitter and structured data descriptions, softwareVersion, stamps), js/core.js (PT_VERSION now v3.4.28, What's new, PT_BUILD now 156), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new strings), llms.txt (results from online and local in-person tournaments count toward the grade), sw.js (cache name prize-trainer-v156).

- The home page now says under the header: "Grades are based on your cards and, for known decks, results from online and local in-person events." The page's search and share descriptions say the same, so search engines and AI tools no longer read the grade as card text alone. The grade itself does not change.

# RdyDeck 3.4.27 (build 155): Rare Pull card art fixed (20 Nov 2026)

Changed files: tests/rare-pull-art-check.mjs (new), README.md, js/rare-pull.js (each fit keeps the printing its top lists run), js/dg-look.js (the foil card, the end row, the best pull and the home art use that printing), js/core.js (PT_VERSION now v3.4.27, What's new, PT_BUILD now 155), index.html (softwareVersion, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new string), sw.js (cache name prize-trainer-v155).

- Rare Pull showed the first card in cards.json with the name you picked, not the printing the top lists run. Naming Shaymin for Dhelmise showed Shaymin DLR 8 (Overrun) where the lists run Shaymin DRI 10 (Flower Curtain). 73 card names showed another card of that name, and many Trainers showed a reprint's art. Each fit now carries the set and number from meta-cards.json. On the every-deck prompts the printing most of those top lists run is shown, and a pick that does not fit shows that same printing. The prompts, the fits, the scores and the rarity tiers do not change.
- 3.4.26 (anonymous usage counts) is built but not live. If 3.4.27 ships first, renumber the counts to 3.4.30 (build 158) when they ship, since 3.4.28 and 3.4.29 are the grade source lines.

# RdyDeck 3.4.25 (build 153): What's new card fixed (20 Nov 2026)

Changed files: js/core.js (PT_VERSION now v3.4.25, What's new, PT_BUILD now 153), index.html (softwareVersion, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new string), sw.js (cache name prize-trainer-v153).

- 3.4.23 and 3.4.24 left the app's version at v3.4.22, so returning players never saw the What's new card for either and Settings showed v3.4.22. The version now matches What's new, so the card shows once, with 3.4.24 and 3.4.23 listed below it. Nothing else changes.

# RdyDeck 3.4.24 (build 152): Losing decks grade lower (20 Nov 2026)

Changed files: js/v69-grade-blend.js (results score below an average record, full results share at 250 games), js/core.js (version, What's new, PT_BUILD now 152), index.html (FAQ wording, stamps), deck-grader.html and how-grading-works.html (250 games, below-average records, worked example), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (250 games, new string), sw.js (cache name prize-trainer-v152), tests/grade-baseline.json (37 lists move down, all from decks with a below-average record).

- A deck with a below-average record now loses grade twice as fast from its results, and results count for half the grade from 250 games (was 500). Igglybuff (33% wins) goes from about 6.5 to 5.3 and Mega Charizard X (32%) from 8.5 to 7.5. A deck at or above an average record grades exactly as before, so none of the top 24 decks move.

# RdyDeck 3.4.23 (build 151): Daily games new look (20 Nov 2026)

Changed files: js/dg-look.js (new: the daily games' new look and share pictures), index.html (script, version, stamps), js/core.js (version, What's new, PT_BUILD now 151, missed card names on the results screen stay as card names), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new strings), sw.js (cache name prize-trainer-v151), tests/i18n-check.mjs (new screens for the face-down prizes, share pictures and winning line), tests/gtg-check.mjs (gauge and share sheet).

- Daily challenge: the result shows your 6 Prize cards face down, marked found or missed. Tap a missed one to turn it over, or Show all. Share opens a picture of your result (wide or square), drawn on your device, with no cards that give the deck away.
- Guess the Grade: a gauge shows each guess as cold, warm or hot along the 1 to 10 line, and the grade once you finish. Share opens a picture that shows how close each guess got, with no grade and no deck.
- Daily puzzle: after a win, your winning line shows as small cards with what each step did.
- Rare Pull: foil. The card you named sits on a tile with a thin foil edge in its rarity's color. One slow sheen crosses it when it lands, then the card sways about 12 degrees each way while idle so the foil catches the light. The end screen shows all seven pulls as small tiles with their scores, and your best pull on a foil tile. No flashing.
- Home: each daily game row has a color edge and faded card art, and the heading has a ring for how many you played today.
- With reduced motion on, nothing turns, sweeps or sways. No ads on any game screen. Nothing new leaves the device.
- Fixed: the Daily challenge's score banner ("Daily challenge #12 scored", "5 of 6 in 0:42") and the results line on your last games ("accuracy", "a game") were left in English in every other language.

# RdyDeck 3.4.22 (build 150): Daily games fixes (20 Nov 2026)

Changed files: index.html (Daily games heading with the date and one streak, easier to read hint and status text, focus ring on the card slider, version, stamps), js/daily-games.js (date, "New today" while any game is open, one streak for all four games), js/core.js (version, What's new, PT_BUILD now 150, Daily puzzle number and labels, card slider keys, Tab no longer pulls focus to the guess box, row button names), js/puzzle-extras.js (share text and image number, date and deck line), js/rare-pull.js (search offers only fits, says why a real card does not fit, closest fit for a slip, end screen total, rules line, row button names), js/gtg.js (home row hides the grade, one line per card name, row button names), js/i18n.js (aria-valuetext translated too, and the hint and label of a search or text box), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (new strings), sw.js (cache name prize-trainer-v150), tests/i18n-check.mjs (new Rare Pull, puzzle and streak screens), tests/gtg-check.mjs (streak in the heading, no grade on the row).

- Daily puzzle: the number is the board's day, the same for everyone ("Daily puzzle #12" on 20 Nov, like the Daily challenge), not a count of your own days. The home row says what the game is until you play, and your tally stays on the result screen.
- Daily puzzle: the line under the goal shows the date and says where the cards come from ("Cards from top lists. Yours: Dragapult Blaziken, SEASAC League Challenge #24. Theirs: Mega Rayquaza."), so a board that does not show a deck's main Pokémon no longer reads as a wrong matchup. Sign-up notes like "[50 CODES]" and emoji are left off the event name. The share image says the same and shows the date.
- Daily puzzle: face-down cards in your hand are named as the Prize cards you took ("2 Prize cards taken").
- Daily games heading: today's date, "New today" while any game is still open, how many you played, and one streak for all four games. A day counts when you play any of them, and the streak shows from the first day. The rows no longer show their own streaks.
- Rare Pull: the search list offers only cards that fit the prompt. A real card that does not fit says why (not that kind of card, or too few of those top lists run it) instead of "No card by that name". A slip of a letter or two offers the closest card that fits. Names that start with what you typed come first. The rules say that passing or running out of time scores 0. The end screen no longer shows the total twice. "Rare Pull" stays the game's name in every language.
- Guess the Grade: the home row no longer shows the grade after a lost game ("Today: not solved in 4"); the grade stays behind Result. Two prints of one card show as one line in the list.
- Keyboard and screen readers: the card position dots in a prize game are a slider you can reach with Tab and move with the arrow keys, Home and End. Tab no longer jumps to the guess box from another control. Each daily game's Share and Play buttons say which game they are for. Hint and status text in a game is easier to read.
- Fixed: the hint and label inside a search or text box stayed in English in every other language (Rare Pull's "Search card names", the Guess the Grade slider's name, "Find a deck"). What you type is still never translated. About 20 boxes outside the daily games have no translation yet and still show English hints.

# RdyDeck 3.4.21 (build 149): Daily games section (20 Nov 2026)

Changed files: index.html (Daily games section on home, its styles, wide-screen grid, version, stamps), js/daily-games.js (new: marks the games played today and counts them), js/core.js (version, What's new, PT_BUILD now 149, Daily challenge row's time and streak each their own text), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v149), tests/i18n-check.mjs (home with none, some and all games played).

- The four daily games (Daily challenge, Daily puzzle, Rare Pull, Guess the Grade) sit in one Daily games section on home, under the decks and the import buttons, so the grader stays first. Each game is a slim ruled row, like More below it. The heading counts today's games played ("2 of 4 played"). Games still to play keep the filled Play button; played ones go quiet. Share is the share icon alone in the row.
- On a wide screen the section sits in the right column under the buttons.
- The prerelease card keeps its own spot above the section.
- Fixed: the Daily challenge row's time ("in 0:42") and its streak were left in English in every other language.
- No ads in the section. Nothing new leaves the device. Grade check: no grade moved.

# RdyDeck 3.4.20 (build 148): Guess the Grade (20 Nov 2026)

Changed files: js/gtg.js (new: the game, its home card and the #guess link), index.html (home card slot, styles, script, version, stamps), js/core.js (version, What's new, PT_BUILD now 148), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v148), tests/gtg-check.mjs (new), tests/i18n-check.mjs (Guess the Grade screens).

- A new daily game on home, under the Daily puzzle. Everyone gets the same real tournament list each day (from the Daily challenge's pool of best placed lists, never the same list as that day's Daily challenge) and has 4 guesses at the grade RdyDeck gives it. Each guess says higher or lower, and Hot (within 0.2), Warm (within 0.5) or Cold. The slider starts at 5, since real lists grade well above it.
- The answer is the grade the Grade tab shows for that list imported as a deck, read the same way and kept for the day once the game opens. If the card data cannot be read in full, the game says it needs a connection instead of using a grade that is not final.
- A streak counts days played in a row. Share sends arrows and colored marks with no grade in them, and the link opens the game. Results stay on the device. No ads in the game.
- Grade check: no grade moved.

# RdyDeck 3.4.19 (build 147): Rare Pull daily game (20 Nov 2026)

New daily game beside the puzzle: 7 card prompts a day, the same for everyone, picked from the card list and checked against real card data. Rarer correct answers score more, by how few top tournament lists run the card (meta-cards.json). 30 seconds a prompt, Pass button, score out of 700, streak, spoiler-free share. No ads in the game; nothing leaves the device.

Changed files: js/rare-pull.js (new), index.html (home card, script, wide layout row), js/core.js (version, What's new, PT_BUILD now 147), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, tests/i18n-check.mjs (game screens), sw.js (cache name prize-trainer-v147).

# RdyDeck 3.4.18 (build 146): Sparring game log fixes (20 Nov 2026)

Changed files: puzzle/engine.js (logName: a log line names a twin's spot), opponent/effects.js (effect log lines use it), opponent/play.js (the winner line is logged once), js/i18n.js (spot words in log lines translated, What's new), js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (What's new), js/core.js (version, What's new, PT_BUILD now 146), sw.js (cache v146), index.html (version, stamp), opponent/test/report.mjs and opponent/test/sparring.mjs (new checks).

- The game log said "You win" twice at the end of a game won by a Knock Out or the last Prize card. It now says it once; a game decided at the turn limit still gets its "You win on Prize cards" line and the Prize count.
- When one side has two Pokémon of the same name in play (two Mega Rayquaza ex, say), log lines now name which one by its spot, "(Active)" or "(Bench 2)", the same way the buttons do: damage, Energy attached or moved, damage counters, Knock Outs, evolving, healing, Special Conditions and the rest. Lines that say a Pokémon "is now Active" already say where it is, so they stay as they were.
- The spot words are translated in all 5 languages. Grade check: no grade moved.

# RdyDeck 3.4.17 (build 145): share card art for 30th Celebration (20 Nov 2026)

Changed files: js/v45-sample-share-daily.js (share card reads TCGdex art when only Limitless has the attacker's picture), js/core.js (version, What's new, PT_BUILD now 145), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v145).

- Share cards for a deck whose main attacker is a 30th Celebration card (Igglybuff, Mew ex, Greninja ex and the rest) had no card art, because only the Limitless image host had those pictures and it does not let a page draw them. The share card now reads TCGdex's record for that exact printing, checks the name matches (30th Classic Collection cards share the code and numbers 1 to 30), and draws its picture. It gives up after 3 seconds and falls back to the card with no art, as before.
- With TCGdex art the footer reads "Deck data from Limitless TCG", since the picture is no longer from Limitless.
- The Cards tab is unchanged. Grade check: no grade moved.

# RdyDeck 3.4.16 (build 144): clearer grade text for local results (20 Nov 2026)

Changed files: js/matchups.js (source words can ignore the picker), js/v69-grade-blend.js (grade line and Grade vs win rate), js/core.js (version, What's new, PT_BUILD now 144), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v144).

- With Against the meta set to Local in person (or Online), the grade sentence said the grade came from those results only. The grade always uses every source, so it now always says "online and local in-person". The picker still changes the meta numbers.
- Grade vs win rate no longer adds the grade's all-source win rate next to a one-source win rate.
- Grade check: no grade moved.

# RdyDeck 3.4.15 (build 143): grades count local store events (20 Nov 2026)

Changed files: matchups.json and .github/matchups-cache.json (41 local in-person store events added as their own source, online events as live), refresh-matchups.mjs (reads in-person store events, 16 to 63 players with decklists, each organizer checked once), .github/workflows/refresh-data.yml (up to 100 in-person requests a week, still 30 seconds apart), js/matchups.js (source words, picker label Local in person), js/v69-grade-blend.js, js/core.js (help text, version, What's new, PT_BUILD now 143), js/v80-extras.js (What's next: Regionals results), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, build-pages.mjs, faq.html, how-grading-works.html, meta-decks.html, the deck-*.html guides and their .github/pages sources, index.html (help text, version, stamps), sw.js (cache name prize-trainer-v143).

- Limitless also lists smaller in-person store events (League Challenges and the like) with decklists. They now count toward matchups and grades as a second source next to online tournaments, and the Against the meta picker can show either one. Regionals and other big in-person events are not in it yet.
- The grade, matchup and help text say "online and local in-person tournaments" in all five languages.
- Grade check: the 132 test lists do not move on the pinned data. Against the live data, 43 of 132 move, each by 0.1 (Dragapult Blaziken, Basic Box and Dhelmise up; Dragapult, Dragapult Dudunsparce and Sharpedo Toxtricity down).

# RdyDeck 3.4.14 (build 142): fairer grades for decks with no draw cards (19 Nov 2026)

Changed files: js/core.js (no draw cut, Energy check, version, What's new, PT_BUILD now 142), js/matchups.js (reads up to 150 archetypes), js/v29-rotation.js (Synergy note), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, how-grading-works.html and .github/pages/how-grading-works.html, sw.js (cache name prize-trainer-v142). 3.4.13 is held for the local store events update.

- A list with no card that draws kept 40% of its Synergy whatever else it ran, so it fell to about a 2 (a Mega Abomasnow list that placed 11th of 85 graded 2.2). Now the cut shrinks with how much it searches: a searching Supporter counts 1 and any other search card half, and 10 of those keep 75%. With that much search it is a warning, not a problem that stops the deck. The Abomasnow list grades 6.2.
- The app read only the first 60 archetypes in matchups.json, which has 63 (the 40 most played plus every deck played enough since the newest set). Mega Abomasnow, Mega Froslass Dudunsparce and Toxtricity (PFL) lists now get their own results.
- An attack that does damage for each Energy it discards from the top of the deck (Hammer-lanche) no longer gets Heavy on Energy.
- Grade check: the 132 test lists do not move on the pinned data. With this week's data, 9 move up 0.1 (the field average now counts the three added archetypes); 51 real Abomasnow lists go from a median of 2.2 to 6.1, none under 3.

# RdyDeck 3.4.12 (build 141): Sparring Energy and game log fixes (19 Nov 2026)

Changed files: puzzle/engine.js, opponent/effects.js, opponent/ai.js, opponent/play.js, opponent/play.html, opponent/test/count.mjs (new), js/core.js (version, What's new, PT_BUILD now 141), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v141).

- Ignition Energy provides 3 Colorless Energy on an Evolution Pokémon (1 otherwise), Prism Energy any type on a Basic, Neo Upper Energy 2 of any type on a Stage 2, and the board shows the total. Ignition's end of turn discard is now in the log.
- The log now shows Hacking and other hand discards, Lunar Cycle's discard (and it can't be used without Solrock and a Basic Fighting Energy), Lillie's and similar hand shuffles, Run Away Draw's shuffle back, Enriching Energy's draw, which Prize cards you took, what Recon Directive kept and put back, and who won.
- Cursed Blast finishes its own Knock Out before a new Active is chosen.
- A choice of yours in the opponent's turn shows under their moves with no "Take your turn" button.
- Look-alike Pokémon on the Bench show their Bench spot; setup shows each Pokémon once with how many copies are on the Bench.
- Deck searches show the card's own search words, and a pick that's short says how many more to choose.
- Each side's piles line counts cards in play (and the Lost Zone), so the counts add up to 60. A new test checks every card stays in one place in 400 games.
- PT_BUILD was still 133 since 3.4.6; it now matches the build number.

# RdyDeck 3.4.11 (build 140): Sparring search opens with the cards you can take (19 Nov 2026)

Changed files: opponent/play.js (search view), opponent/play.html (style), opponent/test/page.mjs, js/core.js (version, What's new), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v140).

- A search card now shows only the cards it can take, so there is no scrolling past the rest. "Click Here for Full Deck" opens the whole deck (dimmed where it can't take), and "Hide Full Deck" closes it.

# RdyDeck 3.4.10 (build 139): Sparring shows Energy on matching Pokémon (19 Nov 2026)

Changed files: opponent/play.js (Energy and Tool on buttons for matching Pokémon), opponent/play.html (style), opponent/test/page.mjs, js/core.js (version, What's new), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v139).

- When one side has two Pokémon of the same name, every choice that acts on one of them (attach, retreat, evolve, switch, move Energy and the rest) shows that Pokémon's attached Energy and Tool under its spot.

# RdyDeck 3.4.9 (build 138): Sparring discard piles, deck search and fixes (19 Nov 2026)

Changed files: opponent/play.js (discard piles, whole-deck search, Prize card outlines, hand count, steady card pictures, calmer opponent pace), opponent/play.html (styles, reduced motion), opponent/effects.js (Lucky Helmet and Handheld Fan, Special Energy), puzzle/engine.js (Special Energy text check, Lucky Helmet), opponent/own.js (readable Special Energy keeps its type), opponent/test/rules.mjs, page.mjs and i18n.mjs, js/core.js (version, What's new), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name prize-trainer-v138).

- Both discard piles open, newest first; tap a card to read it, Back returns to the pile.
- A search card (Ultra Ball, Poke Pad, Telepathic Psychic Energy...) shows your whole deck; cards it can take are bright, the rest dimmed.
- Prize cards left show as card outlines, the RdyDeck logo's card shape.
- The hand count sits right beside Your hand.
- No more flashing while the opponent plays: card pictures stay put between moves, and its moves come at a calmer pace. No animation with reduced motion on.
- Lucky Helmet was read as Handheld Fan and moved an Energy. Each now does only its own text, from the Active Spot.
- Special Energy now plays in full: Spiky, Enriching, Growing Grass, Voltaic Lightning, Magnetic Metal, Mist, Rocky Fighting, Legacy and Boomerang. A Special Energy with text Sparring can't do yet says so.

# RdyDeck 3.4.8 (build 137): Sparring shows real cards and both boards (19 Nov 2026)

Changed files: opponent/play.js (card pictures, both boards, card sheet, labels), opponent/play.html (layout for phone and desktop), opponent/effects.js (Brilliant Blender), puzzle/engine.js (a log line for any card Sparring can't do yet), opponent/build-decks.mjs and opponent/decks.js (set and number for card pictures), opponent/own.js, opponent/test/page.mjs and i18n.mjs (card sheets checked), js/core.js (version, What's new, Goldfish (3 Turns) and Sparring (5 Turns)), index.html (version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, faq.html and goldfish.html (Goldfish (3 Turns)), tests/goldfish-check.cjs, sw.js (cache name prize-trainer-v137).

- Every card shows its picture. Every Pokémon in play, yours and your opponent's, shows its attacks with Energy costs and damage, its Energy, and what it still needs to attack. The Active also shows Weakness, Resistance and Retreat.
- Tap any card for its full text.
- Your opponent's Bench shows in full; their hand stays a count.
- Brilliant Blender discards up to 5 cards from your deck. A card Sparring can't do yet says so on its button, in its card text and in the log.
- Names: Sparring (5 Turns) and Goldfish (3 Turns), in all 5 languages.
- Game log numbers no longer clip on a phone.

# RdyDeck 3.4.7 (build 136): Sparring with your saved decks, and fixes (19 Nov 2026)

Changed files: opponent/play.js (OWN_ON on, reload and resume, log, labels), opponent/own.js (new: saved decks in Sparring), opponent/game.js (turn limit, result on prizes), opponent/effects.js, opponent/ai.js (Contested and Aggressive attack when they can), opponent/play.html, opponent/decks.js, puzzle/engine.js (Sparring only steps and log lines, gated by state.real), js/core.js (version, What's new), index.html (help text, version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, about.html (Sparring line), sw.js (cache name prize-trainer-v136).

- Sparring plays your own saved decks, as your deck or the opponent's. The menu names any card that does not fully play.
- The opponent stops after its 5th turn. Whoever took more prizes wins; a tie is a draw.
- A reload goes back into the same game with both decks, the level and any half made picks.
- Fixes from the 3.4.6 test report: card effects, Abilities, retreat and evolve rules, wording.
- Contested and Aggressive attack whenever they can.
- The game log shows damage with its reasons, what was drawn or searched and where it went, the right turn labels, and the whole game.

# RdyDeck 3.4.6 (build 135): Sparring (19 Nov 2026)

Changed files: opponent/ (new: play.html, play.js, game.js, effects.js, ai.js, decks.js, build-decks.mjs, build-preview.mjs, test/), puzzle/engine.js (steps used only in Sparring games, gated by state.real), js/core.js (Sparring link in the Hand tab, version, What's new), index.html (help text, link style, version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (Sparring page text, help text, What's new item), about.html (Sparring line), sw.js (cache name prize-trainer-v135).

- Sparring: play five of your turns with a tournament deck against a computer opponent at Easy, Contested or Aggressive. You set up your own Active and Bench; the opponent's turn is summed up after each of its turns.
- Every card in the meta lists plays by its own text. Card, attack and Ability names stay in English; everything else is in all 6 languages.
- The Hand tab links to Sparring next to Goldfish. The page is opponent/play.html (noindex for now). A full game to the end is kept for tests and opens only with ?full.

# RdyDeck 3.4.5 (build 134): Goldfish back to 3 turns (19 Nov 2026)

Changed files: js/core.js (GF_TURNS 3, mode button, version, What's new), index.html (help text, version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (3 turns wording, What's new item), goldfish.html, faq.html, about.html (3 turns wording), tests/goldfish-check.cjs (3 turns), sw.js (cache name prize-trainer-v134).

- Goldfish plays 3 turns again. 3.4.0 set it to 5 by mistake; 5 was meant for a computer opponent, which the app does not have.
- Damage counters, attacks, Abilities, healing and tap to play from 3.4.0 stay as they are.
- The Goldfish button, the help text, the goldfish guide page, the FAQ and the About page say 3 turns, in all 6 languages where translated.

# RdyDeck 3.4.4 (build 133): Watch out for box on the Grade tab (19 Nov 2026)

Changed files: js/v83-watch-out.js (new), watch-out-data.mjs (new), tests/watch-out-check.mjs (new), .github/workflows/refresh-data.yml (Watch out for step), index.html (script, styles, version, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, js/core.js (version, What's new), sw.js (cache name prize-trainer-v133).

- New box on the Grade tab, after Against the meta: up to 3 things the current meta can use against the deck's plan, worst first. It changes no grade, score or weight.
- Lines: the main attacker's Weakness (share of the meta attacking with that type), hand disruption for attackers that count cards in hand, Item lock for Rare Candy decks, Team Rocket's Watchtower for Colorless Pokemon with Abilities, Tool lock, Psyduck's Damp for Abilities that Knock Out their own Pokemon, and Bench damage for decks with many low HP Pokemon.
- Each line names the cards that do it with the share of top lists playing them, and the decks that do it most with the deck's record against them from matchups.json (gray under 20 matches). A bad record moves a line up.
- Weakness counts damage only, so decks that place damage counters never count toward it.
- The facts (which types each meta deck attacks with, who plays each card) come from meta-cards.json and pokemon-tcg-data card text. The Monday data refresh rebuilds them and the file's stamp.
- All text in es, pt, fr, de and it. Grade check: no grade moved.
- What's new: Added: watch out for box.

# RdyDeck 3.4.3 (build 132): Send feedback sends the message itself (19 Nov 2026)

Changed files: js/feedback-send.js (new), worker/rdydeck-worker.js (POST /api/feedback), worker/README.md, js/i18n.js, js/i18n-de.js, js/i18n-fr.js, js/i18n-it.js, privacy.html, terms.html, tests/feedback-check.mjs (new), js/core.js (version, What's new, PT_BUILD back in step with sw.js), index.html (script, version, stamps), sw.js (cache name prize-trainer-v132).

- Send feedback only opened a mail link. With no email app set up nothing opened, and the sheet closed with the message lost.
- Now it posts to /api/feedback on rdydeck.com. The Worker emails it to us through Cloudflare Email Routing (send_email binding FEEDBACK, var FEEDBACK_TO), from feedback@rdydeck.com. Only rdydeck.com may post; 10 a minute per IP, 200 a day in all; a hidden honeypot field.
- The player sees Sending, then Thanks, it's sent, or a plain reason it did not send, with the message kept, Try again, Send by email and Copy message. Off rdydeck.com it goes straight to email or copy.
- No new personal data: no name, no email address. Privacy policy and terms describe the form.
- What's new: Send feedback fixed.

# RdyDeck 3.4.2 (build 131): card lookups stop asking pokemontcg.io while it is down (19 Nov 2026)

Changed files: js/tcg-enrich.js, js/v31-tcgdex.js, js/core.js (version, What's new), index.html (version, stamps), sw.js (cache name prize-trainer-v131, API hosts skipped).

- pokemontcg.io's API answers 502/500 on every request (it is now part of Scrydex). The 500 page carries no CORS header, so the browser showed each failure as a CORS error, twice with the service worker. Players lost nothing (TCGdex is read first and every pokemontcg.io read has a TCGdex fallback), but every deck read waited about 3.6 seconds on failed retries and filled the console.
- After one request pokemontcg.io cannot answer, it is skipped for 30 minutes (localStorage ptcgDownUntil), in the deck read, the Stage 2 base read and the rotation reprint check.
- A list's "Fire Energy MEE 10" now matches TCGdex's "Basic Fire Energy" (TCGEnrich.sameCard), so basic Energy reads its own printing from TCGdex and never goes to pokemontcg.io. Before, it was read from another printing and then asked of pokemontcg.io on every read.
- The service worker no longer passes api.pokemontcg.io and api.tcgdex.net requests through (they were never saved).
- What's new: Card data bug fixed.

# RdyDeck 3.4.1 (build 130): goldfish guide page, real app screenshots for search (18 Nov 2026)

Changed files: .github/pages/goldfish.html (new), goldfish.html (new, built), build-pages.mjs (reads GF_TURNS from js/core.js into {{GF_TURNS}} and {{GF_TURNS_WORD}} on hand pages; Goldfish in the tools nav; a goldfish line on deck guides), every built page (tools nav), sitemap.xml, llms.txt, index.html (noscript link, About links, featureList, stamps), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js ("Goldfish guide"), deck-grader.html, opening-odds.html, prize-trainer.html, rotation.html, 404.html, .github/pages/about.html, .github/pages/faq.html.

- New page goldfish.html: what goldfishing is, how to goldfish with real cards (rulebook pp. 8, 12, 13), how to goldfish in RdyDeck (Hand tab, then Goldfish), what it does not cover, other practice tools, and 7 questions. FAQPage and HowTo structured data.
- The turn count on the Goldfish pages comes from GF_TURNS in js/core.js, so when Goldfish plays more turns, rebuilding the pages updates them.
- Prize trainer page: names the Prizes button and the Prize game on the Drills tab, as the app has them since 3.3.8, and says Progress shows the cards you miss most.
- Share image and app screenshots: the home page's og:image and twitter:image are now og-app.png, the RdyDeck logo next to the real Grade screen (from the Play feature graphic), with alt text. The WebApplication structured data names it as its image and lists two real screens (screens/grade.jpg, screens/odds.jpg, the Mega Rayquaza starter deck, no user data) as screenshots. og-image.png stays for the other pages.
- Copy matches Goldfish 3.4.0: 5 turns, attacks with their effects on your side, damage counters, Knock Outs and healing, solo with no Prizes taken.
- What's new: Added: goldfish guide (with es, pt, fr, de, it). js/core.js (version), sw.js (cache name prize-trainer-v130).

# RdyDeck 3.4.0 (build 129): Goldfish damage and attacks, tap a card to play it, 5 turns

Changed files: js/core.js (Goldfish damage, healing, attacks, damage moving Abilities, hand card sheets in Goldfish, the Turn 1 line and Puzzle, 5 turns, ENRICH_VER 22, version, What's new), puzzle/engine.js and puzzle/text.js (the shared step reader's new heal and self damage steps), index.html (styles, version), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name), tests/goldfish-check.cjs (new).

- Goldfish keeps damage counters on your Pokémon, shown on the board with HP left. A Pokémon is Knocked Out when its damage reaches its HP, and the log says how many Prize cards your opponent would take. Losing your last Pokémon notes that the game would be lost.
- Risky Ruins (and any Stadium with that text) puts its damage counters on a Basic you Bench during your turn.
- Attacks: your Active Pokémon can attack from turn 1 (not going first), when its Energy pays the cost. The attack's own effects on your side happen (Banette's Puppet Pull searches, Heat Dive hurts itself, discard Energy, the next turn lock), then your turn ends. Damage to the opponent is logged only: there is no opponent.
- Abilities that move or place damage counters work: Munkidori's Adrena-Brain moves counters off your Pokémon, and Abilities that place counters as a cost respect "can't be Knocked Out this way".
- Healing works from Pokémon, Items and Supporters (Pokémon Center Lady, Tasty Rice Ball with its discard pile bonus, Wally's Energy return). Heal text the app cannot read yet is left to the damage buttons.
- Add and remove damage counter buttons on any Pokémon in play, for cards the app cannot follow yet.
- Tap a card in your hand to open it with what it can do now, in Goldfish, the Turn 1 line and Puzzle.
- Goldfish runs 5 turns instead of 3. Still solo: no opponent and no Prizes taken.
- Card text comes from the card data only. Decks re-read once (ENRICH_VER 22) to store each attack's text and printed damage.
- Grade check: no grade moved. Goldfish check: Banette, Munkidori, Risky Ruins, healing, a Knock Out, the hand card sheet and 5 turns.

# RdyDeck 3.3.9 (build 128): puzzle deck search fixed, share your puzzle score (18 Nov 2026)

Changed files: js/puzzle-extras.js (new), puzzle/tools/fill-decks.mjs (new), puzzle/daily.json (each puzzle's deck now knows its face-down cards), puzzle/engine.js, puzzle/solver.js, puzzle/tools/make-daily.mjs, puzzle/test/screen.cjs, js/core.js (puzzle screen, version, What's new), index.html (pick list styles, script tag, version), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name).

- Puzzle deck search fixed. Puzzle decks kept most cards face down, so Cyrano, Ultra Ball, Hilda, Dawn and every other deck search saw only the few cards the board showed. Each puzzle now stores what its face-down cards really are (its real tournament list minus the cards in play, hand and Prizes), and searches find them. Cards still show face down until you search.
- A win that uses a searched card counts. The best line is still worked out from cards that are sure to be in the deck, so best scores did not change.
- Searches with many answers (Cyrano can have over 100) show a pick list: tap cards to add them, then take them.
- Crispin: you choose which Energy goes to your hand and which gets attached.
- Share your puzzle score: a picture of your line next to the best possible line, wide or square, with the text and a link to the same board. Saved results now keep the day's best line.
- Checks: all 245 puzzles still win through the screen, puzzle engine checks pass.


# RdyDeck 3.3.8 (build 127): Prize game moved to Drills, grade explainer moved to Questions, desktop layout, deck tabs reordered (18 Nov 2026)

Changed files: index.html (layout styles, Questions answer, version, file stamps), js/core.js (Drills, version, What's new), js/v29-rotation.js (Grade tab link and sheet, tab order), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, tests/extras-check.mjs, sw.js (cache name).

- Prize game moved to Drills: the bar fixed to the bottom of every deck tab is gone. The Prize game is the first section of Drills, with Game modes, Progress (once a game is played) and Play. Home's Prizes button still starts one. Saved games and history are unchanged.
- Grade explainer moved to Questions: the How the grade works fold on the Grade tab is now one link that opens the Questions answer in a sheet, with this deck's note when it has no results and the accuracy line. The grade scale and the card text sentence were added to the Questions answer first, so nothing was lost.
- Desktop layout improved: at 1100px and wider, About sits on the left, Questions on the right, and the links spread across the full width in three groups. Phones and tablets held upright are unchanged.
- Deck tabs reordered: Grade, Cards, Odds, Hand, Drills, Notes, so the list comes before the numbers. A deck still opens on Grade, and links and the last open tab go by name, so they still work.

Grade check: no grade moved.
# RdyDeck 3.3.7 (build 126): Rare Candy bug fixed (18 Nov 2026)

Changed files: js/core.js (Rare Candy line lookup, version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (version), sw.js (cache name), puzzle/tools/make-daily.mjs, tests/rare-candy-check.cjs (new).

- Goldfish and the Turn 1 line: Rare Candy now finds the Basic under a Stage 2 whose Stage 1 is not in the list (Blaziken ex onto Torchic with no Combusken). It uses the Basic read with the card, else the card data's Stage 1 (Combusken evolves from Torchic). Before, it only found it through a Stage 1 in the list or a shared start of the name.
- Every Stage 2 in the Standard card data (175) resolves to its Basic this way.
- Puzzle maker: a Stage 2 with no Stage 1 in its list takes its Basic from any printing of that Stage 1. No shipped puzzle changes.
- Grade check: no grade moved. Rare Candy check: Blaziken ex onto Torchic, Dragapult ex onto Dreepy and Alakazam onto Abra.

# RdyDeck 3.3.6 (build 125): De-bling button (18 Nov 2026)

Changed files: js/debling.js (new), prints.json (new), build-cards.mjs (writes prints.json), .github/workflows/refresh-data.yml (refreshes prints.json weekly), index.html (styles, script tag, version), js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name, prints.json), tests/debling-check.mjs (new).

- De-bling button on a deck's Cards tab, beside Mark cards you own, shown when prices are on. It swaps each card to its cheapest Standard legal printing that plays the same, then lists every swap with what it saves, the estimated total, and Undo.
- Same card means same name and same game text: for Pokemon the HP, type, Abilities, attacks, Weakness, Resistance, Retreat and evolution all match; Trainers and Energy match by name. Older printings that are still legal count. Built from the card data each week into prints.json.
- A card stays as it is when it has no other printing, when it or every cheaper printing has no US price, or when it is already the cheapest. The sheet says how many cards had no price to compare.
- Two lines that end up the same printing become one line with the counts added. A de-bling adds no grade history entry.
- Grade check: no grade moved. De-bling check: 132 top lists de-blinged, no grade moved, every swap to a legal printing of the same card at a lower price, card counts kept, Undo puts the list back exactly.

# RdyDeck 3.3.5 (build 124): large text and landscape layout fixed (18 Nov 2026)

Changed files: index.html (layout styles, version), js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache name).

- Deck tiles at large phone text: Prizes and More move to a row under the deck name, and names wrap between words, not mid word.
- Deck screen title, tabs, Prize game button and grade number stop growing past a cap, so big text no longer crowds them out. At normal text size nothing changes.
- Page side margins stay near their usual size at large text, so the text keeps the width.
- Phone landscape deck screen: the header scrolls away, the tabs stay at the top, and the bottom bar is just the Prize game button, so the content gets the screen.
- Empty prize slots keep their label on one line.

Grade check: no grade moved (no grading code changed).

# RdyDeck 3.3.4 (build 123): 5 deck guides, creator kit guide, shorter titles (18 Nov 2026)

Changed files: deck-guides.json, 5 new deck-*.html, creator-kit.html (from .github/pages/creator-kit.html), build-pages.mjs (rules page title), prize-trainer.html, rulings.html, meta-decks.html and the deck and card pages that now link the new guides, sitemap.xml, llms.txt, js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (version), sw.js (cache name).

- Deck guides for the five most played decks since Delta Reign that had none: Talonflame Dusknoir, Lopunny Dudunsparce, Mega Lucario, Rocket's Honchkrow and Greninja. Each card claim is read from card text; lists, records and grades come from the tournament data and the grade baseline.
- creator-kit.html: how to put the live grade card in OBS (browser source, 560 by 190) and embed it on a site, with the link shapes.
- Titles under 60 characters for the Prize Trainer and Rules pages.
- The GitHub copy already serves noindex on every page (since 3.2); no change there.
- Grade check: no grade moved.

# RdyDeck 3.3.3 (build 122): fixes from Muse's 3.3.2 re-test, numbers, photo deck import and TCG Live copy (18 Nov 2026)

Changed files: js/core.js, js/upgrades.js, js/grade-history.js, js/v29-rotation.js, js/v31-tcgdex.js, js/v40-audit-fixes.js, js/v69-grade-blend.js, js/v71-audit-fixes.js, js/v80-extras.js, js/card-details.js, js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, tests/extras-check.mjs, tests/i18n-check.mjs, index.html (file stamps) and CHANGES.md.

Fixes from Muse's 3.3.2 re-test:
- A deck you practiced lost Upgrades, its grade history and its results blend (Toxtricity showed no Upgrades and no 8.4 to 9.0 entry; Dragapult showed 8.8 from its tile and 9.0 from its share link). The practice log is kept on the deck under the same field as the Daily challenge mark, so those parts took it for the Daily challenge. Only the Daily challenge deck counts as one now (isDailyChallenge), in Upgrades, grade history, the results blend, the legality cap, the rotation wait and the new set count.
- Card data read from another printing (Gastly and Haunter "?" on the saved s6b deck): the re-read is tried again, up to 3 times a visit, when pokemontcg.io did not answer. Not reproduced here; fixed by the likely cause.
- The grade waits while any card data read is running, so "Reading card data" and the grade no longer show together.
- The card popup price uses the player's number form (0,25 US$).
- Upgrades and the Top fix line read in every language: the intro, each swap's Synergy or Power move, "% of top lists run", "Right now", "Best 3 swaps together" and the swap list.
- Gengar comes back: the finding says how often its second life comes together (it has to reach play or the discard pile first, and is prized about 1 game in 10), and Power counts that share of a second copy. Why Power is has a line for it under Damage. Mason's Nov 17 call: revival credit follows the odds.
- tests/extras-check.mjs checks a practiced deck against the Daily challenge, a thin Kingdra ex left out of the damage counted, Kingdra ex as the main attacker still counting Hydro Pump, and the Gengar credit. tests/i18n-check.mjs checks the Upgrades, Top fix and Gengar lines in all five languages.
- Grade check: no grade moved on the 132 real lists.

Numbers:

- Numbers: a count the English writes with no comma (3023 wins, 2045 games, 1022 players) is grouped in the player's language too: 3 023 in French, 3.023 in German and Portuguese. Spanish and Italian group from five digits, as their own rule (Intl) does, so 2045 stays and 12.045 is grouped; 5,885 in English now reads 5885 there too.
- What a number is decides, not its size: a year (after a month or a date, a regulation mark like E 2024, or "in 2026" with nothing counted after it), a date like 11/12/2026, a build or a puzzle number stays as it is.
- tests/i18n-check.mjs fails on a count of 1000 or more left without grouping in a language that groups it, and checks that 2045 games is grouped while April 2027, Nov 16, 2026, 11/12/2026 and E 2024 stay.

# 3.3.3, also: photo deck import (merged from branch photo-import)

Changed files: js/photo-scan.js (new: finds the cards in a picture, names each from its art and reads its count), js/photo-import.js (new: the "From a photo" button and the review sheet), art-index.json and art-index.bin (new: a 120 byte fingerprint of the art of every print of every card name that is Standard legal now, older art included, 4,282 prints, about 610 KB, built by build-art-index.mjs), index.html (button, review sheet, styles, file stamps), sw.js (the index is fetched newest first and kept for offline use), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, .github/workflows/art-index.yml, tests/photo-import-check.mjs, tests/photo-import-ui.mjs, tests/photo-import/make-shots.mjs and CHANGES.md.

- Import a deck has a "From a photo" button. Pick a screenshot or photo of a deck screen (a Pokemon TCG Live deck shared as a picture, for example) and RdyDeck reads each card and its count.
- Everything happens on the device. The picture is read in the page and never uploaded or saved; no new data is collected, so the privacy policy and the Play Data safety form do not change. The reader and the card index download only the first time someone picks a picture.
- A review sheet shows every card with a crop from the player's own picture, its count, and a "Check the card" or "Check the count" flag where the read is unsure. A card can be changed to a close match or any Standard card by search, or removed; counts have plus and minus buttons; the total shows out of 60. A deck that needs two screenshots can add a second picture, and a card in both counts once.
- "Use this list" fills the import box with the list and section headers, so nothing is graded until the player taps Import and save.
- Not shown in the downloaded one-file copy of the app (it cannot read the card index there).
- Tested on six real Pokemon TCG Live screenshots (phone and PC layouts, one with a Reddit caption bar, one cropped to the cards): every card was found, every count read right, and no wrong read was shown as sure. The grid is now found from cards that stand alone, so a header, tab bar or caption bar is not read as cards; the small count badge digits are read; older and gold prints match; and a print read twice in one picture is flagged instead of merged.

# RdyDeck 3.3.2 (build 121): fixes from Muse's 3.3.1 re-test, plus the Kingdra ex setup fix (branch fix-3.3.2, not live)

Changed files: js/core.js (Gengar recovery, reading note, setup attacks, version, What's new), js/upgrades.js, js/grade-history.js, js/v29-rotation.js (label scale, Synergy or Power sentence), js/v69-grade-blend.js, js/v31-tcgdex.js, js/i18n.js (number form), js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, js/creator-kit.js, tests/i18n-check.mjs, index.html (Back button on the deck screen, file stamps, softwareVersion), sw.js (cache prize-trainer-v121) and CHANGES.md.

- Gengar: a main attacker that an Ability puts back from the discard pile (Gengar's own Netherworld Gate, or another Pokemon's) is credited: "Gengar comes back" replaces "Only 1 Gengar", and that Ability counts toward the Trainer check's recovery.
- Kingdra ex (merged from kingdra-setup): a Pokemon played to set up with a cheap attack (King's Order) no longer sets the damage ceiling, and How it plays gets a Setup line.
- Upgrades: a results or rotation read that started while the grade drew no longer leaves the section out. A swap result that lands after the Trainer data loads is kept.
- Grade history: a final grade on screen that the log missed is kept, so How did it do? shows the grade on screen.
- Home: the deck screen's Back button redraws home, so a tile shows the same grade as the Grade tab.
- Grade vs win rate: "Results beat its cards" and "Cards beat its results" compare the two grades as shown, so equal grades read "Cards and results agree".
- Label scale: with no tournament results, the scale says Strong is 7 and up, and why.
- The "Reading card data" note ends with the read, whatever screen is open.
- Card data: a card TCGdex read only from another printing is asked of pokemontcg.io too, and its own printing replaces it (saved Gastly and Haunter showed "?" marks).
- Translations: "Right now Synergy is what holds it back" is one sentence in every language (es and pt articles, German word order); fr "a remporté ... des 515 matchs"; it "Energia ... di base".
- Numbers: every language shows numbers in its own form, from Intl (51,8 % and 5 885 in French, 5.885 in German, $78.46 as 78,46 $US). Versions (v3.3.2, License 1.1), dates and card numbers stay as they are. The Creator kit card and its description line use the same form. tests/i18n-check.mjs fails on an English-form number left on any screen.
- Water Blender (Mason's Nov 17 list): 7.8 to 6.8 from its cards (Power 8.1 to 7.1, Synergy 6.8 the same).
- Grade check: no grade moved on the 132 real lists.

# RdyDeck 3.3.1 (build 120): fixes from Muse's 3.3 re-test (branch fix-3.3.1, not live)

Changed files: js/core.js (damage ceiling, Hand tab, version, What's new), js/card-details.js, js/v29-rotation.js, js/v31-tcgdex.js, js/grade-history.js, js/upgrades.js, js/easier-first-visit.js, js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (light theme colors, file stamps, softwareVersion), sw.js (cache prize-trainer-v120), tests/grade-baseline.json and CHANGES.md.

- H2: a Pokemon in the list for its Ability (Mega Kangaskhan ex in Crustle, for example) no longer adds its damage to Power, even at half weight. The damage finding says it can also hit, but the grade leaves that hit out.
- Gengar LOR: the card viewer and mark read the Lost Origin card, with Netherworld Gate, and a saved text from another printing is read again.
- Light theme: the old early color block (#f4f2ec background) is gone, and every type and status color reaches at least 4.6:1 on every light surface.
- Upgrades: every empty state (checking, offline, rules, no swaps, error) is a plain line that cannot be folded away, translated in all six languages.
- Grade history: a reprint check that never finished held the log, so a grade move with no other change was not saved. The log now waits only as long as the grade does, and the reprint check gives up after 30 seconds.
- Hand tab: a hand with no Energy card says so once, and names the cards that can find one.
- Top fixes waits for Upgrades and shows once, instead of reordering as swaps arrive. An Upgrades error no longer leaves it checking.
- Translations: the Main attacker paragraph in es, pt, de, fr and it; fr "a gagné" and it "ha vinto"; the article in "En ce moment, la Synergie" and "Adesso la Sinergia".
- What's new: dates are the release day in US Eastern time, so 3.3 shows Nov 17.
- Home PLAY button: already 48px on touch screens (the 3.3 touch rule covers .btn-sm and nothing caps its height). No change.
- Grade check: 6 of 132 lists moved, 2 by more than 0.1: Crustle 078 8.5 to 8.1 and Crustle 100 8.4 to 8.1 (Mega Kangaskhan ex's hit left out). Dhelmise 091 8.1 to 8.0; Talonflame Dusknoir 062, 102 and 125 change Power only. Baseline updated on this branch.

# RdyDeck 3.2.8 (build 118): deck checker wording, 6 new deck guides, first deck guide, FAQ and llms.txt for 3.2.7 (17 Nov 2026)

Changed files: deck-guides.json (6 new guides, stale claims fixed), build-pages.mjs (first-deck.html, Deck checker wording, Your first deck in the tools links), rulings.json (deck-size, rulebook p. 22), .github/pages/faq.html, about.html and how-grading-works.html, deck-grader.html, index.html (title, description, JSON-LD and sameAs, noscript, heading, about text, softwareVersion, file stamps), prize-trainer.html, rotation.html, opening-odds.html, 404.html, terms.html and delete-data.html (Instagram link), privacy.html (Instagram link, age question in the Play app), llms.txt, js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache prize-trainer-v118), sitemap.xml, every built page (rebuilt) and CHANGES.md.

- Search wording: searches for "Pokemon TCG deck grader" mostly show card condition grading. Titles, descriptions and headings outside the app now say deck checker, rate my deck and deck rating, and the FAQ says RdyDeck does not grade card condition. URLs are unchanged, and the app keeps the grade.
- Six new deck guides: Crustle, Festival Lead, Mega Excadrill, Dragapult Dusknoir, Dragapult Blaziken and Sharpedo Toxtricity, each written from the cards' own text. Stale claims fixed: Mega Rayquaza is one of the most played decks (no longer the most), and Dragapult and Dragapult Dudunsparce have one of the best records, not the best.
- New page: How to build your first Pokemon TCG deck (first-deck.html), with the deck rules cited from the rulebook (pp. 22 and 23), the rulebook's starting counts next to what top 16 lists run, and the Trainers most top lists play. The rules page gains the deck size rule.
- FAQ: card condition, languages, moving decks to another device with a share link, and the highest test grade (9.0, was 9.1). llms.txt describes 3.2.7 (six languages, offline starter decks) and lists every deck guide and the first deck guide.
- Social links: RdyDeck's Instagram, @rdydeck, is in every page footer, on the About page and in the site's structured data (sameAs). The About page credits Mason, M3ttle on YouTube (@m3ttle_yt), as the maker; the LLC stays the owner. Instagram and YouTube are 13 and up, so both links stay hidden for anyone who answered the age question under 13. In the Google Play app, someone with no age answer who taps either link first gets a neutral age question (birth month and year, no default, no mention of an age limit, in all six languages). 13 or older opens the link; under 13 does not, and the links stay hidden from then on. Only the age group is kept, on the device. The privacy policy says so.
- No grade moves: grade check passed (132 of 132 lists).

# Muse section 1 grade fixes (branch muse-s1-fixes, not numbered yet: give it the next number at release, after 3.2.8 if that goes first)

Changed files: js/core.js, js/tcg-enrich.js, js/v69-grade-blend.js, js/v45-sample-share-daily.js, js/v29-rotation.js, js/creator-kit.js, js/upgrades.js, js/grade-flag.js, js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, js/matchups.js, js/report-errors.js, js/v28-ask-odds.js, tests/i18n-check.mjs, tests/grade-builds.json, index.html (file stamps), tests/grade-baseline.json and CHANGES.md. Version, sw.js cache and What's new are left for the release.

- Cinderace and other Pokemon with a setup Ability (put it face down in the Active Spot when setting up) count as reachable without their Basic. Credit scales with the odds it is in the opening hand (G_SETUP_FULL in core.js gives full credit instead). A thin line gets a "rarely reaches the board" warning with the odds.
- Support Pokemon (Basic Pokemon with a draw, search or switch Ability, and others kept for an Ability) are not picked as the main attacker and no longer set the damage ceiling or the one-prize note. Their damage is mentioned at half weight (G_SUP_SHARE), and the 3-prize finding says to use them and move them out.
- The main card is read from the list's plan (the thickest attacking line), so Latias ex, Kangaskhan and the like are never main in control or toolbox lists.
- When a list is built around a Pokemon with no tournament results of its own, the results come from the closest archetype that has them and the grade sentence says they are borrowed. A list that matches no archetype says the grade reads the cards alone and is never called Tournament-ready (grade screen, home card, share text and creator kit).
- The one-prize sentence names the main attacker first.
- Grade check: 7 of 132 lists moved: Crustle 078 8.6 to 8.3 and 100 8.5 to 8.2 (Kangaskhan no longer sets the ceiling), Starmie Dusknoir 120 8.1 to 7.9, Talonflame Dusknoir 062 8.2 to 8.1; Talonflame Dusknoir 102 and 125 and Dhelmise 091 change Power only, grade the same. Baseline updated on this branch.
- Muse section 2 M2, control path: mill, wall and lock pieces are read from attacks, Abilities and Trainers (Item lock, Abilities off, can't attack or retreat, mill, Energy and hand disruption, damage walls, heals that back a wall). A deck whose control closes games better than its damage is graded on that: the damage finding becomes "Low damage, by design" and "Wins by ..." names the biggest piece. A deck that attacks and also locks, mills or walls gets part of that credit (G_CTL_MIX 0.5) and an "Also ..." finding. How it plays gets a "Game plan" or "Also" section listing the pieces. Hand Trimmer reads as hand disruption. All of it is translated in every language.
- Control path grade moves: Crustle 078 8.3 to 8.5 and 100 8.2 to 8.4; Froslass Munkidori 011 8.5 to 8.6, Dragapult 094 8.8 to 8.9, Dragapult Dudunsparce 115 9.0 to 9.1, Mega Rayquaza 025, 051 and 126 up 0.1 (Budew, Iron Thorns ex or Legendary Pyroduct); Mega Rayquaza 001, 070, 076, 093, 129, 130 and Alakazam Dusknoir 072 change Power only. Baseline updated on this branch. Test control decks: Hammer Control 6.5 to 7.2, Crustle Control 6.7 to 7.1, Snorlax Control 5.0 to 5.3, Muse's Hydreigon mill 7.5 to 7.8, Ogerpon and Shuckle stall 7.8 to 8.1, Budew lock 7.1 to 7.4.
- Muse section 4 M1: the "Two hits" sentence counts the hit the grade counts (with the cards the list can attach), not the best case, on 9 of Muse's decks. A Pokemon that attacks twice a turn (Festival Lead) keeps its count.
- Muse section 4 L1: the closing sentence of the damage finding names only the Pokemon the finding is about, or none, so a Greninja list is never summed up by its Frogadier (20 of 132 lists change wording, no grade moves).
- Muse section 4 S2: a card read from another printing no longer counts as playable by itself, so a Stage 2 with no way onto the board stops adding to Power. A test list with a dead Stage 2 went from Power 8.58 and grade 5.6 to 6.61 and 3.8. None of the 132 lists moved.
- Muse section 4 M10: when the grade borrows results from a different archetype than the one built around the main attacker, the grade sentence says so, and Against the meta opens on the archetype the grade uses.
- Muse section 4 L3: the main attacker note says why it is main (the list plays the most of its line, or the deck is named for it).
- The damage finding's detail text (hits for, HP threats take N hits, prize race lines, toolbox, spread and blend lines) is now translated in every language. It was English in every language before.
- Muse section 6 M1: the Grade tab sentences are translated by pattern (finds, Gets back, setup, role and Trainer job lines, thin lines, readiness), and i18n-check imports a second, messier list (Mega Excadrill at one copy) and checks its Grade and Cards tabs. 0 English strings left over 69 screens in es, pt, de, fr and it.
- Muse section 6 M2: Abilities that were left in English (Flip the Script and the others the check found) are read and translated.
- Muse section 6 M9: aria-labels and the "or" joiner in the Odds rows are translated; the Rotation line reads "N mark cards leave Standard".
- Muse section 6 clear items (M3 to M8, M10, L1 to L11): the remaining English bits it named are translated or reworded.
- Puzzle buttons (Bench, Evolve, Rare Candy, Attach, Energy to a Pokemon, Retreat, Switch in, Bring up, Take nothing, the Active and Bench labels) and the deck builder's card facts line (stage, HP, Trainer kind, ACE SPEC) are translated in every language. Card, attack and Ability names stay English.
- The starter deck lines and the data date line are translated when the app uses the copy built into this version (offline), not only the weekly copy.
- Muse section 5 M3: "Most lists run 2 to 4" style claims come from the archetype's own top lists ("Most top Toxtricity lists run 1"), and say nothing when that archetype runs as many copies as the list or does not run the card. Toxtricity's "Only 1 Mega Absol ex" warning is gone because its top lists run 1. tests/grade-builds.json carries the per-archetype copy counts.
- Muse section 5 M1: Upgrades never disappears without a word. It says why when it can't suggest swaps (deck rules, legality, card data not loaded) and shows a retry line if working them out fails; the failure goes to the error report (rdReportError). Toxtricity shows one swap (Night Stretcher to Buddy-Buddy Poffin) in tests; the live 9.0 vs test 8.4 gap points at live data, so the fix is the safe line plus the report.
- Muse section 5 M4: the Hand tab's readiness line counts Energy. A hand with every Pokemon but no Energy for the attack says so instead of "Every piece is in your hand."
- No grade moves from sections 5 and 6: grade check passed (132 of 132 lists).

# RdyDeck 3.2.7 (build 117): dollar prices, offline starter decks, swipe, folds, phone text size, landscape, in-app dialogs, Muse audit of 3.2.6, grades wait for card data, Expanded revivers (17 Nov 2026)

Changed files: js/owned-prices.js (dollars only), js/offline-starters.js (new), js/card-swipe.js (new), js/app-dialog.js (new), js/fold-sections.js (new), js/easier-first-visit.js (time to name a pasted deck), js/core.js, js/tcg-enrich.js, js/v40-audit-fixes.js, js/v71-audit-fixes.js, js/v29-rotation.js, js/v35-rotation-marks.js, js/grade-history.js, js/keyboard.js, js/v26-practice.js and js/v47-prerelease.js (in-app dialogs, version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (text-scale meta tag, no fixed root size, landscape, large text, dialog and fold styles, softwareVersion, file stamps), sw.js (cache prize-trainer-v117), tests/owned-check.mjs, tests/i18n-check.mjs and CHANGES.md.

- Prices are in US dollars only (TCGplayer market price). The Cardmarket euro fallback is gone, so a card with no dollar price shows "no price" and is left out of the list total. A card whose price was not read yet (for example a deck opened offline) is no longer counted as having no price; its price is read once the device is back online.
- Starter decks work offline: the card data each one needs is saved on the device (IndexedDB rd_starter_data) when it is read online, and the app reads the rest in the background while online. Offline, a starter deck loads from that copy with the same grade, and one with no copy yet says it loads once back online instead of coming in half read. A list pasted offline stays in the box with a message, instead of importing with no card data.
- Swipe left or right on an open card from the Cards tab for the next or previous card, with Previous and Next buttons and the arrow keys. Vertical scrolling still scrolls.
- Sections on the Odds, Drills and Notes tabs and in the deck builder fold by tapping the heading, and stay the way they were left on that device. The Grade tab's folds (Upgrades, Grade history and the rest) now stay the way they were left too. Folded by default: Opening Basics, Prize risk, Opponent prize read, Edit log, Compare lists, Suggestions, and Start from once the builder list has cards.
- Text follows the phone's text size (text-scale meta tag, no fixed 16px root). At large sizes the deck tabs scroll sideways, the grade header, Odds tiles, deck titles, toasts, prize slots and the language list wrap instead of overlapping. Checked at 100, 130 and 200 percent on a 390px phone.
- Landscape on phones: the prize game fits the screen with Prize 1 to 3 always visible and no page scroll. Orientation is not locked.
- Questions such as Quit this game?, Delete all decks and history? and Reveal the prizes? use the app's own dialog, in the player's language, instead of the browser's confirm box. Escape, Back and a tap outside answer no, and a delete starts on Cancel.
- A pasted list waits 2.5 seconds (was 0.7) before it grades itself, and tapping the name box holds it so the deck can be named first. The import lines and the "Added" toast are now translated in every language.
- How it plays explains always-on Abilities that add HP or cut damage taken (Ludicolo, Aurorus), and the Abilities part of How it plays is now translated in every language.
- Muse audit of 3.2.6, discard pile revival: credit for reviving Pokemon from the discard pile now scales with how often the line comes together, counts only a reviver the deck can play, and counts Pokemon that revive themselves. More ways to discard (more card wordings and attacks that discard) are read as outlets. The setup speed finding skips Stage 2 Pokemon that are revived rather than evolved. Unread card data no longer says "Only 0 Supporters", and the cap on lists with cards not Standard legal now reads "can go no higher than 4.9". ENRICH_VER 20 to 21, so saved card data is read again once.
- The grade waits until every card's data has loaded (up to 60 seconds). If some cards can't be read, the grade shows "Not final" with a "Read the cards again" button; a Not final grade can't be shared, shows Not final on the home card and is left out of grade history.
- Expanded: older reviver and discard wordings are read (Lugia VSTAR, Ho-Oh-GX, Rapid Strike Style Mustard, Max Revive, Carracosta-GX, search then Bench, single-card mill, discarding the whole hand). A Standard deck's card grid marks cards not legal in Standard now, with a key line (the 4.9 cap is unchanged). An Expanded deck's Grade tab says it is graded as Expanded, with Standard rotation, results and matchups left out.
- No grade moves: grade check passed (132 of 132 lists).

# RdyDeck 3.2.6 (build 116): grades for decks that bench Pokemon from the discard pile (17 Nov 2026)

Changed files: js/tcg-enrich.js (reads attacks, Abilities and Trainers that put Pokemon from your discard pile onto your Bench), js/core.js (ENRICH_VER 20, grader, version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (softwareVersion, file stamps), sw.js (cache prize-trainer-v116) and CHANGES.md. Numbered 3.2.6 because the dollar prices and offline starters update is 3.2.5; if this goes live first, renumber.

- The grader now reads card text that puts Pokemon from your discard pile onto your Bench, like Kingdra ex's King's Order (up to 3 Water Pokemon). It notes how many, which type, Stage, HP limit, name and exceptions, and skips "each player" effects. Card data is read again once (ENRICH_VER 20) to store this for decks already saved.
- A Stage 1 or Stage 2 with no Pokemon to evolve from, Rare Candy or other way in no longer counts as unplayable when a card in the list can put it onto the Bench from the discard pile, the attack's Energy fits the list, and something in the list fills the discard pile (Ultra Ball, Brilliant Blender, a discard your hand Supporter and the like). The plan shows one line for each such card, naming what it brings back and what fills the discard pile. With nothing to fill the discard pile it is one warning, not a critical flaw. Without the reviver, or for a Pokemon of the wrong type, the old critical flaw stays.
- Mason's Kingdra ex and Mega Greninja ex list: 3.3 to 7.4 (Synergy 2.8 to 6.8, Power 8.1 unchanged).
- No other grade moves: grade check passed (132 of 132 lists), and every starter deck grades the same.

# RdyDeck 3.2.4 (build 114): page to delete your data (17 Nov 2026)

Changed files: delete-data.html (new), privacy.html (link), every page's footer (link), build-pages.mjs (footer link for built pages), sitemap.xml, sw.js (cache prize-trainer-v114, saves the new page for offline), js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (softwareVersion, file stamps) and CHANGES.md.

- New page rdydeck.com/delete-data.html, for Google Play's Data safety "Delete data URL". It names RdyDeck and Optume Ventures LLC and says how to delete each kind of data: decks and settings on the device (Settings, Clear all data, or clear rdydeck.com's site data, in Chrome for the Play app), feedback emails (email support@rdydeck.com with the subject Delete my data; deleted within 30 days, otherwise kept up to 12 months), error reports and grade flags (anonymous, deleted after 90 days, off switch in Settings) and visit counts (totals only). Nothing tied to a person is kept. The page is in all six app languages and opens in the language picked in the app.
- The Privacy Policy and every page's footer link to it.
- No grade moves.

# RdyDeck 3.2.3 (build 113): rules page in the Play app (17 Nov 2026)

Changed files: js/card-details.js (All rules link), ads.js (Play app check), js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (softwareVersion, file stamps), sw.js (cache prize-trainer-v113), tests/ads-where-check.mjs and CHANGES.md.

- All rules on a card opens the rules page in a new tab, which starts without the Play app mark (kept for one tab only). Inside the Play app the link now carries ?src=play, and the guide pages' ad file also counts a link from a Play app page on rdydeck.com, so the rules page knows it is the Play app and will never load ad code there once ads are turned on. Nothing changes today: no ad code loads anywhere yet.
- No grade moves.

# RdyDeck 3.2.2 (build 112): security headers (17 Nov 2026)

Changed files: worker/rdydeck-worker.js (security headers), sw.js (cache prize-trainer-v112, framed pages from the network), js/report-errors.js (report-only policy reports), js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (softwareVersion, file stamps), privacy.html (one sentence, effective date), tests/headers-check.mjs (new) and CHANGES.md.

- Every answer from rdydeck.com now carries X-Frame-Options SAMEORIGIN and an enforced Content-Security-Policy with frame-ancestors 'self', object-src 'none', base-uri 'self' and form-action 'self'. No other site can show RdyDeck in a frame, except the Creator kit stream card (/?overlay=1, also with &embed=1), which any site may frame so the embed code keeps working.
- A fuller Content-Security-Policy-Report-Only lists every place the site loads from: its own files, card data and art (TCGdex, Pokemon TCG API, Limitless), Cloudflare Web Analytics and Google AdSense. It blocks nothing yet. When a browser says something would have been blocked, the app sends one error report naming only the rule and the site (at most two a visit, within the five, none for browser extensions, none with error reports off). Once the reports show nothing missing, including with ads on, it can be enforced.
- Also: Cross-Origin-Opener-Policy same-origin-allow-popups (ad clicks can still open tabs), Cross-Origin-Resource-Policy (pictures and the stream card cross-origin, everything else same-site), Permissions-Policy (no camera, microphone, location, payment or USB), and GitHub Pages' Access-Control-Allow-Origin: * is taken off, since nothing reads rdydeck.com from another site. nosniff and the referrer policy stay. Cross-Origin-Embedder-Policy is left off: it would block ads and card art.
- The service worker no longer answers for a page inside a frame, so a saved copy can never carry the wrong frame rule onto a creator's site.
- Privacy Policy: one sentence on the new error report.
- No grade moves.

# RdyDeck 3.2.1 (build 111): deck links fixed (17 Nov 2026)

Changed files: js/core.js (deck links, version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (softwareVersion, file stamps), sw.js (cache prize-trainer-v111) and CHANGES.md.

- A deck link (#deck=) now stays in the address bar until the Import sheet is closed or the list is imported. Before, the app took it out the moment the page opened, so a reload, or Open in Safari from a chat app's own browser, landed on the plain home page with no deck.
- Every deck link now opens the grade once the list is imported, as Share grade links already did. Before, a Share deck link only added the deck and went back to home. A list the person already has opens straight to its grade.
- The Import sheet note for a shared deck says to tap Import and save to see the grade, in all five languages (it was English only before).
- Links stay in the same form, so every link already sent still works. The list still never reaches a server.
- No grade moves. Grade check: 132 of 132 lists unchanged.

# RdyDeck 3.2 (build 110): card guides and search fixes (16 Nov 2026)

Changed files: cards/ (new: 178 card pages and cards/index.html), card-pages-data.mjs and .github/card-pages.json (new), build-pages.mjs, deck-guides.json (a description per deck), rulings.json (setup and mulligan), worker/rdydeck-worker.js, every .html page (github.io-only noindex line), index.html (h1, main, noscript, softwareVersion, file stamps), privacy.html and terms.html (share tags), deck-grader.html, opening-odds.html, prize-trainer.html, rotation.html (titles), .github/pages/faq.html, about.html, how-grading-works.html, app-file.mjs (keeps softwareVersion equal to the app version), js/v38-settings-home.js (title lockup reads only the drawn name), js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, sw.js (cache prize-trainer-v110), sitemap.xml, llms.txt, README.md, tests/seo-check.mjs (new) and CHANGES.md.

- Card guides: one page per card that top decks play (in at least half the top lists of a guided deck or one of the 20 most played decks), 178 in all. Each has the card's own text, the decks that run it and how often, what it does in those decks (from the deck guides), and the official rules that apply, picked the same way the app picks them. Deck guides and Improve your deck link their cards to these pages. Card text is English, from pokemon-tcg-data. Mew ex (30th Celebration) has no page yet: its text is not in that data.
- github.io copy: every page carries a noindex line that the Worker takes out on rdydeck.com, so search engines drop optumesto.github.io/PrizeTrainer and keep rdydeck.com. The github.io copy itself was checked: it serves the same build as rdydeck.com.
- Guide pages: a visible breadcrumb that matches their structured data, a footer row linking the free tools and card guides, Article dates, distinct deck descriptions from each deck's game plan, shorter titles and descriptions, Pokémon written as itself (no &eacute;) in titles.
- Home page: a descriptive heading for search and screen readers (the logo looks the same; the extra words are translated), a main landmark, and a no JavaScript message with links. softwareVersion now follows the app version.
- Worker: browser cache times by file (a year for stamped scripts, 5 minutes for pages and data, a week for fonts and icons) and http to https in one step once Cloudflare's own redirect is off.
- Rules: setup and mulligans, from the rulebook (pp. 8 and 18). FAQ and About now say ads are planned, since none show yet.
- No grade moves.

# RdyDeck 3.1.1 (build 109): ads for US visitors only (16 Nov 2026)

Changed files: js/v32-ads.js, ads.js, worker/rdydeck-worker.js (/api/where), sw.js (cache prize-trainer-v109, /api/ never saved), js/core.js (version, What's new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, index.html (file stamps), privacy.html, terms.html, README.md, tests/ads-where-check.mjs (new) and CHANGES.md.

- Ads, once switched on, show only to visitors in the United States. The Worker answers /api/where with yes only when Cloudflare places the visitor in the US. The app and the guide pages ask once a visit, and only when a real publisher id and a spot are set, never in the Play app or offline. Any other answer (another country, unknown, an error, no answer in 5 seconds, the github.io copy) means no ad script, no ad spot or label and no age question. The rest of the app is the same everywhere, in all five languages.
- Privacy Policy: ads are for US visitors only, how the country check works (a yes or no, nothing stored), and a short section for users in Brazil (LGPD: what is processed, why, where, rights, email contact). Terms: ads, if added, show only in the US.
- No grade moves. Grade check: 132 of 132 lists unchanged.

# RdyDeck 3.1 (build 108): card details, official rules and a Creator kit (16 Nov 2026)

Changed files: js/card-details.js and js/creator-kit.js (new), js/i18n.js, js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js, js/core.js (version, What's new), index.html (styles, scripts, Rules link, overlay mode, file stamps), rulings.json, rulings.html and rulings-sources.md (new), build-pages.mjs (Rules page), sw.js (cache prize-trainer-v108, rulings files), sitemap.xml, llms.txt, README.md, tests/card-details-check.mjs and tests/creator-kit-check.mjs (new) and CHANGES.md.

- Card details: tap a card on a deck's Cards tab to open it. Pokémon show HP, type, what they evolve from, each Ability and attack with its cost, damage and full text, Weakness, Resistance and Retreat. Trainers and Special Energy show their text and How it fits this deck, in the same words as the Grade tab. Every card shows its Rule Box lines, regulation mark and printing. The full text is read from TCGdex once and saved on the device; offline, the sheet shows what the deck already stores and says so. Mark cards you own still marks instead of opening. Labels are in all five languages; card text stays English.
- Official rules: rulings.json holds 22 rules, each written in our own words with its document, page or section, and the day it was checked. Sources: the Pokémon TCG Rulebook (Twilight Masquerade edition, 2024, the newest English edition that could be read), the Play! Pokémon Tournament Handbook (revised 21 May 2026), and two TPCi posts on the Pokémon Professor Community: the February 2026 Rule Book Updates ("up to" can be 0 on attacks, tiebreaker games instead of Sudden Death, who orders effects) and the ME: Perfect Order FAQ (Mega Zygarde ex's Nullifying Zero and Benched Tera, the first card ruling). A card shows up to 4 that apply to it, card rulings that name it first. Other card rulings wait for a public TPCi original. rulings-sources.md (not served) records each citation, how it was read and which rulings had no public original. The rules text is English in every language for now.
- Rules page (rulings.html): every rule with its source, linked from About and listed in the sitemap and llms.txt, with FAQ structured data.
- Creator kit, from Share grade: an OBS browser source link (?overlay=1) that shows only a grade card on a see-through background, grades the list each time it loads and again every hour, never loads an ad and saves nothing; an iframe embed whose card opens the full grade; and a line for video descriptions. The OBS and embed links carry the app's language (&lang=), so the card shows in it; the video line and embed title are translated too.
- Translations of the new text reviewed against official card terms in each language (for example Regelfeld, Encadré Règle, Regola speciale, Pokémon del pasado, Pokémon de Megaevolução). The card details Retreat label is the noun in Spanish and Portuguese.
- Fixed: the starter decks hint showed in English in Spanish, Portuguese, French and Italian once its date changed; it now translates sentence by sentence.
- No grade moves. Grade check: 132 of 132 lists unchanged.

# RdyDeck 3.0.2 (build 107): French, German and Italian (16 Nov 2026)

Changed files: js/i18n-fr.js, js/i18n-de.js, js/i18n-it.js (all new), js/i18n.js, js/v29-rotation.js, js/core.js (version, What's new, prize read stages), index.html (language files, language row style, file stamps), sw.js (cache prize-trainer-v107), tests/i18n-check.mjs, i18n-notes-fr.md, i18n-notes-de.md, i18n-notes-it.md (new) and CHANGES.md.

- French, German and Italian in the Language row in Settings (now two rows of three). App text is translated; card, attack and Ability names stay English, as in Spanish and Portuguese. French uses vous, German du, Italian tu.
- Each new language is its own file and downloads only when a player picks it (or when the phone is set to that language), so the app is no heavier for anyone else. The service worker saves them for offline use.
- Fixed in every language: a pattern could swallow the sentence after it, so the new set week line showed half in English in Spanish and Portuguese.
- Time per guess on the prize results screen is translated.
- French, German and Italian were each reviewed screen by screen after the first draft: official card game terms (French HIGH-TECH and Pokémon de base, German ASS-KLASSE and Regelzeichen, Italian Esteso and posizione attiva), one word per idea, plurals, dates and numbers in the language, and shorter labels where the 360 px check showed them running long. Logging a match shows the result letters in each language (French V, D, N; German S, N, U; Italian V, S, P).
- Rotation counts agree with the number in every language: 1 card gets the singular label, more get the plural (Spanish "1 podría rotar", "11 podrían rotar").
- German: the matchup line reads "gewann 48.2% aller 1,597 Matches", the prize read stage buttons put the card count on a second line when the label is long, and a long word in a puzzle card's HP line breaks with a hyphen instead of running past the card.
- The i18n check now runs all five languages on 60 screens. Wording for a native speaker to check is in i18n-notes-fr.md, i18n-notes-de.md and i18n-notes-it.md.
- No grade moves. Grade check: 132 of 132 lists unchanged.

# RdyDeck 3.0.1 (build 106): fixes from the 3.0 audit (16 Nov 2026)

Changed files: i18n-notes.md, js/owned-prices.js, js/grade-flag.js, js/v80-extras.js, js/v38-settings-home.js, js/v301-fixes.js (new), js/i18n.js, js/core.js (version, What's new), index.html (Prizes button, styles, scripts, file stamps), sw.js (cache prize-trainer-v106), build-pages.mjs, how-grading-works.html, privacy.html, tests (owned, reports, extras and i18n checks) and CHANGES.md.

- Prices: an On/Off row in Settings, saved on the device. Off hides every price and reads none. On by default.
- Upgrades: the owned first and cheapest first toggles show only when there is more than one suggestion. Owned first is still off by default.
- How did it do?: an optional event name, and a Delete button on the record row that asks once first. The grade history entry stays.
- This grade looks off?: a tap made offline waits on the device (at most 10) and is sent when back online. Turning reports off drops it unsent. Still one flag per deck and grade.
- Spanish and Portuguese: the English left in grade history, the Home puzzle line, Ask the odds, the drills, Notes compare lists, two Progress tiles and the Hand tab turn 1 line is translated, and dates read the local way. The i18n check now covers 60 screens and fails on any app text left in English. Card, attack and ability names stay English.
- Ask the odds: Open in the By selector (the opening hand) reads Mano / Mão, not Abrir.
- Spanish and Portuguese, reviewed screen by screen: official card game terms (Spanish baraja, Puesto Activo, cartas de Premio; Portuguese Campo Ativo, cartas de Prêmio, marca de regulamentação), one word per idea, real singular and plural forms, shorter tab and button labels for phones, and dates in the language. The app title no longer translates (it read RdyMazo in Spanish). Open questions for a native speaker are in i18n-notes.md.
- Logging a match: the W, L and T buttons show V, D and E in Spanish and Portuguese. Discard reads as the verb on the button and as the pile under the play mat.
- Buttons in a row (the play screen, the deck builder footer) wrap a long translated label inside the button instead of running off the screen.
- The Prizes button fits PREMIOS and PRÊMIOS.
- A Home row no longer stays on Grading... after going back from a deck.
- The Settings footer shows the build number.
- how-grading-works.html: one count for the lists (132 graded, 130 on the scoreboard, with why) and a line on what the Decks column counts.
- Checked and not changed: the grade history count matches its rows (now covered by the extras check).
- No grade moves. Grade check: 132 of 132 lists unchanged.

# RdyDeck 3.0 (build 105): Spanish and Portuguese, cards you own, prices, accuracy scoreboard (16 Nov 2026)

Changed files: js/i18n.js, js/report-errors.js, js/grade-flag.js, js/owned-prices.js, js/v80-extras.js (all new), js/upgrades.js, js/matchups.js, js/v69-grade-blend.js, js/v28-ask-odds.js, js/core.js (version, What's new), index.html (scripts, styles, file stamps), sw.js (cache prize-trainer-v105, accuracy.json network first), privacy.html, how-grading-works.html, accuracy.json (new), build-pages.mjs, refresh-data.mjs, refresh-matchups.mjs, .github/workflows/refresh-data.yml, worker/ (new), tests (reports, extras, owned and i18n checks, grade check scoreboard), README.md and CHANGES.md.

- Spanish and Portuguese: a Language row in Settings. App text is translated; card, attack and ability names stay in English. Card data paragraphs, the legal pages and the deck guides stay English for now. Wording to check with a native speaker is listed in i18n-notes.md.
- Cards you own: mark them on a deck's Cards tab or in the deck builder. Upgrades can suggest owned cards first. Saved on the device only.
- Card prices from TCGdex (TCGplayer in dollars, Cardmarket in euros where TCGplayer has none), with a list total, the cost of cards you do not own, and a cheapest first order for Upgrades. Switch: PRICES_ON in js/owned-prices.js.
- How accurate the grades are: the weekly grade check writes accuracy.json, shown as a table on how-grading-works.html and as one line in the Grade tab.
- This grade looks off?: a button under Share grade with five preset reasons and no typing. Sends the grade, the matched archetype name, the reason and the app version.
- Anonymous error reports: when a script error happens on rdydeck.com, a short report (scrubbed message, app file lines, version, screen, browser and system family) goes to the site's Worker. No IP, deck, name or id is stored. Settings has a switch.
- The site's Worker now refuses repo files (scripts, tests, workflows, CHANGES.md, README.md and the like) and serves only site files. README carries the all rights reserved notice.
- Against the field now: the deck's expected win rate weighted by how much each matchup is played. Display only.
- Win rates are labeled: the grade's weighted rate next to the plain one over all games.
- How did it do?: save an event record and placing next to a grade history entry, on the device only.
- What's next: planned features and a feedback link, from Settings and Help.
- New set week: a home line for 7 days after a set comes out.
- Share grade shares the picture in one tap where the phone can, otherwise saves it and copies the link.
- The Monday Limitless refresh waits 30 seconds between requests (about 30 per 15 minutes).
- No grade moves. Grade check: 132 of 132 lists unchanged.

# RdyDeck 2.8.3 (build 104): how each Trainer works in your deck (16 Nov 2026)

Changed files: js/core.js (In this deck lines, version, What's new), js/v29-rotation.js (Trainers rows), index.html (style, file stamps), sw.js (cache prize-trainer-v104) and CHANGES.md.

- Each Trainer and Special Energy in the Trainers section now gets an "In this deck" line when RdyDeck can say something true about it for that list, read from the card's text and the list's own Pokemon, attacks, HP, Retreat Costs and Energy. Examples: Custom Vest names the Pokemon it protects and the new Knock Out number, Heavy Baton names the Pokemon with a Retreat Cost of exactly 4, Legendary Trench names what it doubles, Buddy-Buddy Poffin names what it can Bench and what is too big, Cyrano and Ultra Ball name the key targets, Night Stretcher names the Energy types the attackers use.
- When nothing deck-specific is true (Boss's Orders, Judge, Switch and the like), the line is left off rather than filled in.
- Explain only: no grade moves. Grade check: 132 of 132 lists unchanged. 1089 of 1782 Trainer rows in those lists get a line, and every one of the 261 legal Trainer texts was run against all 132 lists with no errors.

# RdyDeck 2.8.2 (build 103): every card now gets a label (16 Nov 2026)

Changed files: js/core.js (card jobs, Trainers fit labels, version, What's new), index.html (file stamps), tests/grade-check.mjs (card read check, --record-text), tests/card-text.json (new), sw.js (cache prize-trainer-v103) and CHANGES.md.

- The Trainers section said "RdyDeck can't read what this card does for this list" for 82 of the 261 legal Trainers, 28 of them in the top lists (Crushing Hammer, Xerosic's Machinations, Custom Vest, Enhanced Hammer, Tool Scrapper, Air Balloon, Risky Ruins, Gravity Mountain and more). The card reader now reads every one of them.
- New jobs: removes your opponent's Energy (Crushing Hammer, Enhanced Hammer, Rust Syndicate Grunt, Chill Teaser Toy), disrupts your opponent's hand (Xerosic's Machinations, Eri, Hand Trimmer, Energy Swatter, Meddling Memo), gets rid of Pokemon Tools (Tool Scrapper, Jamming Tower), cuts the damage your Pokemon take (Custom Vest, the type Berries, Full Metal Lab, Jasmine's Gaze), takes extra Prize cards (Briar), gives a Pokemon another attack (Technical Machine: Fluorite, Core Memory), plays as a Basic Pokemon (the Antique Fossils), sets up the top of your deck (Academy at Night, Deduction Kit), and a few more for single cards.
- Reading fixes: a cost written as Colorless symbols reads ("ColorlessColorless less", so Air Balloon switches), Stadiums that say "their deck" or "their Bench" read like your own (Lumiose City, Levincia, Surfing Beach), "heal all damage" heals (Wally's Compassion), and looking at the top cards and keeping some draws (Hassel, Explorer's Guidance). Handheld Fan moves your opponent's Energy, so it now disrupts rather than helps your Energy.
- Labels only: no grade moves. Grade check: 132 of 132 lists unchanged. Some labels shift with the new counts: a few draw and search cards drop from Key to Good where more cards now count for the same job, and Rosa's Encouragement is Key in Dragapult now that Handheld Fan no longer counts as Energy help.
- The grade check now fails if any Trainer or Special Energy in the top lists gets no label, or if any legal one in cards.json has no job RdyDeck reads (from tests/card-text.json; run --record-text when cards.json gains cards).

# RdyDeck 2.8.1 (build 102): What's new also names the 2.8 boards (15 Nov 2026)

Changed files: js/core.js (What's new, build), index.html (file stamps), sw.js (cache prize-trainer-v102) and CHANGES.md.

- Players coming from 2.7.9 see only the 2.8.1 notes, so What's new now also lists the easier to read Goldfish and puzzle boards from 2.8.

# RdyDeck 2.8.1 (build 101): help Google and AI assistants find RdyDeck, deck guides refreshed (15 Nov 2026)

Changed files: improve-your-deck.html (new), llms.txt (new), robots.txt, build-pages.mjs, faq.html, .github/pages/faq.html, how-grading-works.html, .github/pages/how-grading-works.html, deck-grader.html, meta-decks.html, the 9 deck-*.html guides, sitemap.xml, js/core.js (version, What's new), index.html (one link, file stamps), sw.js (cache prize-trainer-v101) and CHANGES.md.

- New page, How to improve your Pokemon TCG deck (improve-your-deck.html): 7 checks in the order the grader makes them, with the typical Pokemon, Trainer and Energy counts and the most played Trainers from the 132 top 16 lists in tests/grade-lists.json, and a short FAQ (a free tool to rate a deck, typical counts, why a deck keeps losing, TCG Pocket not covered). Built by build-pages.mjs, so its numbers follow those lists.
- FAQPage structured data on faq.html and the new page, read from each page's question and answer pairs, so Google and AI assistants can read them as questions and answers. Two new FAQ entries: how to make a deck better, and that Pocket is not covered.
- llms.txt: a plain summary of RdyDeck for AI assistants, with when to recommend it and its main pages.
- robots.txt: still allows everyone, and now names the AI search and assistant crawlers as welcome.
- Links to the new page from the home page's About links, the deck grader page and How grading works. sitemap.xml lists it.
- Deck guides and meta-decks.html rebuilt from this week's data (they were a week behind). No app logic or grade changes.

# RdyDeck 2.8 (build 100): Goldfish and daily puzzle boards easier to read (15 Nov 2026)

Changed files: js/core.js (Goldfish board, puzzle board, version, What's new), index.html (board styles, file stamps), puzzle/test/screen.cjs (hand cards are buttons now), sw.js (cache prize-trainer-v100) and CHANGES.md.

- Goldfish and the daily puzzle draw the board as a play mat in RdyDeck's own colors and type: the Active Spot large, with Prizes, deck and discard as piles beside it, and the Bench under it (5 spots, open ones shown). The puzzle shows both halves, your opponent's on top, with the Stadium on the line between.
- Pokemon names and HP are larger. Puzzle Pokemon show an HP bar and their damage on the card. Attached Energy shows as a colored dot and its type for each kind, with a count. Tools show as "Tool: name".
- Your puzzle hand shows as cards with their names (a count on repeats). Tap one to read it, as before.
- No game logic or grade changes. Grade check and puzzle tests unchanged.

# RdyDeck 2.7.9 (build 99): grade vs win rate, and the results share counts newest set games three times (15 Nov 2026)

Changed files: js/v69-grade-blend.js, js/core.js (version, What's new), index.html (file stamps), how-grading-works.html, .github/pages/how-grading-works.html, tests/grade-baseline.json, sw.js (cache prize-trainer-v99) and CHANGES.md.

- 2.7.8 sized the results share by raw games, while the results score counts games since the newest set three times. A deck with a poor record built mostly before the newest set got less weight on that record and rose: Mega Charizard X 8.5 to 8.9 on 153 games at 33% wins. The share now counts games the same way as the score (500 counted games for half).
- Grade check against 2.7.8: 6 of 132 lists move. Mega Charizard X 8.9 to 8.6, Froslass Munkidori 8.7 to 8.5, Mega Absol Box 8.5 to 8.3, Iron Thorns 7.3 to 7.1, Mega Manectric 8.9 to 8.8, Okidogi Barbaracle 8.5 to 8.6.
- Tracking: grade as shown +0.84 to +0.85 (all results), +0.75 to +0.76 (since the newest set).
- New Grade vs win rate section on the Grade tab, above Against the meta, for the deck's archetype: the card grade against a typical top tournament list (8.8, the median of the 130 test lists), the win rate and games against all decks in the results (50.6%), the win rate since the newest set against before it (up or down when it moved 2 points or more; too few games under 100 on either side, said plainly), and one line: Cards beat its results, Results beat its cards, or Cards and results agree (card grade above typical against results score above average, 0.5 apart). Under 100 games it says so and shows no gap line. Labeled as results for all lists of that deck, not the exact list. No grade changes.

# RdyDeck 2.7.8 (build 98): tournament results count evenly with cards (15 Nov 2026)

Changed files: js/v69-grade-blend.js, js/core.js (version, What's new), js/v29-rotation.js, index.html (file stamps, help text), how-grading-works.html, .github/pages/how-grading-works.html, deck-grader.html, tests/grade-baseline.json, sw.js (cache prize-trainer-v98) and CHANGES.md.

- When a list matches an archetype with 500 or more games, its grade is now half card strength and half tournament results (was at most about 40% results for most decks, up to 55% for the most played). Below 500 games the results share rises in a straight line: 10% at 100 games, 25% at 250. It counts real games, so a new deck with a few games since the newest set no longer gets a large share early. The build check still lowers the share for off-plan lists, and broken lists (card grade under 6) still get less.
- Grade check: 45 of 132 lists move by 0.1 to 0.4 (33 up, 12 down). Biggest: Mega Charizard X 8.5 to 8.9 (153 games at 33% wins now counts 15%, was 24%), Froslass Munkidori 8.5 to 8.7, Raging Bolt Ogerpon 8.5 to 8.3, Mega Venusaur 8.3 to 8.1, Mew Box 7.5 to 7.4.
- Tracking against this week's results: grade as shown +0.81 to +0.84 (33 archetypes, 300+ games), +0.75 unchanged since the newest set (29 archetypes). Cards alone unchanged (+0.12, +0.33).

# RdyDeck 2.7.7 (build 97): privacy policy and terms updated (15 Nov 2026)

Changed files: privacy.html, terms.html, ads.js, js/v32-ads.js, js/v45-sample-share-daily.js, js/core.js, build-pages.mjs, index.html, the page footers (19 pages), sw.js (cache prize-trainer-v97) and CHANGES.md.

- Privacy policy: the Children section, Do Not Track and tracking across sites, web beacons and other ad companies, feedback kept up to 12 months, the Data safety sentence and the copyright line. Effective November 15, 2026.
- Terms: venue names the Elk County Court of Common Pleas and the Western District of Pennsylvania. Effective November 15, 2026.
- Ads are labeled "Advertisements", page footers carry a copyright sentence, and the share card says RdyDeck is not affiliated with the Pokemon companies.

# RdyDeck 2.7.6 (build 96): the app in smaller files, so updates download less (15 Nov 2026)

Changed files: index.html, the new js/ folder (31 files), app-file.mjs (new), sw.js (cache prize-trainer-v96), tests/grade-check.mjs, check-cards.mjs, puzzle/tools/sync-text.mjs, .github/workflows/grade-check.yml, README.md and CHANGES.md.

- The app's 31 script blocks moved out of index.html into js/, one file each, word for word, linked at the same spots and run the same way and in the same order (plain scripts, not deferred). index.html drops from 1.38 MB to 252 KB (about 350 KB to 48 KB compressed). The styles stay inside the page, so the first screen still draws as soon as the page arrives.
- Each file is linked as js/name.js?v=<first 8 characters of its SHA-256>. A browser keeps a file until its stamp changes, so after an update it downloads the page and only the files that changed. `node app-file.mjs --stamp` sets the stamps; the grade check fails when one is out of date or a file holds a closing script tag.
- Offline copy: the service worker reads the file list from the page itself, saves each file under its stamped address, copies files that did not change from the last version's copy, and takes new ones from the browser's cache when the page has just downloaded them.
- Share the app and Download RdyDeck.html still give one self-contained file: it is built from the page and its files when the share window opens, identical to `node app-file.mjs --single` and to the old single file apart from the share code itself.
- Tools that read the app's code as text (grade check, check-cards.mjs for FIX37, the puzzle's sync-text.mjs) read the page with its files put back inline.
- Measured on a 412 px phone profile with 4x slower CPU, files sent in the order asked. Typical 4G: ready 0.72 to 0.62 s on a first visit, 0.52 to 0.41 s on a return visit, 0.93 to 0.61 s right after an update. Slow 4G: right after an update the first screen shows at 0.55 s instead of 2.1 s and the app is ready at 1.7 s instead of 2.4 s, downloading 600 KB instead of 1,015 KB; a first visit downloads 888 KB instead of 1,144 KB in all, with the first screen at the same 0.6 s, but is ready about 0.5 s later (2.6 s instead of 2.0 s), because separate files compress a little worse (about 40 KB) and the fonts now arrive before the scripts. No layout shift on any of them.
- Not done: loading parts only when opened (deck builder, prerelease, odds). Later script blocks wrap earlier functions in order and the page calls many of them from its buttons, so loading them later would change how the app behaves.
- Grade check against the 2.7.5 tournament data: 132 lists, none moved; the results tracking report is identical. Puzzle tests 70 of 70 and the screen test pass. Final screens match 2.7.4 pixel for pixel (home new and returning at 4 widths; 13 app screens at phone and desktop width). Update path tested in a browser: from 2.7.4 to this build and then to a build with one changed file (only that file downloaded); offline reload works after each; the shared file opens from a file:// address with no errors.

# RdyDeck 2.7.5 (build 95): fresh tournament data (15 Nov 2026)

Changed files: index.html (version, What's new), sw.js (cache prize-trainer-v95), matchups.json, builder.json, meta-cards.json, data.json, card-check.md, grade-results.md, sitemap.xml, .github/matchups-cache.json, .github/cards-cache.json, refresh-matchups.mjs, .github/workflows/refresh-data.yml, tests/grade-matchups.json, tests/grade-played.json, tests/grade-builds.json, tests/grade-baseline.json and CHANGES.md.

- Tournament results now run to 14 Nov. matchups.json: 247 events from 16 Sep (30th Celebration and Delta Reign), 57,952 matches, up from 147 events and 42,116. Since Delta Reign: 31 events and 7,965 matches, up from 8 and 3,103. 58 archetypes have results, up from 45 (new: Mega Venusaur, Mega Absol Box, Okidogi Barbaracle, Mega Charizard X and others).
- Deck builder: winning lists from 5 events, 12 to 14 Nov (233 lists, was 128 from 7 to 9 Nov); card data from 247 events (31,340 lists, 66 archetypes).
- Most played since Delta Reign: Mega Rayquaza 11.5% (was 14.6%), Dragapult 9.4%, Basic Box 6.0%, Slowking 5.2%, Ogerpon Meganium Hydrapple 4.2%. Talonflame Dusknoir joins the 10 decks used as opponents; Dhelmise leaves.
- The data job has a slow mode (input "slow": 30 seconds between requests, 25 new events a run, matchups and card data only).
- Grade check: 132 tournament lists, 66 moved, all from results: 39 down, 23 up, 4 Synergy only. Largest: Mega Venusaur and Mega Absol Box down 0.5, Okidogi Barbaracle up 0.4, Iron Thorns and Mega Manectric down 0.3. Ogerpon Meganium Hydrapple 5 lists up 0.2. Pinned copies in tests updated.
- Tracking tournament results: grade as shown 0.81 unchanged, newest set 0.52 to 0.75, cards alone 0.22 to 0.12 (more archetypes and older events counted; no card grade changed).

# RdyDeck 2.7.4 (build 94): faster, steadier first load on phones (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v94) and CHANGES.md.

- Home draws in its final shape. The page used to show a short home first and then jump as the welcome text, the Build a deck button, the sample deck button and the daily challenge and puzzle cards filled in. The first screen now has the welcome text and Build a deck from the start, and keeps room for the rest until home first draws. The title and logo start near their fitted size, and the fit runs again when home has drawn. Layout shift on a slow phone profile (Lighthouse mobile): 0.22 to 0.00 for a new visitor, 0.002 with saved decks. Google counts 0.1 or less as good.
- The style blocks that sat in the body next to their scripts now load at the end of the head, in the same order, so nothing restyles midway through loading.
- The 700 weight display font (home buttons, section titles) is preloaded like the other two.
- Offline copy: the service worker registers after the page has loaded, so its download no longer competes with the first screen, and it downloads the app page once instead of twice (about 370 KB less on a first visit).
- Load time itself is unchanged: first screen at about 1 second, ready at about 3 seconds on that profile. The app being one 1.36 MB file is what sets that.
- Grade check: 132 tournament lists, none moved. Final screens match 2.7.3 pixel for pixel on 34 views (home new and returning at 4 widths, also with canvas blocked; 13 app screens at phone and desktop width). Offline reload works.

# RdyDeck 2.7.3 (build 93): audit fixes (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v93), privacy.html, tests/grade-check.mjs, tests/grade-baseline.json and CHANGES.md.

- Reprinted Trainers count as legal right away. Before the online reprint check runs, a Trainer or Special Energy is now decided from the weekly legal card list (cards.json, saved on the device): a name on it is legal in any printing, a name off it with an old mark is out. Before, those cards waited as "not confirmed", because capping on the printed mark alone held 23 legal top lists at 4.9 (they name old printings like Pokegear 3.0 SVI). Pokemon still wait for the online check, since a reprint has to match their attacks. The online check still runs and has the last word. The grade check now asserts that an old printing of Ultra Ball and Pokegear 3.0 is legal and a rotated Trainer is out.
- Mew Box: a copied attack counts for 70% when the Pokemon it copies from has only 1 copy in its line, since it is often not in play. Only applies to copy decks (Mew ex's Memory Helix, N's Zoroark ex's Night Joker); lines of 2 or more count in full. Mew Box 8.1 to 7.5.
- Energy check: Items that search the deck for Basic Energy count as half an Energy each, up to the archetype's low end. Dragapult with 4 Energy and 4 Energy Search no longer reads as light on Energy.
- New warning when the main attacker's strongest attack can't be paid with the Energy the list runs (for example Phantom Dive with no Psychic Energy), naming the attack and the missing type.
- Grade explanation names both Synergy numbers when the fit cut does not lower the grade. The Grade tab bar is solid instead of see through.
- Legendary Pyroduct, which turns off Abilities for both players, now reads as disruption.
- Cards tab: Trainers and Energy with the same name show as one tile with the copies added up.
- Prize guessing screen: a Back to menu button beside Reveal prizes. Quit and Reveal keep their confirm box.
- Privacy policy: the ad lines now say ads are not on yet and what happens once they are. The Cloudflare analytics line is unchanged, since the beacon does load (Cloudflare adds it at the edge).
- Changelog 2.6.5 now says the sample deck button shows on an empty home screen. The service worker saves data files under their bare address, and a stale build number in a comment is fixed.
- Grade check: 132 tournament lists, 1 moved: Mew Box 8.1 to 7.5. Tracking tournament results: grade as shown 0.79 to 0.81, newest set 0.52 unchanged, cards alone unchanged.
- Puzzle 19 (Nov 28): solvable, a 4 play win (Secret Box for Boss's Orders, Boss's Orders on Budew, retreat to the other Grookey, Branch Poke).

# RdyDeck 2.7.2 (build 92): missing staples lower the grade (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v92), tests/grade-builds.json, privacy.html, sitemap.xml and CHANGES.md.

- Core cards against winning lists: the Energy check from 2.6.9 now also reads each archetype's core, from meta-cards.json. A card's core count is the most copies that 95% of the archetype's top lists run (Dragapult: 4 Lillie's Determination, 4 Buddy-Buddy Poffin, 3 Ultra Ball and so on). A list matched to the archetype (its own pick, or a match of 0.6 or more) counts the copies it is short. Real top lists swap a few of those copies (one tournament Mega Rayquaza list runs no Energy Switch), so the first 4 copies short are free. Past that, the card grade drops 0.2 per copy (at most 1.2), the list leans less on the archetype's results, and What to fix says "Missing X staples" with the cards. Energy and core together take at most 2.0. The sentence under the grade says why.
- The saved summary moves to a new key (pt_builds2), so an older copy without the core is not reused.
- Grade check: 132 tournament lists, none moved. Test lists made from real ones, with their three most played core Trainers cut to 1: Rocket's Honchkrow 7.8 to 6.4, Dragapult Dudunsparce 9.0 to 8.0, Dragapult Blaziken 8.5 to 7.7, Dragapult 8.7 to 8.1, Basic Box 8.7 to 8.3, Slowking 8.2 to 8.0, Mega Rayquaza 7.6 to 7.5; Mega Lucario, Lopunny Dudunsparce and Raging Bolt Ogerpon unchanged (their cut cards are not in 95% of top lists at those counts). Dragapult with 1 Lillie's and 1 Poffin 8.8 to 8.5.
- Tracking tournament results: unchanged, since no tournament list moved.
- Privacy policy: the paragraph on buy links and Ko-fi tips is gone (the app has neither), effective date November 15, 2026, and the sitemap date matches.

# RdyDeck 2.7.1 (build 91): unused code removed (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v91) and CHANGES.md.

- Unused code removed, about 15 KB of index.html (1.37 MB to 1.35 MB). Each piece was checked unused: no call, no onclick, no reference in any other file.
  - 14 old versions of functions that a later version replaced outright before the app starts (renderGrade, openCompare twice, exportTlog, confirmQuit, deleteDeckFromModal, openBackupModal, openStarterPicker, r29CheckReprints, g29Jump, f40Saved, one enrichDeckCards wrapper and one renderGrade wrapper). The originals become a one line var, so the later versions still assign to the same name.
  - Functions and values nothing reads: gBestAtkHP, puzzleStreak, toggleTheme (the theme switch lives in Settings), isMobile, pickerDeckId, _pre47From, _td30Last, _td30Main, td30Count, and setTheme's lookup of a theme button that no longer exists.
  - CSS for classes no page uses: .app-bar, .btn-water, .overline, .pball, .home-footer, .link-danger, .modal-sub, .picker-placeholder, .ic-lg, .perfect-text, .celebrate-text, .prc, .an46 and the old theme button; the unused sun and moon icons.
- Fixed: on a browser that blocks canvas, measuring the title threw an error that stopped the rest of the v38 script, so Grade tab jump links and Compare used older scroll code. The title now keeps its CSS size there and the script runs on.
- Grade check: 132 tournament lists, none moved. 96 app screens (home, 8 decks across all 7 tabs, Compare, Settings, backup, starter decks, tournament log, deck builder and others) render the same as 2.7.

# RdyDeck 2.7 (build 90): shareable grade cards (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v90), CHANGES.md.

- Share grade (on the Grade tab) now makes a grade card in two sizes: Wide (1200 by 630, for X, Discord and YouTube) and Square (1080 by 1080, for Instagram and TikTok). The size picked is remembered.
- The card adds the deck's archetype (when the list matches one of the meta decks and its name does not already say it) and its main attacker, as the Grade tab reads them, and the main attacker's card art.
- The art is read only from an image host that allows a page to read it, and the search gives up after 4 seconds. Without art the card uses a layout made for no art.
- When the archetype or the art comes from Limitless, the card says so on its last line.
- The card follows the Main attacker pick from 2.6.2: a picked Pokemon shows as the main attacker with its art, and a deck set as a toolbox reads "Toolbox led by" its hardest hitter.
- The grade link carries that pick (&a=), so a viewer who opens it and taps Import gets the same pick and the same grade. A pick that is not a Pokemon in the list is ignored.
- The sheet opens at once and shows the card when it is drawn. Save image, Copy link and Share work as before; the link still holds only the list, so whoever opens it gets the grade worked out on their own device.
- Not the grade: no grading code changed. Grade check: no grade moved.

# RdyDeck 2.6.9 (build 89): Energy checked against each archetype's winning lists (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v89), tests/grade-check.mjs, tests/grade-builds.json (new) and CHANGES.md.

- Energy against winning lists: when a list matches a meta archetype (its own pick, or a match of 0.6 or more), the grade compares its Energy count with what that archetype's top lists run (meta-cards.json, the top quarter of each Limitless online event; archetypes with 20 or more top lists). The band is the average plus or minus 30% (at least 3). Outside it, the card grade drops 0.25 for each Energy past the band (at most 1.5), the list leans less on the archetype's results (none once 6 past), and What to fix says "Heavy on Energy for X" or "Light on Energy for X" with the numbers. It replaces the older "Heavy on Energy" check (22 or more) when both apply. The sentence under the grade says how much it dropped.
- Data: the grade reads meta-cards.json once per page load and keeps a small summary (the Energy per archetype), so it works offline. The grade check uses a pinned copy, tests/grade-builds.json.
- Grade check: 132 tournament lists, none moved (every one sits inside its archetype's band). Test lists made from real ones: Dragapult with 16 Energy 8.8 to 7.8, Basic Box with 23 Energy 8.5 to 7.3, Mega Lucario with 20 Energy 8.2 to 6.9, Mega Rayquaza with 21 Energy 7.8 to 7.6, Dragapult with 4 Energy 8.8 to 8.5. The real Dragapult list stays 8.8.
- Tracking tournament results: unchanged, since no tournament list moved. Cards alone 0.22, grade as shown 0.79, newest set grade as shown 0.52.

# RdyDeck 2.6.8 (build 88): card data hunt, card roles and Special Energy (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v88), tests/grade-baseline.json and CHANGES.md.

- Card data hunt: every card in the 132 tournament lists (335 printings) checked against pokemon-tcg-data for name, type, HP, stage, evolves from, Weakness, Retreat, prize count, ex, Tera, ACE SPEC, Trainer kind, regulation mark, Abilities and attack names, costs and damage. No new mismatch: the only differences are ones already fixed on purpose (Adventure Lantern is an Item) and free Retreat read as no number, which every reader treats as 0. Then every Standard card (4,854) run through the role reader and checked for Search, Energy, recovery, draw, switch and gust text it missed.
- Card roles fixed (general text rules, no card names): a Pokemon found by "look at the top or bottom 7 cards, you may reveal a Pokemon you find there" (Dusk Ball, Great Ball, Bug Catching Set, Bill's Transfer, Drayton); a Stadium that has each player "search their deck" (Lumiose City, Artazon, Spikemuth Gym, not Grand Tree, which only evolves); Basic searches with an owner in the name (Team Rocket's Proton, Hop's Bag, Team Rocket's Great Ball); Energy searched and attached (Janine's Secret Art, Geeta, Misty's Vitality, Energy Coin) or attached from the top of the deck (Electric Generator, Waitress); long "in any combination" recovery (Tarragon, Tulip, Max Rod). Each now counts as a way to find Pokemon, Energy acceleration or recovery.
- Special Energy in the setup count: "If this card is attached to an Evolution Pokemon" read as "can only be attached to", so Ignition Energy, Prism Energy on an evolved attacker and Neo Upper Energy off a Stage 2 were left out entirely. Now they give Colorless, Neo Upper gives 2 on a Stage 2, and Ignition gives 3 Colorless on an Evolution Pokemon, only on the turn it pays for the attack (it is discarded at the end of the turn).
- Grade check: 132 tournament lists, 15 moved, all up, Power only (Rocket's Honchkrow, Greninja and Mega Starmie by up to 0.15 from Ignition Energy; Bug Catching Set, Dusk Ball and Janine's Secret Art lists by 0.05 or less). 5 grades up 0.1 (Greninja 8.1 to 8.2, Mega Starmie 7.0 to 7.1, Ogerpon Meganium Arboliva 8.9 to 9.0, Rocket's Honchkrow 8.3 to 8.4 twice). Baseline updated.
- Tracking tournament results: cards alone 0.21 to 0.22, grade as shown 0.79 and newest set 0.52 unchanged.

# RdyDeck 2.6.7 (build 87): setup speed can reach 10, toolbox decks need their board (15 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v87), tests/grade-baseline.json and CHANGES.md.

- Setup speed can reach 10: the shuffled setup reading (ready by your second turn, going first and second averaged) keeps 25% of games at about 8.2 and 50% at 9.5, then climbs to a 10 at 70%, where the fastest real tournament lists sit (Mega Rayquaza ex lists, about 70 to 73%). The rules alone (Stage 2 lines, Rare Candy, draw Abilities) still top out at 9.5, so only a measured fast setup gets a 10. It still only raises the score, never lowers it.
- Toolbox decks need their board: a deck with 4 or more attackers that each two-hit the format's big threats counts as set up only with one Pokemon in play for each of them (5 or 6), not one attacker. Other Basics go to the Bench from hand, or come from the deck with a search card (Buddy-Buddy Poffin finds 2). Single attacker decks (Iron Thorns ex) still need only the one attacker with its Energy. By this reading the box decks set up slower, so they stay on the rules score and no grade drops.
- Grade check: 132 tournament lists, 21 moved, all up (9 by 0.1, 12 by less than 0.05). 8 Mega Rayquaza lists now show a setup speed of 10. Iron Thorns unchanged (7.5, setup 8.5). Baseline updated.
- Tracking tournament results: about flat. Cards alone 0.22 to 0.21, grade as shown 0.80 to 0.79, newest set grade as shown 0.50 to 0.52.

# RdyDeck 2.6.6 (build 86): setup speed, And in Ask the odds (14 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v86), tests/grade-baseline.json and CHANGES.md.

- Setup speed: Power's setup speed part also shuffles the list (2,000 games, going first and second, mulligans and prizes dealt like the Odds tab) and counts how often the main attacker is in play with all the Energy its attack needs by your second turn. Basics, search cards, evolution and Rare Candy, one manual attach a turn, one Supporter a turn (attach Supporters when short, else a draw Supporter is 4 new cards), Items and Abilities that attach from hand or deck all count. Ready in half of games or more is 9.5, a quarter is about the old 8.2. It only raises the score, never lowers it. The deck name is not read. The setup line now says the turn 2 and turn 3 numbers when they set the score. Checked against tournament results: ranks archetypes a little closer to their win rates (cards alone 0.21 to 0.22, newest set 0.19 to 0.20).
- Ask the odds: each card line can be Any of them (or) or Every one (and). And asks for at least the chosen count of each ticked card together, with the same exact counting; up to 4 cards in all across lines. The add button reads And another card.
- Wording: a tile shows one number when the raw and with search odds match (no more 100-100%); card needs, Stadiums, Supporters, single copies and the search and draw lines read right for 1.
- Grade check: 132 tournament lists, 29 moved, all up (16 by less than 0.05, 10 by 0.1, 3 by 0.2). Iron Thorns 7.4 to 7.5. Baseline updated.

# RdyDeck 2.6.5 (build 85): easier to start, easier on phones (14 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v85) and CHANGES.md.

- Paste and go: pasting or dropping a full list into Import a deck grades it on its own, about 0.7 seconds later, and opens the Grade tab. Only a paste or a drop starts it, never typing, and only when every line reads and the count is right (60, or 40 for prerelease); a half list or a list with unread lines waits for Import and save as before. Editing the list or the name in that moment cancels it. A list from a shared link still waits for the player. The name is optional now: a blank name becomes the deck's archetype, else its main attacker, else My deck, with a number added if the name is taken. The name still never touches the grade. Import and save and starter decks also land on the grade now.
- Try a sample deck: the empty home screen button (shown before any deck is saved; with saved decks, home shows Starter decks instead) now reads Try a sample deck, with a line naming the deck (the most played deck's top list in the weekly data, Mega Rayquaza today) and it opens on the grade. A first visit's tour opens with Paste my list, Try a sample deck and Take the tour.
- Top fixes: the top of each grade lists up to three fixes, taken only from what the grader and Upgrades already found, in this order: rules problems, critical findings, swaps that raise the grade, other findings, swaps that raise Synergy or Power. Each one jumps to its section. A swap that cuts the main attacker or its line (Auto pick, the player's pick, Toolbox picks) is never listed, the same keep rule as Upgrades. Nothing found means no box.
- Phone pass, checked at 360px in a desktop browser: no sideways scrolling or cut text on home, import, grade, odds, cards, hand, drills, notes, game, settings, starters, help, builder, tournament log, backup, what's new and the tour. Taps raised to at least 44px on phones and touch screens: the deck card's More button, the About FAQ, the footer links and Credits, the Odds How many picker, and the deck builder's kind filter, card thumbnails and add buttons. Long deck names wrap on the home card instead of cutting off. Not checked on a real phone.
- Grade check: 132 tournament lists, no grade moved.

# RdyDeck 2.6.4 (build 84): AdSense site check (14 Nov 2026)

Changed files: index.html, 404.html, sw.js (cache prize-trainer-v84) and CHANGES.md.

- Home page head now carries the AdSense site verification tag (google-adsense-account, publisher id from ads.txt). Ads stay off: the ad code is still not loaded and PT_ADS.client is still the placeholder.
- The not found page links Deck guides, How grading works, FAQ, About and Contact, so no page is a dead end for the reviewer.
- Checked and already fine: ads.txt, robots.txt, the home page's plain links and About text, unique titles and descriptions on every page, no empty ad slots.

# RdyDeck 2.6.3 (build 83): deck guides and content pages (14 Nov 2026)

Changed files: 9 new deck-*.html guides, meta-decks.html, how-grading-works.html, faq.html, about.html, contact.html, build-pages.mjs, deck-guides.json, .github/pages/ (sources for the hand-written pages), privacy.html, terms.html, the 4 guide pages, index.html, sitemap.xml, sw.js (cache prize-trainer-v83) and CHANGES.md.

- For AdSense's content review: plain HTML pages that read without running the app. Deck guides for the 9 top decks (core list, game plan, key cards, matchups, how RdyDeck grades it) and an index, built by build-pages.mjs from deck-guides.json and the data files already in the repo; no new Limitless requests. How grading works, FAQ, About and Contact are written in .github/pages and built by the same script.
- Privacy policy (effective Nov 14): discloses Cloudflare Web Analytics, on since Nov 13.
- Linked from the app's About section, every guide page footer and sitemap.xml.

# RdyDeck 2.6.2 (build 82): pick the main attacker, or Toolbox (14 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v82) and CHANGES.md.

- Mason's ask after the 2.6.1 name fix: a slot to say which Pokemon the deck attacks with, or that it is a toolbox deck, instead of the grade guessing from a name. New Main attacker section on the Grade tab, right under Fix first: Auto (the grade's own read of the cards, named), each Pokemon in the list with an attack that nothing else in the list evolves from (hardest hitters first), and Toolbox. Saved with the deck (deck.atk); Duplicate keeps it; a backup keeps it.
- What follows the pick: the How it plays plan (Main attacker, or Attackers for Toolbox), the Upgrades keep list (the picked attacker and its line are never cut, plus the Auto pick), and the Odds and Hand practice attacker line.
- What the grade does with it: a pick moves the grade only when it is a real attacker, hitting for at least half of what the list's hardest hitter does, or for Toolbox, 3 or more of those. A weaker pick keeps the Auto grade and adds a finding that says so. Found in the sweep: before this rule, naming a one-prize tech (Psyduck in Lopunny, Budew in Mega Starmie) as the main attacker gave the deck the one-prize prize trade and lifted it up to 0.2. The hardest hit the grade counts and the toolbox bonus still come from the cards. A main attacker the player set gets the Crustle style wall bonus only with 2 or more copies.
- The player's own deck name is out of grading entirely now: the Upgrades keep list no longer reads it either; the pick replaces it.
- Grade history: setting the pick is its own reason ("You set the main attacker to X", "You set it as a toolbox deck", "back to Auto"), counted as your change. The grade cache keys on the pick.
- A pick whose Pokemon leaves the list falls back to Auto, with a note under the menu; an unknown or non-text value reads as Auto.
- Grade check: no grade moved (Auto is the old behaviour).

# RdyDeck 2.6.1 (build 81): a deck's name no longer changes its grade (14 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v81), CHANGES.md and tests/grade-baseline.json.

- Viewer report: a deck graded Synergy 7.2 named "Bolt" and 7.7 renamed "Slop", with no card changed. Cause: since v53 the grade picked the main attacker from the player's own deck name first ("Bolt" calls out Raging Bolt ex), and the main attacker feeds Power, the Trainer check and Focus. Fix: the name used for that pick is now the meta deck the cards match in matchups.json (or the one picked under Against the meta), never the player's name. With no match, the attacker comes from the list alone. Upgrades still never cut a Pokemon the player's own name calls out.
- Same kind of leak, found in the sweep: the same card on two lines (two printings, as TCG Live exports them, or a repeated line) was graded as two cards, so 2 + 2 Iono counted as two 2-ofs. A top list split that way dropped as far as 7.8 to 4.5. Rows now merge before grading: a Trainer or Energy by name, a Pokemon only when everything the grade reads matches, so two different Pokemon with one name stay apart.
- Checked and clean: card order (shuffled lists grade the same), and every top list renamed "Slop", "Bolt", "Meowth", "Fezandipiti", "Dusknoir" or left blank, or split over two lines, now grades the same as under its own name.
- The attacker reason now says which meta deck the list plays as, not that the deck is named for it.
- Grade check: one list moved, Archaludon (Moujii's Dojo, 4th) 8.3 to 8.1 (Power 8.31 to 8.05). Archaludon is not a tracked meta deck, so the list alone picks Metagross as the attacker; its grade used to rest on being named "Archaludon".

# RdyDeck 2.6 (build 80): what top lists run, in the deck builder (13 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v80), CHANGES.md, refresh-matchups.mjs, new meta-cards.mjs, .github/workflows/refresh-data.yml, and new data files meta-cards.json and .github/cards-cache.json.

- New data, meta-cards.json: the weekly refresh already reads every big Limitless online event in the window (standings and pairings) for matchups.json. It now also keeps, per deck and event, how many lists run each card and at what count, the top quarter of each event apart (at least the top 16), and each card's record against the event's most played decks. meta-cards.json sums them over the window: about 150 events since 30th Celebration came out, against 8 events and 128 top lists in builder.json. A deck's cards come from its top lists since the newest set came out when it has 24 or more, else from the whole window.
- Deck builder, What top lists run (for the meta deck the list is built from or looks like):
  - Cards: core (75% or more of top lists run it) and flex, each with the counts top lists run ("82% run 2, 18% run 3") and the list's own count, or a button to add the usual count.
  - Matchups: pick one of the most played decks to see cards whose lists won more often against it than lists without them, with both win rates and match counts. A card shows only with 25 or more matches each way, 3 points or more better, and an edge unlikely to be chance alone.
  - Trends: cards whose share of the deck's lists moved by 10 points or more, the last two weeks against before.
- Count checks: a count under 5% of the deck's top lists run is flagged with a button to make it the usual count, and cards under 5% of them run are named. The sentence under each card in the list says how many top lists run it and how many run the list's count.
- Data reads: the same Limitless requests as before for new events. Events read before 2.6 are read once more for their card data, newest first: 10 a week in the weekly run, or up to 150 a run with the new cards_only option (5 seconds apart, matchups.json left alone), stopping early if Limitless reports a rate limit near its end, or at the first 429. The one-time pull on 13 Nov read all 147 events in 294 requests over 26 minutes; Limitless sent no rate limit headers and no 429. Techs leave out cards that more than 60% of lists run (staples, not techs).
- Not the grade: the grade and the Upgrades section keep reading builder.json and matchups.json, so no grade or upgrade moves. Grade check: no grade moved.

# RdyDeck 2.5.6 (build 79): two different cards with one name each get their own data (13 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v79), CHANGES.md, tests/grade-cards.json.gz and tests/grade-baseline.json.

- A list can run two different cards with the same name, such as Greninja ex from TWM (Shinobi Blade) and from 30C (Stealthy Slash). Card data was looked up by name, so every line of that name got one printing's data and the grade read only one of the cards. 10 of the 132 top lists do this (Greninja ex, Riolu, Dunsparce, Abra, Applin).
- Fix: lines are read in layers, each holding at most one printing of each name, so every printing gets its own data. A printing that can't be read keeps the data of the first one. Saved decks read their card data again once (ENRICH_VER 19).
- Checked: in all 10 lists each printing now has its own attacks. The main and backup card sources now grade all 132 top lists the same (one list differed before).
- Grade check: 1 list moved. Greninja (Rare Candy Club Showdown #51, 2nd) stays 8.1; Synergy 7.32 to 7.55, now that TWM Greninja ex's Shinobi Blade is read. The new lookups were recorded from a local copy of pokemon-tcg-data, checked first against the saved answers: it gave the same cards for every set it holds, and older sets came from the saved answers.

# RdyDeck 2.5.5 (build 78): card traits checked across every source and import format (13 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v78), CHANGES.md, build-cards.mjs, cards.json and tests/grade-cards.json.gz.

- A hunt for bugs like the Tera and Telepathic {P} Energy ones. Every legal card (3,243 printings) was read the way the app reads it, from pokemontcg.io and from TCGdex (its own card files, read 13 Nov 2026), and compared trait by trait: Tera, Ancient, Future, ex, Mega, ACE SPEC, Trainer kind, Basic or Special Energy, stage, what it evolves from, type and regulation mark. All 132 top lists were graded from each source, in Limitless and TCG Live spelling, and through a saved deck and back.
- Backup card source: 30th Celebration (30C) and Mega Evolution Energy (MEE) had no TCGdex set, and 30th Celebration numbers were not padded, so those cards were read by name from another printing (Mew ex with Restart in place of Memory Helix, the wrong Zekrom, Reshiram, Unown and Greninja ex). 30C Classic Collection cards are tried too. When a card is read by name, the newest printing now really comes first (30th Celebration, Mega promos, MEE). 14 top lists graded differently from the backup source, by up to 0.3 (Slowking 8.5 to 8.2). Now 1 does, for the reason under Not fixed.
- TCGdex gaps filled from pokemon-tcg-data: what 33 Pokemon evolve from (30th Celebration Toxtricity, Lucario, Gholdengo, Kommo-o and others) and the text of 28 Trainers and Special Energy (Delta Reign's Aarune, Emcee's Hype, Legendary Pyroduct, Custom Vest, Tasty Rice Ball and others, 30th Celebration Ultra Ball, Bubbly Water, Growing Grass and Nitro Fire Energy). Without text these graded as doing nothing.
- pokemontcg.io mistakes: Delta Reign's Bubbly Water, Growing Grass and Nitro Fire Energy have no subtype, so the grade left them out of Trainer and Energy checks; any Energy without one is now read from its name. Adventure Lantern is listed as a Pokemon Tool but is an Item; a "Tool" whose text never attaches it now counts as an Item. Mankey (PBL 42) and Mega Chandelure ex had no stage; Zoroark (30C) had nothing to evolve from; Archen evolved from "Antiuqe Plume Fossil". "Nidoran ♀" and "Nidoran♀" are now one name.
- Import: TCG Live promo codes PR-SV and PR-ME are read as SVP and MEP, in pasted lists and saved decks.
- Deck builder (cards.json, build-cards.mjs): the same fixes, plus Antique Cover Fossil listed as BLK 60 (that number is Escavalier); it is BLK 80.
- Not fixed, a product call: when a list runs two different cards with the same name (Greninja ex from TWM and 30C, Riolu from MEG and PRE, Dunsparce, Abra, Applin), the grade reads only one of them. 10 of the 132 top lists do this.
- Not fixed, harmless: TCGdex leaves out many Weaknesses and Retreat Costs; neither moves a grade.
- Grade check: no grade moved. The saved card data gained the new TCGdex lookups (as not found, like every TCGdex entry there).

# RdyDeck 2.5.4 (build 77): Tera, Ancient and Future marks from every card source (13 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v77) and CHANGES.md.

- A viewer's list ran 4 Tera Pokemon, yet the grade said Glass Trumpet and Area Zero Underdepths "need Tera Pokemon, and the list runs none". Cause: when pokemontcg.io can't be reached, the app reads cards from TCGdex, and TCGdex cards carry no Tera, Ancient or Future mark. The same happened when a card was read by name and the newest printing of that name is not a Tera one (30th Celebration's Pikachu ex, say).
- Fix: the app now carries the Tera, Ancient and Future mark of every Pokemon and Trainer printing in the Scarlet and Violet and Mega Evolution sets (pokemon-tcg-data: 146 Tera, 73 Ancient, 70 Future printings) and adds a missing mark from the list's own set and number. A card from a set the table doesn't cover goes by its name, but only where every printing of that name agrees. Saved decks and backups are repaired when they load. TCGdex cards named "Radiant ..." are now marked Radiant too (a Rule Box).
- Checked: all 132 top lists graded with these marks removed, as TCGdex gives them. 15 moved, by up to 0.4 (Basic Box 8.9 to 8.5, Raging Bolt Ogerpon 8.6 to 8.2, Mega Rayquaza 7.8 to 7.4), all from Glass Trumpet or Area Zero Underdepths. With the fix all 132 come back exactly. Other card-type checks were reviewed: stages, ex, Mega, ACE SPEC, Trainer kinds and Basic or Special Energy already read the same from both sources.
- Grade check: no grade moved.

# RdyDeck 2.5.3 (build 76): card names read the same from every source (12 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v76), CHANGES.md, tests/grade-lists.json and tests/grade-baseline.json.

- An audit after the Telepathic {P} Energy report graded all 131 top lists twice: as Limitless writes them and as Pokemon TCG Live or a phone writes them. Energy written as symbols ("Basic {G} Energy", "Rocky {F} Energy") and curly apostrophes ("N’s Zoroark ex", "Boss’s Orders") moved the grade, Synergy, Power or Upgrades on 32 of them, by up to 3.2 points (N's Zoroark 8.4 to 5.2). Grass and Lightning lists lost Power because their Energy was not counted; lists with apostrophes in Pokemon names lost Synergy.
- Fix: every list is read into one spelling at import (symbols to type words, "Basic Psychic Energy" to "Psychic Energy", curly apostrophes to straight), and saved decks and backups are moved to it when they load. After the fix, all 131 lists grade exactly the same both ways.
- Checked with no change needed: accents (Poke Pad, Pokemon Catcher), "Basic Psychic Energy" written out, and lists typed all in lowercase.
- Not checked: set codes that only Pokemon TCG Live uses (promo codes, for one) could not be looked up here, since the card API is blocked from this machine. A code the app does not know falls back to the card's name.
- Grade check: list 132 (an N's Zoroark list in TCG Live spelling) grades 8.4, the same as the Limitless spelling. No other grade moved.

# RdyDeck 2.5.2 (build 75): daily deck changes, Upgrades keep the attacker, reprint check, {P} Energy names (12 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v75), CHANGES.md and puzzle/daily.json.

- Daily challenge: the deck changes each day. From #5 (13 Nov 2026) each day takes the next of 40 decks, the best placed list of each archetype in tests/grade-lists.json, then the Charizard ex Pidgeot ex list, and around again. Days before #5 keep the Charizard list. Home names today's deck. A game that runs past midnight keeps the deck and shuffle it was dealt.
- Upgrades never cut the deck's main attacker, the Pokemon it evolves from, or a Pokemon the deck's own name calls out, even when the deck matches the wrong archetype. Of the 130 top lists, two had such a swap before (Raging Bolt Ogerpon cut Raging Bolt ex, Festival Lead cut Dipplin); none do now. No other list's swaps changed.
- The grade line says what Fix first holds ("Fix first shows the one problem found") instead of "One change would make it stronger". When no one-card swap helps, Upgrades says what Fix first lists needs more than one card changed.
- Reprint check: a name with more than 250 printings on pokemontcg.io (Pikachu, say) is read page by page, up to 1,000, so a legal reprint past the first page counts. The TCGdex backup checks a Pokemon's 8 newest printings instead of 3, since newer ones can have other attacks. Old printings of legal reprints still count as legal.
- Energy written with a type symbol, the way Pokemon TCG Live exports it ("Telepathic {P} Energy"), now matches the played list, which spells the type out ("Telepathic Psychic Energy"). Before, the grade said no winning list runs it (19 of the 128 do) and took points off for each copy, and Upgrades could suggest cutting it. A viewer found this on a Psychic list with Legacy Energy. The Alakazam Dusknoir top list with its Telepathic Energy written as {P} graded 7.9 with that flag; it now grades 8.1, the same as written out.
- The "Worth fixing" and "Stops the deck" tags have a real space before them, so copied text no longer reads "runsWorth fixing".
- Daily puzzle: 125 new boards after the first 120, which stay exactly as they were. The pack now runs to 11 Jul 2027 (245 days, 35 whole weeks).
- No grade moved in the grade check.

# RdyDeck 2.5.1 (build 74): bug hunt fixes (12 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v74, cards.json and builder.json saved on install) and CHANGES.md.

Import and edit
- The line under the list says how many lines were not read, and turns red when a line was skipped or the count is off. Before, a skipped line vanished and the line stayed green.
- "x3 Ultra Ball" reads as 3 Ultra Ball. A "0 Ultra Ball" line counts as not read.
- A card read by its own set and number keeps its data when it sits under the wrong section header. Before, the header wiped the card data and the card counted as a Pokemon.

Grade
- Expanded decks no longer get the Standard "no winning list runs" Trainer cost. The draw check still applies to every format.
- A grade made before the Trainer data (builder.json) loaded is no longer reused after it loads.
- Fix first says "The problem that costs you the most" when there is one.

Grade history
- "Held at this grade until the list is legal" and the legality reason follow the rotation hold. Before, they followed the deck building rules check, so a real hold read as "card data read again".
- A change in the Trainer data reads as a results update.

Daily, builder, saved data
- A daily challenge that runs past midnight is scored to the day it was dealt. The Share buttons share the day you played.
- Update from the deck builder records an edit log version, clears old Hand, Goldfish and drill deals, and asks again under Against the meta when the list changed. A new deck from the builder starts its edit log.
- Deck builder card search works offline from the first visit: cards.json and builder.json are saved when the app installs.
- Saved data in a bad shape no longer stops home from drawing. Bad decks are dropped.
- Clear all data also clears the deck builder draft and the Against the meta picks.
- Deck builder counts say "1 card", not "1 cards".

# RdyDeck 2.5 (build 73): upgrade suggestions, matchup chart, grade history, Trainers count more (12 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v73), CHANGES.md, builder.json, builder-data.mjs, tests/grade-check.mjs and tests/grade-played.json.

Added
- Upgrade suggestions: under Fix first, up to 3 one-card swaps that raise the grade, each checked by grading the changed list, plus all of them together. Cards to add come from what the deck's top lists run.
- Matchup chart: the five most played decks, each marked Favored, Even or Unfavored from tournament results.
- Grade history: each saved deck keeps its past grades on the device, with why each one moved (your edit, new results or an app update).

Grade
- Each copy of a Trainer or Special Energy that none of the top lists in builder.json runs costs a little (capped), and those cards are labeled Weak. A list with fewer than 6 cards or Abilities that draw costs more. None of the 128 top lists moves. builder.json gains a played list for this, and the grade check pins it in tests/grade-played.json.
- Matching never picks the Other bucket, so a Mega Rayquaza list no longer shows as Other under Against the meta. Its grade already used Mega Rayquaza's results.

# RdyDeck 2.4.3 (build 72): grades always finish, home buttons fit, puzzle on desktop (12 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v72) and CHANGES.md.

- A grade never waits more than 6 seconds. After that it shows from what has loaded. Before, a home with several decks could sit at Grading for minutes, because card data is read one deck at a time and a deck with a card the APIs can't read asked for a fresh read on every visit.
- Only a deck whose saved card data is out of date waits for a new read. One with a few unreadable cards (a new promo, say) grades from what it has.
- The three home buttons wrap their labels with room at the edges at every width. On wide screens, Import a deck takes its own row in the right column.
- On wide screens the daily puzzle and the update note sit in the right column under the daily challenge. Before, they fell below every deck in the left column.
- The update note on home shows three short lines, with the rest in What's new.

# RdyDeck 2.4.2 (build 71): fixes from the 11 Nov evening audit (12 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v71), CHANGES.md, deck-grader.html, README.md, builder.json, build-cards.mjs, refresh-data.mjs, grade-results.md, puzzle/daily.json, puzzle/engine.js, puzzle/solver.js, puzzle/tools/make-daily.mjs, puzzle/test/screen.cjs, tests/grade-check.mjs, tests/grade-lists.json, tests/grade-baseline.json and .github/workflows/grade-check.yml.

Grade
- No grade shows until the card data, the reprint check and the tournament results have loaded, so a grade never changes after it paints. Home and the Grade tab say Grading until then.
- Old art counts: an older printing of a card stays Standard legal when a reprint with the same name (and, for a Pokemon, the same attacks and Abilities) is legal now. Only a card with no legal printing holds a deck at 4.9.
- An average tournament record now scores 8.0 on results, down from 8.5, so an average deck no longer reads as Tournament-ready on its record alone.
- When an edit takes out the Pokemon the deck picked under Against the meta is built on, the Grade tab asks which deck it is now. Until it is answered, the grade leaves results out.
- The sum under the grade adds up as written, the results line shows the win rate the score used and its date, and an archetype named for no Pokemon (Basic Box, Festival Lead) asks for its two most played Pokemon before a deck can borrow its results.
- "How the grade works" and the Deck Grader page describe the results part.
- Trainer labels: Iono and Judge count as draw, switch and recovery cards count as crowded past 4 and 3, Rare Candy needs the line's Basic, Radiant Pokemon count for Poke Pad, Jet Energy counts as switching, a card RdyDeck can't read gets no label, and the header counts a weak ACE SPEC.

Puzzle
- The game ends when either side takes its last Prize card; both at once is Sudden Death, not a win. An Energy RdyDeck can't read no longer counts as paid. The goal line keeps the starting Prize count.
- Boards from Nov 13 on were checked again: 8 that no longer worked and 21 surplus boards were replaced, and the week runs easy Monday and Tuesday, medium midweek, hard at the weekend. Nov 9 to 12 are unchanged.

Other
- The Goldfish summary scores the opening line picked on the Hand tab, with clearer captions.
- Dialogs are solid from their first frame, long names like Charmander fit a prize slot, and a stray marker at the bottom of the page is gone.
- The deck row's play button says Prizes.
- Deck builder: a meta deck's core keeps its usual counts, Add line tops up a line already started, and the Energy check reads each Pokemon's main attack.
- The Odds subtext and the Log a match Notes hint read clearly.

Checks
- grade-check grades each list twice, checks the sum under the grade, and adds two test lists: an illegal card (4.9) and an old printing with a legal reprint (graded as legal).
- Grades on the 128 top lists fall 0.1 to 0.3 from the new results midpoint; nothing else moved. Rank match with win rates: +0.79 all results (was +0.81), +0.49 since Delta Reign (was +0.48).
- CI runs the puzzle tests too.

# RdyDeck 2.4.1 (build 70): trainer fit labels (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v70) and CHANGES.md.

Grade
- A Trainers section on the Grade tab, ACE SPEC first. Each Trainer and Special Energy gets a label (Key, Good, Weak or Does nothing) and a one-line reason, read from its card text and the job it does in the list. Weak and Does nothing cards get a swap idea. It explains Synergy and does not change the grade.

Checks
- Checked on the 128 top lists: no grade moved. Labels on those lists are mostly Key and Good, with one Weak and no Does nothing.

# RdyDeck 2.4 (build 69): grades track tournament results (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v69), CHANGES.md, matchups.json, refresh-matchups.mjs, grade-results.md, tests/grade-check.mjs, tests/grade-baseline.json, tests/grade-matchups.json and .github/workflows/refresh-data.yml.

Grade
- Part of the grade comes from tournament results. When a deck plays the named Pokemon of an archetype in matchups.json, up to 60% of the grade comes from that archetype's online win rate and finishes, more as games add up, with games since the newest set counted three times. A list held at the legality cap, a broken list, Expanded and prerelease get none. The grade explanation says how much and why, and the deck picked under Against the meta is the one used.
- Setup speed counts draw engines: a Pokemon with a once-a-turn draw or search Ability adds up to 1 point, and a Stage 2 line whose middle stage draws every turn is no longer marked slow.
- Damage counts what the deck reaches in a normal game. A hit that needs a full Bench, many Energy or a condition counts at its midpoint, and the finding says so.
- matchups.json adds each deck's results since the newest set.

Checks
- The weekly data job writes grade-results.md: how well grades rank archetypes by online win rate, from cards alone and as shown.
- The grade check reads a pinned tests/grade-matchups.json, so the weekly refresh cannot move the baseline.
- Checked on the 128 top lists: grades now rank archetypes by win rate at +0.81 (Spearman), up from -0.10 in 2.3 (+0.21 from cards alone; the shown grade uses the same results, so that number flatters it). On results since Delta Reign only, a grade built from older results ranks archetypes better than cards alone (+0.33 against +0.18, 18 archetypes; data is still thin).
- Biggest moves: Alakazam Dusknoir 9.3 to 8.3, Ethan's Typhlosion 9.3 to 8.3, Greninja 9.1 to 8.4, Festival Lead 9.3 to 8.7, Mew Box 8.9 to 8.3, Mega Rayquaza 8.6 to 8.0; Lopunny Dudunsparce 6.9 to 7.8, Dragapult Dudunsparce 8.4 to 9.2, Crustle 8.3 to 9.0, Dragapult 8.4 to 9.0.

# RdyDeck 2.3 (build 68): daily puzzle, deck builder, MEP promo fix and a What's new log (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v68, adds the puzzle files, and builder.json and cards.json to the network-first data line), CHANGES.md, tests/grade-baseline.json, the puzzle folder (engine, solver, card reader, puzzle pack, tools and checks), and for the deck builder build-cards.mjs, builder-data.mjs, cards.json, builder.json, refresh-data.mjs and .github/workflows/refresh-data.yml.

Daily puzzle

- A Daily puzzle card on home, under the Daily challenge: one board a day, the same for everyone, from two top tournament lists. You can win this turn if you find the line.
- Every card can be tapped to read it. Plays you can't make right now are listed with the reason.
- Undo and Start over are free. Your first finished try is your score; looking at the answer first counts as a try.
- The number is your own: your first day played is your puzzle #1, then one more each day you play. The card shows how many you solved of how many you played, wins in a row and days in a row, all kept on this device. Share sends your number, result and streak; the board itself is the same for everyone that day.
- Strict: a line that draws, flips or uses a card you can't see never counts as a win, since it isn't sure.
- 120 boards made ahead of time and checked by the solver, easier early in the week and harder at the weekend. The pack starts on Monday 9 Nov 2026 (PUZZLE_EPOCH) so the week lines up: release night, Wednesday 11 Nov, opens board 3; the pack lasts until mid March.

Deck builder
- A new screen, Build a deck on home. Search every Standard legal card (cards.json, rebuilt weekly from pokemon-tcg-data).
- Start from a meta deck's core (cards at least 75% of its top lists run), a Pokémon's evolution line, a saved deck, a pasted list or nothing.
- Checks: 60 cards, 4 copies, 1 ACE SPEC, 1 Radiant, a Basic, evolution lines, Energy for the main attack.
- Suggestions come from builder.json, what each meta deck's top quarter of lists runs, rebuilt by the weekly refresh.
- Save and grade uses the same steps as Import, then opens the grade. The draft is kept on the device.

Fixes and the update log
- Fixed: a card whose printing is not in the card database yet (like MEP 38 Charmander) is shown as not confirmed instead of capping a legal deck at 4.9. Of the 128 top lists, only Mega Charizard X moves, 4.9 to 8.8.
- What's new: Settings has a What's new row with a short log of the latest update. Someone who used an older version also sees a small Updated card on home once; a new user never does. Edit WHATS_NEW in index.html each release: a 2.x release lists "Added:" and "Fixed:" lines, each with a short description, a 2.x.y release lists short items only.
- Version shown in the app is v2.3 (PT_VERSION), build 68 (PT_BUILD), matching the sw.js cache.

# RdyDeck 2.2 (build 67): why each grade is what it is, play rules in Hand and Goldfish, deck order on home, audit fixes, a grade check and the old address redirect (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v67), CHANGES.md, deck-grader.html, opening-odds.html, prize-trainer.html, rotation.html, terms.html, privacy.html, tests/ and .github/workflows/grade-check.yml, plus the audit fixes' files (404.html, offline.html, manifest.json, guide pages, sitemap.xml, update-sitemap.mjs, README.md, .github/workflows/refresh-data.yml).

Grade
- Synergy and Power each show why: the parts that make up the number and what moved it, so a 5.3 or an 8.6 can be read line by line.
- Card text that writes Energy as symbols (TCGdex uses {D} for Darkness and so on) is spelled out before grading. Before, the live app missed text like Munkidori's Adrena-Brain, which needs Darkness Energy, and flagged those Energy as doing nothing. Saved decks are read again once.
- Energy that a Supporter or Item needs (Crispin, an Energy search) counts as used, so a mixed Energy line that feeds a Trainer is not flagged.
- A multi-prize Pokemon kept for an Ability that draws, searches or speeds up Energy (Mega Kangaskhan ex in Slowking) is treated as an engine: one note on moving it out before it is Knocked Out, and a small prize cost, instead of a fix.
- The grade explanation says how the math works: Synergy times Power divided by 10, with the fit part of Synergy pulling the grade down only when the list is loose.
- A card named without a set that turns out not to be legal now caps the grade at 4.9 once the legality check has run, like any other card.
- One Rare Candy counts as half a way into a Stage 2, not none.
- Checked on the 128 top lists: Slowking lists go from 8.3 to 8.6.

Hand and Goldfish
- Cards can only be played the way their text allows: an attack or Tool that needs Energy says so, Jumbo Ice Cream needs its 3 Energy, and cards no longer go straight to the discard.
- Copies with the same name are numbered and show their Energy, Tool and the turn they came into play.
- In the Hand tab's Turn 1 line, a Basic can be tapped to set it up as Active or on the Bench.
- The odds tiles say which hands they cover: any opening hand, or this one.

Decks
- The Cards tab has an Edit list button.
- Each deck's menu on home has Move to the top, Move up, Move down and Move to the bottom. The order is kept on this device.
- With more than 8 decks, home shows the first 8 with Show all, plus a Find a deck box and a sort (Your order, Best grade, Name).

Audit fixes (branch audit-fixes)
- Tournament log: a best of three records prizes taken and given for each game, and the totals and averages count every game played ("10 taken, 8 given in 2 games"). Labels say "a game". A best of three saved before this counts its last game only.
- Prize games: a Session History row opens that game, with its score, time and prizes, and the notes on missed cards can be edited there. "Notes saved" shows under the note being typed and stays until the next keystroke.
- Layout: long card names like Lillie's Determination no longer break mid-word, time per guess stays on one row, and the prize result badge sits clear of the HP.
- Offline: the service worker no longer keeps error pages, keeps the guide pages, icons and data files for offline use, and blocks one more ad host. The offline page has an Open RdyDeck button. The manifest has an id (same app identity as before).
- Guide pages: register the service worker, link the manifest, and carry Twitter title and description tags. The 404 page's links also work on the GitHub Pages copy.
- Scripts: the sitemap script fails loudly instead of writing a bad sitemap (sitemap dates refreshed), the data refresh job pulls before it pushes, the README points at the right script path, and the deck cover picker handles quotes in names.

Release checks
- A grade check on GitHub Actions grades the 128 top lists on every push and fails if any grade moves, with the card data frozen so only a code change can move one. Run it by hand with `node tests/grade-check.mjs`.
- The old GitHub Pages address sends visitors to the same page on rdydeck.com (guide pages, Terms, Privacy and 404 at once; the app already did this for anyone with nothing saved). It keeps serving the files, since rdydeck.com reads them from there.

# RdyDeck 2.1.1 (build 66): Rare Candy needs the Basic (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v66), CHANGES.md.

Grade
- Rare Candy skips the Stage 1, never the Basic. When a Stage 2's Stage 1 is not in the list, the app now reads the Stage 1 card once (TCGdex first, then pokemontcg.io) to learn which Basic the line starts from. If that Basic is not in the list either, the Stage 2 is marked as never reaching the board, under Fix first, and it no longer counts as an attacker for Power.
- Saved decks are read again once to store that Basic.
- Checked on the 128 top 16 lists: no grade changes (every winning list runs its Basics). A random pile with Mega Meganium ex and Grand Tree but no Chikorita goes from 4.1 to 2.8.

# RdyDeck 2.1 (build 65): Trainers, Special Energy and the ACE SPEC in the grade, a tighter Synergy and Power, delete deck in the deck menus, and Against the meta over two sets (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v65), CHANGES.md, matchups.json, refresh-matchups.mjs, .github/workflows/refresh-data.yml, .github/matchups-cache.json.

Decks
- Delete deck is now the last row of the deck menu on home and of a new menu on the deck page header, next to Hide or Show, behind one confirm. It no longer sits at the bottom of Game modes.

Against the meta
- The matchup stats cover the last two sets, from the day the older one came out (now the 30th Celebration), and roll forward when a new set comes out. The page says which set the window starts at.
- Every deck with 10 or more lists since the newest set keeps a row, and the opponents are the decks played most since that set came out.
- The weekly job keeps events it already read when it has to stop, reads at a slower pace, and a manual backfill can read up to 150 events at once.

Grade
- Every Trainer and Special Energy is checked against the rest of the list, from its own card text. A card that needs something the list does not run (Glass Trumpet or Area Zero Underdepths with no Tera Pokemon, Hyper Aroma with no Stage 1, Team Rocket's Energy with no Team Rocket's Pokemon) shows under Fix first and lowers Synergy.
- An evolution deck with 3 or fewer cards that find Pokemon, or any deck with fewer than 7 Supporters, gets a warning.
- The ACE SPEC gets its own line under How it plays: what it does and whether it works with the list. A list with no ACE SPEC, or one whose ACE SPEC has nothing to work with, gets a warning and a lower grade. A list with 2 or more is already marked not legal above the grade; the line now names the cards to cut down to one. When the list has a clear hole (nothing pulls up a Benched Pokemon, very few ways to find Pokemon or draw), the line can name an ACE SPEC that fills it, as a suggestion only.
- Secret Box no longer counts as a way to find Pokemon (its "Pokemon Tool" was read as a Pokemon). This also fixes the odds for lists that run it.
- Saved decks are read again once to store Special Energy text.
- Synergy now also measures how tightly the list fits together, from the cards themselves: how many Energy types the real attackers need, how much of the Energy each attacker can use, how many Pokemon lines the list spreads over, Basic Energy nothing uses, and how many Trainers and Pokemon are single copies. Pairs that work together (Rare Candy into a Stage 2, a copier) count in its favor. A toolbox deck spreads on purpose, so its spread counts half. When the fit holds a list back, How it plays says why in one line.
- The overall grade only feels the fit once it falls below what most winning lists reach, so focused lists keep their grades and random piles drop.
- Checked on the top 16 lists from the last 8 Limitless events (128 lists): Synergy now runs from 5.7 to 10 (median 8.4, 6 lists at 10, was 127 at 10). Overall grades: 2 lists move, by 0.1 and 0.3. No new warnings. A random 60 card pile that graded 8.4 now grades 5.4.
- Power counts only attackers that can reach the board: every Pokemon a card evolves from has to be in the list, or the list runs 2 or more Rare Candy for a Stage 2 whose Stage 1 is missing. An Ability like Mew ex's Memory Helix borrows attacks only from Pokemon that can reach the Bench, and a spread engine counts only from cards that can reach the board.
- An attack counts only when the list runs as many Energy cards of each type as it asks for. A Special Energy that works only on some Pokemon (Prism Energy on Basic Pokemon, Neo Upper Energy on Stage 2, Team Rocket's Energy on Team Rocket's Pokemon) counts only for those.
- The hardest hit counts for less when the list runs few Energy that attacker can use for it (a warning names it), and when it rests on one copy with no attacker close behind (a warning names it, except in decks with 3 or more other strong attackers).
- Eevee ex (Rainbow DNA) now counts as the Eevee that Pokemon ex like Jolteon ex evolve from. Before, a list with Eevee ex and Jolteon ex was told Jolteon ex could never reach the board.
- Checked on the same 128 lists: Power is unchanged in range (6.6 to 9.3, median 8.6). Overall grades: 7 lists move. One Mega Rayquaza list goes from 6.8 to 8.6 (the Eevee ex fix), five Team Rocket's Honchkrow lists go from 8.6 to 8.5, and one Mega Charizard X list goes from 9.1 to 8.8 (its Latias ex, run for its Ability, no longer counts as an attacker it cannot power). Random 60 card piles now score 3.4 to 8.1 on Power (were 6.7 to 8.6) and 0.3 to 4.1 overall.

# RdyDeck 2.0.3 (build 64): deck strength from tournament finishes, and no grade cliff at the one-shot line (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v64, the build number), refresh-matchups.mjs, CHANGES.md.

Version
- Settings shows RdyDeck v2.0.3.

Against the meta
- The weekly data job now keeps how high every list finished in each Limitless online event, not just its match record: per deck, its lists, their average finish, and how many made the top 8, top 16 and top 10%. Events already read are read once more for their standings, a few a week, so no request goes beyond the usual budget. Nothing is scraped; it is the same public play API.
- Each deck gets a strength rank that counts its win rate and its finishes together. High finishes count by their square, so a top 10% list weighs far more than one in the middle. Decks with few results are pulled toward the average, so a few lucky lists do not top the table. "Other" gets no rank.
- The Grade tab shows the rank under the win rate, for example "Strength: 4th of 38 decks", with the average finish and how many lists made the top 16 against what an average deck with as many lists would place. A deck that matches no archetype sees the three strongest decks instead.
- Kept per source like the match records, so in-person results can be added later without changing the app.
- The numbers appear after the next run of the data job.

Grade
- Decks whose main attacker gives up 3 prizes no longer drop sharply when their best hit falls just under the one-shot line. The prize score now slides down as the damage falls, instead of jumping. Mega Lucario goes from 7.4 to 8.2, Lucario Hariyama 7.7 to 8.5, Mega Sharpedo Toxtricity 7.5 to 8.3, Mega Abomasnow 6.9 to 7.2, Mega Greninja 7.0 to 7.3, Mega Starmie and Mega Golisopod 6.6 to 6.8. The warning now says which Pokemon the best hit still one-shots.

# RdyDeck 2.0.2 (build 63): lock, mill and stall decks graded on how they win (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v63, the build number), CHANGES.md.

Version
- Settings shows RdyDeck v2.0.2.

Grade
- The grader now reads what a card does to stop the opponent, from its text: Item, Supporter, Tool and Stadium locks, Abilities turned off (Iron Thorns ex's Initialization, Legendary Pyroduct, Team Rocket's Watchtower), Pokemon that can't attack or retreat, cards milled from the opponent's deck, Energy discarded from their Pokemon, hand disruption, walls that prevent damage (Crustle's Mysterious Rock Inn, Neutralization Zone) and healing. Saved decks are read again once to pick this up.
- Each piece counts by how much it stops, how often it is on (an Ability on the Pokemon that sits Active, the attack the deck uses every turn, a coin flip half the time) and how many copies the list runs. A deck counts as lock, mill or stall only when its lock, mill and wall pieces together are strong enough, so one tech card in an attacking deck changes nothing.
- When that counts for more than the deck's damage, the grade uses it. The damage finding becomes "Low damage, by design", a "Wins by locking" (or milling, or stalling) finding names the biggest piece, and the deck is told to keep that Pokemon Active when the lock only works there. A warning shows when the lock rests on a Pokemon the list runs only 1 or 2 of.
- How it plays opens with "Game plan: Lock" (or Mill, or Stall), listing what the deck stops in plain words.
- Iron Thorns goes from 6.5 to 7.3 and Tyranitar from 7.0 to 8.0. Crustle, Sylveon, Dudunsparce Control, Hydreigon and decks with a lock tech (Dragapult Iron Thorns) grade as before, since their damage already counts for more. No other meta deck's grade moves.

# RdyDeck 2.0.1 (build 62): grade fixes for attacks with conditions, Festival Lead attacking twice and Okidogi, SEO fixes, and meta notes (11 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v62, the build number), check-cards.mjs, deck-grader.html, opening-odds.html, prize-trainer.html, rotation.html, sitemap.xml, .github/workflows/refresh-data.yml, CHANGES.md.
New files: update-sitemap.mjs, og-deck-grader.png, og-opening-odds.png, og-prize-trainer.png, og-rotation.png.

Version
- Settings shows RdyDeck v2.0.1. A batch of fixes on top of 2.0, so a point release rather than 2.1.

Search and sharing
- The deck grader page no longer says RdyDeck does not compare your deck to the meta. It explains Against the meta, and that the stats are for decks like yours, not your exact list.
- Each guide page (deck grader, opening odds, prize trainer, rotation) has its own share image and structured data (page, breadcrumbs, site). The home page adds site and organization data with the logo.
- The home page's search description is shorter, so it is not cut off in results.
- sitemap.xml dates now follow when each page last changed. update-sitemap.mjs sets them from git history, and the Monday data job runs it (it now checks out the full history for that).

In the app
- The Grade tab's note and the Odds tab's note no longer say matchup data is missing. They point to Against the meta on the Grade tab.

Weekly card check
- Basic Energy no longer shows under "Needs a person to check" when its set is missing from TCGdex (10 Fire Energy in a starter list is legal).

Grade
- Attacks that do more damage only under a printed condition now read that condition from the card. Examples: more damage if it moved from your Bench this turn (Mega Lopunny's Gale Thrust), if your opponent's Active already has damage counters (Mega Golisopod's Finishing Blow), if it has extra Energy (Mega Excadrill's Maximum Drilling), if a Stadium is in play, if certain Pokemon are on your Bench, if it has a type of Energy attached, after you played a named Supporter (Team Rocket's Kangaskhan ex), or with Pokemon with an Ability in your discard pile (Dhelmise's Vengeful Anchor). The grade counts the full number only when the list can meet the condition, and the plan says which it counted and why. Every current meta list meets its condition, so these grades stay the same, and the plan now says how (Mega Golisopod's Munkidori moves damage counters onto the Active first).
- An Ability that puts damage counters on the opponent after a cost, in a second sentence, is now read (Mega Greninja's Mortal Shuriken). Mega Greninja goes from 6.9 to 7.0.
- Dipplin's Festival Lead lets it attack twice a turn while Festival Grounds is in play. The grade now counts both attacks when the list runs at least 2 Festival Grounds, and the plan says so. Damage boosts that last the turn or come from a Tool count on both attacks. Festival Lead goes from 8.0 to 9.3.
- An Ability that searches for Energy and attaches it, with the attach in a later part of the sentence (Steven's Metagross ex's X-Boot), now counts as extra Energy. Steven's Metagross grades 9.2 as before.
- A Pokemon whose own Ability adds damage with one type of Energy attached (Okidogi's Adrena-Power, 100 more with Darkness Energy) counts that boost when the list runs Energy that gives the type, Prism Energy included. Okidogi Barbaracle now names Okidogi as the main attacker, not Barbaracle (Barbaracle's Stone Arms attaches the Energy), and the plan says Okidogi hits for 170 with 100 more HP. Grade 8.1 as before.
- Attacks that do more on the next turn (Metagross's Meteor Mash), only before you take a prize (Steelix's Welcoming Tail), on the turn it evolves (Magnezone's Upper Spark) or with enough Energy of a type in play (Raikou's Electro Fall) read those conditions too.
- The main attacker's always-on Abilities now show in the plan, for example Iron Thorns ex's Initialization, which turns off the Abilities of every Pokemon with a Rule Box on both sides while it is Active.
- "Your opponent can't play ACE SPEC cards" Abilities are read (Genesect's ACE Nullifier), with the Pokemon Tool it needs.
- An Ability with a condition printed at its start shows that condition in the plan, for example Thwackey's Boom Boom Groove: "only if your Active Pokemon has the Festival Lead Ability".
- Every other test list and built-in deck grades the same as 2.0, Mega Golisopod and Mega Starmie included. Saved decks re-read once (card data version 13).

# RdyDeck 2.0 (build 61): Against the meta matchup stats, the Android app in the header, and grade fixes for Joltik Box, Alakazam, Slowking and Crustle (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v61, the build number, matchups.json is fetched newest first, like data.json), .github/workflows/refresh-data.yml, README.md, CHANGES.md.
New files: refresh-matchups.mjs. The weekly job adds matchups.json and .github/matchups-cache.json on its first run.

Version numbers
- Versions now read like 2.0. Settings shows RdyDeck v2.0. Feature releases go 2.1, 2.2, and small fixes 2.1.1. The old v1 to v60 releases count as 1.x, the PrizeTrainer era, listed below. A build number keeps counting underneath for the update cache and shows only in feedback mail (build 61).

Header
- The Android app note moved from the bottom of the home screen into the header, as a pill under the logo: "Android app coming soon to Google Play". Hidden inside the Play app. It becomes the Play link once the app is live.

Grade
- A deck named for a Pokemon that sets up with an attack (Joltik's Jolting Charge) leads with its real attackers. Joltik Box names Pikachu ex, says Joltik sets them up, and the "Only 1 Galvantula" warning is gone. Grade 9.1 as before.
- Attacks that count the cards in your hand (Alakazam's Powerful Hand) count a bigger hand when the list runs draw Abilities: 7 cards, plus up to 4 more (11 with Kadabra, Alakazam and Dudunsparce). Alakazam Dudunsparce goes from 7.3 to 8.0 and Alakazam Dusknoir from 8.7 to 9.3. Saved decks re-read once (card data version 12).
- A three-prize Pokemon played for its Ability in a deck whose main attacker gives up one prize (Mega Kangaskhan ex drawing for Slowking or Crustle) gets its own, smaller warning: "A three-prize Pokemon in a one-prize deck". Slowking goes from 7.8 to 8.3 and Crustle from 7.4 to 7.9.
- Every other test list and built-in deck grades the same as v60.

Against the meta
- The Grade tab has a new section, Against the meta, right after Rotation. It finds the deck archetype closest to your list by the Pokemon it plays and shows how that archetype did against each of the most played decks: win rate and number of matches, with an overall record above. You can pick another archetype, and the pick is kept for that deck.
- Rows with fewer than 20 matches are gray, with one line saying they are too few to trust. Every number comes from matchups.json. Credit line: Data: Limitless TCG, linked.
- The numbers come from the Limitless play API (online tournaments of 64 or more players over the last 14 days, from the newest set's release day). Counted the way Limitless counts its own matchup pages: ties are matches but not wins, and mirrors, byes and no-shows are left out.
- refresh-matchups.mjs runs in the Monday job after refresh-data.mjs. It reads each event once and keeps it in .github/matchups-cache.json, reads at most 12 new events a run (about 27 requests, one at a time with a pause), and stops on a rate limit. A failed or thin run keeps last week's file. The page never asks Limitless itself.
- The file keeps every record per source, so in-person results can be added later as a second source. When there is more than one, a second picker shows All results, Online or In person.
- Expanded and prerelease decks show no section. With no file yet, the section is simply not there.
- How the grade works now says the grade itself does not compare you to the metagame, and points to Against the meta.
- Under the record, one line says whether the numbers are for your exact list. Lists that finished in the top 16 are kept as short codes (card names and counts, no set numbers). When your list is one of them card for card, it says so: "This is the same list, card for card, that finished 3rd at (event) on (day)." Otherwise: "These are results for all (deck) lists, not your exact list." No player names are kept.

# 1.x: the PrizeTrainer era (builds v1 to v60)

## v60: the grade reads what every Pokemon's Abilities and attacks do from card text, and Power counts more kinds of decks right (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v60), CHANGES.md.
Not changed: everything else, including data.json, ads.txt, the ad code and Goldfish.

- One reader for card text. Every Pokemon Ability and attack is read sentence by sentence for draw, search, Energy attachment, gusting, switching, damage counters, spread and Bench hits, Item and Ability lock, Energy removal and healing, with what each needs first (Darkness Energy attached, a Pokemon in play, only while Active, only when Knocked Out) and what it costs. New sets grade from their text without hand fixes. Saved decks re-read once (card data version 11).
- The plan says what the main attacker's attack does besides damage ("Phantom Dive also puts 6 damage counters on your opponent's Benched Pokemon in any way you like") and what each Ability does (Munkidori's Adrena-Brain with the Darkness Energy it needs, Lunatone discarding a Basic Fighting Energy to draw 3, Iono's Bellibolt ex attaching Energy as often as you like).
- Both Active Pokemon Energy attacks (Teal Mask Ogerpon ex's Myriad Leaf Shower) count the attack's own cost, one more when the list can attach extra Energy, Wild Growth doubling, and 2 Energy on the opponent's Active. They read 120 before. Ogerpon Meganium goes from 6.7 to 8.8 and names Teal Mask Ogerpon ex as the main attacker.
- Slowking's Seek Inspiration counts when the list runs cards that put the right Pokemon on top of the deck first (Ciphermaniac's Codebreaking, Academy at Night). It counts the best attack of a Pokemon without a Rule Box, and an Energy discard bonus only when the list runs that Energy. Slowking goes from 6.9 to 7.8.
- An attack that hits 3 of the opponent's Pokemon at once (Kyurem's Trifrost) gets credit and a "Hits several Pokemon at once" note.
- Attacks that count a Bench count a full one (4), and both Benches count 8 (Toucannon's Feather Rondo, Lillie's Clefairy ex's Full Moon Rondo). Toucannon goes from 6.7 to 8.1. Rocket Feathers counts 3 Supporters discarded.
- Attacks that Knock Out the opponent's Active outright are read (Mega Absol ex's Terminal Period when the list can place damage counters, coin flip Knock Outs at their chance). Mega Absol Box goes from 7.0 to 8.9.
- Mew ex's Memory Helix uses the attacks of the other Pokemon in the list. Mew Box goes from 6.9 to 7.6.
- A deck named for its engine (Toxtricity Box, Tera Box (Noctowl)) leads with the attackers and says the named Pokemon powers them. Hand practice offers the engine's line too.
- The two Dragapult test lists now read as closing through spread: 7.4 to 8.6 and 7.2 to 8.4. Marnie's Grimmsnarl Froslass goes from 7.1 to 8.5 and Alakazam Dudunsparce from 6.8 to 7.3.
- When a card could not be read, the verdict says so instead of "No problems found".
- Card names keep small words in lower case (Academy at Night).
- Every other test list and built-in deck grades the same as v59, Basic Box included (9.0).

## v59: toolbox decks graded right, Abilities read from card text, more pasted list formats, and new flags for dead Rare Candy, thin lines, no search and no Boss's Orders (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v59), CHANGES.md.
Not changed: everything else, including data.json, ads.txt, the ad code and the Goldfish and Turn 1 work in v58.

- Lists pasted as "4x Ultra Ball" did not import at all. Lists with set codes in brackets, "Ultra Ball (MEG) 131" or "(MEG 131)", imported with every card unknown and graded 0.3. Both now read normally, and so do lines that start with a bullet.
- A misspelled card ("Profesor Research") used to show only "Card data read for 13/15 entries". The review screen now names it and says to check the spelling in Edit deck.
- Rare Candy in a list with no Stage 2 Pokemon is flagged as a card that cannot be played.
- One copy of a Basic under 2 or more of its evolutions (1 Riolu for 3 Mega Lucario ex) is flagged.
- One copy of the main attacker is flagged.
- A list with nothing that searches for a Pokemon is flagged.
- A list with nothing that pulls up a Benched Pokemon (Boss's Orders, Prime Catcher) is flagged, noting some decks skip it on purpose. The built-in Slowking list, which runs none, now shows this note.
- A deck named for a Basic ("Riolu") now picks the Pokemon that evolves from it as the main attacker.
- Fighting Gong counts as a card that finds Pokemon again.
- The Odds tab no longer names MetaForge.
- These flags are notes and do not change the score.
- Toolbox decks: a list with 4 or more different Pokemon that each hit for 170 or more on their own gets credit for it in Power and a "Many ways to attack" note. Basic Box goes from 8.7 to 9.0, the Raging Bolt Ogerpon test list from 8.7 to 9.0 and Steven's Metagross from 8.9 to 9.2. Every other test list and built-in deck grades the same as v58.
- In a toolbox deck that is not named for one Pokemon, the plan says "Attackers" and names them all, Hand practice offers each of them as a turn 1 line, and the Odds tab says these are one attacker's odds. Basic Box no longer reads as looking only for Mega Kangaskhan ex.
- The grade reads Pokemon Abilities from card text with the same parser Goldfish uses. Meowth ex's Last-Ditch Catch counts as a search, and the plan lists what other Abilities do: Teal Mask Ogerpon ex's Teal Dance, Latias ex's Skyliner, Iron Leaves ex's Rapid Vernier, Chien-Pao's Snow Sink, and Lillie's Clefairy ex's Fairy Zone with the Psychic attackers in the list that hit Dragon Pokemon for double. The main attacker's own Ability is named too (Mega Kangaskhan ex's Run Errand).
- sw.js: a page open waits at most 3 seconds for the network, then opens the saved copy and saves the new one for next time (from the load fix branch). Cache prize-trainer-v59. Version reads v59.

## v58: Goldfish plays your cards' own text, and Turn 1 line can be played out (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v58), CHANGES.md.
Not changed: everything else, including data.json, ads.txt and the ad code.

- Goldfish used to know about a dozen cards by name. Abilities, Items, Supporters and Stadiums now do what their printed text says: draws, searches, looking at the top of the deck, discard costs, the discard pile, attaching Energy, switching, coin flips and "your turn ends".
- Abilities follow their own limits: once a turn, Active Spot only (Mega Kangaskhan ex's Run Errand), only 1 of that name a turn, first turn only, from your hand (Talonflame ex), when played to the Bench (Meowth ex, Mega Rayquaza ex, Iron Leaves ex), when evolving from your hand (Kadabra, Alakazam). Legendary Pyroduct and an Active Iron Thorns ex turn off the Abilities they name.
- Supporters keep to one a turn and none on turn 1 going first, except cards that say otherwise (Carmine, Team Rocket's Proton). Cards that need a Pokemon Knocked Out or Prizes taken (Fezandipiti ex, Unfair Stamp, Special Red Card, Counter Catcher) say why they can't be played here.
- Search and pick screens only let you take cards the text allows (Dawn's one of each stage, Crispin's two types, Secret Box's one of each kind, Buddy-Buddy Poffin's 70 HP or less). The card's text shows under its buttons.
- Effects on your opponent and healing do nothing in Goldfish and say so. A card the app can't follow yet (Tool Scrapper, Grand Tree, Salvatore) shows its text and you do it with Draw, Search and Discard.
- Turn 1 line has "Play this hand in Goldfish": the same opening hand, prizes and draws, played out turn by turn.
- Saved decks re-read their card data once to store the card text. Until then Goldfish reads it from a built-in copy of about 120 common cards.
- Grades are unchanged: built-in decks and the test lists grade the same as v57.
- sw.js cache: prize-trainer-v58. Version reads v58.

## v57: illegal lists no longer read Tournament-ready, and the grade flags dead cards, no draw Supporters and heavy Energy (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v57), CHANGES.md.
Not changed: everything else, including data.json, ads.txt, the ad code and the sims.

- A list that breaks a deck building rule (5 copies of a card, 2 ACE SPEC cards, 59 cards) showed "Not tournament legal yet" and then "Tournament-ready, ready for an event as it is" right under it. Its band now reads "Not legal yet" in red, on the grade and on the home screen, and the verdict says to fix the rule first. The score itself is unchanged, as before.
- Sharing the grade of a list that breaks a deck building rule asks you to fix it first, so it never shares as Tournament-ready.
- A Pokemon whose Ability and attacks both need Energy the list does not run (Teal Mask Ogerpon ex in a Fighting list) is now called a dead card, with how many copies and what to do. Before, the grade only said its Ability had nothing to attach.
- A list with no Supporter that draws or searches is flagged, naming the only draw it has left.
- A list with 22 or more Energy is flagged as heavy on Energy, unless its attacks count Energy (Ceruledge ex keeps its 21 with no flag).
- Built-in decks and the 24 test lists grade the same as v56.
- sw.js cache: prize-trainer-v57. Version reads v57.

## v56: the grade reads attacks that count Pokemon in play and cards off the top of the deck (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v56), CHANGES.md.
Not changed: everything else, including data.json, ads.txt and the ad code.

- Attacks that do damage for each of your Pokemon in play or on your Bench were a flat guess. They now count what your list can have there at once, one per evolution line: Beedrill ex's Rumbling Bees reaches 440 with 4 Beedrill ex, Vikavolt's Circuit Cannon 360 with 3 Charjabug on the Bench (the fourth line is Vikavolt itself), Seismitoad's Round 280 with 4 lines that know Round. Mamoswine ex, Reuniclus, Erika's Victreebel, Team Rocket's Spidops, Pikachu, Drifblim, Passimian and Farigiraf read the same way.
- Attacks that discard cards off the top of the deck and count them (Mega Abomasnow ex's Hammer-lanche, Magcargo ex's Ground Burn, Avalugg, Misty's Gyarados) were counted at their best case. The grade now uses the average for your list and says a bigger or smaller hit is down to luck. Magcargo ex went from 560 to about 230.
- Discard attacks with a printed cap are read as printed: Scizor ex's Cross Breaker 240, Sinistcha's Spill the Tea 210, Ethan's Magcargo's Lava Burst 350 at most (210 with 3 Energy on it), Mega Clefable ex's Shooting Moons 280 at most (240 with 3 Energy from your hand). Walking Wake's Undulating Slice is 180.
- Discard pile attacks now also read Basic Energy of one type (Kyogre, Heat Rotom ex), Supporters with Team Rocket in the name (Team Rocket's Porygon2 and Porygon-Z) and Pokemon with one attack (Dartrix).
- The Odds tab says where the cards go for each of these: on your Bench, in play or in your discard pile.
- Built-in decks and the 24 test lists grade the same as v55.
- Saved decks re-read their card data once, so older imports pick up the new details.
- sw.js cache: prize-trainer-v56. Version reads v56.

## v55: the grade reads discard pile damage, Ability boosts and natural Stage 2 lines (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v55), CHANGES.md.
Not changed: everything else, including data.json, ads.txt and the ad code.

- Attacks that do more damage for each card in your discard pile (Ethan's Typhlosion's Buddy Blast, Ceruledge ex's Abyssal Flames) were a guess. They now count the cards your list runs: Buddy Blast hits 280 with 4 Ethan's Adventure in the pile, and Abyssal Flames reaches a one-shot only with 16 Energy in the pile, which the grade calls a late game plan.
- Team Rocket's Mewtwo ex's Erasure Ball is capped at 280, as printed (2 Energy discarded). How it plays says Power Saver needs 4 Team Rocket's Pokemon in play, and a list without 4 is flagged as unable to attack.
- Cynthia's Roserade's Cheer On to Glory adds 30 to Cynthia's Pokemon, counted for 2 in play. Cynthia's Garchomp ex now one-shots at 350.
- Stage 2 lines that run as many Stage 1 Pokemon as Stage 2 (Cynthia's Garchomp ex 4-4-3, Dragapult ex, Team Rocket's Crobat ex) read "Evolves the long way" instead of the slow setup warning, and say to plan on attacking from your third turn.
- A Pokemon the list only plays to evolve (Dreepy into Drakloak in Ethan's Typhlosion) is no longer flagged for missing Energy.
- Trainer roles fixed from card text: Special Red Card no longer counts as your draw. Hassel and Drakloak's Recon Directive count as draw, Fighting Gong as Basic search, Grand Tree as Rare Candy, Xerosic's Machinations as hand disruption, Air Balloon as a way out of the Active Spot. Energy searches that attach to a Pokemon (Mega Gardevoir ex, Azurill) no longer count as Pokemon search.
- The Odds tab says what a discard pile attack does with 2 cards there and with the full count.
- Built-in deck changes: Dragapult 6.8 to 7.2, Ogerpon Meganium Hydrapple 8.4 to 8.8. Main attackers are unchanged.
- Saved decks re-read their card data once, so older imports pick up the new details.
- sw.js cache: prize-trainer-v55. Version reads v55.

## v54: the grade reads damage the card text spells out (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v54), CHANGES.md.
Not changed: everything else, including data.json, ads.txt and the ad code.

- Attacks that print no damage number but put damage counters or damage on the opponent's Pokemon (Oil Salvo, Mega Zygarde ex's Nullifying Zero, "in any way you like" attacks) were read as 0. They now count from the card text, with coin flips averaged.
- Bonuses that only apply on your next turn (Donphan, Rampardos ex, Kilowattrel, Komala) were added to this turn's hit. They are now left out.
- Attacks that discard Energy from all your Pokemon and do damage for each one (Raging Bolt ex's Bellowing Thunder, Mega Charizard X ex's Inferno X) are read like Storm Emerald: the grade shows how many Energy it takes to one-shot 280 and 340 HP. Coin flips for each Energy attached are averaged.
- Attacks that count your Pokemon in play or on your Bench are estimated at a full board (6 in play, 5 on the Bench) instead of 2 to 4, and called the app's estimate.
- Abilities that put damage counters (Dusknoir's and Dusclops's Cursed Blast) count toward the hardest hit, and How it plays says that using one Knocks Out that Pokemon and gives up a prize. Talonflame Dusknoir no longer names Dusknoir as the main attacker.
- Crustle's Mysterious Rock Inn is counted: the grade and How it plays say ex attackers cannot knock it out.
- How it plays says when the main attack cannot be used two turns in a row (Mega Lucario ex's Mega Brave, Zoroark ex's Slashing Strike) and what to use between, and when the big hit discards Energy from the attacker itself (Metagross's Metallic Hammer).
- An Ability that attaches a type of Basic Energy the list does not run (Teal Mask Ogerpon ex's Teal Dance with no Grass Energy) is now flagged instead of counted as a reason to play the card.
- The slow setup warning only counts Stage 2 Pokemon the deck leans on (the main attacker, or a line of 2 or more), so one Metagross in Mega Excadrill no longer marks the deck slow. Stage 2 lines are named in the warning.
- A deck with no name now weighs Pokemon it evolves from at most 2 per copy, so Mega Excadrill is no longer read as a Metagross deck.
- A deck with no name also counts the Mega Pokemon ex that put an attacker onto the Bench (Talonflame ex's Excited Dive) like the Pokemon it evolves from, so the Talonflame Dusknoir list picks Talonflame ex, not Mega Kangaskhan ex. How it plays says the Kangaskhan are there to bring Talonflame in.
- Prize trade text: a deck of only two-prize Pokemon is no longer told it is not handing over multi-prize turns. One three-prize Pokemon reads "gives up", not "give up".
- Built-in deck changes: Basic Box now counts Raging Bolt ex's Bellowing Thunder (grade 6.9 to 8.7). Main attackers are unchanged.
- Saved decks re-read their card data once, so older imports pick up the new details.
- sw.js cache: prize-trainer-v54. Version reads v54.

## v53: the grade names each deck's real main attacker (10 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v53), CHANGES.md.
Not changed: everything else, including data.json, ads.txt and the ad code.

- Cause: the app picked the main attacker by the biggest damage number it could read. Mega Rayquaza ex's Storm Emerald prints no number (it counts Energy in play), so Mega Kangaskhan ex's coin flip attack won, and Kangaskhan was named the attacker in the grade, the Odds tab and Hand practice.
- The main attacker now comes first from the deck's name (Mega Rayquaza, Slowking, Hydrapple, Crustle and so on), then from the list: copies of the attacker and what it evolves from, and how much of the list's Energy pays for its attack. Pokemon whose attacks cost only Colorless Energy and that draw or search are counted as support, not the attacker.
- Attacks that do damage for each Energy attached (Storm Emerald, Syrup Storm, Myriad Leaf Shower) are read from the card text. The grade shows how many Energy it takes to one-shot 280 and 340 HP, and how many the list runs. Meganium's Wild Growth is counted for Hydrapple.
- How it plays now opens with a Main attacker line and a Support line, each saying why, in plain words. Damage the app works out from the board is called its estimate, not a printed number.
- Odds and Hand practice use the same main attacker as the grade.
- Saved decks re-read their card data once, so older imports pick up the new attack details.
- Corrected built-in decks: Mega Rayquaza (was Mega Kangaskhan ex), Slowking (was Mega Kangaskhan ex), Ogerpon Meganium Hydrapple (now Hydrapple ex), Crustle Kangaskhan backup list (now Crustle).
- sw.js cache: prize-trainer-v53. Version reads v53.

## v52: ad spots on menu and data screens (9 Nov 2026)

All spots stay off until the AdSense ad unit ids are filled in. Nothing changes on the live site until then.

- Ad spots at breaks between sections on every screen that is not gameplay: home (end of More), deck grade (under Share grade), odds (under the tiles, and between Opening basics and Main attacker), cards (after Pokemon, and after Trainers), game results (above Session history) and the tournament log (under Log a match).
- Guide pages: a spot after the opening section, and one before the last section on the longer guides.
- Never two ads in view at once: a spot is skipped when it would sit within one screen height of another ad. On a computer that drops the second spot on the cards tab and the guides.
- Sized to fit the space it sits in: a 320 by 100 banner on phones. On computers each ad is as wide as its column (728 by 90 in the grade, odds, tournament log and guide columns, 970 by 90 across the cards list), home gets a 970 by 90 band under the deck list and side column, and game results gets a rectangle filling the right column above Session history.
- Every spot is labeled Advertisement, with a wide gap above and below so it is never tapped by mistake for a button.
- Still never in a game, hand, drill or pop-up sheet, never offline and never in the Google Play app.
- Computer layout: the grade, odds, hand, drills and notes tabs now read in a column centered on the page, instead of starting at the left edge with empty space on the right.
- Privacy policy: ads section lists the new screens.
- sw.js cache: prize-trainer-v52.

## v51: Prerelease section hidden for now (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v51), CHANGES.md.
Not changed: everything else, including ads.txt, the ad code, data.json and the set watch.

- The home prerelease card, the prerelease sheet and the Prerelease format choice (import and edit) are hidden.
- A deck already saved as a prerelease deck keeps working, and its editor still shows its format.
- The code stays. Setting PRE47_ON to true in index.html brings it all back. The set watch keeps running, so the card list is current when it returns.
- Version reads v51.

## v50: new sets reach the Prerelease section on their own (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v50), data.json (note only), README.md, CHANGES.md.
New files: watch-sets.mjs, .github/workflows/watch-sets.yml.
Not changed: everything else, including ads.txt and the ad code.

- A new GitHub Action runs twice a day. It looks for the next set (the next number in the series, or the first set of a new series) in pokemon-tcg-data and on TCGdex.
- Once either one has the whole English card list (every printed number and the set's total), it moves data.json's prerelease block to that set with its card names and numbers. A partial list is never used. If the two databases name any card differently, nothing changes and set-watch.md lists the cards.
- Event dates are in neither database, so none are guessed: the sheet shows the store date instead. The kit reads 4 booster packs, a 40 card deck and a foil promo card.
- It also fills in the current set's card list, so the Prerelease section works even when TCGdex is down.
- The site reads data.json live, so this needs no release when a set comes out.
- The app never shows a partial TCGdex list. The sheet says Loading while the list loads, and says when it could not load, instead of saying the list is not out yet.
- Version reads v50.

## v49: Prerelease section (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v49), data.json, CHANGES.md.
Not changed: everything else. Builds on main after v47 and ads.txt (there is no v48 release).

- Home shows a prerelease card from 4 weeks before a set's prerelease events until 3 weeks after release. It opens the set's sheet: event dates, what the Build and Battle Box holds, and the deck rules (exactly 40 cards, any number of copies, 4 prizes, extra Basic Energy at the store).
- Build a practice 40 on the sheet: the set's cards with art, tap to add copies, a Basic Energy row, then Save deck.
- Decks can be Prerelease, next to Standard and Expanded, on import and edit. Prize games for them use 4 prizes. Their Grade tab shows a prerelease check (40 cards, a Basic, evolution gaps) instead of the 0 to 10 grade. Odds and Hand practice are off for them for now.
- The set comes from the new prerelease block in data.json. Its card list is read from TCGdex once TCGdex has the set; until then a hand-checked cards list in data.json can fill the gap (names and numbers from the printed English cards).
- No new ad spots. The v47 ad code and ads.txt are unchanged.
- Version reads v49.

## v47: home and guide ad spots, ads privacy policy (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v47), privacy.html, deck-grader.html, opening-odds.html, prize-trainer.html, rotation.html, README.md, CHANGES.md.
New file: ads.js.
Not changed: everything else. Builds on v46.

Ads stay off until the fill-ins are set (PT_ADS in index.html, the top of ads.js). With them blank, nothing shows and no ad code loads.

## Ad spots
- Home: one spot at the end of More. Under it on phones, in the side column on wide screens. Shows after the age question is answered or skipped.
- Guide pages (deck grader, opening odds, prize trainer, rotation): one spot before the third heading, from ads.js. It uses the age group the app saved on this device; with none, the ad is requested as child-directed.
- Same look as the results and grade spots: a small Ad label between two hairlines, 320 by 100 at most.
- Every spot is off in the Play app (?src=play, or a visit that started there) and offline.
- The ad script now loads with ?client= so Google's consent message for the EEA, UK and Switzerland can show. Keep Auto ads off in AdSense so only these spots ever show.

## Privacy policy
- Says the website shows ads from Google AdSense and the Play app shows none, with Google's required cookie wording and opt out links, how each age group is treated, the consent message, and buy links and tips.
- The age group is listed with what is saved on your device.
- Effective date is a blank: set it to the day this goes live.

## Version
- Version reads v47.

## v46: Android note (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v46), CHANGES.md.
Not changed: everything else. Builds on v45.

- The About RdyDeck block on the home screen says "An Android app is coming soon to Google Play." in the same plain text as the rest of the block. No link yet.
- The line is hidden in Play mode (?src=play), so it never shows inside the Play app.
- Version reads v46.

## v45: sample grade, share grade, numbered daily (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v45), CHANGES.md.
Not changed: everything else. Builds on main after v44 and the Play app's Digital Asset Links.

## Sample grade
- A new player with no decks sees Grade a sample deck under Start by grading a deck. One tap loads the first starter deck (the most played list in the weekly data) and opens its grade.
- rdydeck.com/#sample does the same, for posts and guide pages.

## Share grade
- The grade has a Share grade button under Synergy and Power. It makes a 1200 by 630 picture of the grade (deck name, score, band, Synergy, Power, Can Your Deck Win?, rdydeck.com) and a link.
- The link carries only the list. Opening it fills Import, and after Import the grade opens. Whoever opens it gets the grade worked out on their own device, so a shared number cannot be made up. If they already have the list, its grade opens straight away.
- A held grade (cards not Standard legal now) says so on the picture. A deck with cards not read yet cannot be shared until they are read.
- The picture has no card art.
- Buttons: Share (phones), Copy link, Save image.

## Daily challenge
- Each day has a number, counted from 9 Nov 2026 as #1. The home card, the daily link sheet and the score banner show it.
- Share text: "RdyDeck Daily #N: 4 of 6 prizes in 1:23 ■■■■□□. Same deck and shuffle for everyone today."

## Share links
- Daily and grade links end in ?ref=daily or ?ref=grade, so visits from shares can be counted once there is a way to count them. Nothing is stored, and the tag is taken off the address bar on arrival.
- Version reads v45.

## v44: guide pages for search (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v44), sitemap.xml, CHANGES.md.
New files: deck-grader.html, opening-odds.html, prize-trainer.html, rotation.html.
Not changed: everything else. Builds on v43. The app looks and works the same.

## Guide pages
- Four plain pages Google can read and rank: the deck grader, opening odds, the prize trainer and the rotation checker. Each explains one tool and has a button that opens RdyDeck (the prize trainer page also opens the daily challenge).
- Same fonts, colors and light or dark theme as Terms and Privacy. Every page says RdyDeck is an unofficial fan-made app.
- Numbers on the pages come from the app's own Help text and code (grade bands, the 4.9 cap, 20,000 shuffles) or exact math for a 60 card deck (mulligan, prize and opening hand odds). Rotation dates match data.json and cite its sources.
- The rotation page says the next rotation is not announced yet. Update it when the official announcement comes.

## App
- The About RdyDeck block on the home screen links to the four guides, above Terms and Privacy, so Google finds them from the main page.
- Version reads v44.

## Search
- sitemap.xml lists the four new pages.

## v43: ready for the Google Play app (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v43), CHANGES.md.
New file: offline.html. Held back: .well-known/assetlinks.json (it goes up once the signing key fingerprints exist).
Not changed: everything else. Builds on v42. The web version looks and works the same as v42.

## Play mode
- The Play app opens https://rdydeck.com/?src=play. When RdyDeck sees that (or the Play app as the referrer), it switches to Play mode for that visit only.
- In Play mode: ads stay off whatever AdSense settings are filled in, the Install app button never shows, Share the app shares the rdydeck.com link, and the version reads "v43 (Google Play)" in Help, Settings and feedback emails.
- The mark lives in session storage, not local storage, because the Play app and Chrome share rdydeck.com's storage on the same phone. A normal Chrome visit never turns into Play mode.

## Offline page
- offline.html shows when a page can't load and nothing is saved yet (for example the very first open with no signal). Once RdyDeck has loaded once, the saved app opens instead, as before.
- A start address with ?src=play now finds the saved app offline too.

## Android app link
- .well-known/assetlinks.json proves rdydeck.com and the Play app belong together, so the app opens full screen with no address bar.
- Not uploaded yet. Its two fingerprints are placeholders until the upload key and Play App Signing key exist; it goes up only with the real ones. The package name com.rdydeck.app must match the Android app and can never change once published.

## v42: feedback by email (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v42), privacy.html, terms.html, CHANGES.md.
Not changed: everything else. Builds on v41.

## Feedback address
- support@rdydeck.com (Cloudflare Email Routing forwards it to the LLC inbox). It is set as `FEEDBACK_EMAIL` in index.html; if that is ever emptied, Send feedback hides itself.

## Feedback
- Send feedback no longer opens a public GitHub issue. It opens an email in the player's own email app, filled in with their message, the kind of feedback, the app version, the screen, device type and screen width, and the deck list only if they tick Include my list (kept short, since long mail links fail in some email apps).
- The sheet says nothing is sent until they press Send, asks players under 13 to have a parent send it, and shows the address to write to if no email app opens.
- No GitHub account is needed any more, and nothing is posted publicly.

## Privacy and Terms
- Privacy Policy: the GitHub row is gone; a new Feedback by email section says what the email holds, what we receive and how it is used; Children says under 13 should ask a parent, and that a child's email gets one reply at most and is then deleted.
- Terms, section 8: feedback "by email through Send feedback" instead of "through a GitHub issue".
- The effective date stays November 9, 2026; change it on both pages if this ships on a later day.

## v41: RdyDeck moves to rdydeck.com (9 Nov 2026)

Changed files: index.html, sw.js (cache prize-trainer-v41), terms.html, privacy.html, robots.txt, sitemap.xml, README.md, CHANGES.md.
Not changed: everything else.

## New home
- The canonical address, share links, social preview image and Google's structured data now point at https://rdydeck.com/. So do the Terms and Privacy canonicals, robots.txt and the sitemap.
- Shared deck links made from now on open at rdydeck.com.

## Moving saved decks
- On the old address (optumesto.github.io/PrizeTrainer), a player with no saved decks goes straight to rdydeck.com, keeping any shared deck or daily link.
- A player with saved decks sees a banner: "RdyDeck has moved to rdydeck.com." Move my decks opens rdydeck.com with the decks packed into the link, and the usual Add to my decks or Replace choice appears there. The old address keeps its copy, so nothing is lost.
- The decks ride in the part of the link after #, which browsers never send to any server, and they are cleared from the address bar as soon as they are read.
- If a player has too many decks for one link, the app opens Backup and asks them to save a file, then open it at rdydeck.com.

## v40: fixes from Muse's audit (9 Nov 2026)

v39 was never uploaded, so v40 carries its fixes too (fonts, icons, the workflow and the install button).
Changed files: index.html, sw.js (cache prize-trainer-v40), manifest.json, terms.html, privacy.html, robots.txt, sitemap.xml, refresh-data.mjs, check-cards.mjs, README.md, CHANGES.md.
New files: LICENSE, .nojekyll (empty), .github/workflows/refresh-data.yml (the workflow, now where GitHub runs it).
Delete: see DELETIONS.md. Not changed: data.json, fonts, icons, og-image.png.

## Rotation and the grade
- A card counts as safe only when its regulation mark is confirmed. A missing mark, a Pokémon mark read from another printing, or a reprint check that has not run yet now counts as "not confirmed", with its own tile and list, instead of safe.
- The rotation tiles add up: Basic Energy is listed under them, with the full card count.
- A deck with cards that are not Standard legal now cannot grade above 4.9. The first fix names those cards and says what the list alone would score. The grade refreshes when marks change.
- The grade text gives the real formula: Synergy times Power, divided by 10.

## Labels and numbers
- Tournament log: prizes are averaged per match, and now say so.
- The home streak says "scoring games in a row". The daily list control says "Cards per row".
- Odds and Hand: "This hand by T2/T3" is the chance from this opening hand. Compare's "Attacker by T3" says it is for any opening hand.
- Compare Lists shows 0 for an equal count instead of a blank.
- Results history numbers games from the first one, the same way Progress does.
- Hand no longer asks for Rare Candy when the list has none.
- The import example is a Standard legal Dragapult list.

## Screens and controls
- Prize guesses: the name never runs under the remove button, and the button is a real labelled button with a bigger tap area.
- The game's card track: the whole bar takes a tap, not only the thin dots. Side cards sit behind the centre card.
- Sheets (Settings, Log a match, matchup notes and the rest): a close button at the top, the title and action buttons stay on screen while you scroll, and a darker backdrop.
- Matchup notes: an empty opponent or plan is highlighted and focused. The placeholder reads "e.g. Gardevoir ex".
- Game modes say they carry over to every deck.
- Missed prize notes say "Notes saved" after each save. Toasts clear their text when they hide.
- Text fields are 16 px on phones, so iPhone no longer zooms in when you type.
- Light theme: the "wrong" badge has stronger contrast.
- Share the app: on a phone it copies the link, since iPhone ignores downloads.
- Ask the odds: each remove button names its card.
- The manifest no longer locks the app to portrait.
- Card picture addresses are escaped like every other value.

## Weekly data scripts
- refresh-data.mjs reads newer set ids with a letter after the number (like me02.5a).
- check-cards.mjs stops quietly passing when it cannot read the app's card fixes: the report says so and the step shows as failed.

## License, Terms and Privacy
- LICENSE: Copyright 2026 Optume Ventures LLC, all rights reserved. The font (SIL) and TCGdex (MIT) credits stay as they were.
- Terms and Privacy are clean boilerplate, effective November 9, 2026, with no draft mark or blanks. Contact is mmmilliard@optumeventures.com, with no mailing address.
- Terms: liability is limited to $50, disputes go to Elk County, Pennsylvania courts, after an informal try first.
- Privacy says what the app does today: decks stay on the device, card data comes from TCGdex, the Pokémon TCG API and Limitless, there are no accounts, no ads, no analytics and no cookies. It says it will be updated before ads launch.
- README: the repo layout and the font credit are current.

## Search (SEO)
- Every address (canonical, share image, structured data, robots.txt and sitemap.xml) points at https://optumesto.github.io/PrizeTrainer/, the live site.
- Structured data names RdyDeck as a free web app with its features, published by Optume Ventures LLC. No rating and no FAQ markup: there are no real ratings yet, and Google retired FAQ rich results in May 2026.
- About on Home has six folded questions and answers (what it is, prize training, the grade, the rotation check, imports, free and no account). They are in the page itself, so search engines read them without running the app. Home looks the same until you open one.
- A clearer meta description that says prize card trainer.

## At the domain move to rdydeck.com
Switch https://optumesto.github.io/PrizeTrainer/ back to https://rdydeck.com/ in: index.html (canonical, og:url, og:image, twitter:image, the structured data, and SHARE_HOME), terms.html and privacy.html (canonical), robots.txt and sitemap.xml. Then add rdydeck.com in Search Console and submit its sitemap.

## Checked
- The full test set at 320, 390 and 1280 px, plus new tests for every fix above.
- Not checked on a real phone: the confirm boxes for quitting a game, deleting a deck and revealing prizes.

## v39: fixes from testing the live site

Changed files: index.html, sw.js (cache prize-trainer-v39), manifest.json, terms.html, privacy.html, CHANGES.md.
New file: refresh-data.yml, which goes in .github/workflows/ (see step 2 below).
Not changed: data.json, refresh-data.mjs, check-cards.mjs, fonts, icons, og-image.png, robots.txt, sitemap.xml.

## What was wrong on the live site
- Fonts: GitHub's upload page put the four Saira files at the top of the repo, but v38 looked for them in a fonts folder. The live site fell back to a plain system font, so the header, buttons and tagline did not look as designed, and "Starter decks" ran to the edges of its button.
- Icons: the new Ready Check icons also landed at the top, while the app, manifest and service worker still read the old icons folder. Installs got the old icons, and iPhone had no home screen icon.
- Weekly data refresh: the workflow file sat at the top of the repo, so GitHub never ran it. Starter decks and meta only change when you upload a new data.json.

## Fixes
- Every font and icon path now points at the top of the repo, where your files already are. Nothing needs to move.
- The workflow now runs refresh-data.mjs and check-cards.mjs from the top of the repo too.
- On a computer, the Install app button sat under About at the very bottom. It now sits in the right column under More. On a phone it stays above Import a deck.
- The Cards tab said "expected to rotate" while Grade and home said "may rotate". All three now say "may rotate".

## Upload steps
1. Upload index.html, sw.js, manifest.json, terms.html and privacy.html, replacing the old ones.
2. Add the workflow: on the repo page choose Add file, then Create new file. Type .github/workflows/refresh-data.yml as the name (the slashes make the folders), paste in the contents of refresh-data.yml and commit. It then shows on the Actions tab with a Run workflow button.
3. Optional cleanup, nothing uses these any more: the icons folder, index.txt, sw.txt, refresh-data.txt, CHANGES.txt, the empty file named download, the seven barlow files and the two ibm-plex-mono files.

## v38: more room, one type system, settings, SEO, legal drafts and the Ready Check logo

Changed files: index.html, sw.js (cache prize-trainer-v38), manifest.json, CHANGES.md, icons/ (every icon replaced, plus apple-touch-icon.png and two maskable icons).
New files: fonts/ (4 font files: Saira and Saira Condensed), terms.html, privacy.html, robots.txt, sitemap.xml, og-image.png.
Not changed: data.json, scripts/, .github/.

## More room
- Home deck rows show the name, grade, format, card and game count, and the rotation line. Play and a menu button sit on the right.
- The Deck, Modes, Edit and Progress buttons, the average and best line, the recent score chips and the small cover card button moved into the menu (Grade, odds and cards; Prize game; Progress; Game modes; Edit the list; Cover card). Tapping a deck still opens its grade.
- The games played line under the header is one quiet line instead of boxes.
- On a computer: decks are one roomy column with Import, Starter decks, the daily challenge and More beside them. The page is capped at 1120 px wide (1280 px on very wide screens).
- Deck pages on a computer: tabs no longer stretch across the screen, Grade, Odds and Practice read in one column that lines up with the tabs, and the Prize game button sits at the right of the bottom bar.
- Checked on every tab (Grade, Odds, Cards, Hand, Drills, Notes and a prize game) at 320, 390, 900 and 1280 px, in dark and light.

## Layout fixes (your picks from the review sheet)
1. Deck pages on a phone: the header scrolls away with the page, the tabs stay pinned at the top, and the bottom bar is just the Prize game button. The Pokémon, Trainer and Energy counts still show on a computer, and on the Cards tab.
2. Grade: Rotation folds into one line, for example "8 cards may rotate in April 2027. 49 are safe." Tap it, or the may rotate chip at the top, to open the full detail.
3. Practice: Hand, Drills and Notes are main tabs next to Grade, Odds and Cards, so there is one row of tabs instead of two.
4. Prize game: Guess is the one filled button. Reveal prizes is a quiet outline button.
5. Results: the prize cards, with their art, come first under "Your guesses vs the prizes", each marked guessed or missed, with any guesses that were not prizes listed under them. The letter grade and the text table are gone. Notes on missed prizes open from one "Add a note about this game" button and save the same way as before.
- Checked at 320, 390 and 1280 px in dark and light.

## Bug fixes (audit)
- Back button and back gesture: the app never added history entries, so on a phone (and in the Play app) Back closed RdyDeck from a deck page, a game or an open sheet. Back now closes the open sheet first, then steps back to your decks. In a game it asks before quitting, and a sheet you have typed in stays open.
- The rotation chip on Grade, and Compare on Notes, now land just under the tabs. With the header scrolling away they stopped about 60 px short.
- Help and the tour still said Hand, Drills and Notes live under Practice. They now say each has its own tab.
- Walked every flow at 320, 390 and 1280 px with no errors: all prize counts, timers, table view, reach questions, tournament blocks, daily challenge, starter decks, import edge cases, editing, hiding and deleting decks, deck links, the tournament log, settings after a reload, and Clear all data. Buttons, pictures and fields on the main screens all have labels.

## Header and logo
- New logo, Ready Check: a card with a red check. It is in the header (outline in the text color, check in RDY red, in dark and light), the browser tab icon, the home screen and install icons, the share image and the Google Play graphics.
- Install icons: the normal icons give the mark more room; separate maskable icons keep it inside the safe circle for Android's round and squircle masks. iPhone uses apple-touch-icon.png (180 px).
- Google Play files are not part of the site: rdydeck-play-icon-512.png (512 px, 32 bit) and rdydeck-play-feature-graphic.png (1024 x 500) sit next to this zip in your files.
- RDY is red and DECK is white on dark (dark ink on light).
- The line under the name reads "Can Your Deck Win?" and sits exactly the width of RDYDECK, both edges lined up, on every screen size and in both themes. The logo stands as tall as the two lines together. The share image and the Play feature graphic use the same lockup.
- The moon button is now a Settings gear.

## One type system
- Light and dark used different fonts and corner sizes because an old rule set Inter for light mode only. Both themes now use the same fonts, sizes, weights and corners; only colors change.
- Two faces, picked from the font test (option 4): Saira for text and Saira Condensed for headings, labels and numbers. Both free under the SIL Open Font License; Credits lists them. The mono font is gone.
- The font files are now part of the app, next to index.html, so they load the same on every device and work offline. Nothing loads from Google Fonts any more.
- To try other fonts later: add the new font files next to index.html and change the font names in the "v38: one type system" block of index.html.

## Small text
- All small text (deck facts, sources, notes, counts) uses one plain style: Saira, the same size and color everywhere. No dots between facts and no typewriter-style counts.
- Deck rows read like a sentence: "Standard, 2 prize games played" and "8 cards may rotate in April 2027". The card count shows only when a deck is not 60 cards.
- Tags such as Tournament-ready, Worth fixing and Expected are plain colored words instead of boxed chips.
- Section labels share one style (condensed capitals), and numbers line up in columns.
- The rotation tile on Grade says "may rotate", which fits its box on a phone.

## Settings
- Theme (Dark or Light), Cards per row, Save and open decks, the Age setting (when ads are on), Help and feedback, Terms of Service, Privacy Policy and Clear all data.
- Clear all data is no longer on the home screen.

## Search and sharing (SEO)
- Page title: "RdyDeck: Pokémon TCG Deck Grader and Prize Trainer", with a description, canonical address https://rdydeck.com/, Open Graph and Twitter share cards (og-image.png, 1200 x 630) and WebApplication structured data (free, price 0, publisher Optume Ventures LLC).
- robots.txt and sitemap.xml point search engines at rdydeck.com.
- Home ends with a short About RdyDeck block in plain text, so search engines have words to read, with links to Terms, Privacy and Credits.

### What you need to set for rdydeck.com
1. Use a new GitHub repo for rdydeck.com (for example "rdydeck") with these files, and set its Pages custom domain to rdydeck.com. GitHub writes a CNAME file for you. Point the domain's DNS at GitHub Pages (four A records and a www CNAME, listed on GitHub's "Managing a custom domain" page) and turn on Enforce HTTPS. Add the workflow file the way v39 step 2 says, since the upload page drops folders.
2. Do not set the custom domain on the PrizeTrainer repo. GitHub would then send optumesto.github.io/PrizeTrainer straight to rdydeck.com, and players would never get back to the old address to save their decks. Saved decks belong to one web address, so they do not move by themselves.
3. Keep the old PrizeTrainer address running for a while so players can open Save and open decks there, save a file, and open it on rdydeck.com.
4. rdydeck.app: forward it to https://rdydeck.com/ at your domain registrar (a permanent 301 forward).
5. After the site is live: add rdydeck.com to Google Search Console, submit https://rdydeck.com/sitemap.xml, and check the share card with a link preview tool.

## Terms and Privacy (drafts)
- terms.html and privacy.html match the app's look and are marked "Draft for attorney review". Every fact that is not known yet is a [bracketed] blank: dates, contact email, mailing address, county, liability cap, consent tool, opt out link and hosting.
- They cover: Optume Ventures LLC (Pennsylvania) as operator, no accounts, decks saved on the device, the services the app calls (card data, card pictures, ads, GitHub feedback), Google ads and cookies, the age question and how ads are tagged for children and teens, EEA and UK consent, US state opt out, the unofficial fan tool and trademark notice, and Google Play.
- Linked from Settings, Credits and legal, and the bottom of home.
- See rdydeck-v38-compliance-checklist.md for what has to happen before ads go live and before Google Play.

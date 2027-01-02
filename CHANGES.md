# RdyDeck changelog

What changed in each release, newest first. Pages only means the site's pages changed but the app did not.

## RdyDeck 3.11.2 (build 247): Explanation, Goldfish and lesson fixes (1 Jan 2027)

No grade or grading formula changed.

- Fixed: How This Grade Was Worked Out. I show the cut to Synergy and why it is there, the signed Weakness adjustment with both percentages, how many games this week's results count as, and when an exact list adjustment rounds to 0. The sums on the page now add up to the score. How Grading Works, the questions page and the in-app questions say the same.
- Fixed: Top Fixes Loading. I made the card swap search faster and it shows what it has while it keeps looking. A list that never finished now shows its first swaps in about 6 seconds.
- Fixed: a swap that adds a second copy says you already run one.
- Fixed: Grade History says which scores moved after an edit, next to the cards you changed.
- Fixed: Evolving in Goldfish and Sparring. Rainbow DNA lets Eevee ex evolve into any Pokémon ex that evolves from Eevee, and effects that let a Pokémon evolve early work. Forest of Vitality no longer lets Rare Candy skip the wait.
- Fixed: Special Energy in Goldfish. Telepathic Psychic Energy, Enriching Energy and Jet Energy do what they say when you attach them.
- Fixed: Goldfish says which Energy type an attack still needs, and the hand mode can attach Energy and switch the Active Pokémon.
- Fixed: the discard picker in Goldfish lets you change your mind. Tapping another card swaps your pick instead of being dimmed.
- Fixed: Turn 1 Line says an attack also needs Pokémon in your discard pile before you lock in, and next to the odds.
- Fixed: Goldfish's buttons, reasons and move list now show in Spanish, Portuguese, French, German and Italian. Card text stays as printed.
- Fixed: Rogue Deck Grades. I regraded all 31 lists, so the row, the sheet and the deck you add agree. The sheet also shows the deck's share of lists and its Top 8 finishes.
- Fixed: deck guides show the grades the app gives now.
- Fixed: Lesson Questions. They say what an attack needs, what the turn is for and where the answer comes from. A new language picked with the lessons open shows right away.
- Added: the Privacy Policy covers Paste a Battle Log and Strategy Scout.
- Added: checks for evolving and Special Energy in Goldfish, and for rogue grades that fall behind a release.

## RdyDeck 3.11.1 (build 246): Attack effects in Goldfish (1 Jan 2027)

- User Reported Bug Fixed: Attack Damage in Goldfish. I count damage that grows or has a condition from your own board. Dhelmise's Vengeful Anchor shows 30 until 4 Pokémon with Hide 'n' Sneak are in your discard pile, and 170 after. The Active Pokémon's sheet shows the count before you attack.
- User Reported Bug Fixed: Attack Effects in Goldfish. Attacks now play what they do on your own side: switching, moving, attaching and discarding Energy, returning a Pokémon to your hand, and evolving or benching from your deck. Costs, coin flips, "this attack does nothing" and "can't use attacks" next turn count too. A few rare attacks, mostly with Special Conditions, are still finished by hand.
- User Reported Bug Fixed: Discard Pile Needs in Turn 1 Line. After you lock in a line, it says when the attack also needs Pokémon in your discard pile for full damage.
- Fixed: Glass Trumpet in Goldfish attaches Energy the second time you play it in a game.
- Added: a check that reads and plays every attack in the top and rogue lists.

## RdyDeck 3.11.0 (build 245): Three new parts in the grade (1 Jan 2027)

- Added: Your Exact List. Two lists of the same deck no longer get the same Tournament Strength. I compare each card count in a list with how other lists of that deck did with that count. The Grade tab names the counts that help most and the ones that cost most.
- Added: This Week's Matchups. Tournament Strength now uses a deck's win rate against the decks people play this week, not only its overall record. The Grade tab shows both win rates and the best and worst common matchup.
- Added: Weakness. Card Strength now counts how often a deck's main attackers hit this week's decks for Weakness, and how often those decks hit back. It moves the score by 0.5 at most.
- Added: Why Tournament Strength and Weakness This Week, two new folds under How this grade was worked out, in all six languages.
- Added: How Grading Works, the Deck Grader page and the questions page explain the new parts.
- Added: tests/grade-weeks.mjs, which checks this week's matchups against 11 past weeks, and tests/field-types.mjs, which reads what each meta deck attacks with once a week.

## RdyDeck 3.10.2 (build 244): Adventure Lantern in Sparring (1 Jan 2027)

- User Reported Bug Fixed: Adventure Lantern in Sparring. I made it play as the Item it is: it finds a Basic Fire Energy and a Basic Lightning Energy, puts them into your hand and goes to the discard pile. Before, it was attached to a Pokémon like a Tool. Your opponent plays it the same way now, and cards that stop Items stop it.
- Fixed: Adventure Lantern's card guide and the Expanded card search call it an Item.
- Added: a check that every Trainer card in Sparring is the kind its own text says.

## RdyDeck 3.10.1 (build 243): Translation and tablet fixes (29 Dec 2026)

- Fixed: Quickest Win Intro. When one Prize card is left, the line that says how to win now shows in Spanish, Portuguese, French, German and Italian.
- Fixed: Prize Check Start Box. I translated its lines into the same five languages.
- Fixed: Match Log. The text for a deck with no matches yet now shows in Spanish, French, German and Italian too.
- Fixed: Tablet Home Heading. On a first visit, Your Decks sits below the intro text on a tablet, not beside it.
- Added: a screen check for the code. On every push, GitHub runs the checks in tests/ and takes pictures of the main screens on phone, tablet and computer sizes in all six languages.

## RdyDeck 3.10.0 (build 242): Lessons (29 Dec 2026)

- Added: Lessons for the Deck You Pick. I added Lessons to the home page (under Learn on a phone, under More on a computer). Pick one of your decks or a top deck, then play five questions a lesson for a score out of 10. Four fundamentals use your own list: Find Your Prizes, Count to Six, Order Your Turn and Read Their Deck. Lessons for one deck cover what it does its own way: Night Joker Math for N's Zoroark, Count the Discard Pile for Hide 'n' Sneak, and Turns With This Deck for 29 decks. A question only shows when your list plays the cards it is about. Every answer shows why, with the card text. Best scores stay on the device, there are no ads in a lesson, and rdydeck.com/#learn opens them.
- Added: Lesson Links After Daily Games. Prize Check, Quickest Win and Strategy Scout end with a link to the lesson that goes with them.
- Added: Learn page (learn.html), a guide to the four fundamentals and the decks that break the usual rules.
- Added: all of it in Spanish, Portuguese, French, German and Italian. Card names and card text stay in English. The Learn page is in English.
- Changed: the Privacy Policy lists lesson scores with the other things kept on your device.

## RdyDeck 3.9.0 (build 241): Rogue Decks and top list grades (26 Dec 2026)

- Added: Rogue Decks. I added a screen, opened from the home page (under Learn on a phone, under More on a computer), for decks few players bring that still made a Top 8: in under 0.5% of lists over the last 4 weeks, with a Top 8 at an event of 64 or more players. Each row shows the deck's best finish, how many Top 8s it made, its share of lists and the list's grade. Tap one for the 60 cards, its other Top 8s and one tap to add it to Your Decks. It updates weekly from the tournaments RdyDeck already reads, and rdydeck.com/#rogue opens it.
- Fixed: Top List Grades. I grade a tournament list with the results of the deck its event recorded it as. Before, 12 of the 97 top lists used another deck's results or showed N/A, like the Flareon list, which used Mega Rayquaza's. The top list screen, Deck Compare and your saved copy show the same grade.
- Fixed: Edited Top Lists. A top list you add and edit stays the same deck while it still plays the Pokémon that deck is built on, so I no longer move it to another deck's results after a small change.

## RdyDeck 3.8.7 (build 240): Playing Tips and Matchup Notes in every deck guide (26 Dec 2026)

- Added: Playing Tips and Matchup Notes in Every Deck Guide. I wrote Playing Tips for the 11 guides that had none and Matchup Notes for the 16 that had none. Top Cut Prep and Best and Worst Matchups show the new notes too.
- Fixed: two old guide lines. The Ogerpon Meganium Arboliva guide named an attack from a Dolliv that current lists don't play, and the Dhelmise guide had an old Lillie's Clefairy ex count.
- Fixed: the 3.8.6 update lines now show in Spanish, Portuguese, French, German and Italian.

## Pages only, after 3.8.6: pages built from data stay out of ads review (25 Dec 2026)

- Changed: the 15 deck list pages (core cards, flex slots and matchups, with no written guide yet) are out of search and the sitemap until they get a guide. They stay up and linked.
- Changed: robots.txt keeps AdSense's crawler off the card guides and the deck list pages, which will carry no ads. Search crawlers are not affected.
- Changed: card guides no longer show a byline, since their text is built from card and tournament data.

## RdyDeck 3.8.6 (build 239): iPhone layout fixes (24 Dec 2026)

- Fixed: iPhone Date Box and Dropdowns. On iPhone the Log a Match date box ran into Event, and date boxes and dropdowns were a different height and shape from the text boxes. I made them match the text boxes, with my own arrow on dropdowns. The Sparring dropdowns are full height too.
- Fixed: iPhone Save Bar Gap. The Save bar on Log a Match and other sheets sat above the bottom of the screen, with the form showing under it. It now reaches the bottom.
- Fixed: iPhone Deck Tabs Under the Status Bar. With RdyDeck on the home screen, the deck tabs and top bars slid up under the status bar as you scrolled. They now stop below it.

## RdyDeck 3.8.5 (build 238): import, grade, Sparring and wording fixes (23 Dec 2026)

- Added: Cancel When a Pasted List Grades Itself. A pasted list still grades itself after a moment, and I put a Cancel beside that line. The list stays in the box.
- Added: Take Back a Card in Sparring Before You Discard. A card or Ability that asks you to discard first can be taken back until you pay. Once you discard, the play stands.
- Changed: Opponent Prize Read Lists Recent Decks First. The decks you opened last come first, and I added a search box once you have more than 8 choices.
- Changed: Goldfish says Next Turn, not End turn, once an attack has ended your turn.
- Fixed: Pasted Card Names. A line with only a card name now gets a Standard legal printing with its picture. The import box names any card with no legal printing, and goes by the name when a set code and number belong to another card.
- Fixed: Home Grade. I work the saved grade out again when a card's data changes, so home and the deck page agree. Home says when a Standard deck has cards that are not Standard legal now.
- Fixed: Top Fix Prediction. Upgrades grade a swap in the order the saved list will have, and a swap that lifts only Synergy or Power says the grade stays.
- Fixed: Sparring. It opens the deck you picked, counts what each Special Energy provides, logs both sides' setup and the cards an attack discards, and says who is ahead at the 5 turn limit.
- Fixed: Goldfish. A search that must take a card no longer offers Take nothing, and the log shows the whole game.
- Fixed: No ad loads behind the age question on a slow device.
- Fixed: The Strategy Scout search box showed dark text on a dark page. It takes the app's colors now.
- Fixed: Prize Game Move. A tap on a side card places the card you carry on a computer too, and the Sort button reads Custom Order after a move.
- Fixed: Quickest Win and Sparring say when a Knock Out is worth more Prize cards than are left.
- Fixed: Tournament Log Prize Averages. A side left blank no longer counts as 0.
- Fixed: Tier List Maker shows its Show All Decks button at every screen width.
- Fixed: Deck Compare and Prize Map Planner name the mode you are in when you switch.
- Fixed: Switching language keeps the right address and tab title, years are not written like counts, and the privacy and delete data footers follow the language.
- Fixed: The fan-made notice on home has its own place on wide screens, and Tournament Strength fits on the wide grade picture.
- Fixed: Odds, Up and Coming, Trends, Bracket, share sheets and the deck and card guides say what their numbers mean, with N/A in place of blank cells.
- Privacy Policy: a paragraph on the Creator Kit, Share the App and backups, in all 6 languages. The Privacy Policy, Terms and Delete Your Data now share one date.

## RdyDeck 3.8.4 (build 237): Paste a Battle Log and Strategy Scout (22 Dec 2026)

- Added: Paste a Battle Log. In Log a Match I added a box for the battle log TCG Live copies after a game. I read it on your device and fill in the result, the Prize cards each side took and who went first, plus a guess at the opponent's deck when that box is empty. In best of three, each log fills the next game. Each match with a log gets a Battle Log button: the Prize race turn by turn, the Prize cards you took, your opening hand, the opponent's Pokémon, and the cards in your list the log never shows. I keep a short summary only, never the log itself or player names. English logs only for now.
- Added: Strategy Scout. I added a fifth daily game. Your opponent plays a real tournament deck, the best placed list of one of the decks played most, the same for everyone that day. Each turn shows one more card from it, and you get 5 turns to name the deck. A wrong guess says how many of the cards shown that deck's own top list plays. I pick the cards from the top lists so each one rules out more decks and the fifth card always leaves only one, so every game can be solved.

## RdyDeck 3.8.3 (build 236): Casual and Expert switch at the top (16 Dec 2026)

- Changed: Casual and Expert Switch at the Top. I moved the switch from a box at the foot of the Grade and Odds tabs to a slim row at the top of both, right under the deck tabs. The grade is the same in both modes.

## RdyDeck 3.8.2 (build 235): Best and Worst Matchups in Notes (16 Dec 2026)

- Added: Best and Worst Matchups in Notes. I put each deck's 3 best and 3 worst matchups on its Notes tab, from tournament win rates, with the number of matches beside each. Matchups under 20 matches are left out, and where a deck guide has a Matchup Note on that deck, it shows under the matchup.

## RdyDeck 3.8.1 (build 234): Top 8 Rate on Top Decks and green up arrows (12 Dec 2026)

- Added: Top 8 Rate on Top Decks. I put each deck's Top 8 Rate on Top Rated and Up and Coming on the home page, the same number Meta Stats shows.
- Fixed: Up Arrows Are Green. I made the Up and Coming arrow green, so up is green and down is red everywhere.

## RdyDeck 3.8.0 (build 233): Top Cut Prep, Tournament Rules, Top 8 Rate, Opening Hand tips and Card Strength for draw Abilities (12 Dec 2026)

- Added: Top Cut Prep. Pick your deck and the deck you face next to see the matchup and a plan to win, from our deck guides. For between rounds.
- Added: Tournament Rules in Rulings. What the rules say about phones, notes, scouting and top cut deck lists, each with the rule it comes from.
- Added: Top 8 Rate in Meta Stats. In Expert Mode: how much each meta deck is played and how often its lists make Top 8.
- Added: How to Play Your Opening Hand. On the Hand tab: which line to build, what to bench and which search card finds each piece.
- Fixed: Card Strength for Draw Abilities and Locks. Pokémon that draw every turn, like N's Zoroark ex, and Night Joker locks now count in full, so N's Zoroark grades higher.

## RdyDeck 3.7.12, pages only: search snippets for two deck guides (12 Dec 2026)

## RdyDeck 3.7.11 (build 232): language pages arrive translated, and who runs RdyDeck (11 Dec 2026)

- Language Pages Now Open Already Translated
- About RdyDeck Now Says Who Runs It

## RdyDeck 3.7.10 (build 231): move and sort cards when checking prizes and in Quickest Win (9 Dec 2026)

- Move and Sort Cards When Checking Prizes and in Quickest Win

## RdyDeck 3.7.9, pages only: card guides out of search for AdSense (9 Dec 2026)

## RdyDeck 3.7.8 (build 230): N's Zoroark grading and search card setup speed (9 Dec 2026)

- N's Zoroark Grading Bug Fixed
- Search Card Setup Speed Bug Fixed

## RdyDeck 3.7.7 (build 229): Goldfish Special Energy fix (9 Dec 2026)

- User Reported Bug Fixed: Goldfish Special Energy

## RdyDeck 3.7.6 (build 228): Sparring fixes for Night Joker and N's Castle (8 Dec 2026)

- Sparring Night Joker Bug Fixed
- Sparring N's Castle Bug Fixed

## RdyDeck 3.7.5 (build 227): search indexing fixes (7 Dec 2026)

## RdyDeck 3.7.4 (build 226): Playing Tips in 9 more deck guides, How to Practice in Casual mode, Sparring drills from guide tips, Event Day Kit, and the gap map: Copy Counts by opponent, Prize Map Planner, Brew Finder, Event Calendar, Table Tools, Tournament Basics, After Event Review, Buy List, Watch Real Games (6 Dec 2026)

- Playing Tips in 9 More Deck Guides
- How to Practice in Casual Mode
- Sparring Drills From Deck Guide Tips
- Event Day Kit: Deck List, Legality and What to Bring
- Copy Counts by Opponent Deck
- Prize Map Planner: Your Deck vs a Top Deck
- Brew Finder: Search Every Standard Card
- Event Calendar: Set Dates and Big Events
- Table Tools for Paper Games
- Tournament Basics for Your First Event
- After Event Review in the Tournament Log
- Buy List for Cards You Don't Own Yet
- Watch Real Games in Deck Guides
- Sparring Oil Salvo Bug Fixed

## RdyDeck 3.7.3 (build 225): Playing Tips and Matchup Notes in 7 deck guides (6 Dec 2026)

- Playing Tips and Matchup Notes in Deck Guides

## RdyDeck 3.7.2 (build 224): Deck Compare for any two decks (5 Dec 2026)

- Deck Compare for Any Two Decks
- Compare Button on Top Lists

## RdyDeck 3.7.1 (build 223): tier list name reminder, tier list pictures save straight to the phone, privacy policy clarified (3 Dec 2026)

- Tier List Maker Now Under Top Decks
- Tier List Pictures Save Straight to Your Phone
- Tier List Name Reminder
- Privacy Policy Updated
- Italian Label Fixed

## RdyDeck 3.7.0 (build 222): Casual and Expert, Meta Stats, Your Results, Tier List Maker (3 Dec 2026)

- Added: Casual and Expert Modes. Casual keeps the grade, the breakdowns and tips. Expert shows every stat. Switch in Settings or on the Grade tab.
- Added: Meta Stats. In Expert Mode: a Matchup Grid of the top 16 decks, Trends week by week, Copy Counts for any meta deck and a Bracket that plays out a top cut.
- Added: Your Results. Log your matches and see your record on the Grade tab, next to how decks like yours did in tournaments.
- Added: Tier List Maker. Drag tournament decks into tiers, then share a link or save a picture.

## RdyDeck 3.6.34 (build 221): Google Play bar for Android browsers (3 Dec 2026)

- Google Play Bar for Android Browsers

## Guide bylines, pages only (3 Dec 2026)

## RdyDeck 3.6.33 (build 220): Core and Flex, Copy Count, What's Changing, view links, deck list pages (3 Dec 2026)

- Core and Flex Cards on the Grade Tab
- Win Rate by Copy Count
- What's Changing in Top Decks
- Shared Decks Open on the Same Tab
- More Deck List Pages

## RdyDeck 3.6.32 (build 219): Prize Check bug fixed (2 Dec 2026)

- Prize Check Bug Fixed

## RdyDeck 3.6.31 (build 218): Quality of life fixes (2 Dec 2026)

- Edit Deck Asks Before Losing Changes
- Try It on Each Swap
- Grade Change Shown After Save
- Save as New Deck
- Copy for TCG Live on the Cards Tab
- Undo After Deleting a Deck
- Sparring Starts with Your Deck
- Expanded Card Search

## RdyDeck 3.6.30 (build 217): Easier deck editing (2 Dec 2026)

- Easier Deck Editing

## RdyDeck 3.6.29 (build 216): Full audit, rotated cards and translations (1 Dec 2026)

- Rotated Cards Fixed
- Guide Fixes
- More Translations

## RdyDeck 3.6.28 (build 215): Every attacker graded in 6 scenarios (1 Dec 2026)

- Every Attacker Graded in 6 Scenarios
- Going First or Second Fixed

## RdyDeck 3.6.27 (build 214): Sparring layout for desktop (1 Dec 2026)

- Sparring Layout for Desktop

## RdyDeck 3.6.26 (build 213): Stage 2 setup speed counts turn 3 (30 Nov 2026)

- Stage 2 Setup Speed Counts Turn 3

## RdyDeck 3.6.25 (build 212): Sparring rules, Sparring decks, 5 new deck guides (29 Nov 2026)

- Sparring Rules Fixed
- Sparring Decks Fixed
- 5 New Deck Guides
- Text Fixes

## RdyDeck 3.6.24 (build 211): Goldfish text fix (29 Nov 2026)

- Text Fixes

## RdyDeck 3.6.23 (build 210): Hydrapple damage, Wild Growth in Sparring and setup odds (29 Nov 2026)

- Hydrapple Damage Fixed
- Wild Growth Odds Updated
- Ogerpon Meganium Hydrapple Guide Updated

## RdyDeck 3.6.22 (build 209): card guide and Meta Decks search titles (29 Nov 2026)

- Card Guides and Meta Decks Updated

## RdyDeck 3.6.21 (build 208): audit text fixes, privacy policy in 6 languages, home intro (28 Nov 2026)

- Ogerpon Meganium Hydrapple Guide Updated
- Privacy Policy in 6 Languages
- Home Page Intro Added
- Text Fixes

## RdyDeck 3.6.20 (build 207): deck guide and rules record cleanup (28 Nov 2026)

- Ogerpon Meganium Arboliva Guide Updated

## RdyDeck 3.6.19 (build 206): Anonymous usage counts (28 Nov 2026)

- Anonymous Usage Counts

## RdyDeck 3.6.18 (build 205): privacy policy ready for shared event results (28 Nov 2026)

- Privacy Policy Updated

## RdyDeck 3.6.17 (build 204): Install App button translated (27 Nov 2026)

- Install App Button Translated

## RdyDeck 3.6.16 (build 203): phones reach the guides, FAQ and worked example faster (27 Nov 2026)

- Phones: Easier Links to Guides and FAQ

## RdyDeck 3.6.15 (build 202): How RdyDeck Works, a short visible text block on the home page (27 Nov 2026)

- Home Page: How RdyDeck Works Section

## RdyDeck 3.6.14 (build 201): Odds tab says games out of 100, adds Brick Hand, Going First or Second and Copy Counts (26 Nov 2026)

- Odds Tab: Brick Hand, Copy Counts and Going First or Second

## RdyDeck 3.6.13 (build 200): deck guide titles lead with the deck list, and the Deck Grader page grows into a full guide (25 Nov 2026)

- Deck Guides and Deck Grader Page Updated

## RdyDeck 3.6.12 (build 199): Crispin's choice buttons name their card (25 Nov 2026)

- Crispin Choice Labels Fixed

## RdyDeck 3.6.11 (build 198): app files read from the app's own folder after a language switch (25 Nov 2026)

- Switching languages works offline too

## RdyDeck 3.6.10 (build 197): the welcome sheet opens with the page (25 Nov 2026)

- The welcome screen opens faster on a first visit

## RdyDeck 3.6.9 (build 196): Bench count attacks show their full hit (25 Nov 2026)

- Bench count attacks show their full hit, like Lillie's Clefairy ex at 220

## RdyDeck 3.6.8 (build 195): a home page for each language (25 Nov 2026)

- Each language has its own home page, like rdydeck.com/es/

## RdyDeck 3.6.7 (build 194): Deck Checker is now called Deck Grader (25 Nov 2026)

- Deck Checker is now called Deck Grader

## RdyDeck 3.6.6 (build 193): links to other sites open again (25 Nov 2026)

- Links to other sites, like Google Play, open again

## RdyDeck 3.6.5 (build 192): privacy pages say the app is on Google Play (25 Nov 2026)

- Privacy pages updated for Google Play

## RdyDeck 3.6.4 (build 191): the Play listing is live, linked from the site (25 Nov 2026)

- RdyDeck is on Google Play

## RdyDeck 3.6.3 (build 190): SEO update (25 Nov 2026)

- Card Guides and Daily Games links on the home screen

## RdyDeck 3.6.2 (build 189): Transformation Tome needs 2 copies (25 Nov 2026)

- Transformation Tome needs 2 copies to play

## RdyDeck 3.6.1 (build 188): Tournament Strength counts local in-person events (24 Nov 2026)

- Tournament Strength now counts local in-person events

## RdyDeck 3.6.0 (build 187): quick add the top tournament list (24 Nov 2026)

- Add any top deck's best tournament list in one tap

## RdyDeck 3.5.15 (build 186): deck guides fixed, main attacker for Ogerpon engine decks (24 Nov 2026)

- Deck guides now name the right main attacker

## RdyDeck 3.5.14 (build 185): Legendary Stadiums need both halves (24 Nov 2026)

- Legendary Stadiums need both halves

## RdyDeck 3.5.13 (build 184): De-bling is now Cheapest Version (24 Nov 2026)

- De-bling is now called Cheapest Version

## RdyDeck 3.5.12 (build 183): one capitalization rule (24 Nov 2026)

- Titles and headings capitalized the same way everywhere

## RdyDeck 3.5.11 (build 182): faster card loading on school wifi (24 Nov 2026)

- Faster card loading on school wifi

## RdyDeck 3.5.10 (build 181): deck guides for every Top deck (24 Nov 2026)

- Deck guides for Ogerpon Meganium Arboliva and Okidogi Barbaracle

## RdyDeck 3.5.9 (build 180): Top decks on home (24 Nov 2026)

- Top decks on home: Top Rated and Up and Coming

## RdyDeck 3.5.8 (build 179): the daily games get their own names (24 Nov 2026)

- Daily games renamed: Prize Check and Quickest Win

## RdyDeck 3.5.7 (build 178): card data loads on school and work networks (24 Nov 2026)

## RdyDeck 3.5.6 (build 177): the logo matches the Instagram picture (24 Nov 2026)

## RdyDeck 3.5.5 (build 176): What to fix first sits under the grade (24 Nov 2026)

## RdyDeck 3.5.4 (build 175): Tidier deck tabs (24 Nov 2026)

## RdyDeck 3.5.3 (build 174): A reordered home screen on phones (24 Nov 2026)

## RdyDeck 3.5.2 (build 173): A tidier home screen on phones (24 Nov 2026)

## RdyDeck 3.5.1 (build 172): Card strength (24 Nov 2026)

## RdyDeck 3.5 (build 171): Deck strength reads the cards more closely (24 Nov 2026)

## RdyDeck 3.4.42 (build 170): a note when the two scores disagree (24 Nov 2026)

## RdyDeck 3.4.41 (build 169): Overall, Deck strength and Tournament strength (24 Nov 2026)

## RdyDeck 3.4.40 (build 168): Top decks score higher on Tourney strength (24 Nov 2026)

## RdyDeck 3.4.39 (build 167): Card guide search listing fixed (24 Nov 2026)

## RdyDeck 3.4.38 (build 166): Deck strength and Tourney strength (23 Nov 2026)

## RdyDeck 3.4.37 (build 165): Grade image named after deck (22 Nov 2026)

## RdyDeck 3.4.36 (build 164): Card pictures in the deck guides (22 Nov 2026)

## RdyDeck 3.4.35 (build 163): Thin card guides out of search, Read the guide, rulebook notes (21 Nov 2026)

## RdyDeck 3.4.34 (build 162): Card guides built out and back in search (21 Nov 2026)

## RdyDeck 3.4.33 (build 161): Guide buttons in More, card guides kept out of search (21 Nov 2026)

## RdyDeck 3.4.32 (build 160): Rare Pull colors and score picture (21 Nov 2026)

## RdyDeck 3.4.31 (build 159): Photo import fixed (21 Nov 2026)

## RdyDeck 3.4.29 (build 157): Grade source in About (20 Nov 2026)

## RdyDeck 3.4.28 (build 156): Grade source on home page (20 Nov 2026)

## RdyDeck 3.4.27 (build 155): Rare Pull card art fixed (20 Nov 2026)

## RdyDeck 3.4.25 (build 153): What's new card fixed (20 Nov 2026)

## RdyDeck 3.4.24 (build 152): Losing decks grade lower (20 Nov 2026)

## RdyDeck 3.4.23 (build 151): Daily games new look (20 Nov 2026)

## RdyDeck 3.4.22 (build 150): Daily games fixes (20 Nov 2026)

## RdyDeck 3.4.21 (build 149): Daily games section (20 Nov 2026)

## RdyDeck 3.4.20 (build 148): Guess the Grade (20 Nov 2026)

## RdyDeck 3.4.19 (build 147): Rare Pull daily game (20 Nov 2026)

## RdyDeck 3.4.18 (build 146): Sparring game log fixes (20 Nov 2026)

## RdyDeck 3.4.17 (build 145): share card art for 30th Celebration (20 Nov 2026)

## RdyDeck 3.4.16 (build 144): clearer grade text for local results (20 Nov 2026)

## RdyDeck 3.4.15 (build 143): grades count local store events (20 Nov 2026)

## RdyDeck 3.4.14 (build 142): fairer grades for decks with no draw cards (19 Nov 2026)

## RdyDeck 3.4.12 (build 141): Sparring Energy and game log fixes (19 Nov 2026)

## RdyDeck 3.4.11 (build 140): Sparring search opens with the cards you can take (19 Nov 2026)

## RdyDeck 3.4.10 (build 139): Sparring shows Energy on matching Pokémon (19 Nov 2026)

## RdyDeck 3.4.9 (build 138): Sparring discard piles, deck search and fixes (19 Nov 2026)

## RdyDeck 3.4.8 (build 137): Sparring shows real cards and both boards (19 Nov 2026)

## RdyDeck 3.4.7 (build 136): Sparring with your saved decks, and fixes (19 Nov 2026)

## RdyDeck 3.4.6 (build 135): Sparring (19 Nov 2026)

## RdyDeck 3.4.5 (build 134): Goldfish back to 3 turns (19 Nov 2026)

## RdyDeck 3.4.4 (build 133): Watch out for box on the Grade tab (19 Nov 2026)

## RdyDeck 3.4.3 (build 132): Send feedback sends the message itself (19 Nov 2026)

## RdyDeck 3.4.2 (build 131): card lookups stop asking the card data service while it is down (19 Nov 2026)

## RdyDeck 3.4.1 (build 130): goldfish guide page, real app screenshots for search (18 Nov 2026)

## RdyDeck 3.4.0 (build 129): Goldfish damage and attacks, tap a card to play it, 5 turns

## RdyDeck 3.3.9 (build 128): puzzle deck search fixed, share your puzzle score (18 Nov 2026)

## RdyDeck 3.3.8 (build 127): Prize game moved to Drills, grade explainer moved to Questions, desktop layout, deck tabs reordered (18 Nov 2026)

## RdyDeck 3.3.7 (build 126): Rare Candy bug fixed (18 Nov 2026)

## RdyDeck 3.3.6 (build 125): De-bling button (18 Nov 2026)

## RdyDeck 3.3.5 (build 124): large text and landscape layout fixed (18 Nov 2026)

## RdyDeck 3.3.4 (build 123): 5 deck guides, creator kit guide, shorter titles (18 Nov 2026)

## RdyDeck 3.3.3 (build 122): audit fixes, numbers, photo deck import and TCG Live copy (18 Nov 2026)

## RdyDeck 3.3.2 (build 121): audit fixes, plus the Kingdra ex setup fix

## RdyDeck 3.3.1 (build 120): audit fixes

## RdyDeck 3.2.8 (build 118): deck checker wording, 6 new deck guides, first deck guide, FAQ and llms.txt for 3.2.7 (17 Nov 2026)

## RdyDeck 3.2.7 (build 117): dollar prices, offline starter decks, swipe, folds, phone text size, landscape, in-app dialogs, audit fixes, grades wait for card data, Expanded revivers (17 Nov 2026)

## RdyDeck 3.2.6 (build 116): grades for decks that bench Pokemon from the discard pile (17 Nov 2026)

## RdyDeck 3.2.4 (build 114): page to delete your data (17 Nov 2026)

## RdyDeck 3.2.3 (build 113): rules page in the Play app (17 Nov 2026)

## RdyDeck 3.2.2 (build 112): security headers (17 Nov 2026)

## RdyDeck 3.2.1 (build 111): deck links fixed (17 Nov 2026)

## RdyDeck 3.2 (build 110): card guides and search fixes (16 Nov 2026)

## RdyDeck 3.1.1 (build 109): ads for US visitors only (16 Nov 2026)

## RdyDeck 3.1 (build 108): card details, official rules and a Creator kit (16 Nov 2026)

## RdyDeck 3.0.2 (build 107): French, German and Italian (16 Nov 2026)

## RdyDeck 3.0.1 (build 106): fixes from the 3.0 audit (16 Nov 2026)

## RdyDeck 3.0 (build 105): Spanish and Portuguese, cards you own, prices, accuracy scoreboard (16 Nov 2026)

## RdyDeck 2.8.3 (build 104): how each Trainer works in your deck (16 Nov 2026)

## RdyDeck 2.8.2 (build 103): every card now gets a label (16 Nov 2026)

## RdyDeck 2.8.1 (build 102): What's new also names the 2.8 boards (15 Nov 2026)

## RdyDeck 2.8.1 (build 101): help Google and AI assistants find RdyDeck, deck guides refreshed (15 Nov 2026)

## RdyDeck 2.8 (build 100): Goldfish and daily puzzle boards easier to read (15 Nov 2026)

## RdyDeck 2.7.9 (build 99): grade vs win rate, and the results share counts newest set games three times (15 Nov 2026)

## RdyDeck 2.7.8 (build 98): tournament results count evenly with cards (15 Nov 2026)

## RdyDeck 2.7.7 (build 97): privacy policy and terms updated (15 Nov 2026)

## RdyDeck 2.7.6 (build 96): the app in smaller files, so updates download less (15 Nov 2026)

## RdyDeck 2.7.5 (build 95): fresh tournament data (15 Nov 2026)

## RdyDeck 2.7.4 (build 94): faster, steadier first load on phones (15 Nov 2026)

## RdyDeck 2.7.3 (build 93): audit fixes (15 Nov 2026)

## RdyDeck 2.7.2 (build 92): missing staples lower the grade (15 Nov 2026)

## RdyDeck 2.7.1 (build 91): unused code removed (15 Nov 2026)

## RdyDeck 2.7 (build 90): shareable grade cards (15 Nov 2026)

## RdyDeck 2.6.9 (build 89): Energy checked against each archetype's winning lists (15 Nov 2026)

## RdyDeck 2.6.8 (build 88): card data hunt, card roles and Special Energy (15 Nov 2026)

## RdyDeck 2.6.7 (build 87): setup speed can reach 10, toolbox decks need their board (15 Nov 2026)

## RdyDeck 2.6.6 (build 86): setup speed, And in Ask the odds (14 Nov 2026)

## RdyDeck 2.6.5 (build 85): easier to start, easier on phones (14 Nov 2026)

## RdyDeck 2.6.4 (build 84): AdSense site check (14 Nov 2026)

## RdyDeck 2.6.3 (build 83): deck guides and content pages (14 Nov 2026)

## RdyDeck 2.6.2 (build 82): pick the main attacker, or Toolbox (14 Nov 2026)

## RdyDeck 2.6.1 (build 81): a deck's name no longer changes its grade (14 Nov 2026)

## RdyDeck 2.6 (build 80): what top lists run, in the deck builder (13 Nov 2026)

## RdyDeck 2.5.6 (build 79): two different cards with one name each get their own data (13 Nov 2026)

## RdyDeck 2.5.5 (build 78): card traits checked across every source and import format (13 Nov 2026)

## RdyDeck 2.5.4 (build 77): Tera, Ancient and Future marks from every card source (13 Nov 2026)

## RdyDeck 2.5.3 (build 76): card names read the same from every source (12 Nov 2026)

## RdyDeck 2.5.2 (build 75): daily deck changes, Upgrades keep the attacker, reprint check, {P} Energy names (12 Nov 2026)

## RdyDeck 2.5.1 (build 74): bug hunt fixes (12 Nov 2026)

## RdyDeck 2.5 (build 73): upgrade suggestions, matchup chart, grade history, Trainers count more (12 Nov 2026)

## RdyDeck 2.4.3 (build 72): grades always finish, home buttons fit, puzzle on desktop (12 Nov 2026)

## RdyDeck 2.4.2 (build 71): fixes from the 11 Nov evening audit (12 Nov 2026)

## RdyDeck 2.4.1 (build 70): trainer fit labels (11 Nov 2026)

## RdyDeck 2.4 (build 69): grades track tournament results (11 Nov 2026)

## RdyDeck 2.3 (build 68): daily puzzle, deck builder, MEP promo fix and a What's new log (11 Nov 2026)

## RdyDeck 2.2 (build 67): why each grade is what it is, play rules in Hand and Goldfish, deck order on home, audit fixes, a grade check and the old address redirect (11 Nov 2026)

## RdyDeck 2.1.1 (build 66): Rare Candy needs the Basic (11 Nov 2026)

## RdyDeck 2.1 (build 65): Trainers, Special Energy and the ACE SPEC in the grade, a tighter Synergy and Power, delete deck in the deck menus, and Against the meta over two sets (11 Nov 2026)

## RdyDeck 2.0.3 (build 64): deck strength from tournament finishes, and no grade cliff at the one-shot line (11 Nov 2026)

## RdyDeck 2.0.2 (build 63): lock, mill and stall decks graded on how they win (11 Nov 2026)

## RdyDeck 2.0.1 (build 62): grade fixes for attacks with conditions, Festival Lead attacking twice and Okidogi, SEO fixes, and meta notes (11 Nov 2026)

## RdyDeck 2.0 (build 61): Against the meta matchup stats, the Android app in the header, and grade fixes for Joltik Box, Alakazam, Slowking and Crustle (10 Nov 2026)

## 1.x: the PrizeTrainer era (builds v1 to v60)

- v60: the grade reads what every Pokemon's Abilities and attacks do from card text, and Power counts more kinds of decks right (10 Nov 2026)
- v59: toolbox decks graded right, Abilities read from card text, more pasted list formats, and new flags for dead Rare Candy, thin lines, no search and no Boss's Orders (10 Nov 2026)
- v58: Goldfish plays your cards' own text, and Turn 1 line can be played out (10 Nov 2026)
- v57: illegal lists no longer read Tournament-ready, and the grade flags dead cards, no draw Supporters and heavy Energy (10 Nov 2026)
- v56: the grade reads attacks that count Pokemon in play and cards off the top of the deck (10 Nov 2026)
- v55: the grade reads discard pile damage, Ability boosts and natural Stage 2 lines (10 Nov 2026)
- v54: the grade reads damage the card text spells out (10 Nov 2026)
- v53: the grade names each deck's real main attacker (10 Nov 2026)
- v52: ad spots on menu and data screens (9 Nov 2026)
- v51: Prerelease section hidden for now (9 Nov 2026)
- v50: new sets reach the Prerelease section on their own (9 Nov 2026)
- v49: Prerelease section (9 Nov 2026)
- v47: home and guide ad spots, ads privacy policy (9 Nov 2026)
- v46: Android note (9 Nov 2026)
- v45: sample grade, share grade, numbered daily (9 Nov 2026)
- v44: guide pages for search (9 Nov 2026)
- v43: ready for the Google Play app (9 Nov 2026)
- v42: feedback by email (9 Nov 2026)
- v41: RdyDeck moves to rdydeck.com (9 Nov 2026)
- v40: audit fixes (9 Nov 2026)
- v39: fixes from testing the live site
- v38: more room, one type system, settings, SEO, legal drafts and the Ready Check logo

# RdyDeck

Grade your Pokémon TCG deck, then drill it. Free, offline, no account.
Live at https://rdydeck.com/

The app was called Prize Trainer before v37. The repo name, the saved deck storage and the offline cache names keep the old name on purpose: changing any of them would wipe saved decks or break installed copies. Since v41 the app lives at rdydeck.com (a Cloudflare Worker serves this repo there). The old address, https://optumesto.github.io/PrizeTrainer/, still works: players with saved decks see a banner that moves them over, and everyone else goes straight to rdydeck.com.

Copyright 2026 Optume Ventures LLC. All rights reserved. This is not open source: the code is public so the site can be served and read, and it is published for viewing only, with no copying, hosting or reuse without written permission (see LICENSE).

Unofficial fan-made app. Not affiliated with Nintendo or The Pokémon Company.

## What the repo should look like

```
PrizeTrainer/
  .github/workflows/refresh-data.yml   weekly job that refreshes data.json
  refresh-data.mjs                     the script that job runs first
  check-cards.mjs                      then this one: checks card facts in both card databases
  refresh-matchups.mjs                 then this one: deck vs deck win rates from Limitless online tournaments
  .github/matchups-cache.json          what that script already read, so each event is read once
  .github/workflows/watch-sets.yml     twice a day: moves the Prerelease section to the next set
  watch-sets.mjs                       the script it runs (whole card lists only, both databases must agree)
  set-watch.md                         what the set watch found last (the job writes it)
  index.html                           the app's page (its markup and styles)
  js/                                  the app's scripts, one file per part, run in the order index.html lists them
  app-file.mjs                         stamps each js/ file's ?v= (run --stamp after editing one) and builds the one-file copy
  sw.js                                offline support (cache name shows the version)
  manifest.json                        name and icons for Install app
  data.json                            meta, starter decks, rotation, set codes, card fixes
  card-check.md                        the weekly card check report (the job writes it)
  learn-text-*.json, learn-notes.json  Lessons (js/v101-learn.js): the words in each language, and the deck guides' Matchup Notes (built by build-pages.mjs)
  week-now.mjs, tests/field-types.mjs  the grade's weekly field data in matchups.json: each deck against this week's decks, and what each deck hits for Weakness (js/v102-grade-criteria.js)
  rogue-lists.json, rogue-lists.mjs    Rogue Decks: rarely played decks that made Top 8 (the job writes the file, tests/rogue-grades.mjs adds the grades)
  matchups.json                        win rates for Against the meta on the Grade tab (the job writes it)
  terms.html, privacy.html             Terms of Service and Privacy Policy
  rulings.json                         official rules the card details show: each in our own words, with its TPCi document, page and the day it was checked
  rulings.html                         the Rules page, built from rulings.json by build-pages.mjs
  rulings-sources.md                   internal record of each rules citation, how it was read, and card rulings with no public original
  cards/                               card guide pages (one per card top decks play, and cards/index.html), built by build-pages.mjs
  card-pages-data.mjs                  writes .github/card-pages.json, the card text those pages use (from pokemon-tcg-data)
  robots.txt, sitemap.xml              for search engines
  saira*.woff2                         the app's fonts (4 files)
  icon*.png, icon.svg, apple-touch-icon.png, og-image.png   icons and the share image
  .nojekyll                            tells GitHub Pages to serve files as they are
  .github/workflows/grade-check.yml    grades the 128 top lists on every push and fails if any grade moved
  tests/grade-check.mjs                the grade check itself (see "Grade check" below)
  tests/grade-lists.json               the 128 top 16 lists it grades
  tests/grade-cards.json.gz            the card data it reads, saved so every run reads the same cards
  tests/grade-baseline.json            the grades each list should get
  tests/card-details-check.mjs         taps cards on the Cards tab: full text, rules, five languages, grade unchanged
  tests/table-brew-check.mjs           Table Tools and Brew Finder: coin, damage, Special Conditions and Checkup, Prize cards, card search, Works With
  tests/creator-kit-check.mjs          the Creator kit and its OBS card (?overlay=1): same grade, no ads, nothing saved
  tests/ads-where-check.mjs            ads for US visitors only: the Worker's /api/where, and no ad code, spot or age question elsewhere
  tests/anon-counts-check.mjs          anonymous usage counts: only listed fields, rdydeck.com only, online only, the Worker's checks and daily totals
  tests/seo-check.mjs                  search checks: github.io copy noindexed, titles, descriptions, breadcrumbs, tool links, cache times
  tests/rare-pull-art-check.mjs        Rare Pull: every answer shows the printing the top lists run (set and number), not another card of that name
  .github/workflows/screen-check.yml   on every push that changes the app: the checks in tests/ and pictures of the main screens (saved on the screen-shots branch)
  tests/run-checks.mjs                 runs the checks in tests/ together and says which failed
  tests/screens/shoot.mjs              the pictures: phone, tablet and computer, dark and light, six languages, Chrome and Safari's engine
  tests/package.json, package-lock.json   jsdom, which the check needs to run the app outside a browser
  CHANGES.md, README.md, LICENSE
```

Nothing else. In particular no `.txt` copies of these files: GitHub Pages ignores them.

## Set it up (GitHub website, about 10 minutes)

Do this on a computer if you can. Phones often save `.html` and `.js` files as `.txt`, which is why v33 never went live.

### 1. Delete the stray files

In the repo, open each of these, tap the **...** menu at the top right of the file, choose **Delete file**, then **Commit changes**:

- `index.txt`
- `sw.txt`
- `CHANGES.txt`
- `refresh-data.txt`
- `refresh-data.yml` (the one at the root; the new one goes in `.github/workflows/`)

### 2. Upload the new files

1. Unzip `prizetrainer-repo.zip`.
2. In the repo, **Add file**, then **Upload files**.
3. Drag in everything from the unzipped folder, folders included: the files at the top level (`index.html`, `sw.js`, `data.json`, `manifest.json`, the icons and the rest) and the `.github`, `js`, `puzzle` and `tests` folders. Files with the same name are replaced.
4. **Commit changes.**

Folders and files whose names start with a dot are hidden on most computers. On a Mac press Cmd + Shift + . in Finder to show them; on Windows turn on View, Hidden items. If `.github` still will not upload, make it by hand: **Add file**, **Create new file**, type `.github/workflows/refresh-data.yml` as the name (the slashes make the folders), paste in that file's contents, and commit. Do the same for `refresh-data.mjs` (at the top level, next to index.html) if it is missing, and for `.nojekyll` (an empty file is fine).

### 3. Check the names

The repo's front page should match the layout above. Any file ending in `.txt` is wrong: open it, tap the pencil, fix the name in the box at the top, and commit.

### 4. Turn on the weekly job

1. **Settings**, then **Actions**, then **General**.
2. Under Actions permissions choose **Allow all actions and reusable workflows**.
3. Under Workflow permissions choose **Read and write permissions**, then **Save**.
4. Open the **Actions** tab. If it asks, tap the button to enable workflows.
5. Pick **Refresh data.json**, then **Run workflow**. It should finish with a green tick in about 3 to 5 minutes. It commits `data.json` and `card-check.md`.
6. Open `card-check.md` in the repo. Anything under "Needs a person to check the printed card" is a place where the two card databases disagree and the app could show something wrong. Check it against the card on Limitless and tell Claude what you find.

After that it runs every Monday at 09:17 UTC (4:17 AM New York time in winter). GitHub switches scheduled jobs off after 60 days with no activity in the repo. Since the job only commits when something changed, check the Actions tab now and then and tap **Enable workflow** if it shows as disabled.

### 5. Check GitHub Pages

**Settings**, then **Pages**: Source should be **Deploy from a branch**, branch **main**, folder **/ (root)**. It is already set up this way if the site works today.

### 6. Check the live version

Wait 1 to 3 minutes after the commit, then:

- Open https://rdydeck.com/sw.js and look for the newest `prize-trainer-v` number.
- Open the app, then **Help**. It should show the newest version number.
- On a phone where the app is installed, close it fully and open it twice. The first open fetches the new version; the second shows it.

## Grade check

Before a release, the Grade check on the Actions tab must be green. It runs on every push that changes `index.html` or a file in `js/` and grades the 128 top lists with that commit's code. If any grade, Synergy or Power moved from `tests/grade-baseline.json`, it fails and lists each move.

- After editing any file in `js/`, run `node app-file.mjs --stamp` so index.html links the new copy (browsers keep each file until its `?v=` changes). The check fails if a stamp is out of date.
- A move you meant (a grader fix): run `node tests/grade-check.mjs --update` and commit the new baseline with the fix, so the moves are on record.
- A move you didn't mean: that's the bug the check is for.
- To run it on a computer: `npm ci --prefix tests`, then `node tests/grade-check.mjs`. No network needed.
- The saved card data came from pokemontcg.io alone (TCGdex couldn't be reached when it was made) and has no MEP promo set, so list 059 (Mega Charizard X) is capped at 4.9 by its MEP Charmander. 2.1.1 does the same with this data. Reading the cards again, as below, should clear it.
- The card data is frozen in `tests/grade-cards.json.gz`, so a new set or an API change never moves a grade by itself. To read the cards again on purpose, delete that file and push; the next run reads the card APIs and commits new data and a new baseline.

## Old address

`optumesto.github.io/PrizeTrainer/` still serves the files, because the rdydeck.com Worker reads them from there. Visitors who land there are sent on to the same page on rdydeck.com: the guide pages, Terms, Privacy and the 404 page do it at once, and the app does it for anyone with nothing saved. A player with saved decks sees the "Move my decks" banner instead, so nothing is lost. Don't add a server redirect at GitHub Pages: rdydeck.com would loop.

## Rotation

When Pokémon announces the 2027 rotation (expected around January, H mark), edit the `rotation` block in `data.json` on GitHub: marks, dates, source link and `"announced": true`. No new app version is needed. The weekly job never changes rotation.

## Ads (later, only after AdSense approves the site)

- Fill in `PT_ADS` near the top of the v32 script block in `index.html` (search for `PT_ADS`): the publisher id and an ad unit id for each spot (home, grade, odds, odds2, cards, cards2, results, tlog). Make them responsive display units in AdSense (one unit can be used for all of them): the app sets each spot's exact size, 320 by 100 on phones and sized to its column on computers. A blank spot stays off, and nothing shows and no ad code loads until the publisher id and at least one spot are set.
- The guide pages have their own fill-ins at the top of `ads.js`: the same publisher id, `slot` for the first guide spot and `slot2` for the second, also responsive display units.
- A spot only shows when it is at least one screen height away from another ad on the same screen, so phones can show up to 10 spots across the app and guides, and a computer up to 8.
- Keep Auto ads off in AdSense. Ads never show in the Play app (?src=play) or offline.
- Ads are for visitors in the United States only (3.1.1). The app and the guide pages ask rdydeck.com/api/where (the Worker in `worker/`) once a visit; anything but {"ads":true} means no ad code, no spot and no age question. To add a country, add its code to `AD_COUNTRIES` in `worker/rdydeck-worker.js` and update the Privacy Policy first.
- AdSense gives you an `ads.txt` line. It must sit at the root of the domain. rdydeck.com serves this repo from its root, so `ads.txt` goes in this repo's top folder.

## Credits

Card data from TCGdex (MIT license) with pokemontcg.io as a backup. Decklists, meta and card images from Limitless TCG. Fonts: Saira and Saira Condensed by Omnibus-Type (SIL Open Font License 1.1). Pokémon, card names, card text and card images are trademarks and copyright of their respective owners.

Copyright 2026 Optume Ventures LLC. All rights reserved. See LICENSE.

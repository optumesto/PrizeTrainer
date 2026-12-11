# Spanish and Portuguese (3.0)

French, German and Italian (3.0.2) live in js/i18n-fr.js, js/i18n-de.js and js/i18n-it.js, loaded only when picked. Their native speaker lists are i18n-notes-fr.md, i18n-notes-de.md and i18n-notes-it.md.

The app text can show in English, Spanish (es) or Brazilian Portuguese (pt-BR). Pick it in Settings, Language. The choice is saved on the device as `rd_lang`. Card names, attack names and ability names always stay in English, as printed on the cards players use.

## How it works

- `js/i18n.js` loads last. It reads the English on screen and swaps in the translation. New screens are translated as they appear.
- `I18N_ES` and `I18N_PT` are plain objects keyed on the exact English.
- `I18N_PAT` holds strings with numbers or names in them, as `[regex, es, pt]`.
- Anything marked `data-no-tr`, and card elements listed in `I18N_SKIP`, are never translated.
- A guard reads cards.json and the saved decks, and never changes a card name.
- `I18N_A29` holds the regexes for strings built in code (tournament log, prerelease, Opening hand, rules check, matchup lines). The Spanish and Portuguese texts are in `I18N_A29_ES` and `I18N_A29_PT`; the French, German and Italian files pass their own texts to `i18nA29Pats`, so one regex serves all five languages.
- `tests/i18n-check.mjs` opens 98 screens in each language (Spanish, Portuguese, French, German, then Italian) and fails on a changed card name, a dictionary key that is also a card name, a string left behind after switching back to English, a script error, English app text still showing on any screen, or a number left in English form (51.8, 5,885, 52% where the language writes 52 %).

## The leftover English check

After each screen the check walks the text on it (the active screen, open sheets and the toast). Text that is translated, is a card or deck name, is a set code and number, or sits inside `data-no-tr` or an `I18N_SKIP` element is fine. Any other English fails the check, unless the allowlist at the top of the test says it is card data:

- **Card names only.** Text that is nothing but card, attack and Ability names once counts, `x2`, `vs` and punctuation are taken out ("+2 Mega Kangaskhan ex", "Latias ex: Skyliner", "Surf (50)").
- **`KEEP_NAMES`**: proper names that stay as they are: Limitless TCG, TCGdex, Pokémon TCG API, (pokemontcg.io), Saira.
- **`CARD_TEXT`**: blocks built from card text. Text there stays English only when it names a card, attack or Ability. A sentence in these blocks with no card name in it still fails.
  - Grade tab findings and How it plays paragraphs (`#grade-body p`, `.gt`, `.t68-here`)
  - Deck builder sub-lines (`.bld-sub`): "Basic, 210 HP, Flip the Script, Cruel Arrow"
  - Puzzle actions (`#pz-act`, `.pz-btns`): "Basic Darkness Energy to Yveltal"

The test seeds `Math.random`, so every run deals the same hands and shows the same text. `--dump` lists every English string per screen, marked `LEFT` (fails) or `kept` (with the reason).

To exercise the 3.0.1 strings it also draws: grade history with 3 entries going up (one a results update), 17 entries going down with every kind of note (so the "first version and the newest 15" note shows), and 2 entries holding; Ask the odds with an "each" row and a one-card row (copies tuner), by turn 1 and in the opening hand; a finished resource drill (1 and 2 rounds) and a finished opponent prize read; Notes with an earlier version, so Edit log and Compare lists show card changes and "All ... prized" rows; Home with puzzles played on earlier days, won today and lost today, and a deck with 22 and then 1 card missing art.

## Adding a string

Add the English and its translation to both `I18N_ES` and `I18N_PT`. For a string with a number, add a pattern to `I18N_PAT`. Then run `node tests/i18n-check.mjs`.

## Wording to check with a native speaker

Spanish and Portuguese were both reviewed screen by screen in the 3.0.2 audit. What is settled and what is still open for each is below.

## Portuguese (pt-BR)

Reviewed screen by screen in 3.0.2. Settled against official Brazilian Portuguese sources (the Play! Pokémon tournament handbook in pt-BR, the Discover Lab explainer in pt-BR and Brazilian card text): cartas de Prêmio (lowercase carta, capital Prêmio), Campo Ativo, Banco, Apoiador, Estádio, Ferramenta Pokémon, Energia Básica, Habilidade (capital H), Nocautear, Estágio 1 and 2, Pokémon Básico, pilha de descarte, contadores de dano, PS for HP, Padrão / Expandido, marca de regulamentação, legal for format legality, Incolor. Basic Energy type words follow the Portuguese card names: Planta, Fogo, Água, Raio, Psíquica, Luta, Escuridão, Metal (so Energia Raio, not Elétrica).

House terms, one per concept: nota (grade), chances (odds, and the Chances tab), treinos (drills, and the Treinos tab), Prática (the Practice tab), confronto (matchup), taxa de vitória (win rate), retrospecto (a match record), melhorias (upgrades), coleção (set), jogando primeiro / em segundo (going first / second).

Still open:
- deck: official card text says baralho; the app says deck, as Brazilian players do. Switch only if the owner wants the card text word.
- ACE SPEC stays ACE SPEC, as printed on the English cards the app shows (3.7.12; was ÁS TÁTICO).
- Prerelease as Pré-lançamento, and Build and Battle Box kept in English (the Brazilian product name was not checked).
- "Not legal yet" (a deck that breaks a deck building rule) as Ainda não é legal: correct, but legal also means "cool" in Brazil.
- puzzle kept as puzzle (Seu puzzle, Modo puzzle).
- Numbers show in the local form (8,3 and 1.597); `i18nNums` rewrites them and the check fails on one left in English form.

## Spanish terms (3.0.2 audit)

Checked against the official Spanish rulebook material on pokemon.com (es-es), the Spanish JCC Pokémon Live interface and WikiDex. One word per concept:

- deck: baraja (as on Spanish cards, in the rulebook and in JCC Pokémon Live; "mazo" is gone). Feminine, so Sólida, Lista para torneo, calificada.
- Prize cards: cartas de Premio in full, premios for short. Active Spot: Puesto Activo. Bench: Banca. Supporter: Partidario. Item: Objeto. Pokémon Tool: Herramienta Pokémon. Stadium: Estadio. ACE SPEC: ACE SPEC, as on the English cards (3.7.12; was AS TÁCTICO). Basic / Special Energy: Energía Básica / Especial. Knocked Out: Fuera de Combate (no "K.O."). Ability: Habilidad. Retreat: Retirar, cost: coste. HP: PS. Stage 1/2: Fase 1/2. Evolves from: Evoluciona de. Discard pile: pila de descartes.
- Energy words: Planta, Fuego, Agua, Rayo, Psíquica, Lucha, Oscura, Metálica, Dragón, Incolora, Hada (the Basic Energy card names, "Energía Oscura Básica").
- Prerelease: Presentación. Build and Battle Box: Caja de Combina y Combate.
- grade: calificación (the deck tab says Nota, see below). Score: puntuación. Win rate: porcentaje de victorias (% de victorias in table headers). Matchup: enfrentamiento. Favored / Unfavored: Favorable / Desfavorable. Setup: preparar. Deal: reparto. Dates: "Datos del 15 nov 2026", "hasta el 15 nov 2026".
- Kept as players say them: Goldfish, Toolbox, top, meta, online, byes, mulligan.

Open questions for a Spanish speaker:

- baraja instead of mazo: official, but many Latin American players say mazo. Revert in one pass if the owner prefers mazo.
- Deck tabs are about 52 px wide, so they read Nota, Probab. and Entreno (scoped to .rv-tab). Elsewhere the words are Calificación, Probabilidades and Ejercicios.
- Still long on a 360 px phone, with no natural shorter wording: Barajas iniciales, Compartir calificación, Todas las barajas, Tiempo prom., En premios.


"Skip" and "Psychic" are also attack names, so they translate only inside named buttons.

## Still in English

These are the only English strings the check lets through (see The leftover English check above).

- Grader paragraphs built from card data ("How it plays", attack-specific findings)
- Puzzle action labels and builder lines that name cards or attacks
- Legal pages, the static HTML pages, deck guides, ads and the page title

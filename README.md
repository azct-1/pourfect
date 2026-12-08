# Pourfect

[![tests](https://github.com/azct-1/pourfect/actions/workflows/tests.yml/badge.svg)](https://github.com/azct-1/pourfect/actions/workflows/tests.yml)
![no dependencies](https://img.shields.io/badge/app%20dependencies-none-2fd17a)
![tested with Playwright](https://img.shields.io/badge/tested%20with-Playwright%20%2B%20pytest-7a45e0)

A cocktail study app I built while learning to bartend. Measurements were the hardest part for me
to memorize, so I made two tools that drill them: **Study Cards** (flash cards) and the
**Drink Builder** (a step-by-step trainer that grades every choice).

It's plain HTML, CSS and JavaScript with no frameworks and no build step. It runs offline, and
your progress stays in your own browser.

## Try it

**[Open the live demo](https://azct-1.github.io/pourfect/)** (free, no sign-in)

**How to use it:** Pick Study Cards to quiz yourself, or Drink Builder to make a cocktail step by
step and get graded on each step. It works offline, your progress stays in your own browser, and
nothing is sent anywhere.

![Study Cards showing a Margarita recipe in pour order](docs/study-cards.png)

## Highlights

- **70 drinks** with glass, method, garnish, pour order and price tier for every ingredient.
- **Drink Builder grades six steps:** glass, pour, mix, ice, garnish, serve. In strict mode,
  ingredients must go in cheapest first (mixers, then liqueurs, then spirits, toppers last),
  which is how many bars train new hires to limit waste.
- **Mastery tracking:** 1 to 3 stars per build, a "needs work" list, and ranks from Barback up
  to Master Mixologist.
- **Your own recipes:** add house drinks with a form. Every field is validated, and all text is
  escaped so it can't run as code.
- **Private by design:** a Content-Security-Policy blocks every network request, fonts are
  bundled, and there are no trackers, accounts or keys.
- **20 automated browser tests** run on every push, including a robot that builds all 70
  drinks start to finish.

![Drink Builder mid-pour: Tequila Sunrise with orange juice and tequila poured](docs/drink-builder.png)

## Debugging log

Real bugs I found while testing this release. Each one now has a test that fails on the old code
and passes on the fix.

### 1. A recipe that lists the same ingredient twice could never be finished

- **Symptom:** I saved a house recipe with simple syrup in two places (1 oz at the start,
  ½ oz at the end). In the Drink Builder, after pouring the first syrup, tapping the second
  "Simple syrup" button did nothing, so the drink was stuck on the Pour step forever.
- **Cause:** each ingredient button found its recipe line by **name**
  (`S.tiles.find(t => t.name === ...)`). Two buttons with the same name both matched the first
  line, which was already poured, so the tap was ignored. The Hint button had the same flaw and
  highlighted both buttons.
- **Fix:** each button now carries its **position** in the list (`data-i="3"`) instead of its
  name, and hints and wrong-answer marks use that position too.
- **Test:** `test_recipe_listing_same_ingredient_twice_can_be_finished` builds that exact
  recipe by following hints.

### 2. Damaged saved data crashed the app on startup

- **Symptom:** while stress-testing, I loaded the app with saved data that was slightly off
  (a blank recipe entry, a recipe list saved as the wrong type, a rank saved as text). The page
  threw errors like `Cannot read properties of null (reading 'ing')` and parts of it stopped
  working.
- **Cause:** the loaders trusted whatever was in `localStorage`. `v.recipes || []` lets a
  `null` entry or a non-list straight through, and `+"abc"` turns into `NaN`, which then
  indexed past the end of the rank table.
- **Fix:** an `objectsOnly()` guard keeps only real recipe objects, and the saved rank is
  reset to the first rank unless it's a whole number in range.
- **Test:** `test_app_still_opens_with_damaged_saved_data` runs 7 kinds of damaged data, and
  the test fixture fails on any JavaScript error.

### 3. Confirming the app is safe with tricky text (no bug, but worth proving)

- **Check:** I typed `Rum & Coke <img src=x onerror=...>` and a `<script>` note into the real
  recipe form, then opened the drink on every screen.
- **Result:** it shows as plain text everywhere and nothing runs, because user text is escaped
  once, in one place (`toCard()` in `library.js`), before any screen sees it. The test
  `test_recipe_text_is_shown_as_text_not_run_as_code` keeps it that way.

## How it works

| File | What it does |
|---|---|
| `js/data.js` | The 70-drink library. Each ingredient is `[amount, name, tier, note]`, listed in pour order. |
| `js/library.js` | Shared data layer: turns saved recipes into cards, escapes user text, saves to `localStorage`. |
| `js/study-cards.js` | Flash cards with filters, shuffle and "Got it / Study again". |
| `js/drink-builder.js` | The six-step trainer, pour-order rules, stars and ranks. |
| `js/glass.js` | Draws each drink as an SVG: glass shape, layered liquid, ice, garnish. |
| `js/setup.js` | Pick drinks, add house recipes, house rules. |
| `tests/` | pytest + Playwright tests that drive the real page in Chromium. |

Screens don't talk to each other directly. They register with `LIB.listeners` and redraw when
the library changes, so adding a recipe in Setup updates the cards and the builder at once.

## Design choices

- **No framework, no build step.** It started as a single page I studied from on my phone.
  Keeping it plain means it opens from a file, works offline, and has nothing to update.
- **Escape once, at the edge.** User text is escaped when a recipe becomes a card, so the many
  screens that display it can't forget to.
- **Pour order lives in the data.** The builder doesn't hard-code rules per drink. It groups
  ingredients by price tier and only allows the next group, so new recipes follow the same rule.
- **Tests drive the real page.** Instead of testing functions in isolation, the tests click
  through the app the way a person would, which is how bug #1 was found.
- **Phone first.** The layout is built for one-handed study behind a bar.

![Drink Builder on a phone, choosing a glass for a Mojito](docs/phone.png)

## Run it

Open `index.html` in any modern browser. That's it.

To run the tests (Python 3.10+):

```bash
pip install -r requirements-dev.txt
python -m playwright install chromium
python -m pytest -v
```

## Security and privacy

- No accounts, servers, API keys or secrets. A test scans the code for key patterns.
- The Content-Security-Policy allows only this app's own files and blocks all outgoing requests
  (`connect-src 'none'`). A test confirms a `fetch()` to another site is blocked.
- Progress and recipes are stored only in your browser's `localStorage`.
- Fonts are bundled under the SIL Open Font License (`fonts/licenses/`), so the page never
  contacts a font service.
- The menu-scan feature only works when the page runs inside the Claude app. In this standalone
  version it is switched off and says so.

## What I'd add next

- Export and import progress as a file, so you can move it to a new phone.
- Spaced repetition: bring back the cards you miss more often.
- A timed "rush hour" mode that queues several orders at once.

## Tech

JavaScript (ES2020), HTML, CSS, SVG · Python, pytest, Playwright · GitHub Actions

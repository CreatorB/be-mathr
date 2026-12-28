# Be Mathr code map

Manual guide to the repository: enough to continue the work without an agent.

## Run it locally

```bash
node --test             # run all tests
node scripts/serve.js   # local server, http://127.0.0.1:8123/
bash scripts/deploy.sh --dry-run
bash scripts/deploy.sh --env preview --dry-run
gh run list --repo CreatorB/be-mathr --limit 3
```

There is no build step: the files in `site/` are the website. The interface text is loaded
with `fetch`, so open the game through the local server, never with `file://`.

## Structure

| Path | Content |
|---|---|
| `site/index.html` | Every screen: setup, quiz, result. SEO metadata, JSON-LD, Open Graph image |
| `site/js/generator.js` | Seeded PRNG, questions per operation, answer options, answer check |
| `site/js/share.js` | Encode and decode the settings and the score for the share link |
| `site/js/app.js` | Quiz flow, two languages, keypad, countdown timer, theme, sound, confetti, localStorage |
| `site/css/style.css` | Light and dark theme with CSS variables, cards, 56 px touch targets |
| `site/i18n/id.json`, `site/i18n/en.json` | Interface text, both files need the same keys |
| `site/sw.js`, `site/manifest.webmanifest`, `site/icons/` | Service worker, PWA manifest, icons |
| `tests/` | Tests for the generator, the share link, the PWA files, and the theme |
| `scripts/deploy.sh`, `docs/runbooks/deploy.md` | Deployment plan and manual deployment steps |
| `.github/workflows/pages.yml` | Test, then publish `site/` to `creatorbe/games` branch `gh-pages` folder `be-mathr/` |

## Data flow

1. The setup screen collects the range, the operations, the answer mode, and the timer mode,
   then stores them in `localStorage` under `be-mathr.lastSettings`.
2. `startQuiz()` in `site/js/app.js` reads the settings and calls `buildQuestions()` in
   `site/js/generator.js`. The seed comes from the URL, so the same link gives the same questions.
3. `renderQuestion()` fills the question with `describeQuestion()` and the options with
   `buildChoices()`, four close numbers around the right answer.
4. `submitAnswer()` compares the answer with `evaluate()`, shows the feedback, and keeps the answer.
5. `finishQuiz()` computes the score, the accuracy, and the time, then fills the result screen.
   `encodeSettings()` in `site/js/share.js` puts the settings and the score into the share link.

## Add a feature

- New question kind: add it in `buildQuestions()` of `site/js/generator.js`, cover it in
  `tests/generator.test.js`, then show it in `renderQuestion()`.
- New language: copy `site/i18n/en.json`, keep the same keys in every language file, then add
  the language in `site/js/app.js`. `tests/pwa.test.js` checks the key parity.
- New screen: add the markup and the id to `site/index.html`, then switch to it with
  `showScreen()` in `site/js/app.js`.
- New shared parameter: add the field to `SETTING_FIELDS` of `site/js/share.js`, encode it in
  `encodeSettings()`, decode it in `decodeSettings()`, then read it in `applySharedSettings()`.
- Changed core asset: bump `CACHE_VERSION` in `site/sw.js`, otherwise returning players keep the
  old cached files.

## Traps

- `setup.from` (From) is a different key from `setup.start` (Start the quiz).
- The divisor is never zero, division always divides exactly, subtraction never goes below zero.

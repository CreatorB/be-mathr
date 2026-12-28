# Be Mathr

A maths game for young learners, by [Hasan B](https://github.com/CreatorB). Play online at
[creatorbe.github.io/games/be-mathr](https://creatorbe.github.io/games/be-mathr/).

Two languages, no account, no download, works on a phone. It can also be installed to the
home screen and keeps playing without internet.

| Language | Play |
|---|---|
| Indonesian | [creatorbe.github.io/games/be-mathr](https://creatorbe.github.io/games/be-mathr/) |
| English | [creatorbe.github.io/games/be-mathr](https://creatorbe.github.io/games/be-mathr/?lang=en) |

## What it does

- **Number range**: pick the smallest and largest number, for example 1 to 10.
- **Operations**: addition, subtraction, multiplication, division, each one can be switched
  on or off.
- **One question per number**: a range of 1 to 10 gives 10 questions per operation, so all
  four operations give 40 questions.
- **Shuffle**: shuffle the questions of a single operation, or mix every operation
  together.
- **Two ways to answer**: multiple choice with four options, or type the number on a
  large on-screen keypad.
- **Two feedback modes**: show the answer after every question, or only at the end.
- **Three timer modes**: no timer, a countdown of 1, 2, 3 or 5 minutes that ends the quiz
  by itself, or a timer that counts up.
- **Share**: send the score and the settings to a friend. On a phone the system share sheet
  opens, on a desktop the link is copied to the clipboard.
- **Theme**: light, dark, or follow the system. Dark shows a night sky with stars, light
  shows a day sky with clouds.
- **Answer check**: correct answers get a sound and a burst of confetti, wrong answers show
  the right answer. The final screen shows the score, the accuracy, the time, and a review
  of every question.
- **Installable**: add it to the home screen as an app. The core files are stored on the
  device, so the quiz still works without internet.

## Rules for young learners

- Division always divides exactly, so no answer is ever a fraction.
- Subtraction never goes below zero.
- The divisor is never zero.
- Wrong multiple-choice options are close to the right one, not random, so guessing is
  harder than thinking.

## Contributing

Contributions in either language are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for
the short version. A good first task is adding a language, a theme, or a new kind of
question.

## Structure

| Path | Contents |
|---|---|
| `site/index.html` | The page, one file for every screen |
| `site/css/style.css` | Styles, mobile first, light and dark theme |
| `site/js/generator.js` | Question generator and answer options |
| `site/js/share.js` | Settings and score encoded in the share link |
| `site/js/app.js` | Screens, quiz flow, timer, theme, sound, confetti |
| `site/i18n/en.json`, `site/i18n/id.json` | Interface text |
| `site/manifest.webmanifest` | App manifest, so the game can be installed |
| `site/sw.js` | Service worker, so the game keeps working offline |
| `site/icons/` | App icons in PNG |
| `tests/` | Tests for the question generator, the share link, and the PWA files |
| `scripts/serve.js` | Small local server for development |
| `scripts/deploy.sh` | Deployment plan for `production` and `preview` (local), prints the steps only |
| `docs/peta-kode.md` | Code map: structure, data flow, how to add a feature |
| `docs/runbooks/deploy.md` | Manual deployment steps |

## Running it locally

```bash
npm test          # run all tests
npm run serve     # http://127.0.0.1:8123/
```

There is no build step. The files in `site/` are the website.

## License

MIT, see [LICENSE](LICENSE).

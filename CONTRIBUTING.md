# Contributing

Contributions in any language are welcome. The website is static, so most changes need no
build step and no tooling beyond a text editor.

## Run the tests

```bash
npm test
```

The tests cover the question generator: exact division, no negative subtraction, no zero
divisor, the number of questions, shuffling, and the answer options. They also cover the
share link: settings survive a round trip, broken parameters fall back to the defaults,
and missing parameters use the defaults. The last two files check the PWA files (the
manifest, the icons, the service worker, and the i18n keys) and the theme button.

## Run it locally

```bash
npm run serve
```

Open http://127.0.0.1:8123/ and check your change at 360 px wide, which is the width most
children use.

## Add a language

1. Copy `site/i18n/en.json` to `site/i18n/<code>.json` and translate the values.
2. Add the language to the `available` list in `site/js/app.js`.
3. Add a button to the language switch in `site/index.html`.

Keep the keys unchanged so every language stays in sync.

## Add a question type

1. Add the operator to `OPERATORS` in `site/js/generator.js`.
2. Add its symbol to `OPERATOR_SYMBOLS`.
3. Write the rule in `buildOperatorQuestions`, and keep it fair for children: whole
   numbers, no negative results, no zero divisor.
4. Add a test.

## Style rules

- The site must work on a 360 px screen with no sideways scrolling.
- Tap targets should be at least 44 px.
- Never rely on colour alone to show whether an answer is right.
- Respect `prefers-reduced-motion`.
- Do not add a dependency. Everything runs in the browser as it is.

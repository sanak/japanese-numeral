# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

`@geolonia/japanese-numeral` is a zero-dependency TypeScript library that converts between Japanese Kanji numerals and numbers. It is used for Japanese address normalization, so inputs are often free text such as addresses.

## Commands

```bash
npm ci
npm run build        # tsc -> dist/ (CommonJS + .d.ts)
npm test             # node:test through tsx, no build needed
npm run test:watch
npm run check:unicode  # fail on invisible Unicode characters

# One file / one test by name
npx tsx --test test/utils.ts
npx tsx --test --test-name-pattern='old Japanese' test/test.ts
```

There is no linter. `npm test` does not type-check, so also run `npm run build` after changing types. `tsc` covers only `src/`, not `test/`.

## Architecture

The public API is the three functions exported from `src/index.ts`; everything in `src/utils.ts` is internal.

**`kanji2number`**: `normalize()` first maps old-style characters (壱, 萬, 廿, ...) to modern ones using `oldJapaneseNumerics.ts`. Then one of two paths runs:

- Positional (`二〇二〇`): digits are substituted one by one. Used for digit-only strings, or strings that have 〇 and no unit.
- Unit-based (`二〇二〇億`, `2億3千430万`): `splitLargeNumber()` cuts the string at 垓/京/兆/億/万, and `kan2n()` parses each part at 千/百/十. The remainder below 万 is stored under the key `千`.

**`number2kanji`**: the reverse, looping over `largeNumbers` and calling `n2kan()` for each group below 10000.

**`findKanjiNumbers`**: a separate regex with its own hard-coded character lists. It does not use the tables above, so a new numeral or unit must be added in both places. It currently differs from `kanji2number`: it does not know 京, 垓 or 廿 (`一京二千兆` is found as `一` and `二千兆`).

### Constraints that are easy to break

- **Table key order matters.** `largeNumbers` and `smallNumbers` must stay in descending order because the parsers consume the string from the largest unit down. `n2kan()` uses the key index in `japaneseNumerics` as the digit value, so 〇 to 九 must stay first and in order.
- **Invalid input must throw `TypeError`.** This works because unknown characters look up as `undefined` and become `NaN`, which `kanji2number` checks for. Ambiguous input such as `二千〇十` must throw too, not be guessed.
- **Parsing must stay linear time.** The parsers use `lastIndexOf` instead of regexes such as `/(.+)万/` to avoid ReDoS, and a test enforces a time limit on long input.

## Supply-chain safety

These rules guard against attacks such as GlassWorm, which hides code in invisible Unicode characters and spreads through npm packages and stolen credentials.

- `.npmrc` disables dependency install scripts. Do not override it, and do not add or upgrade dependencies without asking.
- Never add invisible Unicode (zero-width, bidi, variation selectors, private use). Write escapes such as `\u{E0100}` when a test needs one.
- If you find such characters, stop and report them. Do not decode or run them.
- A diff that looks clean is not proof. Run `npm run check:unicode` when reviewing external changes, before installing or running anything.

## Release

Pushing a `v*.*.*` tag runs `.github/workflows/build.yml`, which creates the GitHub Release and publishes to npm. The tag must equal `v` + the `package.json` version. A tag with a hyphen (e.g. `v1.2.0-pre.1`) is published as a prerelease under the `next` dist-tag.

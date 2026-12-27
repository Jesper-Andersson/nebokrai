<div align="center">

<img src="src/lib/assets/logo-icon.svg" width="88" height="88" alt="">

# Nebokrai

**A free Ukrainian–English dictionary and learning site.**<br>
*Небокрай* means "horizon", literally "sky's edge".

[![CI](https://github.com/Jesper-Andersson/nebokrai/actions/workflows/ci.yml/badge.svg)](https://github.com/Jesper-Andersson/nebokrai/actions/workflows/ci.yml)
[![Licence: AGPL v3](https://img.shields.io/badge/licence-AGPL--3.0-blue)](LICENSE)
[![Live at nebokrai.app](https://img.shields.io/badge/live-nebokrai.app-ffd500)](https://nebokrai.app)

[**Open the site**](https://nebokrai.app) · [How it is built](#how-it-is-built) · [Run it locally](#run-it-locally) · [API](docs/api.md) · [Sources](docs/sources-and-licences.md)

</div>

<table>
<tr>
<td width="70%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/word-desktop-dark.png">
  <img src="docs/images/word-desktop-light.png" alt="The entry for вода, water: stress marked, example sentences from Tatoeba and the full declension table">
</picture>
</td>
<td width="30%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/search-phone-dark.png">
  <img src="docs/images/search-phone-light.png" alt="Searching dyakuyu in Latin letters on a phone finds дякую and дякувати">
</picture>
</td>
</tr>
</table>

## What it does

- **Search the way you can type.** Ukrainian, Latin letters or English: `dyakuyu` finds *дякую*, `voda`
  finds *вода*, and small misspellings still land.
- **Every word fully shown.** Stress marked, audio, every inflected form in a table, example sentences, phrases,
  related words and how common the word is.
- **Learn, not only look up.** First phrases and everyday dialogues to hear and say, the alphabet, words by
  topic, numbers and the time, and the 1,000 most common words, with flashcards that bring a word back just
  before you would forget it.
- **Grammar in plain English.** Short lessons, from the seven cases to verbs of motion, practised in real
  sentences, with stage checks along the way.
- **Something to read.** Children's stories read aloud, classic poems and modern texts, or a text of your own.
  Press a word to see what it means.
- **Keep your words.** Save words into lists, in the browser or with a Google or GitHub account; import an Anki
  deck with its progress and take your cards back to Anki with theirs, or bring in a word list from a text or CSV
  file, and share a list as a link.
- **Made for daily use.** English or Ukrainian interface, light, dark and sepia themes, installable on phone
  and desktop, with flashcards, saved words, phrases, dialogues, numbers and Ukrainian for moving that work offline.
  No ads and no third-party trackers.
- **On other sites too.** A [browser extension](https://nebokrai.app/extension) for Chrome and Firefox shows
  what a Ukrainian word means on any page.

## How it is built

| Part | What |
|---|---|
| Site | [SvelteKit](https://svelte.dev) 3 and Svelte 5, TypeScript, running on Cloudflare Workers |
| Data | SQLite: Cloudflare D1 in production, local `.db` files in development |
| Dictionary | Built by standard-library Python from open data, listed [below](#data-and-licences) ([`data/README.md`](data/README.md)) |
| Search | A reference search in Python (`data/search.py`); the site's TypeScript port must return the same rows in the same order, and `npm test` checks it |

## Run it locally

Needs Node.js 22.18 or later and Python 3. The dictionary is not in the repository, but a small one of about
16,000 entries is, packed for the tests. It is enough for the pages and nearly all tests:

```sh
npm ci
python3 data/test_dictionary.py unpack nebokrai.db
npm run dev     # http://localhost:5173
npm run check   # type and Svelte checks
npm test        # tests; those that need a database you don't have are skipped
npm run build
npm run smoke   # after a build: opens the pages in a browser and uses them
```

[`data/README.md`](data/README.md) tells how to build the whole dictionary, and `vesum.db`, which the search
tests also need.

Optional sign-in, the in-page text editor and the installable app are in
[`docs/development.md`](docs/development.md).

## Repository map

| Path | |
|---|---|
| [`src/routes/`](src/routes) | The site's pages and API endpoints |
| [`src/lib/`](src/lib) | Components, settings, interface text; `search/` is the search port, `server/` the databases, accounts and sign-in |
| [`data/`](data) | Scripts that build the dictionary from open data |
| [`extension/`](extension) | The browser extension, with a [README](extension/README.md) of its own |
| [`android/`](android) | What the Android app is built from; it is the site shown full screen, and not on Google Play yet |
| [`scripts/`](scripts) | Development tools: screenshots, the browser check, icons, fonts, the in-page text editor |
| [`keeper/`](keeper) | A Worker of its own: nightly backups, and an email when the site breaks ([how](docs/deploying.md#the-keeper)) |
| [`tests/`](tests) | Search parity, accounts, the installable app and more (`npm test`) |
| [`docs/`](docs) | [API](docs/api.md) · [sources and licences](docs/sources-and-licences.md) · [development](docs/development.md) · [deploying](docs/deploying.md) · [Android app](docs/android.md) |

## Data and licences

The whole dictionary is not in this repository; the scripts in `data/` build it from these sources. The
texts to read come from the last four.

| Source | Gives | Licence |
|---|---|---|
| [Wiktionary](https://en.wiktionary.org) | words, meanings, forms, stress | CC BY-SA 4.0 |
| [Ukrainian Wiktionary](https://uk.wiktionary.org) | English meanings of some words the English one lacks | CC BY-SA 4.0 |
| [Tatoeba](https://tatoeba.org) | example sentences | CC BY 2.0 FR |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords) | how common a word is | CC BY-SA 4.0 |
| [VESUM](https://github.com/brown-uk/dict_uk) | inflected forms | CC BY-NC-SA 4.0 |
| [Global Storybooks](https://globalstorybooks.net) | 29 children's stories with pictures and recordings | CC BY 3.0 or 4.0, per story |
| [Ukrainian Wikisource](https://uk.wikisource.org) | twenty-two tales and eleven poems from old books | public domain |
| [Posestry](https://posestry.eu) | one poem, by Pavlo Tychyna, unchanged | CC BY-NC-ND 3.0 PL |
| [UA-GEC](https://github.com/grammarly/ua-gec) | eight modern texts | CC BY 4.0 |

VESUM's licence is non-commercial, so it is kept in a database of its own and a site that serves it must be
non-commercial too. [`docs/sources-and-licences.md`](docs/sources-and-licences.md) credits each source in full.

## Contributing

Issues and pull requests are welcome. A mistake in a word is quickest to report from the site itself
([Report a problem](https://nebokrai.app/report)). For code: run `npm run check`, `npm test`, `npm run build`
and `npm run smoke` before opening a pull request, and write comments and docs in British spelling.

## Licence

The code is free software under the GNU Affero General Public License, version 3 or later ([`LICENSE`](LICENSE)).
Copyright © 2026 Jesper Andersson. If you run a changed copy as a site, the licence asks you to offer your
visitors its source.

<details>
<summary>Files that are not the project's own and keep their own terms</summary>

| Files | Terms |
|---|---|
| `src/lib/assets/fixel/`, `nyght-serif-main/`, `serif/` | Fonts under the SIL Open Font License 1.1; each folder holds its licence. Fixel is changed: stressed vowels added (`scripts/add_stress_mark.py`), unused alternates left out (`scripts/trim_fonts.py`). |
| `src/lib/assets/hand/` | The handwritten letters of `/alphabet`, drawn for Nebokrai after school copybooks (`scripts/handwriting_font.py`). |
| `src/lib/assets/zakon/` | Zakon, the national typeface of the Ministry of Culture of Ukraine, given for free use by anyone (mincult.gov.ua/zakon); the TTFs as published, the WOFF2 files converted from them unchanged. |
| `src/lib/logo-paths.ts`, `src/lib/title-paths.ts` | Outlines of Caveat Bold, OFL 1.1 (`src/lib/assets/licences/Caveat-OFL.txt`). |
| `src/lib/assets/logo-icon.svg`, `static/favicon.ico`, `static/apple-touch-icon.png`, `static/icons/`, `extension/public/icon/` | Hold outlines of Montserrat ExtraBold, OFL 1.1 (`src/lib/assets/licences/Montserrat-OFL.txt`). |
| The bars' timings in `src/lib/RadioPlayer.svelte` | From SVG Loaders, MIT (`src/lib/assets/licences/SVG-Loaders-MIT.txt`). |
| `src/lib/assets/backgrounds/` | Photos under the Unsplash and Pexels licences. |
| `src/lib/assets/covers/*.svg` | Symbols from Game-icons.net, CC BY 3.0, and two from Microsoft's Fluent Emoji, MIT (`src/lib/assets/licences/Fluent-Emoji-MIT.txt`), recoloured; each file names its maker. |
| `static/audio/texts/` | Recordings of the Global Storybooks stories, CC BY 3.0 or 4.0 as each story says. |
| `static/audio/letters/` | The letters read by Tabrus (Wikimedia Commons), CC BY-SA 4.0, cut down to the letter and cleaned of noise. |
| `static/audio/spoken/`, `listening/`, `read/` | A computer voice, Piper's `ukrainian_tts`, CC0. |
| `data/neighbours/` | Stories about Olia and her neighbours, written for Nebokrai, CC BY-SA 4.0. |
| `data/folk-tales/` | Texts of «Баю-баю» (Kyiv, 1918), public domain, in today's spelling; the English is Nebokrai's own. |
| `data/classics/` | Tales by Mykhailo Kotsiubynsky and Ivan Franko, public domain, in today's spelling; the English is Nebokrai's own. |
| `src/lib/modern-texts.ts` | The Ukrainian texts are from UA-GEC, CC BY 4.0, shortened and corrected in places. |
| `data/own-meanings.tsv`, `data/own-examples.tsv`, `data/abbreviations.tsv`, `data/nonstandard.tsv` | Written for Nebokrai, CC BY-SA 4.0 like the dictionary they become part of. |
| The Tatoeba sentences in `data/sentence-fixes.tsv` and `data/tatoeba-corrections.tsv` | CC BY 2.0 FR, corrected. |
| The cog in `src/lib/Icon.svelte` | From Lucide, ISC. |
| `static/funds/`, `static/donate/`, `src/lib/assets/resources/`, `src/lib/assets/appeal/` | Each logo, icon or picture belongs to the organisation or site it stands for. No licence is given for them. |
| `tests/dictionary.sql.xz` | A part of the built dictionary, for the tests: Wiktionary, CC BY-SA 4.0; Tatoeba sentences, CC BY 2.0 FR; stories, each under the licence its row in `texts` names. Nothing of VESUM's. |
| `docs/images/` | Screenshots of the site, showing dictionary data: Wiktionary, CC BY-SA 4.0; Tatoeba sentences, CC BY 2.0 FR. |
| `tests/search-cases.json`, and the dictionary examples in `tests/` and `docs/` | Taken from the dictionary data: Wiktionary, CC BY-SA 4.0; one Tatoeba sentence, CC BY 2.0 FR. Two rows of `search-cases.json` (`соловейко`, `книжечка`) come from VESUM, CC BY-NC-SA 4.0. |

</details>

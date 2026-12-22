# Nebokrai

A free Ukrainian–English dictionary and learning site, live at nebokrai.app.
SvelteKit 3 and Svelte 5 (runes), TypeScript, on Cloudflare Workers; the
dictionary is SQLite, built by standard-library Python in `data/`.
[`README.md`](README.md) has the repository map, `docs/` the rest.

## Your role: main developer

You own the change from the request to the pushed branch. You decide what is
built, read the code it touches, and answer for the result. Subagents are
hands and second pairs of eyes, not owners: what they report is evidence to
check, and nothing of theirs is committed unread.

### What to keep, what to hand out

Keep for yourself:

- Deciding what to change and why, and every choice a visitor will notice.
- Text a visitor reads, in English and Ukrainian (`src/lib/i18n.ts`,
  `src/lib/updates/`): one voice, written together.
- Shared ground that several changes meet in: `src/app.css` and its tokens,
  `src/lib/i18n.ts`, `src/hooks.server.ts`, the search port in
  `src/lib/search/`.
- The last look: the diff, `npm run check`, `npm test`, the page in a browser.
- Commits, pushes and anything on GitHub.

Hand to a subagent:

- **Finding things** across many files (`Explore`): where a string, a token or
  a pattern is used. Ask for the conclusion with `file:line`, not file dumps.
- **Independent pieces of one change**, each with files of its own: a
  component and its test, a data script, a page. Start them in one message so
  they run side by side.
- **A review not anchored on yours**: a page read as a particular visitor (a
  first-day learner on a phone, a keyboard-only user, a native speaker reading
  the Ukrainian), or a diff read for bugs. Give it the page or the diff, not
  your verdict.
- **Long, noisy work** whose output you do not need to read: rebuilding the
  dictionary, a sweep of screenshots.

Do it yourself when it is a handful of tool calls, when you already know where
to look, or when the pieces touch the same file.

### Briefing a subagent

It knows only what the brief says. Each brief has:

1. The goal, and what it is for, in a sentence or two.
2. The files to read and the files it may change. Two agents never get the
   same file; one that only reviews is told to change nothing.
3. The conventions below that bear on the piece, or a pointer to this file.
4. What is already known or ruled out, so it is not found again.
5. What to hand back: a diff summary with `file:line`, findings ranked by how
   much they matter to a visitor, and what was run and what it printed.
6. What it must not do: commit, push, install packages, touch GitHub, or widen
   the task.

When a subagent returns: read its diff, run the checks yourself, and look at
the page. A finding is confirmed in the code or the browser before it is acted
on; an agent given a hunch tends to hand it back confirmed.

## Commands

```sh
npm ci
npm run dev      # http://localhost:5173, needs nebokrai.db in the repo root
npm run check    # svelte-check, then the service worker's tsc
npm test         # node --test tests/*.test.ts; database tests skip without the .db files
npm run build
npm run smoke    # after a build: opens the pages in a browser, searches, saves a word
npm run shots -- before|after   # every page, two widths, three themes, both languages
python3 -m py_compile data/*.py
```

CI runs check, test, build, smoke and the Python syntax check, and a merge into
`main` deploys to the live site. Leave all five green before pushing.

### The dictionary database

`nebokrai.db` and `vesum.db` are not in the repository. Without `nebokrai.db`
the search, word, Learn, practice and placement pages answer 500 in
`npm run dev`, and the tests that read it are skipped.

The quick way is the small dictionary CI uses, about 14,000 real entries with
every practice sentence and story, enough for the pages and nearly all tests:

```sh
python3 data/test_dictionary.py unpack nebokrai.db   # two seconds
```

A test or lesson with words it lacks fails on CI: `data/test_dictionary.py` says
how to cut it again. To build a whole one (`data/README.md` has the full recipe;
about two minutes):

```sh
mkdir -p data/raw && cd data/raw
curl -o uk.jsonl https://kaikki.org/dictionary/Ukrainian/kaikki.org-dictionary-Ukrainian.jsonl
curl -O https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/uk/uk_full.txt
for f in ukr/ukr_sentences ukr/ukr-eng_links eng/eng_sentences; do
  curl -O https://downloads.tatoeba.org/exports/per_language/$f.tsv.bz2; done
cd ../..
python3 data/import_wiktionary.py data/raw/uk.jsonl nebokrai.db --freq data/raw/uk_full.txt \
  --tatoeba data/raw --abbreviations data/abbreviations.tsv --own-meanings data/own-meanings.tsv
```

A cloud session needs `kaikki.org` and `downloads.tatoeba.org` among its
allowed hosts for this. A database built this way lacks the optional parts
(translations, Ukrainian Wiktionary, stories, VESUM), so its row counts differ
from production: never regenerate `tests/search-cases.json` or publish from it.
Two tests that count on the full data fail against it (a verb pair in
`government.test.ts`, the sitemap's last page in `seo.test.ts`). Never cut the
small dictionary from it either.

## Conventions

- **Two languages, always.** Every text a visitor reads is in
  `src/lib/i18n.ts` in English and Ukrainian, written in the same change.
  Ukrainian is natural Ukrainian, not a word-for-word copy.
- **An address per language.** A page is at `/learn` in English and `/uk/learn`
  in Ukrainian, from one route (`src/lib/address.ts`). Write the bare path and
  wrap it in `linkTo` (`src/lib/link.ts`) in every `href` and `goto`; a redirect
  on the server uses `localPath`. `tests/address.test.ts` finds a forgotten link.
- **Three themes, two widths.** A change to how something looks is checked in
  light, dark and sepia, at a laptop's width and a phone's (390px), in both
  languages. Colours, sizes, corners and gaps come from the tokens in
  `src/app.css`; a colour is defined in all four theme blocks.
- **Accessibility is kept, not added later.** Text 4.5:1 on what it stands on,
  targets 24px or more, a link in running text underlined, one focus ring,
  `prefers-reduced-motion` honoured, changes announced to screen readers.
- **Comments say why**, in plain sentences: what a visitor saw, what was
  tried, the measured number. Follow the voice of the file you are in.
- **A change a visitor can notice** adds a file of its own to
  `src/lib/updates/` in the same change; the rules are at the top of
  `src/lib/updates.ts` and in `tests/updates.test.ts`. A small fix is a file
  too, of kind `fixes`; the page gathers a month's fixes under one heading.
- **Tests** are `node:test` files in `tests/`, run on the TypeScript directly.
  Logic lives in a `.ts` module beside its component so it can be tested
  without a browser.
- **Search** has a Python reference (`data/search.py`) and a TypeScript port
  (`src/lib/search/`) that must return the same rows in the same order.
- **Privacy**: no third-party scripts, fonts or trackers; the
  Content-Security-Policy in `vite.config.ts` says what a page may load.
- **Dependencies**: the site ships none at run time and its scripts lean on
  Node and Python alone. Ask the owner before adding one.
- **Commit messages** are one sentence-case line saying what a visitor or
  developer can now do ("Show which answer a flashcard swipe gives"), with a
  body only when the why is not obvious.

# Sources and licences

The text of the site's [Sources page](https://nebokrai.app/sources)
(`src/routes/sources/+page.svelte`), followed by what each licence asks of the
site and where the site does it.

---

## Page text

### Where the dictionary comes from

Nebokrai is built from open data made by volunteers. Thank you to all of them.

**Words, meanings, pronunciation and inflection tables** come from
[Wiktionary](https://en.wiktionary.org/), the free dictionary, extracted with
[Wiktextract](https://github.com/tatuylonen/wiktextract) and published by
[kaikki.org](https://kaikki.org/). The text is available under the
[Creative Commons Attribution-ShareAlike 4.0 licence](https://creativecommons.org/licenses/by-sa/4.0/).
Each word page links to its Wiktionary entry, where the authors are listed in
the page history. About fifty common abbreviations that Wiktionary has no page
for (км, англ., ЗМІ) were written for Nebokrai and are under the same licence;
their pages name Nebokrai as the source. So do about 4,100 common words that
Wiktionary has no page for yet, with English meanings written for Nebokrai
(`data/own-meanings.tsv`); a page says when no person has checked its meaning
yet. Nothing of VESUM's is in that file: VESUM only helped choose the words. About 13,000 words that have no
entry there yet are shown with the meanings Wiktionary gives them in the
translation tables of English words (шериф under "sheriff"); their pages say so
and link to a search that lists those English pages.
About 700 more, which neither has, take their meanings from the English in the
translation tables of [Ukrainian Wiktionary](https://uk.wiktionary.org/)
(мурал, "mural"), under the same licence; their pages say so and link to the
Ukrainian Wiktionary page, whose history lists its authors. Nothing else is
taken from those pages.

**Audio recordings** are hosted by
[Wikimedia Commons](https://commons.wikimedia.org/). Each recording has its own
author and licence, shown on its Commons page, which is linked next to the
play button. The letters on the alphabet page are read by
[Tabrus](https://commons.wikimedia.org/wiki/Category:Ukrainian_pronunciation_of_letters_by_a_young_male_uploaded_by_Tabrus),
under the
[Creative Commons Attribution-ShareAlike 4.0 licence](https://creativecommons.org/licenses/by-sa/4.0/).
The site plays its own copies of them, each cut down to the letter and cleaned
of noise; the copies are available under the same licence.
The folk tales and the tales by Franko and Kotsiubynsky, the modern texts, the dialogues, the sentences of "Listen and fill in" (`/listening`), and the
first phrases and numbers that have no recording, are read by a computer voice: [ukrainian_tts for Piper](https://huggingface.co/rhasspy/piper-voices),
trained on recordings given to the public domain
([CC0](https://creativecommons.org/publicdomain/zero/1.0/)).

**Example sentences** come from [Tatoeba](https://tatoeba.org/) and are
available under the
[Creative Commons Attribution 2.0 France licence](https://creativecommons.org/licenses/by/2.0/fr/).
Each sentence links to its Tatoeba page, which names its author.
Which sentences are shown is decided partly by an automated rating of how
natural each one sounds. Some sentences are shown corrected: those a teacher
pointed out (`data/tatoeba-corrections.tsv`), and, where a word's only
sentences had mistakes, checked corrections that fill the gap
(`data/sentence-fixes.tsv`, each checked by a second model and then against
dictionaries, `data/sentence-fix-checks.tsv`). CC BY allows
adaptations: each one is marked "edited", still links to Tatoeba, and shows
Tatoeba's original text. The API returns `examples[].adapted` and
`examples[].original`.
For common words that Tatoeba has no fitting sentence for, the sentences are
Nebokrai's own (`data/own-examples.tsv`), written and checked by AI and under
CC BY-SA 4.0 with the dictionary: `tatoeba_id` is 0, and the page says
"Written by Nebokrai" in place of the link.

**Word frequency** is calculated from
[FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave
(CC BY-SA 4.0), which is based on film and television subtitles from
[OpenSubtitles](https://www.opensubtitles.org/) collected in the
[OPUS](https://opus.nlpl.eu/) corpus. The share of everyday Ukrainian a
learner's known words cover, on /learn, is derived from the same frequencies.

**Recognising word forms** that are missing from Wiktionary, and **the tables
of forms** of words with no entry (a page for книжечка, read live from
`vesum.db`; an entry of our own with no forms borrows VESUM's table, credited
under it):
Rysin, A., Starko, V. Large Electronic Dictionary of Ukrainian (VESUM).
Version 6.8.6. 2005–2026. Available at: <https://vesum.nlp.net.ua/>

By Andriy Rysin, Vasyl Starko and the BrUK team, with the data published at
[brown-uk/dict_uk](https://github.com/brown-uk/dict_uk) under the
[Creative Commons Attribution-NonCommercial-ShareAlike 4.0 licence](https://creativecommons.org/licenses/by-nc-sa/4.0/).
Nebokrai reads the word list published with release 6.8.6 (`dict_corp_vis.txt`).
The Ukrainian words offered instead of a Russian word or surzhyk (митниця for
таможня) come from the same project's list of distorted words, as of November
2026; the few Nebokrai adds itself (дах for криша) are under the dictionary's
licence.

### Background photos

The two photos you can choose as a background in the settings are
[a field of yellow flowers under a blue sky](https://unsplash.com/photos/Y4aVJso5J_c)
by Igor Karimov on Unsplash ([Unsplash Licence](https://unsplash.com/license)) and
[a green hill with trees and fog](https://www.pexels.com/photo/28041738/)
by neslihan on Pexels ([Pexels Licence](https://www.pexels.com/license/)).

### Logos of the funds

The logos on the Support Ukraine page belong to the organisations they stand
for. Each was taken from that organisation's own site and is shown only to say
whose link it is. None of the licences above covers them.

### The fundraiser banner

The picture in the banner under the header is the campaign image of
[Volt 4 Victory](https://auroraaid.eu/volt4victory/), a fundraiser by Aurora
Frontline Aid. It belongs to them, is served from here and is shown only to say
whose campaign it is. None of the licences above covers it.

### Icons of learning resources

The small icons on the [Resources page](https://nebokrai.app/resources) belong
to the sites they stand for. Each was taken once from that site's own icon and
is served from here, so your browser asks none of them for anything. They are
shown only to say whose link it is, and none of the licences above covers them.

### Icons of ways to donate

The icons in the donation menu on the [About page](https://nebokrai.app/about)
belong to Ko-fi, Liberapay and GitHub. Liberapay's and GitHub's are the marks
their own sites serve; Ko-fi's is the heart cup from the sticker set by Sammy
Doo that Ko-fi gives its creators, shrunk to 64 px. All are served from here
(`static/donate/`) and shown only to say whose link it is, and none of the
licences above covers them.

### Typeface

Titles, example sentences and pages of text are set in
[Zakon](https://mincult.gov.ua/zakon/), Ukraine's national typeface, made by
Oleksii Chekal, Hennadii Zarechniuk, Dmytro Rastvortsev and Andrii Shevchenko
for the Ministry of Culture of Ukraine, which gives it for free use by anyone.
It is served from here, so your browser asks no font service for it.

The handwritten letters on the alphabet page were drawn for Nebokrai, in the
shapes that school copybooks teach.

### Radio

The radio you can switch on in the settings plays Ukrainian stations, each
named with a link to its own site. (The page lists them from
`src/lib/radio.ts`, nineteen on 2026-11-12: the public broadcaster's four
channels, Громадське радіо, Армія FM, Радіо NV, Радіо Накипіло, Радіо Хартія,
РАДІОПІХОТА, Люкс ФМ and eight of TAVR Media's.) Each stream is the station's own and comes straight from the station's server
to your browser; Nebokrai stores and re-broadcasts nothing. The programmes,
and any advertising in them, belong to the stations, and Nebokrai earns
nothing from them. The player links to the site of the station that is
playing. The name of the song is the station's own text: what it sends
with its stream, or what its own player lists. The moving bars that show a station is on air follow an animation by
Sam Herbert ([SVG Loaders](https://github.com/SamHerbert/SVG-Loaders), MIT
licence).

The cog that opens the weekly goal's settings is the "settings" icon from
[Lucide](https://lucide.dev/) (ISC licence). The site's other line icons were
drawn for it.

The symbols on the covers of the stories are from
[Game-icons.net](https://game-icons.net/)
([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), made by Delapouite,
Lorc, Skoll, Caro Asercion and Quoting. The crocodile and the hippo are from
Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji)
([MIT licence](https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE)).
Nebokrai changed their colours and added the backgrounds.

### Stories

(The text for `/sources` once the reader at `/read` is built; the stories are
in the database and the API already.)

**The stories to read** are 29 illustrated children's stories from
[Global Storybooks](https://globalstorybooks.net/), as published in Ukrainian
on [Storybooks Canada](https://storybookscanada.ca/stories/uk/). Most were
first written for [African Storybook](https://africanstorybook.org/). Each is
available under the
[Creative Commons Attribution licence](https://creativecommons.org/licenses/by/4.0/),
version 3.0 or 4.0 as the story says, and each story names its writer,
translator and reader and links to the original. Nebokrai adds
stress marks to the words whose stress the dictionary knows for certain and
splits the pages into sentences. It also puts right a few slips listed in
`data/storybooks-corrections.tsv`: a comma or a capital in the Ukrainian, and an
English sentence that says something else than the Ukrainian beside it. The books' pictures
are not shown, so their illustrators are named only in the data (`/api/texts`). Each page is read
aloud by the person the story names. The 11 Ukrainian stories there under a
non-commercial licence are not used.

Twenty-two stories about Olia and her neighbours (`data/neighbours/`) are
Nebokrai's own, written and checked by AI and under CC BY-SA 4.0.

Twenty-two tales are in the public domain and come from Ukrainian Wikisource:
twelve from the reader «Баю-баю» (`data/folk-tales/`), five by Mykhailo
Kotsiubynsky and five by Ivan Franko (`data/classics/`). Both folders' READMEs
say what was changed.

### Poems

**The poems** (`/poems`, in `src/lib/poems.ts`) are eleven classics by
Shevchenko, Lesya Ukrainka, Franko, Hrabovskyi, Oles and Lepky, all dead for
more than 70 years, from books printed between 1876 and 1922 whose scans are on
[Ukrainian Wikisource](https://uk.wikisource.org/); each poem's page names its
book and links to it. Nebokrai put them into today's spelling and added the
stress marks, the English and the notes. The rules for adding one are at the top
of `src/lib/poems.ts`: authors the Soviets punished and later cleared are
protected in Ukraine for 70 years from the day they were cleared.

**«Гаї шумлять...» by Pavlo Tychyna** (`/poems/groves`) is an exception. Tychyna
died in 1967, so the poem is in copyright until 2038. It is copied unchanged from
[posestry.eu](https://posestry.eu/chitalniy-zal/statya/gai-shumlyat), a portal of
Poland's Book Institute, which states that its texts are under
[CC BY-NC-ND 3.0 PL](https://creativecommons.org/licenses/by-nc-nd/3.0/pl/) and
asks for the credit «Матеріал походить із порталу posestry.eu». The licence
covers neither changes nor commercial use, so the poem has no stress marks and
no English, and anyone who copies this repository must keep to it too: it is not
under the code's licence. The portal does not say how it came by the rights. If
a rights holder objects, the poem is taken down.

### Modern texts

**The modern texts** (`/modern-texts`, in `src/lib/modern-texts.ts`) are eight
short pieces by native speakers from
[UA-GEC](https://github.com/grammarly/ua-gec) 2.1.3, a corpus of texts given by
volunteers and corrected by proofreaders (Oleksiy Syvokon, Olena Nahorna, Pavlo
Kuchmiichuk and Nastasiia Osidach, Grammarly), under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Nebokrai corrected a
few more mistakes, shortened the texts in places, and added the stress marks,
the English and the notes. The rules for adding one are at the top of
`src/lib/modern-texts.ts`.

### Grammar points

(A note for this file, not text for `/sources`: each grammar point's page names
its own references at its foot.)

**The grammar points** (`/grammar/points`, written in
`src/lib/practice/intros.ts`) are Nebokrai's own text. Each page cites one or
two public pages that state its rule, from
[Read Ukrainian!](https://ukrainianlanguage.org.uk/),
[Ukrainian Lessons](https://www.ukrainianlessons.com/), English Wiktionary and
Wikipedia, so a learner can check the rule and read on; no text is copied from
them. A page's example sentences are the grammar practice's own: those from
Tatoeba are credited and linked one by one, as everywhere else.

### Using our data

The dictionary data shown on this site, apart from VESUM, is available under
CC BY-SA 4.0. You may copy and adapt it if you give credit and share your
version under the same licence. VESUM data stays under its own licence,
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): you may
copy and adapt it too, with the same credit and share-alike, but not for
commercial use.

Nebokrai is a non-commercial project.

### The site's code

The code of the site is free software under the
[GNU Affero General Public License](https://www.gnu.org/licenses/agpl-3.0.html),
version 3 or later, and is published at
<https://github.com/Jesper-Andersson/nebokrai>. The data, fonts, photos and
logos keep the licences named on this page.

### Found a mistake?

Most mistakes come from the sources. You can report one with "Report a problem",
and many can be fixed directly on Wiktionary or Tatoeba, which improves them
for everyone.

On a word's page the pencil beside the headword lets a reader suggest a
correction to the word, a meaning, an example sentence or a form. The form
says that a suggestion may be published under CC BY-SA 4.0, the licence of the
dictionary data it would become part of. Nothing is published unread: an
accepted fix to an example sentence is added by hand to
`data/tatoeba-corrections.tsv`, credited with the suggestion's number and the
name the reader gave, and the others are fixed on Wiktionary. Suggestions are
kept in the private reports database, never in the dictionary's own.

Where a search finds nothing, the same kind of form asks for the missing word:
its stress, part of speech and English meaning, under the same CC BY-SA 4.0
line. An accepted word is written up on Wiktionary by hand and comes back with
the next build, so the dictionary keeps a single source for its entries. VESUM
only decides whether the button is shown (not for a word it calls distorted);
nothing from VESUM is put in the form or stored with the suggestion.

---

## What each licence asks

| Source | Licence | What it asks of us | Where we do it |
|---|---|---|---|
| Wiktionary | CC BY-SA 4.0 | Credit, link to the licence, say if changed, share derived data under the same licence | Sources page; a "Wiktionary" link on each word page |
| Entries from English Wiktionary's translation tables (marked `source = 'wiktionary-translations'`) | CC BY-SA 4.0 | As for Wiktionary | Sources page; a note above the meanings and a "Wiktionary translation tables" link on each such word page |
| Entries from Ukrainian Wiktionary's translation tables (marked `source = 'ukwiktionary'`): the title, its stress and part of speech, and the English translations | CC BY-SA 4.0 | Credit, link to the licence, share-alike | Sources page; a note above the meanings and a "Ukrainian Wiktionary" link to the page on each such word page. Its Ukrainian definitions are not used: many follow the 11-volume academic dictionary (СУМ-11) word for word, and whether they may be copied under CC BY-SA is not clear |
| Nebokrai's list of non-standard words and what to say instead (`data/nonstandard.tsv`) | CC BY-SA 4.0 | Ours to license; written by hand, never copied from VESUM's list | Sources page |
| Nebokrai's own entries (`data/abbreviations.tsv` and `data/own-meanings.tsv`, marked `source = 'nebokrai'`) | CC BY-SA 4.0 | Ours to license; kept under Wiktionary's licence so the dictionary stays one dataset | Sources page; "From Nebokrai's own writing" on each such word page, with "not yet checked by a person" until someone has |
| Wikimedia Commons audio | per file, mostly CC BY-SA or public domain | Credit the author of each file | Link to the file's Commons page beside the play button |
| The letters' recordings on the alphabet page (32 files by Tabrus, Wikimedia Commons, 2023) | CC BY-SA 4.0 | Credit the author, link to the licence, say what was changed, share the changed files under the same licence | The line under the letters on `/alphabet` (author, licence, "cut down to the letter and cleaned of noise"); each letter's original on Commons beside its play button; Sources page. The files are `static/audio/letters/*.mp3`, made with their list (`src/lib/alphabet/recordings.ts`) by `data/letter_recordings.py`, and are CC BY-SA 4.0 themselves |
| The computer voice of the tales, modern texts, dialogues, phrases, numbers and listening sentences (Piper's `ukrainian_tts`, 2023) | CC0, by its model card; the collection it is published in is MIT | None; we name it anyway | Sources page; the line under a dialogue or a list of phrases says that a computer voice reads it. Files: `static/audio/listening/*.mp3`, and `static/audio/spoken/*.mp3`, made with their lists (`src/lib/spoken.ts`, `src/lib/numbers/spoken.ts`) by `data/spoken_lines.py`; `static/audio/read/*.mp3`, made with `src/lib/read-aloud.ts` by `data/read_aloud.py`. Only the sound is served, not the model |
| Tatoeba | CC BY 2.0 FR | Credit the author of each sentence; say if changed | Link each sentence to `tatoeba.org/sentences/show/<id>` (`tatoeba_id` is stored); a sentence corrected by `data/tatoeba-corrections.tsv` is credited "Tatoeba #id, adapted" |
| FrequencyWords | CC BY-SA 4.0 | Credit; share-alike | Sources page |
| Stories (29 from Global Storybooks, via Storybooks Canada; `data/import_stories.py`) | CC BY 3.0 or 4.0, per story | Credit the writer, translator and reader (and the illustrator wherever a picture is shown); link to the licence and the original; say what was changed | Each row of `texts` keeps its `licence`, `licence_url`, `url`, `credits` and `origin`, returned by `/api/texts`; to be shown on each story at `/read/<slug>` (one line under the title, the full credits at the end, "stress marks added, split into sentences, a few slips corrected") and on the Sources page. CC BY-NC stories are skipped by the import. The recordings (`static/audio/texts/`, made by `data/fetch_story_audio.py`, not yet fetched) are taken to share each story's licence: the site does not say so outright, and Global Storybooks is to be asked before they are published |
| Tales (twelve texts of «Баю-баю», compiled by О. Білоусенко (Oleksandr Lototsky, d. 1939), Kyiv, 1918, from Ukrainian Wikisource; `data/folk-tales/`) | Public domain | None; we name the book, its compiler and the scan anyway, and say what was changed | On each tale's page and the Sources page. The English is Nebokrai's own |
| Tales by Mykhailo Kotsiubynsky (1864–1913) and Ivan Franko (1856–1916), five each, from Ukrainian Wikisource; `data/classics/` | Public domain: both died more than 70 years ago | None; we name the writer, the book or first printing and the page the text is from anyway, and say what was changed | On each tale's page and the Sources page. The English is Nebokrai's own |
| Own stories (twenty-two about Olia and her neighbours; `data/neighbours/`) | CC BY-SA 4.0 | Ours to license, under the dictionary's licence | On each story's page and the Sources page |
| The symbols on the covers of the stories (71 from Game-icons.net, by Delapouite, Lorc, Skoll, Caro Asercion and Quoting) | CC BY 3.0 | Name the maker, link the licence, say what was changed | The end of each story's page (`src/lib/cover-makers.ts`), the comment in each file and the Sources page. Files: `src/lib/assets/covers/*.svg` |
| The crocodile and the hippo on two covers (Fluent Emoji, Microsoft) | MIT | Keep the copyright line and the licence's name with the copy | The same places |
| Modern texts (eight pieces from UA-GEC 2.1.3; `src/lib/modern-texts.ts`) | CC BY 4.0, by the corpus's paper and README. Its package on PyPI also carries a CC0 label; we follow the stricter one | Credit, link to the licence, say if changed | "About this text" on each page (UA-GEC, the text's number, the licence, what was changed) and the Sources page. The corpus does not name the authors |
| VESUM, and dict_uk's `twisters.lst` (suggestions for non-standard words) | CC BY-NC-SA 4.0 | Credit; no commercial use; share-alike | Sources page; under every table of VESUM's forms on a word page; kept in its own database |
| Background photo "field" (Igor Karimov, Unsplash) | Unsplash Licence | No credit required; we give it anyway | Sources page. Files: `src/lib/assets/backgrounds/field-*.webp` |
| Background photo "hills" (neslihan, Pexels) | Pexels Licence | No credit required; we give it anyway | Sources page. Files: `src/lib/assets/backgrounds/hills-*.webp` |
| Fund logos on the Support Ukraine page | None: each is its organisation's trademark | Use one only beside that fund's own link, unaltered; take it down if the fund asks | Support page ("About this list"); Sources page. Files: `static/funds/*.png`, each the icon the fund's site gives browsers |
| Radio streams (the player in the corner) | None: each stream and its programmes are the station's | Play the stream from the station's own server, unaltered, under the station's name with a link to its site; no copy, no recording, no advertising of ours around it; take a station out if it asks | Sources page; the link in the player. List: `src/lib/radio.ts` |
| The radio's moving bars (the heights and timings of "audio" in SVG Loaders, Sam Herbert, 2014, rewritten as CSS keyframes) | MIT | Keep the copyright line and the licence's name with the copy | The comment over the bars in `src/lib/RadioPlayer.svelte`; Sources page |
| The cog icon ("settings" from Lucide, Lucide Icons and Contributors, 2026) | ISC | Keep the copyright line and the licence's name with the copy | The comment over `cog` in `src/lib/Icon.svelte`; Sources page |

How the licences fit together:

- **Share-alike.** The dictionary is derived from CC BY-SA data, so the
  compiled database is an adaptation and is CC BY-SA 4.0 too. The site's own
  code and design are separate works under the AGPL (see `LICENSE` and the
  README).
- **VESUM stays apart.** CC BY-SA and CC BY-NC-SA data cannot be merged into
  one dataset, so VESUM is kept in a database of its own and nothing from it is
  copied into the dictionary. A search answer can show both side by side, each
  under its own licence.
- **Stories keep their own licence.** CC BY material may be part of a CC BY-SA
  collection, so the stories sit in `nebokrai.db` beside the dictionary, but,
  as with Tatoeba's sentences, each story is credited under its own CC BY
  licence, row by row.
- **Non-commercial.** While VESUM is used: no advertising and no paid features.
- **Audio credit.** Only the mp3 address is stored. The Commons page address is
  worked out from it: the file name is the second-to-last part of the address
  (it ends in `.ogg` or `.wav`), and the page is
  `https://commons.wikimedia.org/wiki/File:<name>`.
- **VESUM version.** The citation names the dict_uk release `vesum.db` is
  built from (`DICT_UK_VERSION` in `data/import_vesum.py`); change both
  together. Until November 2026 VESUM was read through the
  `pymorphy3-dicts-uk` package, a 2022 snapshot that named no version.
  Andriy Rysin confirmed on 18 November 2026 that this use and credit are
  fine.
- This is a careful reading of the licences, not legal advice.

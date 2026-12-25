# Olia and her neighbours

Twenty-two stories written for Nebokrai, in the order they are to be read:
eight at level 1, four at level 2 and ten at level 3.
They are under CC BY-SA 4.0, like the dictionary. `import_stories.py` reads
them; the format is that of `data/folk-tales/`, without `source`.

They fill in: on `/read` they stand after the stories people wrote, under a
heading of their own, and the others never lead to them (the owner's wish of
2026-12-24; `src/lib/texts.ts` keeps the order).

Why they exist: until December 2026 the easiest level had five stories, 169
words in all, and the next step was 74 words about a giant. No more easy
Ukrainian under an open licence was found: the other Storybooks stories are
non-commercial, and what is free by age is a century old and written for
children who already spoke the language.

The ten of level 3 (2,392 words) are a step from there. What stood at that level
were children's tales, mostly with sentences of eight words and more; these have
the same people and grown-up everyday life. A word has to be met often to stay:
in a study of 15 Japanese students reading a graded reader, eight times gave an
even chance of knowing its form again three months later, and its meaning took
many more
(https://www.wgtn.ac.nz/__data/assets/pdf_file/0008/1626146/Waring-Takaki-2003.pdf).
No story does that alone, which speaks for more stories with the same words.

Rules for one more:

- One house and the same few people, so that names and words come back. Few
  studies test this for beginners; it is a sensible guess, not a finding.
- Something a grown person does in a week, with a turn at the end that is funny
  or unexpected, not a kind thought. The twelve easy stories were rewritten for
  this on 24 December 2026, after five AI readers, playing people of 11, 22, 38,
  55 and 74, read the first version. They agreed on most of it: nobody in the
  story laughs at the joke, nobody explains it, the last line is the joke, and an
  old person has the upper hand as often as a young one. Whether real readers
  agree is not known.
- Level 1 is in the present tense, with sentences of about four words and
  nine at most; level 2 tells the story in the past tense, in about five and ten
  at most; level 3 is twice as long, 220 to 265 words, with the future and with
  who, which, when, because and so that, in about six words a sentence. Here the
  level follows the grammar, not only the length.
- Everyday words. Of the 1,413 words of levels 1 and 2, 75% are forms of the
  1,000 commonest words of the dictionary and 84% of the 2,000 commonest; at
  level 3 it is 73% and 81%. Most of the rest are names and the things a story is
  about (борщ, гарбуз).
- A dash after "said Olia" begins a new line, and so a new speaker. Where the same
  person speaks on, write ` ~ ` before it: `— сказала Оля. ~ — Він любить рибу.`
- Every word has an entry, or a note in `src/lib/story-notes.ts`, so that a press on it gives a meaning, and every word
  of two syllables or more has its stress. Mark by hand those the script leaves
  bare. A word with several entries gets the fitting one in `STORY_MEANINGS`
  (`src/lib/story-meanings.ts`). Where the commoner of two words spelled alike is
  the wrong one, name the right one in the head, `means: сходи, разом`: it is what
  "Add the new words" saves.
- Nobody real, and nothing about the war: a story should not surprise a reader
  with it.

The stories were written by AI and checked by two more AI reviewers, one for the
language and one for the stress marks and the English; the rewritten twelve by
three, two of them on the final wording. No native speaker has
read them; About says so (`/about#how-made`).

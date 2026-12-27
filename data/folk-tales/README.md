# Tales from «Баю-баю» (Kyiv, 1918)

Twelve texts from «Баю-баю. Читанка для маленьких дітей», compiled by
О. Білоусенко (Oleksandr Lototsky, 1870–1939) and published by «Криниця», Kyiv,
1918; the scan and its text are on
[Ukrainian Wikisource](https://uk.wikisource.org/wiki/Індекс:Баю-баю_(1918).djvu).
The book is in the public domain. `import_stories.py` reads these files.

A file has `key: value` lines, then `---`, then the pages, a blank line between
two: the Ukrainian on one line, the English on the next after `= `. The title
page is made from `title` and `title_en`. Each speaker begins a new line on the
site; ` / ` marks where the telling goes on after one, and
` ~ ` where the same person speaks on after "said the wolf". Stress marks are added by the
script; one written here (`ла́пками`) is kept, for a word it would mark wrongly or
cannot know, and `means: мало` in the head picks the word meant where two are
spelled alike.

What was changed: the spelling is today's (`ззім` → `з'їм`, `пятеро` →
`п'ятеро`, `мнясо` → `м'ясо`, `до дому` → `додому`), and so are a few forms a
learner would look up in vain (`се` → `це`, `плакать` → `плакати`, `ходе` →
`ходить`, `одчини` → `відчини`). A few words nobody would find today were
replaced, some repeated or roundabout passages were shortened (most in
Коза-дереза), and Телесик, whom the book also calls Івашко, has one name. The English is
Nebokrai's own.

`level` is set by hand on the Storybooks scale, by length: about 70 to 200 words
is 2, up to 400 is 3, up to 600 is 4, more is 5.
Only a text with a dated, scanned printing goes in here. Wikisource also has tales
with no source named, and at least one of those (Кривенька качечка) is a machine
translation from Russian.

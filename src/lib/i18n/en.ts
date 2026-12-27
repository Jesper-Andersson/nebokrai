// The interface text in English; uk.ts has the same in Ukrainian, and a change
// is written in both (../i18n.ts).
import type { CaseId, Group, HeadFormKey, OtherFormKey, TermId } from '../grammar.ts';
import type { GroupId } from '../phrases.ts';
import type { DialogueId } from '../dialogues.ts';
import type { TextId, TextKind } from '../modern-texts.ts';
import type { PoemId } from '../poems.ts';
import type { WordTopicId } from '../word-topics.ts';
import type { NumberPart, NumberSetId } from '../numbers/sets.ts';
import type { Cost, Kind, LevelSpan, Order, Price } from '../resources.ts';
import type { Level, TopicId } from '../practice/intros.ts';
import { listOf, sameNote } from './helpers.ts';

/** What a word's page has to show, for its title and description (see word-seo.ts). */
export interface WordFacts {
	/** The headword carries a stress mark */
	stress: boolean;
	/** A recording, not the browser's synthetic voice */
	audio: boolean;
	table: 'declension' | 'conjugation' | null;
	examples: boolean;
}

export const en = {
	nav: {
		label: 'Main',
		/** Over the list of a text page's sections, beside it on a wide screen */
		onThisPage: 'On this page',
		dictionary: 'Dictionary',
		learn: 'Learn',
		resources: 'Resources',
		saved: 'Saved',
		skip: 'Skip to content',
		/** A pressed link's page is slow to come (Opening.svelte): read out after a second, shown after ten */
		opening: 'Opening the page…',
		stillOpening: 'Still waiting for an answer. Your connection may be poor.'
	},
	/** The header's link to /support, and that page's title. */
	support: { label: 'Support Ukraine', hint: 'Where to donate: United24 and other funds, by what they do' },
	/** The banner under the header asking for one fundraiser (Appeal.svelte, src/lib/appeal.ts). */
	appeal: {
		label: 'Fundraiser',
		/** The banner's picture, which carries the campaign's name */
		picture: 'Volt 4 Victory: powering Ukraine’s defenders',
		text: 'Aurora Frontline Aid, a Swedish foundation, is raising €250,000 for up to 300 power stations for Ukrainian units on the Kharkiv and Donetsk fronts. They run Starlink, radios and medical fridges.',
		donate: 'Donate on auroraaid.eu',
		with: 'With Denys Davydov and Brandon Mitchell',
		close: 'Close for a month'
	},
	/** The search that opens from the header, or with Ctrl+K. */
	quick: {
		open: 'Search',
		title: 'Quick search',
		hint: 'Type a word in Ukrainian or English.',
		/** The list of answers, for a screen reader */
		results: 'Results',
		navigate: 'to move',
		select: 'to open',
		close: 'to close'
	},
	/** The short messages in the corner of the page. */
	toast: {
		saved: 'Saved',
		/** Saved straight into the default lists, whose names follow as links: "Saved to Food, Lesson 3". */
		savedTo: 'Saved to',
		removed: 'Removed from saved',
		/** The account refused the change, and it was undone. */
		/** A saved word now stands for another of its meanings. The word follows in bold. */
		meaningChanged: 'The flashcard now shows this meaning:',
		notSaved: 'Couldn’t save. Try again later.',
		notRemoved: 'Couldn’t remove. Try again later.',
		/** The login ran out while the page was open. The word follows in bold; the change is made once they log in. */
		loginToSave: 'You’ve been logged out. Log in to save',
		loginToRemove: 'You’ve been logged out. Log in to remove',
		/** The same, for many words at once */
		loginAgain: 'You’ve been logged out. Log in and try again.',
		copied: 'Link copied',
		notCopied: 'Couldn’t copy the link',
		undo: 'Undo',
		dismiss: 'Dismiss'
	},
	/** The Saved page: practice, progress and what can be done to the words. */
	savedPage: {
		due: (n: number) => `${n.toLocaleString('en-GB')} to review`,
		fresh: (n: number) => `${n.toLocaleString('en-GB')}\u00a0new`,
		/** The chips that show only the words that have got so far. */
		filter: 'Show words by progress',
		progress: { new: 'New', learning: 'Learning', known: 'Known' } as Record<string, string>,
		/** One word's mark, for its tooltip and a screen reader. */
		state: { new: 'new', learning: 'learning', known: 'known' } as Record<string, string>,
		find: 'Find a saved word',
		found: (n: number) => (n === 1 ? '1 word' : `${n.toLocaleString('en-GB')} words`),
		noMatch: 'None of these words match.',
		showAll: 'Show them all',
		remove: 'Remove from saved',
		removed: (n: number) => (n === 1 ? '1 word removed from saved' : `${n.toLocaleString('en-GB')} words removed from saved`),
		notRestored: 'Couldn’t bring the words back. Try again later.',
		transfer: 'Export or import',
		/** On /saved/offline */
		offline: {
			works: 'You are offline, but you can still read your saved words. To change the list or look a word up, you need a connection.',
			none: 'There are no saved words in this browser yet. Open them once while you are online, and they will open offline too.',
			open: 'Open your saved words online',
			/** The way here from other pages kept for offline use */
			toWords: 'Read your saved words'
		}
	},
	/** Downloading the saved words as a file (the Saved page). */
	export: {
		button: 'Export',
		working: 'Exporting…',
		/** A deck file (.apkg) with each word's schedule. The other two ways to Anki give new cards. */
		ankiDeck: 'Anki deck, with your progress',
		anki: 'Anki (text file)',
		csv: 'CSV (spreadsheet)',
		readlang: 'Readlang (CSV)',
		readlangFile: 'One more step, in Readlang',
		readlangHint:
			'On Readlang’s “Import Words From CSV” page, upload the downloaded file. Each line has the word, its meanings and, where the example sentence has the word in exactly this form, the sentence.',
		/** Words `from` to `to` (counted from 1) of `total` went into the file just downloaded. */
		readlangPart: (from: number, to: number, total: number) =>
			`Readlang takes 200 words per file, so this one has words ${from}–${to} of ${total}.`,
		readlangNext: (from: number, to: number) => `Next file: words ${from}–${to}`,
		json: 'JSON',
		failed: 'The export didn’t work. Try again.',
		ankiHint:
			'In Anki, choose File › Import and pick the downloaded file. Each word has three fields: the word, its meaning, and details (grammar, pronunciation, an example). A note type with two fields takes the first two.',
		/** “Import any learning progress” is Anki's own wording, and off until it is turned on. */
		ankiDeckHint:
			'In Anki, choose File › Import, pick the downloaded file and turn on “Import any learning progress” before you import. On a phone, open the file with Anki. If the cards arrive as new ones, delete them in Anki and import the file again. Words already in Anki from an earlier file stay as they are there.',
		send: 'Send',
		ankiSend: 'Anki, straight into the app',
		ankiNeeds: 'Needs Anki open, with the AnkiConnect add-on',
		ankiGet: 'Get AnkiConnect',
		ankiRetry: 'Try again',
		/** The dialog that says where a send puts the words (AnkiSettings.svelte). */
		ankiSettings: {
			open: 'Anki settings…',
			title: 'Anki settings',
			intro: 'Where “Anki, straight into the app” puts your words. Kept in this browser.',
			deck: 'Deck',
			deckHint: 'A name Anki doesn’t have yet makes a new deck. Write :: for a deck inside another: Languages::Ukrainian.',
			noteType: 'Note type',
			own: 'Nebokrai (made for these words)',
			fields: 'What goes in each field',
			values: { none: 'Nothing', word: 'Word', meaning: 'Meaning', details: 'Details', both: 'Meaning and details' },
			problem: {
				word: 'Exactly one field must hold the word: it is how a note is found again.',
				first: 'Anki refuses a note whose first field is empty.',
				tags: 'At least one tag is needed.'
			},
			ownNote: 'In a note type of your own, only notes with the first tag below count as sent from here. Cards you wrote yourself are left alone.',
			tags: 'Tags',
			tagsHint: 'Separated by spaces. Each note also gets its part of speech as a tag (noun, verb…).',
			update: 'Keep sent notes up to date',
			updateHint:
				'If a word’s entry has changed, sending it again updates its note in Anki. Your review progress stays. Turn this off if you edit these notes in Anki, or your edits will be overwritten.',
			offline: 'Anki isn’t answering, so its decks and note types can’t be listed.',
			loading: 'Asking Anki…',
			save: 'Save',
			cancel: 'Cancel'
		},
		ankiFile: 'One more step, in Anki',
		ankiSent: {
			title: (deck: string) => `Sent to “${deck}” in Anki`,
			body: (added: number, updated: number, unchanged: number) =>
				`Added: ${added} · updated: ${updated} · unchanged: ${unchanged}.`
		},
		ankiError: {
			unreachable: {
				title: 'Anki didn’t answer',
				steps: [
					'Open Anki on this computer.',
					'Install the AnkiConnect add-on: Tools › Add-ons › Get Add-ons, code 2055492159. Then restart Anki.',
					'If the browser asks whether this site may reach apps on your device, allow it.'
				]
			},
			/** Instead of `unreachable` in Safari and on an iPhone, where Anki can't be reached at all */
			blocked: {
				title: 'This browser can’t reach Anki',
				body: 'Safari, and every browser on an iPhone or iPad, keeps websites from talking to Anki. Choose “Anki deck, with your progress” instead, or use Chrome or Firefox on a computer.'
			},
			denied: {
				title: 'Anki refused the connection',
				body: 'Try again and choose Yes when Anki asks whether this site may connect.'
			},
			key: {
				title: 'AnkiConnect wants an API key',
				body: 'This page can’t send one. The text file works without it.'
			},
			setup: {
				title: 'The Anki settings no longer fit',
				body: 'The chosen note type is missing from Anki, or its fields have changed. Open the settings and choose again.'
			},
			failed: { title: 'Anki couldn’t take the words' }
		},
		which: 'Which words',
		scope: { all: 'All words', selected: 'Selected', fresh: 'Not exported yet' },
		as: 'File',
		exported: 'Exported',
		exportedOn: (date: string) => `Exported ${date}`,
		select: (word: string) => `Select ${word}`,
		selectAll: 'Select all',
		selectedCount: (n: number) => `${n} selected`
	},
	/** The lists saved words are sorted into (ListPicker.svelte and the Saved page). */
	lists: {
		heading: 'Lists',
		all: 'All',
		choose: 'Add to a list',
		none: 'No lists yet. Name the first one.',
		newName: 'New list',
		create: 'Create',
		name: 'Name',
		rename: 'Rename',
		save: 'Save',
		cancel: 'Cancel',
		delete: 'Delete list',
		deleted: (name: string) => `List “${name}” deleted`,
		empty: 'No words in this list yet. To add one, press the list button beside a saved word.',
		taken: 'There is already a list with this name.',
		full: (max: number) => `You can have up to ${max} lists.`,
		whichIn: (name: string) => `Which words from “${name}”`,
		/** Under the lists when the bookmark asks where a word goes: stop it asking. */
		makeDefault: 'Use as default',
		makeDefaultHint: 'The next words you save will go to the lists chosen above, without this prompt.',
		defaultIs: (names: string) =>
			names ? `New words are saved to ${names} without asking.` : 'New words are saved to no list, without asking.',
		askAgain: 'Ask each time',
		/** Sharing the list in view by link (ShareList.svelte) */
		share: 'Share',
		shareTitle: 'Share this list',
		shareAbout: 'Anyone with the link can see the list’s name and words, practise them and save them. The link does not say who made the list.',
		shareCopy: 'The link holds the list as it is now. It will not show later changes, and once you send it, you cannot take it back.',
		shareLink: 'Link to the list',
		/** The button: copies with a mouse, opens the phone's share sheet by touch */
		copyLink: 'Copy link',
		sendLink: 'Send link',
		shareDone: 'Close',
		tooLong: (n: number, max: number) => `A link can hold up to ${max} words, and this list has ${n}. To share it, split it into smaller lists.`
	},
	/** The page a shared list opens on (/list) */
	sharedList: {
		lead: (n: number) => `Someone shared this list with you: ${n === 1 ? '1 word' : `${n} words`}.`,
		how: 'Listen to each word and say it aloud. Practise the words here, or save them to your flashcards. You don’t need an account.',
		/** Which words of a long list the round button asks: "Practise words 11–20" */
		practise: (from: number, to: number) => (from === to ? `Practise word ${from}` : `Practise words ${from}–${to}`),
		lost: (n: number) => `The link was cut short, so ${n === 1 ? '1 word is' : `${n} words are`} missing. Ask for the link again to get the whole list.`,
		unknown: (n: number) => `${n === 1 ? '1 word' : `${n} words`} from this list could not be found in the dictionary.`,
		loading: 'Loading the words…',
		failed: 'The words couldn’t be loaded.',
		retry: 'Try again',
		none: 'There is no list in this link. Part of it may have been lost on the way, so ask for the link again.',
		own: 'To share a list of your own, open it on the Saved words page and press Share.',
		savedWords: 'Saved words',
		topics: 'Words by topic'
	},
	settings: {
		open: 'Settings',
		/** The menu's three tabs: how the site looks, how words are shown, and the rest. */
		tabs: { look: 'Look', reading: 'Reading', more: 'More' },
		appearance: 'Theme',
		system: 'System',
		light: 'Light',
		sepia: 'Sepia',
		dark: 'Dark',
		language: 'Interface language',
		layout: 'Keyboard layout',
		standard: 'ЙЦУКЕН',
		phonetic: 'Phonetic',
		layoutHints: {
			standard: 'The usual layout in Ukraine.',
			phonetic: 'Each letter is on the Latin key that sounds alike.'
		},
		layoutUse: 'For typing Ukrainian in the search and in practice.',
		background: 'Background',
		backgrounds: { plain: 'Plain', field: 'Field', hills: 'Hills' },
		font: 'Font',
		fonts: { serif: 'Serif', sans: 'Sans-serif' },
		fontHint: '‘Serif’ sets titles, example sentences and pages of text in Zakon, Ukraine’s new national typeface!',
		radio: 'Radio',
		radioHint: 'Button in the corner that plays Ukrainian radio stations.',
		roman: 'Latin spelling',
		romanHint: 'Words and phrases are shown in Latin letters too: вода́, vodá.',
		ipa: 'Phonetic spelling',
		/** U+2060 keeps the sound in one piece at the end of a line */
		ipaHint: 'Word pages and flashcards show how a word sounds in the International Phonetic Alphabet: [wɔ\u2060ˈda].',
		blur: 'Hide translations',
		blurHint: 'On word pages, in the word of the day and in grammar practice, the English stays blurred until you press it.',
		/** The flashcards' settings are on their own page */
		cards: 'Flashcard settings',
		cardsHint: 'New words a day, your weekly goal and how you answer.'
	},
	/** The radio in the corner of the page (RadioPlayer.svelte). Station names stay as the stations write them. */
	radio: {
		open: 'Radio',
		openPlaying: (station: string) => `Radio: ${station} is playing`,
		play: 'Play',
		stop: 'Stop',
		loading: 'Connecting…',
		playing: 'On air',
		failed: 'This station is not answering. Try again, or pick another.',
		volume: 'Volume',
		kinds: { talk: 'Talk', music: 'Music' },
		site: 'The station’s site',
		minimise: 'Minimise',
		move: 'Drag to move the radio',
		hide: 'Hide the radio',
		hidden: 'Radio hidden. The settings bring it back.'
	},
	account: {
		legend: 'Account',
		logIn: 'Log in',
		signInWith: (provider: string) => `Log in with ${provider}`,
		signInHint: 'Log in to have your words and progress on every device.',
		/** KeptNote.svelte: the one note on where progress is kept, for someone logged out */
		kept: 'Your progress is saved only in this browser.',
		keptLogIn: 'Log in to have it on every device.',
		/** In its place in a browser an account was logged out of, by hand or because the log-in ran out */
		away: 'You are logged out. Your flashcards and saved words are in your account. Log in to see them.',
		/** In its place for a first-time visitor on /learn, before the Log in button */
		haveOne: 'Already have an account?',
		/** For someone logged out in Safari, which deletes what a site has stored (review/forget.ts) */
		forget: {
			title: 'Your progress could disappear',
			text: 'After a week without a visit, this browser can delete your flashcards, saved words and letters. Log in to keep them.',
			notNow: 'Not now'
		},
		signedIn: 'Logged in',
		signedInAs: (name: string) => `Logged in as ${name}`,
		signOut: 'Log out',
		signingOut: 'Logging out…',
		delete: 'Delete account',
		deleteConfirm: 'Delete your account, with its saved words, lists and progress? This cannot be undone.',
		deleteFailed: 'Your account couldn’t be deleted. Try again.'
	},
	footer: {
		/** Over the links about the site itself: About, For teachers, Updates, Report a problem */
		site: 'Nebokrai',
		label: 'Footer',
		grammar: 'Grammar',
		teachers: 'For teachers',
		/** The site's name, set as a dictionary entry of its own. */
		nameGloss: 'horizon, literally “the sky’s edge”',
		report: 'Report a problem',
		data: 'Dictionary data from Wiktionary and Tatoeba',
		about: 'About',
		/** Short in the footer, so that its links stay on one row beside the name */
		sources: 'Sources',
		/** To the part of About that says which texts AI wrote and that no native speaker has checked them */
		howMade: 'How it’s made',
		/** The page's whole name, for a link inside a sentence (/common-words) */
		sourcesPage: 'Sources and licences',
		/** The browser extension's page; shown once a store has it (extension.ts) */
		extension: 'Extension',
		privacy: 'Privacy',
		words: 'All words',
		updates: 'Updates',
		/** Read out after "Updates" while its link is coloured: the colour alone would say nothing to a screen reader. */
		updatesUnread: 'new entries',
		discord: 'Discord'
	},
	/** /updates: what was added and changed (the entries are in src/lib/updates/). */
	updates: {
		intro: 'What was added to Nebokrai and what changed, newest first.',
		kinds: { new: 'New', changed: 'Changed' },
		/** The heading of a month's round-up of small fixes */
		fixes: 'Smaller fixes'
	},
	/** /learn: the four pages for learning, each as a card that leads to it. */
	learn: {
		/**
		 * The three things learnt here, kept apart everywhere on the page by
		 * name and by colour: words as flashcards, grammar rules, the letters.
		 */
		kind: { cards: 'Flashcards', grammar: 'Grammar', stories: 'Stories' },
		/** The two doors at the head of the page: what each has waiting, and its button. */
		action: {
			cardsDue: (n: number) => (n === 1 ? '1 card to review' : `${n} cards to review`),
			cardsNone: 'No cards to review today',
			cardsGo: 'Review',
			rulesDue: (n: number) => (n === 1 ? '1 rule to practise' : `${n} rules to practise`),
			rulesNone: 'No rules to practise today',
			rulesGo: 'Practise'
		},
		activity: 'Activity',
		/** Beside "Activity": the reviews of the fourteen days its bars show. */
		inDays: (n: number) => `${n} in 14 days`,
		/** The headings of the page's parts for words and for grammar. */
		vocabulary: 'Vocabulary',
		grammar: 'Grammar',
		/** After the large figure of words known: "9 of 3,051 words known". */
		wordsKnown: (total: string) => `of ${total} words known`,
		/** In place of a large 0 before the line above, for one who knows none yet */
		noWordsKnown: (total: string) => `None of the ${total} words known yet`,
		/** Under the placement test's estimate, which stands in place of the lines above: whose figure it is, and what the flashcards add. */
		byTest: 'By your placement test',
		knownByCards: (n: number) => (n ? `${n} known from flashcards` : 'none known from flashcards yet'),
		learning: (n: number) => `${n} learning`,
		/**
		 * Under the words known: the share of everyday speech they make up
		 * (src/lib/coverage.ts), what the words being learnt would add, and
		 * the caveat, in a tooltip.
		 */
		coverage: (percent: number) => `Your known words cover ~${percent}% of everyday Ukrainian`,
		coverageLearning: (percent: number) => `+${percent}% when you know the words you’re learning`,
		coverageNote:
			'Each word counts as often as it is used in film and TV subtitles (FrequencyWords). ' +
			'Only dictionary words count, without names or grammar, so this is a rough guide, ' +
			'not the share of a text you will understand.',
		/** Over the list of lessons: what they are about. */
		cases: 'Cases',
		/** Over the second list of lessons: which case a verb asks for (дякувати + кому?). */
		verbPatterns: 'Verb patterns',
		/** Over the lesson of the verbs' own endings (я читаю, ти читаєш). */
		verbEndings: 'Verb endings',
		/** Over the lesson on adjectives, which take their ending from the noun (нова книга). */
		adjectives: 'Adjectives and possessives',
		/** Over the lessons on nouns and pronouns by themselves: gender, plurals, objects, me and him. */
		nouns: 'Nouns and pronouns',
		/** Over the lessons on which of two or more verbs fits (читати or прочитати). */
		verbChoice: 'Choosing the verb',
		/** Over the lessons on sentences of two parts: який, якби, participles. */
		joining: 'Longer sentences',
		/** Over the lessons on свій, ніхто and двох: pronouns and numbers beyond the first ones. */
		finer: 'More pronouns and numbers',
		/** Each lesson in a word or two, in the list beside the open one. */
		rulesKnown: (n: number, total: number) => `${n} of ${total} rules known`,
		practise: 'Practise',
		/** The columns of the open lesson's table. */
		column: { after: 'After', verb: 'Verb', word: 'Word', takes: 'The noun takes', means: 'Means', example: 'Example', state: 'State' },
		state: { new: 'Not started', weak: 'Needs practice', learning: 'Learning', known: 'Known' },
		/** Every page for learners and the four that lead on to several (learn/features.ts): the list on /learn and under those pages. */
		features: {
			title: 'Ways to practise',
			name: {
				cards: 'Flashcards', common: 'Common words', topics: 'Words by topic', numbers: 'Numbers, dates and time', which: 'Which word to use', alike: 'Look-alike words', home: 'Ukrainian from home', phrases: 'First phrases', dialogues: 'Dialogues', moving: 'Moving to Ukraine', name: 'Your name in Ukrainian',
				alphabet: 'Alphabet', stress: 'Word stress', spelling: 'Hear it, write it', typing: 'Typing in Ukrainian', listening: 'Listen and fill in', practice: 'Grammar practice', build: 'Build a sentence', check: 'Stage checks', explained: 'Grammar explanations', cases: 'The seven cases', terms: 'Grammar terms', stories: 'Stories', modern: 'Modern texts', poems: 'Poems', own: 'Your own text',
				vocabulary: 'Words and numbers', sound: 'Sound and spelling', reading: 'Reading', lookup: 'Look it up'
			},
			/** One line about each, short enough for one line of a phone. */
			about: {
				cards: 'Words come back just before you forget them', common: 'The 1,000 words used most', topics: 'Ten useful words for each everyday situation', numbers: 'Catch a number, a date or a price by ear',
				which: 'Several words for “friend”: which one fits', alike: 'Words that mislead you if you know Russian or Polish', home: 'You understand Ukrainian, but reading or writing is hard',
				phrases: 'Things to say from day one', dialogues: 'Listen, then say your own part', moving: 'Five situations from your first weeks there', name: 'How it is written, and how to say hello to you',
				alphabet: 'Learn to read, a few letters at a time', stress: 'Find the vowel that is stressed', spelling: 'Listen to a word and spell it', typing: 'Add the keyboard, then find і, ї, є and ґ', listening: 'Hear a sentence and pick the missing word',
				practice: 'Put words in their right form', build: 'Put words in order, then type them', check: 'A short mixed test for each stage',
				explained: 'Each rule on a page of its own, with examples', cases: 'Endings in tables, and a page for each', terms: 'What “genitive” or “aspect” means',
				stories: 'Short, and many of them read aloud', modern: 'By Ukrainians of today, for adults', poems: 'Classics, nearly all with English when you need it', own: 'Paste a news story, a song or a message, and press the words',
				vocabulary: 'By topic, dates and prices, look-alikes', sound: 'Listening, word stress, writing by ear', reading: 'Stories, poems or a text of your own', lookup: 'Grammar, common words, your name'
			},
			/** Other words each is looked for by; never shown. */
			keys: {
				cards: 'cards vocabulary words memorise memorize memory review anki deck', common: 'frequency frequent list vocabulary', topics: 'vocabulary food travel work home family weather clothes shopping', numbers: 'listening count counting days months clock hours prices money calendar',
				which: 'how to say difference hello thanks love translate', alike: 'false friends surzhyk', home: 'heritage family dialect spelling',
				phrases: 'speaking listening hello greetings thanks conversation', dialogues: 'speaking listening conversation café cafe shop doctor directions', moving: 'speaking listening taxi flat rent parcel office volunteer', name: 'names spelling vocative',
				alphabet: 'letters cyrillic handwriting cursive read', stress: 'pronunciation accent speaking', spelling: 'listening dictation writing', typing: 'type keyboard layout iphone android windows mac chromebook apostrophe letters', listening: 'listening audio hear sentences gap',
				practice: 'exercises case cases verbs endings tenses prepositions practise practice drill', build: 'writing word order grammar', check: 'test exam quiz level listening',
				explained: 'rules cases verbs endings tenses explanations', cases: 'tables chart declension endings nouns adjectives pronouns print nominative genitive dative accusative instrumental locative vocative', terms: 'glossary cases gender',
				stories: 'books audio listening tales children', modern: 'articles essays blog', poems: 'poetry shevchenko', own: 'paste article news song lyrics'
			},
			/** Over the few picked out: the next of something begun, under which stands its name ("At the café"), and what was never tried. */
			pick: { next: (name: string) => `Next in ${name}`, untried: 'Not tried yet' },
			find: {
				hint: 'Find: cases, listening…',
				label: 'Find a way to practise',
				found: (n: number) => `${n} found`,
				none: 'Nothing found. Try another word.'
			},
			/** Under the heading of each page that leads on to several. */
			lead: {
				vocabulary: 'Words to learn a few at a time. What you save here comes back in your flashcards.',
				sound: 'Listen to whole sentences, hear where the stress falls, and write what you hear.',
				reading: 'Read something in Ukrainian, and press any word for its meaning.',
				lookup: 'Pages to read when you want to check something.'
			},
			/** The link from a few of a kind to the whole list: "All 39". */
			all: (n: number) => `All ${n}`,
			note: {
				due: (n: number) => `${n} due`,
				letters: (n: number, total: number) => `${n} of ${total}`,
				lessons: (n: number) => (n === 1 ? '1 lesson' : `${n} lessons`)
			}
		},
		/** The path card's button for a learner who reads Cyrillic already. */
		first: { letters: { skip: 'I can read them already' } },
		/**
		 * What a newcomer sees in place of the dashboard, until the first
		 * flashcard, grammar round or placement test: one question, and three
		 * answers to it, each leading to where that learner should begin.
		 */
		start: {
			title: 'Learn Ukrainian',
			lead: 'Where are you starting from? You can change this later.',
			fresh: {
				name: 'I’m new to Ukrainian',
				text: (n: number) => `Hear and say your first phrases, then learn to read the ${n} letters.`
			},
			reads: { name: 'I can read Cyrillic', text: 'Start with your first phrases, then the 500 most common words.' },
			knows: { name: 'I already know some Ukrainian', text: 'A short placement test finds where you should begin.' },
			heard: { name: 'I grew up hearing it', text: 'You understand Ukrainian, but reading or writing it is hard.' },
			/** Before links to the two pages for those who have not decided (/is-ukrainian-hard, /russian-or-ukrainian) */
			deciding: 'Not sure yet?'
		},
		/** The line that offers the levelled path, and the link that puts it away again. */
		plan: {
			ask: 'Want a plan to follow?',
			follow: 'Follow the path',
			about: 'six stages from the letters to reading.',
			hide: 'Hide the path'
		},
		/** The short list shown in place of the dashboard while the letters are being learnt. */
		today: {
			title: 'Today',
			letters: 'Next letters',
			met: (n: number, total: number) => (n ? `${n} of ${total} letters started` : `${total} letters to learn`),
			known: (n: number, total: number) => `${n} of ${total} letters known`,
			firstWords: (n: number) => (n === 1 ? 'Your first word' : `Your first ${n} words`),
			newWords: (n: number) => (n === 1 ? '1 new word' : `${n} new words`),
			cards: 'Flashcards',
			done: 'Done today',
			go: 'Start',
			more: 'Do more',
			/** The button of a row done today with nothing more to give */
			see: 'Open',
			/** Under "150 cards to review": they come a round at a time */
			aRound: (n: number) => `${n} at a time`,
			/** When no lesson, card or phrase is left: a story, or another page to read on */
			storyOr: 'Or a poem, or a text of your own',
			placement: 'Finish the placement test',
			placementKept: 'Your answers are still here',
			allDone: 'That’s everything for today.',
			grammarNote: 'Easier once you know the letters',
			grammarGo: 'See it now',
			everything: 'Show everything on this page',
			onlyToday: 'Show only today’s steps'
		},
		/** The Vocabulary card: the cards due on top, the words known under them. */
		vocab: {
			chooseDecks: 'Choose decks',
			reviewNow: 'Review now',
			/** Under the count: the first words due, and how many more. */
			dueWords: (words: string, more: number) => (more ? `${words} and ${more} more` : words),
			learnNew: (n: number) => (n === 1 ? 'Learn 1 new word' : `Learn ${n} new words`),
			/** In place of that button, once the day's new words have been met */
			newDone: 'Today’s new words are done',
			browse: 'Browse the 1,000 most common words'
		},
		/** The grammar points on /learn, with the lesson to practise next above them. */
		points: {
			title: 'Grammar lessons',
			next: 'Next to practise',
			allLessons: (n: number) => `Practise all ${n} lessons`,
			allPoints: (n: number) => `Read all ${n} explanations`
		}
	},
	/** The pages for browsing: /common-words and /words (browse.ts). */
	browse: {
		commonTitle: 'The 1,000 most common Ukrainian words',
		commonLead: 'The words you\'ll meet most often, with the most common listed first.',
		commonSource: 'Counted from film and television subtitles, so everyday speech weighs more than books.',
		commonMore: 'Looking for a rarer word?',
		commonAll: 'Browse all words by letter',
		commonPages: 'Parts of the list',
		commonPagesEnd: 'Parts of the list, at the end',
		wordsTitle: 'All words',
		wordsLead: 'Every word in the dictionary under its first letter, in alphabetical order.',
		wordsCommon: 'Or start with the 1,000 most common words.',
		wordsAlphabet: 'New to the letters? Learn the alphabet first.',
		letterTitle: (letter: string) => `Words beginning with ${letter}`,
		otherTitle: 'Other entries',
		otherLead: 'Entries that begin with no Ukrainian letter.',
		other: 'Other',
		alphabet: 'Letters',
		pages: 'Pages',
		previous: 'Previous page',
		next: 'Next page',
		all: 'All letters'
	},
	home: {
		/** The title's first line; its last word is drawn (title-paths.ts). */
		titlePair: 'Ukrainian–English',
		tryLabel: 'Try',
		wordOfDay: 'Word of the day',
		placeholder: 'Search a word…',
		/** Under the word of the day, for a returning visitor (PickUp.svelte) */
		pickUp: 'Pick up where you left off',
		/** Under the next thing to do: the way to the rest of today's list, on /learn */
		allToday: 'All of today',
		moreToday: (n: number) => (n === 1 ? '1 more thing to do' : `${n} more things to do`),
		allTodayGo: 'See all',
		savedCount: (n: number) => (n === 1 ? '1 word' : `${n.toLocaleString('en-GB')} words`),
		savedGo: 'Open',
		/** For a newcomer in place of "Pick up where you left off": that there is more here than a dictionary, and /learn's ways in (PickUp.svelte) */
		newHere: 'Learn Ukrainian here, free',
		newHereLead: 'Start wherever suits you. No account needed.',
		start: {
			phrases: 'First phrases',
			phrasesText: 'Hello, thank you and more, to hear and say',
			phrasesGo: 'Listen',
			letters: 'The alphabet',
			lettersText: (n: number) => `The ${n} letters and how they sound`,
			lettersGo: 'Start',
			words: 'First words',
			wordsText: 'The 500 most common, as flashcards',
			wordsGo: 'Learn',
			placement: 'Placement test',
			placementText: 'Know some already? Find your level',
			placementGo: 'Take it',
			/** For one whose placement test found every common word known */
			grammarText: 'The lessons you haven’t covered yet'
		},
		/** The list under them for everyone (FirstWords.svelte) */
		firstWords: 'Words to start with',
		firstWordsAll: (n: number) => `${n.toLocaleString('en-GB')} most common words`,
		clear: 'Clear search',
		failed: 'Search isn’t working right now. Try again in a moment.',
		/** After a second with no answer */
		searching: 'Searching…',
		offline: 'You are offline. Search needs a connection.',
		/** The browser says there is a connection, and no answer came */
		unanswered: 'No answer came. Your connection may be poor.',
		retry: 'Try again',
		didYouMean: 'Did you mean:',
		orDidYouMean: 'Or did you mean:',
		noMatches: (q: string) => `No matches for “${q}”.`,
		/** Before the words of a phrase that found nothing, each a button that searches it */
		wordByWord: 'Look it up word by word:',
		/** Over the results of misspelled English put right: tomorow, tomorrow */
		showingFor: (q: string, meant: string) => `No matches for “${q}”. Showing “${meant}”.`,
		/** Before other words it may have been, each a button that searches it */
		orEnglish: 'Or:',
		/** The same, where Ukrainian words start with what was typed (speek, спека) */
		meantEnglish: 'Looking for an English word?',
		/** Over sentences near a whole sentence that was searched for */
		sentences: 'Sentences close to this:',
		/** Over an everyday phrase that is just what was searched for: happy name day, black tea */
		taught: 'Everyday phrases:',
		/** Between such a phrase and the words whose meaning only mentions it, or that begin like it */
		alsoFound: 'Also in the dictionary:',
		/** After a Ukrainian sentence that found nothing: leads to /read/your-text */
		readText: 'Read a whole text with its words explained',
		/** Said to a screen reader when a search's cards arrive */
		count: (n: number) => (n === 1 ? '1 word found' : `${n} words found`),
		reportMissing: 'Tell us this word is missing'
	},
	/** A saved word with several meanings (MeaningPicker.svelte). */
	meaning: {
		change: 'Change meaning',
		which: 'Which meaning to learn'
	},
	card: {
		play: 'Play pronunciation',
		save: 'Save word',
		unsave: 'Remove from saved',
		/** The bookmark of за́мок, a castle, when замо́к, a lock, is saved: the two share one flashcard */
		useMeaning: 'Show this meaning on the flashcard',
		share: 'Share this word',
		details: 'Details',
		genitive: 'gen.',
		noEntry: 'A Ukrainian word with no dictionary entry yet.',
		// What a word without an entry is, where VESUM says so
		kind: {
			// A Russian word, surzhyk or a misspelling: таможня, криша
			distorted: 'Not standard Ukrainian.',
			'given-name': 'A given name with no dictionary entry yet.',
			patronymic: 'A patronymic with no dictionary entry yet.',
			surname: 'A surname with no dictionary entry yet.',
			abbreviation: 'An abbreviation with no dictionary entry yet.'
		},
		// After the word that was searched for, when it led to another word:
		// "утворюватися is its reflexive (-ся) form.", "істори́чно is listed as its adverb."
		// "Listed as": Wiktionary names the word this way, and a word can be more
		// (походити, "to come from", is also a verb of its own).
		through: {
			// After a Russian word or surzhyk, struck through, on the card of the Ukrainian word: ~~криша~~ on дах
			nonstandard: 'is not standard Ukrainian.',
			reflexive: 'is its reflexive (-ся) form.',
			alternative: 'is another spelling of this word.',
			adverb: 'is listed as its adverb.',
			adjective: 'is listed as its adjective.',
			'abstract-noun': 'is listed as its abstract noun.',
			perfective: 'is listed as its perfective.',
			imperfective: 'is listed as its imperfective.',
			feminine: 'is listed as its female form.',
			diminutive: 'is listed as its diminutive.',
			augmentative: 'is listed as its augmentative.',
			comparative: 'is listed as its comparative.',
			superlative: 'is listed as its superlative.',
			form: 'is listed as one of its forms.'
		},
		/** After "криша is not standard Ukrainian.", before the other Ukrainian words to say: осуд, суд */
		alsoUse: 'Also:',
		/** Quick search: the heading over the Ukrainian words offered for a non-standard one */
		inUkrainian: 'In Ukrainian',
		/** Before the form of the word that the search found: руки́ genitive singular */
		formFound: 'Form found:',
		moreForms: (n: number) => `+${n} more`,
		/** After a result's first two meanings, leading to the word's page: брати has 25 */
		moreMeanings: (n: number) => `+${n} more`,
		/** When it is known to be a form of the word, but not which */
		someForm: 'Your search is a form of this word.'
	},
	word: {
		back: 'Back to search',
		/** The links beside it, to the lists the word stands in: All words › К, Common words */
		lists: 'This word in the dictionary’s lists',
		common: 'Common words',
		entries: 'Entries on this page',
		playRecording: 'Play recording',
		playVoice: 'Play computer voice',
		meanings: 'Meanings',
		examples: 'Example sentences',
		/** After "Tatoeba #512282" when Nebokrai corrected the sentence: a hand-written
		    correction (data/tatoeba-corrections.tsv) or a checked one (data/sentence-fixes.tsv).
		    On a word page it is a badge that opens editedNote (EditedNote.svelte). */
		adapted: 'edited',
		editedNote: 'Corrected by Nebokrai. On Tatoeba:',
		/** The card over a word of an example sentence (GlossWord.svelte) */
		gloss: {
			open: 'Open word',
			/** Before the other words the same spelling can be: "Also ла́ска noun: caress" */
			also: 'Also',
			/** Before the word's next meanings, shortened: "Other meanings: through; via; because of" */
			more: 'Other meanings:',
			/** After them, when the word has more still */
			left: (n: number) => `and ${n} more`,
			missing: 'This word is not in the dictionary yet.',
			search: 'Search for it',
			loading: 'Looking it up…',
			/** The lookup failed, which says nothing about the word */
			failed: 'The word couldn’t be looked up.',
			retry: 'Try again',
			/** The card's last line, offering the browser extension: "Want this card on any page? Get the extension" */
			hint: 'Want this card on any page?',
			getExtension: 'Get the extension',
			hideHint: 'Hide this'
		},
		/** Above the entries of за́мок and замо́к */
		sameSpelling: 'Same spelling, different stress: the meaning changes with it.',
		forms: 'Forms',
		conjugation: 'Conjugation',
		/** Covering the forms of a table to recall them (FormTables.svelte). */
		cover: 'Test yourself',
		coverHow: 'Say each form, then press its place to check.',
		coverCount: (n: number, total: number) => `${n} of ${total} shown`,
		coverAgain: 'Cover again',
		/** Said of a covered place, before the names of its row and column. */
		coverShow: 'Show the form',
		/** Typing the forms of a table, one at a time (FormDrill.svelte): the switch's third choice, beside "Test yourself" */
		type: 'Type them',
		/** Gives a form up and shows it */
		typeShow: 'Show me',
		/** бу́ду чита́ти typed where the table has чита́тиму */
		typeTwoWords: 'That is right too. Now type the future in one word.',
		typeToTable: 'Back to the table',
		typeFailed: 'This part couldn’t be loaded. Check your connection, then choose it again.',
		/** The switch above the tables: the table as it is, covered to test oneself, or its forms typed */
		mode: 'Show the forms, test yourself or type them',
		/** On a blurred translation (Translation.svelte) */
		reveal: 'Show the English',
		/** Once, under the first translation a visitor ever shows, and the message after it is pressed */
		always: 'Always show the English',
		alwaysShown: 'The English is always shown now. The settings can hide it again.',
		table: 'Table',
		/** The closed row under the first meanings */
		moreMeanings: (n: number) => `${n} more meaning${n === 1 ? '' : 's'}`,
		/** Under the tables; the headword follows, then a full stop. */
		stressMoves: 'Underlined letters carry the stress where it moves away from',
		stressStays: 'The stress stays on the same syllable in every form.',
		/** Under an imperfective verb's Future table; the forms of бути stand between the two, then the example */
		twoWordFuture: 'The future is also said in two words, with',
		twoWordFutureThen: ' before the dictionary form:',
		synonyms: 'Synonyms',
		antonyms: 'Antonyms',
		/** The section of derived words and words of the same root */
		family: 'Related words',
		/** The section of phrases with the word in them */
		phrases: 'Phrases',
		/** Before the phrases the dictionary names and does not explain */
		phrasesNamed: 'Also used, with no meaning here yet:',
		derived: 'Derived',
		sameRoot: 'Same root',
		/** Rows of Related words made from the forms beside the headword (grammar.ts RELATED_HEAD_FORMS) */
		relatedRows: {
			relatedAdjective: 'Adjectives',
			diminutive: 'Diminutives',
			relatedNoun: 'Nouns',
			relatedAdverb: 'Adverbs',
			augmentative: 'Augmentatives'
		} as Partial<Record<HeadFormKey, string>>,
		showAll: (n: number) => `show all ${n}`,
		etymology: 'Etymology',
		from: 'From',
		wiktionary: 'Wiktionary',
		// An entry written for this dictionary, not taken from Wiktionary: the abbreviations км, англ.
		ownEntry: 'Written by Nebokrai',
		// After ownEntry, for a meaning no person has read yet (own-meanings.tsv's checked column)
		unchecked: 'not yet checked by a person',
		// An entry made from the translation tables of English pages: шериф, under "sheriff"
		wiktionaryTables: 'Wiktionary translation tables',
		fromTranslations:
			'Wiktionary has no entry for this word yet. These meanings come from the translation tables of its English entries, so some may be missing.',
		// An entry made from the translation tables of Ukrainian Wiktionary: мурал
		ukWiktionary: 'Ukrainian Wiktionary',
		fromUkWiktionary:
			'English Wiktionary has no entry for this word yet. These meanings come from the translation table of its Ukrainian Wiktionary page, so some may be missing.',
		// A slur or a highly offensive word (data/marked-offensive.tsv): хохол
		offensive: 'Highly offensive',
		offensiveNote: 'This word is an insult. It is listed so that you can recognise it, not so that you use it.',
		/** Before the questions a verb's noun answers, under the grammar line: takes · кому? · за що? */
		takes: 'takes',
		recording: 'Recording on Wikimedia Commons',
		// The page of a word only VESUM knows (книжечка): what it lacks, said once above the table
		noMeaning: 'No meaning yet. Nebokrai has not written one for this word; its forms are from VESUM, and its stress is not known yet.',
		// Behind a button beside it: a visitor may wonder why a word is listed with nothing to say about it
		whyNoMeaning: 'Why is there no meaning?',
		whyNoMeaningText: 'This word comes from VESUM, a list of Ukrainian words and their forms without translations. Nobody has written its English meaning here yet. It is listed so that you can still look up a form you meet in a text.',
		whyNoMeaningAdd: 'If you know what it means, you can add a meaning.',
		// VESUM, the big list of Ukrainian words and forms that the tables of such words come from
		vesum: 'VESUM',
		// Before the VESUM credit on an entry of our own whose table is VESUM's
		tableFrom: 'Table from',
		// On the page of a word that is not standard Ukrainian (таможня), before the words to use: ми́тниця
		sayInstead: 'Say instead:',
		rankTitle: (rank: string) => `Number ${rank} among the most common Ukrainian words`,
		unranked: 'Too rare to rank',
		report: 'Report a problem'
	},
	/** Recording oneself beside the speaker's recording, on a word's page (RecordCompare.svelte) */
	record: {
		toggle: 'Record yourself',
		how: 'Listen to the speaker, then record yourself saying it. The recording is never sent anywhere, and it is gone when you leave this page.',
		start: 'Record',
		stop: 'Stop',
		again: 'Record again',
		asking: 'If your browser asks, allow the microphone.',
		speak: 'Speak now.',
		speaker: 'Speaker',
		you: 'You',
		both: 'Play both',
		/** Once there is something to compare: what to listen for */
		compareStress: 'Is your stress on the same syllable as the speaker’s? Then listen to the other vowels: in Ukrainian they stay clear.',
		compareSounds: 'Take one sound at a time: first the vowel, then the consonants around it.',
		blocked: 'The microphone is blocked. Allow it for this site in your browser’s settings, then try again.',
		missing: 'No microphone was found on this device.',
		failed: 'The recording didn’t work. Try again.',
		silent: 'The sound couldn’t be played. Try again.',
		unsupported: 'This browser can’t record sound. Open the page in Chrome, Safari or Firefox to record yourself.'
	},
	/** A play button was pressed and nothing sounded (tell-silent.ts) */
	sound: {
		failed: 'The sound couldn’t be played. Check your connection and try again.',
		voiceless: 'There is no recording of this, and your browser has no Ukrainian voice to read it.',
		elsewhere: 'Your browser has no Ukrainian voice. The word’s own page may have a recording.'
	},
	tiers: { 'very-common': 'Very common', common: 'Common', uncommon: 'Uncommon', rare: 'Rare' },
	pos: {
		noun: 'Noun', verb: 'Verb', adj: 'Adjective', adv: 'Adverb', name: 'Name',
		pron: 'Pronoun', num: 'Numeral', prep: 'Preposition', conj: 'Conjunction',
		particle: 'Particle', intj: 'Interjection', phrase: 'Phrase',
		suffix: 'Suffix', prefix: 'Prefix', interfix: 'Interfix', combining_form: 'Combining form',
		det: 'Determiner', postp: 'Postposition', prep_phrase: 'Prepositional phrase', proverb: 'Proverb',
		character: 'Letter', symbol: 'Symbol', punct: 'Punctuation mark'
	} as Record<string, string>,
	/** Table titles and labels from forms.ts, keyed by their English text. */
	forms: {} as Record<string, string>,
	/**
	 * The grammar words (grammar.ts lists them). `text` tells a learner what
	 * the word changes for them, in a sentence or two; it must hold for every
	 * word that carries the tag.
	 */
	grammar: {
		more: 'More in the guide',
		/** The link beside a word's tables */
		explained: 'Grammar terms',
		/** Beside it on a verb's page, and a number's */
		presentExplained: 'How the present tense works',
		numbersExplained: 'How a number changes the noun',
		/** A search result's grammar line on a phone, where "imperfective" has no room beside the word */
		short: { perfective: 'pf.', imperfective: 'impf.' } as Record<string, string>,
		groups: {
			pos: 'Kinds of word',
			gender: 'Gender',
			animacy: 'Things and living beings',
			number: 'Number',
			cases: 'Cases',
			verbs: 'Verbs',
			words: 'Related forms',
			usage: 'Where a word is used'
		} as Record<Group, string>,
		/** Said under a group's heading. The parts of speech go without. */
		intros: {
			gender: 'Every Ukrainian noun has one of three genders. The gender decides the endings of the words that go with the noun, and the pronoun that stands for it.',
			animacy: 'Ukrainian grammar treats a thing differently from a living being. It decides the form in one case, the accusative.',
			number: 'One or more than one, and the words that have only one of the two.',
			cases: 'A noun changes its ending with its role in the sentence. There are seven roles, called cases, and Ukrainian schools teach each by the question it answers.',
			verbs: 'A verb’s endings show who acts and when. Most verbs come in pairs, one for the action in progress and one for the action completed.',
			words: 'Forms made from a word that a dictionary lists beside it.',
			usage: 'Remarks on a meaning that say where or when it is used.'
		} as Partial<Record<Group, string>>,
		caseTable: { name: 'Case', question: 'Question', example: 'Example' },
		/** The guide's list of its sections, and the way back to it from each */
		sections: 'Sections',
		toSections: 'All sections',
		practise: 'Practise in real sentences',
		count: (n: number) => `${n} ${n === 1 ? 'word' : 'words'}`,
		terms: {
			noun: { name: 'Noun', text: 'A word for a thing, a person, a place or an idea. A Ukrainian noun has a gender, and its ending changes with its role in the sentence.' },
			verb: { name: 'Verb', text: 'A word for an action or a state. Its ending shows who acts and when.' },
			adjective: { name: 'Adjective', text: 'A word that describes a noun. It takes the gender, number and case of the noun it describes.' },
			adverb: { name: 'Adverb', text: 'A word that describes an action or a quality: how, when or where. It does not change for case, gender or number.' },
			pronoun: { name: 'Pronoun', text: 'A word that stands in for a noun.' },
			numeral: { name: 'Numeral', text: 'A number word. Numerals change by case, and the noun after one changes its form too.' },
			preposition: { name: 'Preposition', text: 'A small word before a noun, such as in, on, with or for. Each preposition asks for a particular case of the noun after it.' },
			conjunction: { name: 'Conjunction', text: 'A word that joins words or sentences.' },
			particle: { name: 'Particle', text: 'A small word that adds a shade of meaning: a question, a denial, emphasis. It never changes its form.' },
			interjection: { name: 'Interjection', text: 'A word said on its own: a greeting, a reaction, a call.' },
			determiner: { name: 'Determiner', text: 'A word before a noun that says which one or how many: this, such, a few. Ukrainian school grammar counts most of them as pronouns or numerals.' },
			masculine: { name: 'Masculine', text: 'One of the three genders. A masculine noun is spoken of as він (he), and an adjective with it ends in -ий or -ій. Most masculine nouns end in a consonant.' },
			feminine: { name: 'Feminine', text: 'One of the three genders. A feminine noun is spoken of as вона (she), and an adjective with it ends in -а or -я. Most feminine nouns end in -а or -я.' },
			neuter: { name: 'Neuter', text: 'One of the three genders. A neuter noun is spoken of as воно (it), and an adjective with it ends in -е or -є. Most neuter nouns end in -о, -е or -я.' },
			inanimate: { name: 'Inanimate', text: 'A thing, not a person or an animal. It matters in the accusative case, the form after “I see”: there a masculine noun, and any noun in the plural, has the same form as in the nominative if it is a thing and takes the genitive form if it is a living being.' },
			animate: { name: 'Animate', text: 'A living being: a person or an animal. In the accusative case, the form after “I see”, a masculine animate noun and any animate noun in the plural take the genitive form.' },
			person: { name: 'Person', text: 'A word for a human being. Grammar counts it as a living being: after “I see”, a masculine noun for a person and any such noun in the plural take the genitive form.' },
			animal: { name: 'Animal', text: 'A word for an animal. Grammar counts it as a living being, like a person. In the plural, after “I see”, it usually takes the genitive form too, though some animals may keep the nominative form.' },
			'common-gender': { name: 'Common gender', text: 'A noun for a person that is masculine or feminine according to who is meant.' },
			singular: { name: 'Singular', text: 'One of something.' },
			plural: { name: 'Plural', text: 'More than one. When a noun’s own line says plural, the word exists only in the plural, like двері (a door) or гроші (money).' },
			'plural-only': { name: 'Plural only', text: 'The word, or this meaning of it, exists only in the plural, even for a single thing.' },
			countable: { name: 'Countable', text: 'Can be counted, so it has a plural.' },
			uncountable: { name: 'Uncountable', text: 'Cannot be counted, so it is normally used only in the singular.' },
			collective: { name: 'Collective', text: 'A singular word for a group taken as a whole.' },
			indeclinable: { name: 'Indeclinable', text: 'The word has one form for every case and number. Most such words are borrowed.' },
			declension: { name: 'Declension', text: 'How a noun, adjective or pronoun changes its ending through the seven cases, in the singular and the plural.' },
			nominative: { name: 'Nominative', text: 'The dictionary form. It names who or what does the action.' },
			genitive: { name: 'Genitive', text: 'The “of” form: belonging, absence and amounts. It follows немає (there is no), many prepositions and words of quantity. Dictionaries list it because it shows how the word declines.' },
			dative: { name: 'Dative', text: 'The “to” or “for” form: the one who receives something. Ukrainian also puts a person in the dative to give their age and to say what they like.' },
			accusative: { name: 'Accusative', text: 'The direct object: the thing or person the action is done to.' },
			instrumental: { name: 'Instrumental', text: 'The “with” or “by” form. On its own it names the tool or the means; after з (with) it names the companion.' },
			locative: { name: 'Locative', text: 'The place form. It is used only after a preposition, most often в or у (in) and на (on, at).' },
			vocative: { name: 'Vocative', text: 'The form for calling or addressing someone.' },
			conjugation: { name: 'Conjugation', text: 'How a verb changes its ending for the person, the number and the tense.' },
			imperfective: { name: 'Imperfective', text: 'The verb shows the action as going on, repeated or habitual, without saying that it was finished. Most verbs come in a pair, one imperfective and one perfective.' },
			perfective: { name: 'Perfective', text: 'The verb shows the action as a completed whole, done once and finished. A perfective verb has no present tense: its forms that look like the present mean the future.' },
			infinitive: { name: 'Infinitive', text: 'The dictionary form of a verb, “to do”. It ends in -ти, or in -тися for a verb with -ся.' },
			'first-person': { name: '1st person', text: 'The one who speaks: я (I) and ми (we).' },
			'second-person': { name: '2nd person', text: 'The one spoken to: ти (one person you know well) and ви (several people, or one person politely).' },
			'third-person': { name: '3rd person', text: 'Someone or something else: він, вона, воно (he, she, it) and вони (they).' },
			imperative: { name: 'Imperative', text: 'The form for telling or asking someone to do something.' },
			transitive: { name: 'Transitive', text: 'The verb takes a direct object, in the accusative case: you read something.' },
			intransitive: { name: 'Intransitive', text: 'The verb takes no direct object: the action stays with the one who does it.' },
			impersonal: { name: 'Impersonal', text: 'Used with no one named as doing the action. The verb forms in -но and -то work this way: they say that something was done, not by whom.' },
			participle: { name: 'Participle', text: 'A form of a verb that works as an adjective.' },
			'adverbial-participle': { name: 'Verbal adverb', text: 'A form of a verb for a second action by the same person: “while doing” (present) or “having done” (past). It never changes its form.' },
			comparative: { name: 'Comparative', text: 'The “more” form of an adjective or adverb.' },
			superlative: { name: 'Superlative', text: 'The “most” form. It adds най- to the comparative.' },
			relational: { name: 'Relational adjective', text: 'An adjective that says what something has to do with, most often made from a noun: “of” or “relating to” it. It has no “more” or “most” forms.' },
			predicative: { name: 'Predicative', text: 'Used as the main statement of a sentence, without a verb, usually about a state or a need.' },
			diminutive: { name: 'Diminutive', text: 'A form that makes the word small or affectionate. Ukrainian uses these a great deal.' },
			augmentative: { name: 'Augmentative', text: 'A form that makes the word big, strong or rough.' },
			derived: { name: 'Derived word', text: 'A word made from this one by adding a prefix, a suffix or another word, often with a meaning of its own.' },
			'same-root': { name: 'Same root', text: 'A word that shares this one’s root, the core that carries the meaning, though neither is made from the other.' },
			colloquial: { name: 'Colloquial', text: 'Used in everyday speech, not in formal writing.' },
			dialectal: { name: 'Dialectal', text: 'Used in some regions, not everywhere in the standard language.' },
			dated: { name: 'Dated', text: 'Once common and still heard now and then, but it sounds old-fashioned.' },
			archaic: { name: 'Archaic', text: 'No longer in general use, but still understood; found in old texts and in writing made to sound old.' },
			figurative: { name: 'Figurative', text: 'Not the literal meaning: the word is used as an image.' },
			slang: { name: 'Slang', text: 'Very informal words used inside one group of people: a trade, an age, a pastime.' },
			surzhyk: { name: 'Surzhyk', text: 'A mix of Ukrainian and Russian: heard in everyday speech, but not standard Ukrainian.' }
		} as Record<TermId, { name: string; text: string }>,
		/** A form beside the headword: "related adjective ка́вовий" */
		headForms: {
			genitive: 'genitive', plural: 'plural', genitivePlural: 'genitive plural',
			relatedAdjective: 'related adjective', relatedAdverb: 'related adverb', relatedNoun: 'related noun',
			perfectivePartner: 'perfective partner', imperfectivePartner: 'imperfective partner',
			feminineForm: 'feminine form', masculineForm: 'masculine form', also: 'also',
			diminutive: 'diminutive', augmentative: 'augmentative', comparative: 'comparative',
			superlative: 'superlative', uppercase: 'capital letter', lowercase: 'small letter'
		} as Record<HeadFormKey, string>,
		/** A verb form outside the tables */
		otherForms: {
			infinitive: 'infinitive', presentAdverbial: 'present verbal adverb',
			pastAdverbial: 'past verbal adverb', impersonalPast: 'impersonal past',
			presentActive: 'present active participle', pastActive: 'past active participle',
			presentPassive: 'present passive participle', pastPassive: 'past passive participle'
		} as Record<OtherFormKey, string>,
		/** Tags that are no term of their own, keyed as stored. English shows them as they are. */
		tags: {} as Record<string, string>
	},
	review: {
		open: 'Flashcards',
		help: {
			open: 'How the flashcards work',
			close: 'Close',
			title: 'How the flashcards work',
			intro: 'Each card shows a Ukrainian word. Recall its meaning, show the answer, then say whether you knew it.',
			sections: [
				{ heading: 'Again and Good', body: ['Press Good if you remembered, even slowly, and Again if you did not. The time over each button says when the card comes back. New words are shown with their meaning first. On a phone, press the card for the answer, then swipe left for Again or right for Good.'] },
				{ heading: 'When a card comes back', body: ['Shortly before you would forget it: after days at first, then weeks and months. Hard words come back sooner.'] },
				{ heading: 'When many are waiting', body: ['They come in rounds of 20. New words wait while more than 50 cards are due. You can stop at any time without losing your answers.'] },
				{ heading: 'Typing the answer', body: ['Words you know well are asked the other way round: you see the meaning and type the word, in Ukrainian or Latin letters. You can switch this off under the decks.'] },
				{ heading: 'Listening', body: ['New words are played as they appear. Words you know well are sometimes asked by sound alone. Press “Can’t listen now” to see the words for the rest of the round, or the loudspeaker to turn sound off.'] },
				{ heading: 'Decks', body: ['New words come from the decks you have ticked. Words you have started keep coming back, ticked or not. To stop them, pause the deck from its menu.'] },
				{ heading: 'Without a connection', body: ['Once you have opened the flashcards online, they also open offline, with about a week of cards but no recordings. If you are logged in, your answers go to your account when you are next online.'] }
			],
			more: 'How FSRS works in detail:',
			moreLink: 'the algorithm, by the Open Spaced Repetition project'
		},
		openDue: (n: number) => `Flashcards: ${n} to review`,
		/** Links to the Import page. */
		imports: {
			deck: 'Import a deck',
			list: 'Import into a list',
			takeOut: 'Take your cards to Anki',
			tookOut: (n: number) => (n === 1 ? '1 card downloaded, with its progress.' : `${n.toLocaleString('en')} cards downloaded, with their progress.`)
		},
		/** Under the decks: the common words as a deck on AnkiWeb. The link stands after `use`. */
		anki: { use: 'Do you use Anki?', deck: 'Get the 1,000 most common words as an Anki deck' },
		/** The weekly goal: set on /review, shown on /learn (GoalCard) and in the header. */
		goal: {
			label: 'Weekly goal',
			none: 'None',
			hint: 'Days a week. A missed day takes nothing away.',
			plan: 'Your plan',
			planExample: 'When I have my morning coffee',
			planHint: 'When and where you will practise, in your own words.',
			estimate: (answers: number, minutes: number) =>
				`About ${answers} reviews a day after three months (${minutes} ${minutes === 1 ? 'minute' : 'minutes'}).`,
			thisWeek: 'This week',
			ofDays: (n: number, goal: number) => `${n} of ${goal} days`,
			met: (goal: number) => `Goal of ${goal} met`,
			week: (n: number, goal: number) =>
				n >= goal ? `This week: ${n === 1 ? '1 day' : `${n} days`}, goal of ${goal} met` : `This week: ${n} of ${goal} days`,
			practised: 'Days practised',
			thisMonth: 'practised this month',
			/** In place of "0 days practised this month" */
			noneThisMonth: 'No days practised yet this month',
			set: 'Set a weekly goal',
			settings: 'Goal settings'
		},
		/** A reminder put in the visitor's own calendar (review/ReminderForm.svelte) */
		reminder: {
			heading: 'Reminder in your calendar',
			time: 'Time of the reminder',
			file: 'Add to calendar',
			google: 'Google Calendar',
			hint: 'Repeats every week, with your plan as its note. Delete the event in your calendar to stop it.',
			/** The event's name */
			event: 'Ukrainian flashcards'
		},
		/** Over the flashcards on /review/offline */
		offline: {
			works: 'You are offline, but your flashcards still work.',
			/** In its place when none of the words of the ticked decks are kept */
			none: 'You are offline, and no cards from the decks you have ticked are kept in this browser. Open the flashcards once with a connection to keep a week of them.',
			later: 'Your answers go to your account when you are next online.',
			here: 'Your answers are kept in this browser.',
			send: 'Send your answers to your account',
			open: 'Open the flashcards online'
		},
		practise: 'Practise these words',
		practiseCommon: 'Practise these words with flashcards',
		/** What Start leads to: one round, at most 20 cards */
		nextRound: (n: number) => (n === 1 ? 'Next: 1 card' : `Next: ${n} cards`),
		aboutMinutes: (n: number) => (n === 1 ? 'about 1 minute' : `about ${n} minutes`),
		inAll: (n: number) => `${n.toLocaleString('en-GB')} in all`,
		newAmong: (n: number) => `${n} new`,
		/** The day so far: cards answered today, and cards still to come */
		doneToday: (done: number, left: number) => `${done.toLocaleString('en-GB')} done today · ${left.toLocaleString('en-GB')} to go`,
		start: 'Start',
		/** While a new device waits for the account's cards */
		fetching: 'Getting your cards from your account…',
		notFetched: 'Your cards couldn’t be fetched. They are safe in your account.',
		nothingToday: 'Nothing left to review today.',
		/** New words kept back while a long pile of cards is due (NEW_HOLD in review/cards.ts) */
		held: (n: number, limit: number) =>
			`${n === 1 ? '1 new word waits' : `${n} new words wait`} until ${limit} cards or fewer are due.`,
		learnNow: 'Learn new words now',
		noWords: 'Save some words, or tick a deck of common words, to begin.',
		/** The same for one who has no card yet, over the button that starts the first ones. */
		firstWords: 'Start with the most common words, or save words of your own from the dictionary.',
		/** For one the placement test put past every deck, and the link under it. */
		pastDecks: 'By your placement test you know all the common words we have cards for. Save words you meet while reading, and they become your cards.',
		pastDecksText: 'Find new words in a text of your own',
		/** The decks on /review#decks: ticked, a deck gives new words; started words come back from every deck. */
		newFrom: 'New words from',
		newFromNote: 'Words you have started keep coming back, even if you untick their deck.',
		/** A deck's words begun (known or learning), out of all of them */
		ofTotal: (n: number, total: number) => `${n.toLocaleString('en-GB')} of ${total.toLocaleString('en-GB')}`,
		/** The colours of the bars, said once under the decks */
		keyKnown: 'known',
		keyLearning: 'learning',
		pace: {
			heading: 'Your pace',
			/** basis: 'lately' (from the reviews of the last weeks), 'goal' or 'daily' */
			lead: (n: number, perWeek: number, basis: string) =>
				`${n} new words a day, ${
					basis === 'lately' ? `at your recent ${perWeek} ${perWeek === 1 ? 'day' : 'days'} a week`
					: basis === 'goal' ? `at your goal of ${perWeek} ${perWeek === 1 ? 'day' : 'days'} a week`
					: 'practising every day'
				}:`,
			begun: (n: number, total: number) =>
				`${n.toLocaleString('en-GB')} of the ${total.toLocaleString('en-GB')} most common words begun.`,
			mark: (count: number) => count.toLocaleString('en-GB'),
			done: 'done',
			never: 'not at this pace',
			none: 'With no new words a day, the common words stay where they are.',
			allBegun: (total: number) => `All ${total.toLocaleString('en-GB')} common words are begun.`,
			/** For screen readers, in place of the chart: "500: Feb 2027" */
			reached: (count: number, when: string) => `${count.toLocaleString('en-GB')}: ${when}`
		},
		habit: {
			heading: 'Habit',
			toggle: 'Goal, plan, reminder and answers',
			days: (n: number) => (n === 1 ? '1 day a week' : `${n} days a week`),
			noGoal: 'No weekly goal',
			typingOn: 'typing on',
			typingOff: 'typing off',
			soundOn: 'sound on',
			soundOff: 'sound off'
		},
		savedScope: {
			heading: 'Which saved words',
			all: 'All saved words',
			/** The button: "List: New", so a list called New does not read as new words */
			list: (name: string) => `List: ${name}`
		},
		deckMenu: (name: string) => `More for ${name}`,
		pause: 'Pause its reviews',
		pauseNote: (n: number) =>
			n === 1
				? 'You won’t review its 1 started word until you resume, unless it is in another deck too.'
				: `You won’t review its ${n.toLocaleString('en-GB')} started words until you resume, unless they are in another deck too.`,
		resume: 'Resume its reviews',
		resumeShort: 'Resume',
		paused: 'Paused',
		showWords: 'Show its words',
		deck: {
			saved: 'Saved words',
			'common-500': 'Common words 1–500',
			'common-1000': 'Common words 501–1,000',
			'common-2000': 'Common words 1,001–2,000',
			'common-3000': 'Common words 2,001–3,000',
			'common-5000': 'Common words 3,001–5,000'
		} as Record<string, string>,
		/**
		 * The decks as rows on /review, where they sit under one heading and
		 * read as steps; elsewhere (the chips on /learn) they keep `deck` above.
		 */
		row: {
			saved: 'Your saved words',
			'common-500': 'The first 500',
			'common-1000': 'The next 500',
			'common-2000': 'The 1,000 after that',
			'common-3000': 'Up to 3,000',
			'common-5000': 'Up to 5,000'
		} as Record<string, string>,
		commonHeading: 'Most common words',
		/** How far a deck has got, as /learn's bar counts it */
		known: (n: number) => `${n.toLocaleString('en-GB')} known`,
		learningCount: (n: number) => `${n.toLocaleString('en-GB')} learning`,
		toGo: (n: number) => `${n.toLocaleString('en-GB')} to go`,
		notStarted: 'Not started',
		/** /review?deck= or ?list=: this visit is for one deck alone. */
		onlyList: (name: string) => `Only the deck “${name}”.`,
		allDecks: 'Practise all your decks',
		newPerDay: 'New words a day',
		show: 'Show answer',
		/** A word met for the first time: shown with its meaning, then asked a few cards later */
		newWord: 'New word',
		gotIt: 'Got it',
		again: 'Again',
		good: 'Good',
		keys: {
			action: {
				show: 'Show answer, then Good',
				again: 'Again',
				good: 'Good',
				replay: 'Play recording',
				undo: 'Undo'
			},
			hint: 'Press a key to change it.',
			press: 'Press the new key, or Esc to keep the old one.',
			reset: 'Back to the usual keys',
			change: (action: string, key: string) => `${action}: ${key}. Change the key`
		},
		heatmap: {
			thisMonth: 'This month',
			bestMonth: 'Best month',
			average: 'Daily average',
			learned: 'Days learnt',
			days: (n: number) => (n === 1 ? '1 day' : `${n} days`),
			cards: (n: number) => (n === 1 ? '1 card' : `${n} cards`),
			reviewed: (n: number, when: string) => (n === 1 ? `1 review on ${when}` : `${n} reviews on ${when}`),
			none: (when: string) => `No reviews on ${when}`,
			/** A day with a finished round or story and no review (GoalCard's dot). */
			practised: (when: string) => `Practised on ${when}`,
			due: (n: number, when: string) => (n === 1 ? `1 card due on ${when}` : `${n} cards due on ${when}`),
			noneDue: (when: string) => `Nothing due on ${when}`,
			less: 'Less',
			more: 'More',
			dueLegend: 'Due',
			label: (total: number, days: number) =>
				`Reviews by day over the past eight months, and cards due in the next two: ${total} reviews on ${days} days.`
		},
		undo: 'Undo',
		undone: 'Answer undone',
		openWord: 'Open in the dictionary',
		/** Before the name of the story, poem or text a word was saved from, which is a link. */
		metIn: 'You met it in',
		/** Typing the answer to a word reviewed before (RecallCard.svelte). */
		recall: {
			heading: 'Answers',
			setting: 'Type the words you know well',
			settingNote: 'The meaning is shown, and you type the Ukrainian word, then its form in a sentence.',
			inUkrainian: 'In Ukrainian:',
			typeWord: 'Type the word',
			typeForm: 'The word as the sentence needs it',
			latin: 'Latin letters work too.',
			close: 'Close: check the spelling and try again.',
			formAsk: 'Now the form this sentence needs.',
			/** The form's name, as the grammar tags give it: "genitive singular". */
			formIs: (name: string) => `Right word, another form: the sentence needs the ${name}.`,
			formLook: 'Right word, another form. The words around the gap decide which.',
			youTyped: 'You typed',
			dontKnow: 'I don’t know',
			check: 'Check',
			firstLetter: 'Show the first letter',
			chooseFour: 'Choose from four',
			pick: 'Pick the word',
			startsWith: (letter: string) => `It starts with ${letter}`,
			/** Said by a screen reader where the sentence has the field. */
			gap: 'gap'
		},
		/** Words heard on the cards (review/sound.ts). */
		sound: {
			label: 'Sound',
			setting: 'Play the words',
			settingNote: 'New words play as they appear, and words you know well are sometimes asked by sound alone.',
			ask: 'Listen. What does it mean?',
			notNow: 'Can’t listen now'
		},
		left: (n: number) => `${n} left`,
		end: 'Stop',
		loading: 'Loading the cards…',
		loadFailed: 'The cards couldn’t be loaded. Check your connection and try again.',
		retry: 'Try again',
		done: 'Done for now',
		/** How a round went, in words; then the ones missed */
		remembered: (n: number, words: number) =>
			words === 1 ? (n ? '1 word remembered' : '0 of 1 word remembered') : `${n} of ${words} words remembered`,
		lookAgain: 'To look at again:',
		another: (n: number) => `Another ${n}`,
		keepGoing: 'Keep going',
		stopHere: 'Stop here',
		next: (when: string) => `The next card is due in ${when}.`,
		/** Over Again and Good: when the card returns. The bare "1 min" read as a time limit */
		backIn: (when: string) => `back in ${when}`,
		/** Under a finished day's last round */
		nextAfterRound: (when: string) => `That’s every card for now. The next one is due in ${when}.`,
		backToDecks: 'Back to the decks',
		/** An extra round of the words forgotten again and again (/review/hard) */
		hard: {
			/** On the flashcards' start screen and at a day's end, before the link */
			offer: (n: number) => `Words you keep forgetting: ${n}`,
			practise: 'Practise them',
			note: 'An extra round: it does not change when these cards come back.',
			got: 'Got it',
			score: (n: number, total: number) =>
				total === 1 ? (n ? 'You recalled the word first time.' : 'You recalled the word in the end.') : `You recalled ${n} of ${total} words first time.`,
			tip: 'If a word will not stick, tie it to something of your own: a picture, a person, or a sentence about your life.',
			later: 'Practising these words again tomorrow helps more than going over them again now.',
			/** Another round, of the words after these */
			more: (n: number) => (n === 1 ? 'Practise 1 more word' : `Practise ${n} more words`),
			none: 'There are no words here at the moment. A word appears once you have forgotten it three times on your flashcards, and leaves when you know it well.'
		},
		span: {
			min: (n: number) => `${n} min`,
			h: (n: number) => `${n} h`,
			d: (n: number) => `${n} d`,
			mo: (n: number) => `${n} mo`,
			y: (n: number) => `${n} y`
		}
	},
	/** The first phrases (/phrases): a list to listen to, then one round of practice. The phrases are in phrases.ts. */
	phrases: {
		/** Over the group's name: "First phrases · 1 of 5" */
		place: (n: number, total: number) => `First phrases · ${n} of ${total}`,
		group: {
			hello: 'Hello and goodbye',
			thanks: 'Thanks and sorry',
			'yes-no': 'Yes, no and how are you',
			meeting: 'Meeting people',
			'out-and-about': 'Out and about, and wishes',
			family: 'Family and loved ones'
		} as Record<GroupId, string>,
		lead: 'Listen to each one, wait a moment, then say it aloud. Practise them when you are ready.',
		playAll: 'Play all',
		stopAll: 'Stop',
		practise: (n: number) => `Practise these ${n}`,
		/** Under the list, when some of the group's phrases are read by a computer voice (spoken.ts). */
		made: 'Phrases without a recording are read by a computer voice.',
		/** The same, when a phrase has no sound file of any kind. */
		voice: 'Phrases without a recording are read by your browser’s Ukrainian voice, if it has one.',
		noVoice: 'Your browser has no Ukrainian voice, so phrases without a recording cannot be played here.',
		groups: 'All the phrases',
		/** Read after a group's name that has been practised, where others see a tick. */
		practised: 'practised',
		/** Under the groups: the way on. */
		onward: 'Ready for more?',
		letters: 'Learn the letters',
		words: 'Learn your first words',
		/** In a round */
		ask: 'What does this mean?',
		/** In a later round, where the phrase is said from memory; the rest of that round's words are the dialogues' */
		show: 'Show the phrase',
		back: 'Back to the list',
		score: (right: number, total: number) => `${right} of ${total} right the first time.`,
		next: (group: string) => `Next: ${group}`,
		/** Coming back to a group on a later day */
		again: 'Time to practise these again. This time, say each one from memory.',
		dueMark: 'practise again',
		returns: (days: number) =>
			`Practise these again ${days === 1 ? 'tomorrow' : `in ${days} days`}. A reminder will be on the Learn and search pages.`,
		finished: 'That was the last repeat. Come back to these whenever you like.',
		remind: 'Practise your first phrases again',
		groupsDue: (n: number) => (n === 1 ? '1 group to practise again' : `${n} groups to practise again`)
	},
	/** The phrases, dialogues, topics, numbers and moving to Ukraine without a connection (/phrases/offline). */
	offlinePhrases: {
		title: 'Pages that work offline',
		works: 'You are offline, but these pages still work.',
		all: 'All pages that work offline',
		open: 'Open this page online',
		/** Under a list whose recordings are not kept */
		voice: 'Recordings need a connection. Offline, your device’s Ukrainian voice reads these instead, if it has one.',
		noVoice: 'Recordings need a connection, and your device has no Ukrainian voice to read these offline.',
		/** Under a dialogue or replies whose lines were not kept, on a device with no voice of its own */
		silent: 'The sound of this page is not kept in this browser.',
		/** On /moving-to-ukraine, once they are kept */
		kept: 'These situations now also open without a connection in this browser, and so do the phrases, dialogues, numbers and words by topic. To hear a conversation or its replies offline, open them once while you are online, or download the sound of them all. If your browser is set to save data, only the download keeps it.',
		/** The button under that, and what it says while it works and after */
		sound: {
			download: (mb: string) => `Download all the sound (${mb} MB)`,
			working: (done: number, total: number) => `Downloading: ${done} of ${total}`,
			done: 'The sound of these conversations and replies is in this browser.',
			failed: 'Not all of the sound could be downloaded. Press again for the rest.'
		}
	},
	/** Everyday dialogues (/dialogues): the list, a dialogue, and the round where the learner says their part. The lines are in dialogues.ts. */
	dialogues: {
		/** After "Everyday dialogues", which is a link: "Everyday dialogues · 1 of 5" */
		place: (n: number, total: number) => `${n} of ${total}`,
		name: {
			cafe: 'At the café',
			shop: 'At the shop',
			directions: 'Asking the way',
			meeting: 'Meeting someone',
			doctor: 'At the doctor’s',
			grandma: 'Calling Grandma',
			taxi: 'In a taxi',
			flat: 'Renting a flat',
			repair: 'No hot water',
			parcel: 'Collecting a parcel',
			office: 'At a public office'
		} as Record<DialogueId, string>,
		scene: {
			cafe: 'You order a coffee and something to go with it.',
			shop: 'You buy apples, bread and milk.',
			directions: 'You ask a passer-by how to get to the station.',
			meeting: 'You get to know Marta, who is about your age.',
			doctor: 'You have a sore throat and see a doctor.',
			grandma: 'You ring your grandmother to ask how she is.',
			taxi: 'You take a taxi to your new address.',
			flat: 'You look at a flat and ask about the rent.',
			repair: 'You ring your landlady because something has broken.',
			parcel: 'You pick up a parcel at the delivery office.',
			office: 'You register your address and are given a form to fill in.'
		} as Record<DialogueId, string>,
		/** One thing worth knowing about the dialogue's Ukrainian, under it. */
		tip: {
			cafe: '«Мені каву» is literally “coffee for me”, an everyday way to order. What you ask for is in the accusative: кава becomes каву.',
			shop: '«Будь ласка» does two jobs here: “please” when you ask for something, and “here you are” when you hand it over.',
			directions: '«Хвилин десять» is “about ten minutes”. With the number first, «десять хвилин», it is simply “ten minutes”.',
			meeting: 'Marta says «ти», as people of the same age often do. To an older person, a stranger or an official, say «ви». Put in your own name and country; after «з» the country is in the genitive: Канада, «з Канади».',
			doctor: '«Перший поверх», the “first floor”, is the one at street level: floors in Ukraine are counted from there.',
			grandma: 'Speaking to someone usually changes the word: бабуся becomes «бабусю!», мама «мамо!» and тато «тату!». Most people say «ти» to their own grandmother, though some families say «ви». With your partner’s grandmother, start with «ви».',
			taxi: '«Під’їзд» is the entrance to a block of flats. A long building has several, each with its number, so drivers and couriers ask which one is yours.',
			flat: '«Комунальні» is short for «комунальні послуги»: heating, water, electricity and so on. Rent is often named without them, so ask what is included.',
			repair: 'After «немає» the thing that is missing is in the genitive: гаряча вода, «немає гарячої води». The same way you can say «немає світла» (the power is out) or «немає газу» (there is no gas).',
			parcel: '«Накладна» is the delivery slip, and its number is your tracking number. Say your own surname in place of «Сміт».',
			office: 'Many papers are handled at a «ЦНАП», short for «Центр надання адміністративних послуг». Which documents you need depends on your case, so ask the office before you go.'
		} as Record<DialogueId, string>,
		/** Who the learner talks with. */
		other: { cafe: 'Barista', shop: 'Shop assistant', directions: 'Passer-by', meeting: 'Marta', doctor: 'Doctor', grandma: 'Grandma', taxi: 'Driver', flat: 'Landlady', repair: 'Landlady', parcel: 'Clerk', office: 'Clerk' } as Record<DialogueId, string>,
		you: 'You',
		lead: 'Listen to a conversation, then say your own part from memory.',
		report: 'Report a problem',
		playAll: 'Play the dialogue',
		stopAll: 'Stop',
		/** A button that stays pressed: every line is then played at a slower pace */
		slower: 'Slower',
		/** A switch: in practice, each line said to the learner plays when it is their turn to answer */
		playCues: 'Play the other person’s lines as you practise',
		voice: 'The lines are read by a computer voice.',
		practise: 'Practise your part',
		practised: 'practised',
		all: 'All the dialogues',
		/** In a round */
		ask: 'What do you say?',
		hint: 'Say it aloud in Ukrainian, then check.',
		show: 'Show the line',
		knew: 'I said it',
		notYet: 'Not yet',
		wording: 'Other words can be right too. Did you get the meaning across?',
		back: 'Back to the dialogue',
		done: 'You said your part',
		score: (right: number, total: number) => `${right} of ${total} lines the first time.`,
		missed: 'Lines to look at again',
		next: (name: string) => `Next: ${name}`,
		again: 'Time to practise this again. See what you remember before you listen.',
		dueMark: 'practise again',
		returns: (days: number) =>
			`Practise this again ${days === 1 ? 'tomorrow' : `in ${days} days`}. A reminder will be on the Learn page.`,
		finished: 'That was the last repeat. Come back to this dialogue whenever you like.',
		remind: 'Practise your dialogues again'
	},
	/** Moving to Ukraine (/moving-to-ukraine): the way through five situations, and a round of understanding the reply for each. The replies are in moving.ts. */
	moving: {
		lead: 'Five situations from your first weeks. In each one, take part in a conversation, then practise understanding what people say back.',
		done: (n: number, total: number) => `${n} of ${total} done`,
		conversation: 'The conversation',
		replies: 'Understand the replies',
		/** The big button, by why it leads there; `what` is a conversation's name or `repliesOf` one. */
		start: (what: string) => `Start: ${what}`,
		next: (what: string) => `Next: ${what}`,
		repeat: (what: string) => `Practise again: ${what}`,
		finished: 'You have done all five. Each part comes back here when it is time to practise it again.',
		repliesOf: (name: string) => `${name}, the replies`,
		useful: 'Also useful',
		phrases: 'First phrases',
		topic: (name: string) => `Words: ${name}`,
		rules: 'This page teaches the language, not the rules. Ask the office itself which documents you need.',
		/** Over a round's title: "Moving to Ukraine · 1 of 5" */
		place: (n: number, total: number) => `Moving to Ukraine · ${n} of ${total}`,
		repliesLead: 'You ask a question and hear one of three replies. Choose what it means.',
		/** Instead of repliesLead, begin and keys where the replies cannot be heard: offline, their sound not kept */
		readLead: 'You ask a question and read one of three replies. Choose what it means.',
		beginReading: 'Start reading',
		keysReading: 'Keys 1 to 3 choose an answer, Enter goes on.',
		willAsk: 'What you will ask',
		begin: 'Start listening',
		readFirst: 'Read the replies first',
		/** In a round */
		youAsk: 'You ask',
		hear: 'Play the reply',
		whatSaid: 'What does the reply mean?',
		inWriting: 'Show it in writing',
		keys: 'Keys 1 to 3 choose an answer, R plays the reply, Enter goes on.',
		back: 'Back to the questions',
		returns: (days: number) =>
			`Practise these again ${days === 1 ? 'tomorrow' : `in ${days} days`}. A reminder will be on the Learn page.`,
		all: 'All five situations'
	},
	/** Words by topic (/topics): the list of topics, and the ten words of one. The words are in word-topics.ts; a round's own words are those of the phrases. */
	topics: {
		name: {
			cafe: 'At the café',
			cooking: 'Cooking dinner',
			market: 'At the market',
			town: 'Around town',
			journey: 'A train journey',
			home: 'At home',
			clothes: 'Clothes',
			family: 'A family celebration',
			work: 'A working day',
			study: 'In class',
			walk: 'Weather and a walk',
			doctor: 'At the doctor’s'
		} as Record<WordTopicId, string>,
		lead: 'Ten useful words for each everyday situation. Start with the one you need.',
		listLead: 'Listen to each word, wait a moment, then say it aloud. Practise them when you are ready.',
		/** After "Words by topic", which is a link: "Words by topic · 1 of 12" */
		place: (n: number, total: number) => `${n} of ${total}`,
		kept: (n: number, total: number) => (n === total ? `All ${total} saved` : `${n} of ${total} saved`),
		practise: (n: number) => `Practise these ${n}`,
		add: (n: number, total: number) => (n === total ? `Add all ${n} to flashcards` : `Add the other ${n} to flashcards`),
		cards: 'Practise as flashcards',
		show: 'Show the word',
		say: 'Say them from memory',
		keep: 'Add these words to your flashcards, and each one will come back shortly before you would forget it.',
		keeping: 'These words are in your flashcards, where each one comes back shortly before you would forget it.',
		voice: 'Words without a recording are read by your browser’s Ukrainian voice, if it has one.',
		noVoice: 'Your browser has no Ukrainian voice, so words without a recording cannot be played here.',
		dialogue: (name: string) => `Dialogue: ${name}`,
		full: 'Your saved words are full. Remove some to make room.'
	},
	/** Numbers, days, months, dates, the time and prices (/numbers): the list of pages, one page, and its round. The words are in numbers/sets.ts; a round's other words are those of the phrases and the alphabet. */
	numbers: {
		name: {
			'to-20': 'Numbers from 0 to 20',
			'to-1000': 'Numbers up to 1,000',
			days: 'Days of the week',
			months: 'Months',
			dates: 'Dates',
			time: 'Telling the time',
			prices: 'Prices'
		} as Record<NumberSetId, string>,
		/** Under the name in the list */
		scene: {
			'to-20': 'один, два, три…',
			'to-1000': 'двадцять, сто, тисяча…',
			days: 'понеділок, вівторок, середа…',
			months: 'січень, лютий, березень…',
			dates: 'п’яте березня, 5 March',
			time: 'пів на восьму, 7:30',
			prices: 'двадцять одна гривня, 21 ₴'
		} as Record<NumberSetId, string>,
		/** The page's title in the browser tab and in search results */
		title: {
			'to-20': 'Ukrainian numbers from 0 to 20',
			'to-1000': 'Ukrainian numbers up to 1,000',
			days: 'Days of the week in Ukrainian',
			months: 'Months in Ukrainian',
			dates: 'How to say dates in Ukrainian',
			time: 'How to tell the time in Ukrainian',
			prices: 'Prices in Ukrainian'
		} as Record<NumberSetId, string>,
		description: {
			'to-20': 'Ukrainian numbers from 0 to 20 with stress marks and Latin spelling. Hear each one, then practise: a number is said and you type it.',
			'to-1000': 'Ukrainian tens and hundreds up to a thousand, and how to put them together. Hear each one, then practise: a number is said and you type it.',
			days: 'The days of the week in Ukrainian with stress marks and Latin spelling, how to say on Monday, and a short practice by ear.',
			months: 'The twelve months in Ukrainian with stress marks and Latin spelling: July is липень (lypen’). How to say in July, and a short practice by ear.',
			dates: 'How to say a date in Ukrainian: 5 March is п’яте березня, and on 5 March is п’ятого березня. With a short practice by ear.',
			time: 'What time is it in Ukrainian: котра година? Full hours, half past, quarter past and quarter to, with a practice where you hear a time and type it.',
			prices: 'Prices in Ukrainian: how much is it, and when to say гривня, гривні or гривень. Hear a price and type it.'
		} as Record<NumberSetId, string>,
		lead: 'Hear them, then practise: a number, a date, a time or a price is said, and you answer.',
		part: {
			numbers: '0 to 20',
			tens: 'Tens',
			hundreds: 'Hundreds',
			week: 'The days',
			'on-day': 'On a day',
			around: 'Asking and answering',
			months: 'The months',
			'in-month': 'In a month',
			ordinals: 'Days of the month',
			dates: 'Whole dates',
			hours: 'The hours',
			clock: 'Asking and telling',
			prices: 'Prices',
			paying: 'Paying'
		} as Record<NumberPart, string>,
		tips: {
			'to-20': [
				'From 11 to 19, a number ends in «-надцять», and the stress is always on its «на»: «п’ять» is 5, «п’ятнадцять» is 15.',
				'1 and 2 change with the gender of what you count: «один стіл», «одна книга», «одне вікно»; «два столи», «дві книги».'
			],
			'to-1000': [
				'Say the hundreds, the tens and the ones in that order, with no word for “and”: 352 is «триста п’ятдесят два».',
				'Two of the tens follow no pattern: 40 is «сорок» and 90 is «дев’яносто».',
				'Some are easy to mix up by ear: «дванадцять» is 12 and «двадцять» is 20; «п’ятнадцять» is 15 and «п’ятдесят» is 50.'
			],
			days: [
				'The week starts on Monday, and the days are written with a small letter.',
				'Three of the names hold a number: «вівторок» is the second day, «четвер» the fourth and «п’ятниця» the fifth. «Середа» is the middle.',
				'For “on” a day, say «у» or «в» before it. Names in «-а» and «-я» change: «середа» becomes «у середу», with the stress on the first syllable; «п’ятниця» becomes «у п’ятницю».'
			],
			months: [
				'The names are Ukrainian words of their own, not like the English ones. «Листопад» is leaf fall, «липень» comes from «липа», the linden tree, and «серпень» from «серп», a sickle.',
				'For “in” a month, say «у» or «в», and the month ends in «-і»: «у січні». «Лютий» is an adjective, so it becomes «у лютому».'
			],
			dates: [
				'The day is “the fifth”, not “five”, and the month means “of March”: «п’яте березня».',
				'For “on” a date there is no extra word. The day ends in «-ого» instead: «п’ятого березня».',
				'In a day of two words only the last one changes: «двадцять четверте», «двадцять четвертого».',
				'In figures the day comes first: 05.03 is 5 March.'
			],
			time: [
				'The hour is “the seventh”, not “seven”: «сьома година». «Година» is often left out: «сьома двадцять» is 7:20.',
				'«Пів на восьму» is 7:30, half of the way to eight, and «чверть на восьму» is 7:15. You may also hear «чверть по сьомій» for 7:15.',
				'For “at”, say «о» («об» before «одинадцятій»), and the hour ends in «-ій»: «о сьомій». With «пів на» only the «о» is added: «о пів на восьму».',
				'Timetables use 24 hours: 18:00 is «вісімнадцята».'
			],
			prices: [
				'The number decides the word: 1 «гривня», 2, 3 and 4 «гривні», 5 and more «гривень».',
				'The last word of the number is what counts: 21 «гривня», 34 «гривні». But 11 to 14 take «гривень».',
				'«Гривня» is feminine, so it is «одна гривня» and «дві гривні». In shops you will see ₴ or «грн».'
			]
		} as Record<NumberSetId, string[]>,
		/** The link from the prices to the grammar lesson on numbers with nouns */
		grammar: 'More on counting things',
		practise: (n: number) => `Practise ${n}`,
		/** The switch beside it. Off, they are read. */
		byEar: 'Ask by ear',
		/** In a round */
		ask: {
			number: 'Which number is it? Type it in figures.',
			time: 'What time is it? Type it, such as 7:30 or 730.',
			price: 'How many hryvnias? Type it in figures.',
			pick: 'What does it mean?'
		},
		show: 'Show it in writing',
		/** What was typed is no number, or no time */
		unread: { number: 'Type the number in figures, such as 25.', time: 'Type the time in figures, such as 7:30.' },
		back: 'Back to the list',
		again: 'Time to practise these again.',
		returns: (days: number) =>
			`Practise these again ${days === 1 ? 'tomorrow' : `in ${days} days`}. A reminder will be on the Learn page.`,
		finished: 'That was the last repeat. Come back to these whenever you like.',
		remind: 'Practise your numbers again',
		made: 'Lines without a recording are read by a computer voice.',
		voice: 'Lines without a recording are read by your browser’s Ukrainian voice, if it has one.',
		noVoice: 'Your browser has no Ukrainian voice, so lines without a recording cannot be played here. In practice they are shown in writing.'
	},
	/** The stress practice (/stress). What it asks is in stress/round.ts and stress/nouns.ts. */
	stress: {
		lead: 'Ukrainian is written without stress marks, and the stress can fall on any syllable. See a word, press the vowel you would stress, and find out if you were right.',
		start: 'Practise ten words',
		sound: 'Play the recording after an answer',
		know: 'Good to know',
		knowMoves: 'In many nouns the stress moves to another syllable in some forms: hand, hands.',
		knowStays: 'In others it stays where it was: car, cars.',
		knowMeaning: 'Now and then it is all that tells two words apart: a castle, a lock.',
		kept: 'New words come from your flashcards first, then from the common ones. What you miss comes back first next time.',
		ask: 'Press the stressed vowel',
		/** The name of a vowel's button, for a screen reader: "у, vowel 1 of 2" */
		vowel: (letter: string, n: number, total: number) => `${letter}, vowel ${n} of ${total}`,
		/** Under the meaning, before the dictionary form: "plural of рука́" */
		formOf: { plural: 'plural of', accusative: 'accusative of' },
		/** After an answer, before "рука́ → ру́ки" */
		moves: 'The stress moves:',
		stays: 'The stress stays:',
		/** After an answer, before the word written both ways */
		both: 'Both are accepted:',
		keys: (vowels: number) => `Keys 1 to ${vowels} choose a vowel; Enter goes on.`,
		/** At the end of a round: to the page's start */
		back: 'Finish'
	},
	/** The look-alikes (/look-alikes, alike/words.ts), and the line about one in a search and on a word's page. */
	alike: {
		lead: 'If you know Russian or Polish, much of Ukrainian is familiar. These words are the ones that mislead: they look like a word you know and mean something else.',
		know: 'I know',
		lang: { ru: 'Russian', pl: 'Polish' },
		all: (n: number) => `All ${n} words`,
		/** The parts of the list (PARTS in alike/words.ts). */
		part: {
			places: 'Time, places and nature', people: 'People and life', home: 'Home and food', doing: 'Verbs',
			describing: 'Adjectives and adverbs', society: 'Ideas, work and society'
		},
		words: (n: number) => (n === 1 ? '1 word' : `${n} words`),
		practisePart: 'Practise these words',
		/** The box that finds a word of the list, with words of the language chosen. */
		find: {
			hint: { ru: 'Find: город, city…', pl: 'Find: sklep, shop…' },
			label: 'Find a look-alike word',
			found: (n: number) => (n === 1 ? '1 word found' : `${n} words found`),
			none: 'Not in this list. Try another word.'
		},
		ask: 'What does the marked word mean?',
		/** "In Russian, город means “city”. In Ukrainian that is мі́сто." */
		inLang: { ru: 'In Russian,', pl: 'In Polish,' },
		/** The English meaning, in the quotes of the text around it */
		quoted: (means: string) => `“${means}”`,
		means: 'means',
		/** Where it has the Ukrainian meaning too: мир is peace and the world */
		alsoMeans: 'also means',
		say: 'In Ukrainian that is',
		more: 'More look-alike words',
		saveHint: 'Save a word with its bookmark, and your flashcards will bring it back.'
	},
	/** The line about a first name in a search (name/note.ts): As a first name, Jesper is Є́спер in Ukrainian. */
	nameNote: { before: 'As a first name,', is: 'is', or: ' or ', after: ' in Ukrainian.', greet: 'How to greet someone by name' },
	/** Words from home (/from-home, home/words.ts), and the line about one in a search and on a word's page. */
	fromHome: {
		lead: 'You grew up hearing Ukrainian, so you know more than you think. What is missing is mostly letters and spelling, not the language.',
		steps: 'Where to begin',
		step: {
			letters: { name: 'Learn the letters', text: 'You know how the words sound, so the 33 letters come quickly.' },
			listen: { name: 'Hear a story, then read it', text: 'Choose “Listen first” on a story: you hear it before you see the words.' },
			family: { name: 'Read what you already say', text: 'A phone call to Grandma, written down line by line.' },
			spelling: { name: 'Hear it, write it', text: 'Hear a word, spell it, and see which letters to watch.' },
			cases: { name: 'See why you say it that way', text: 'You say до ма́ми and not до ма́ма without thinking. The seven cases explain why.' }
		},
		words: 'Words from home',
		wordsLead: 'Families keep the words they brought with them. A regional word is not a mistake. Here is what you may have heard, and what people say across Ukraine.',
		/** Over the two columns, for a screen reader and a wide screen */
		heard: 'At home',
		across: 'Across Ukraine',
		part: {
			family: 'Family and people', food: 'Food and kitchen', house: 'House, clothes and town', everyday: 'Everyday words',
			older: 'Older spellings', russian: 'From Russian', english: 'From English'
		},
		partNote: {
			family: '', food: '', house: '', everyday: '',
			older: 'These follow the spelling rules of 1928. The Soviet authorities changed them in 1933, and many families abroad kept the old ones.',
			russian: 'Mixing Ukrainian and Russian is called surzhyk. Many people speak it, but in writing and formal speech use the Ukrainian word.',
			english: 'Ukrainians in Canada made these from English. People in Ukraine may not understand them.'
		},
		/** After the word and its meaning: "кобіта “woman” is heard mostly in some regions. Across Ukraine: жі́нка." */
		is: {
			region: ' is heard mostly in some regions.', older: ' is an older spelling, still used by some families abroad.',
			russian: ' comes from Russian.', english: ' comes from English.'
		},
		instead: { region: 'Across Ukraine:', older: 'Today:', russian: 'In Ukrainian:', english: 'In Ukraine:' },
		more: 'More words from home',
		families: 'Your family may have used a word differently.'
	},
	/** "Hear it, write it" (/spelling). The words are in spelling/words.ts. */
	spelling: {
		lead: 'Hear a word and write it in Ukrainian. If a letter is wrong, you see which one and why.',
		choose: 'What to practise',
		all: 'A bit of everything',
		group: {
			apostrophe: 'Apostrophe', vowels: 'е or и', soft: 'Soft sign ь', double: 'Double letters',
			changed: 'Consonants that change', breath: 'г, ґ or х', joined: 'щ, дж and дз'
		},
		/** The rule of each group, told after a miss and in the list before a round. */
		rule: {
			apostrophe: 'After б, п, в, м, ф and р, an apostrophe shows that я, ю, є or ї starts with a y sound: п’ять sounds like p-yat. Where you hear no y, there is usually none: свя́то.',
			vowels: 'Without the stress, е and и sound almost the same. Think of a related word where that vowel is stressed.',
			soft: 'The soft sign ь makes the consonant before it soft. You hear it, but it has no sound of its own.',
			double: 'A long consonant is written twice, often before я at the end: життя́, весі́лля.',
			changed: 'In some words a consonant sounds different beside another, or is not said at all, but is still written: in боротьба́ the т sounds like д.',
			breath: 'Г is a soft breath, as in “hello”. Х is rougher, as in Scottish “loch”. Ґ is a hard g and stands in only a few words.',
			joined: 'Щ is one letter for two sounds, sh and ch. Дж and дз are two letters, usually for one sound.'
		},
		verbs: 'One more to know: verbs that end in -ться sound like -цця. You hear сміє́цця and write сміє́ться.',
		rules: 'What to watch for',
		start: 'Hear ten words',
		kept: 'The words you miss come first next time. This browser remembers them.',
		ask: 'Write the word you hear',
		again: 'Play again',
		field: 'The word in Ukrainian',
		check: 'Check',
		giveUp: 'Show me',
		latin: 'Use Ukrainian letters here. The keyboard button opens them.',
		/** No recording, and no voice in the browser to read it */
		noSound: 'This word can’t be played in your browser, so it won’t count.',
		lost: 'This word can’t be played right now. Check your connection.',
		skip: 'Next word',
		you: 'You wrote',
		related: 'Compare:'
	},
	/** "Listen and fill in" (/listening). The sentences are in listen/sentences.ts. */
	listening: {
		lead: 'Hear a whole sentence, then pick the word that is missing from it.',
		level: (n: number) => `Level ${n}`,
		/** How common a level's words are. */
		words: (most: number) => `Words from the ${most.toLocaleString('en')} most common`,
		start: 'Start',
		kept: 'A round is ten sentences. This browser remembers which ones you heard, so others come first next time.',
		voice: 'The voice is a computer’s. The sentences are from Tatoeba.',
		listen: 'Listen first. Then the sentence appears.',
		ask: 'Which word did you hear?',
		play: 'Play the sentence',
		again: 'Play again',
		slower: 'Slower',
		noSound: 'This sentence can’t be played right now. Check your connection.',
		/** When none of the round's others could be played either; at /spelling too, as are the three under it */
		noneSound: 'Nothing that’s left can be played right now. Your round is kept while this page is open, so check your connection and try again.',
		retry: 'Try again',
		/** This one then comes again after the others */
		putOff: 'Leave it for later',
		end: 'End the round',
		keys: 'Keys 1 to 4 choose an answer, R plays the sentence again, Enter goes on.',
		/** At the end of a round: to the page's start */
		back: 'All levels'
	},
	/** "Build a sentence" (/build). The sentences are in build/sentences.ts; its sets are named after the path's stages. */
	build: {
		lead: 'Put whole sentences together in Ukrainian. Begin with the words given, and on a later day type the same sentences yourself.',
		order: 'Ukrainian word order is fairly free, so more than one order can be right. The usual one is shown each time.',
		/** What each set practises. */
		about: {
			'first-words': 'Where things are and where people go',
			everyday: 'What you see, have and lack',
			'getting-around': 'Questions, numbers and travel',
			conversations: 'What people think, want and do for each other',
			reading: 'Longer sentences, as in books and the news'
		} as Record<string, string>,
		withWords: 'Use the words given',
		byTyping: 'Type it all',
		done: (times: number) => (times === 1 ? 'Practised once' : `Practised ${times} times`),
		ask: 'Say this in Ukrainian. You won’t need every word.',
		askTyped: 'Write this in Ukrainian',
		/** After the English, where the Ukrainian verb shows a man and the English does not. */
		man: { by: '(said by a man)', to: '(said to a man)' },
		answer: 'Your sentence',
		words: 'Words to choose from',
		takeBack: 'take back',
		field: 'The sentence in Ukrainian',
		count: (n: number) => `${n} words`,
		check: 'Check',
		giveUp: 'Show me',
		wrongOrder: 'These are the right words, but in this order the sentence sounds odd or means something else. Check too that each preposition stands before its noun.',
		wrongWords: 'Not quite. Look at the endings, and at which words belong. Then try once more.',
		also: 'That order works too. The usual one is:',
		/** Other right words: книга where the sentence has книжка. */
		way: 'That is right too. Here it is said like this:',
		together: 'The words are right, but the order is not.',
		yours: 'You wrote:',
		hear: 'Hear it',
		missed: 'Sentences to look at again',
		back: 'All sets',
		next: (name: string) => `Next: ${name}`
	},
	/** The checks of the path's stages (/check, check/check.ts). The stages' names are in `path.stage`. */
	check: {
		title: (stage: string) => `Check: ${stage}`,
		lead: 'A short mixed check for each stage of your path after the letters: grammar, words, listening, reading and building sentences.',
		free: 'Take a check whenever you like. Nothing is locked, and your best result is kept.',
		about: (n: number) => `${n} questions, about five minutes. You see at once whether each answer is right.`,
		asks: 'What it asks',
		part: { grammar: 'Grammar', words: 'Words', listening: 'Listening', reading: 'Reading', building: 'Building sentences' },
		/** Over each question. */
		ask: {
			grammar: 'Which one fits?', words: 'What does it mean?', listening: 'What do you hear?', reading: 'Read the text and answer',
			building: 'Say this in Ukrainian'
		},
		start: 'Start the check',
		best: (right: number, total: number) => `Your best result so far: ${right} of ${total}.`,
		/** A result, short: beside a stage in the list, and over its parts. */
		score: (right: number, total: number) => `${right} of ${total}`,
		failed: 'The questions couldn’t be loaded. Check your connection and try again.',
		play: 'Play',
		noSound: 'This line can’t be played right now, so it won’t count.',
		skip: 'Next question',
		answerIs: 'The answer is',
		passed: (stage: string) => `Well done! You can do what the stage “${stage}” asks for.`,
		notYet: 'Not quite there yet. Practise what is listed below, and take the check again on another day.',
		canNow: 'What you can do now',
		/** What a learner who passes can do. The first line stands beside the stage in the list. */
		can: {
			'first-words': ['Say where something is and where you are going', 'Introduce yourself and say where you live and work', 'Order a coffee and understand the reply'],
			everyday: ['Say what you see, what you have and what is missing', 'Follow a short conversation in a shop or with family', 'Read a few simple sentences about someone’s day'],
			'getting-around': ['Buy tickets, ask the way and talk about prices', 'Count things with the right ending', 'Read a short text about a trip'],
			conversations: ['Say what you think, want and like, and for whom you do something', 'Understand a conversation with a doctor or a landlord', 'Follow a story with a beginning and an end'],
			reading: ['Follow longer sentences with який, якби and хоча', 'Understand a conversation at an office or with someone who repairs things', 'Read a page of prose and see what is meant between the lines']
		} as Record<string, string[]>,
		repeat: 'Worth another look',
		dialogue: (name: string) => `Dialogue: ${name}`,
		again: 'Take it again',
		next: (stage: string) => `Next check: ${stage}`,
		toLearn: 'Back to Learn',
		/** On the path's card, once a stage is reached and its check not taken. */
		offer: (stage: string) => `Take the check for “${stage}”`,
		/** In the path's list of stages. */
		take: 'Take the check',
		taken: (right: number, total: number) => `Check: ${right} of ${total}`
	},
	/** The alphabet trainer (/alphabet). The letters themselves are in alphabet/letters.ts. */
	alphabet: {
		lead: 'Learn to read the 33 letters, a few at a time. Press a letter to hear its pronunciation, or see them all in cursive.',
		onward: 'Know the letters?',
		onwardGo: 'Go on to the most common words',
		/** Starts a round of the groups chosen. */
		start: (n: number) => (n === 1 ? 'Practise 1 letter' : `Practise ${n} letters`),
		/** Over the six groups, which are chosen among. */
		choose: 'Letters to practise',
		/** Beside `choose`: takes every group, or none once all are taken. */
		selectAll: 'Select all',
		deselectAll: 'Deselect all',
		/** With no group chosen a round cannot start. */
		chooseOne: 'Choose at least one group to practise.',
		/** What a tile's colour and ring mean; a count follows each. */
		legend: { known: 'Known', learning: 'Learning', round: 'In this round' },
		/** The chart and the rounds in printed or in handwritten letters. */
		styleLabel: 'Show the letters',
		style: { print: 'Printed', hand: 'Cursive' },
		/** Over the letters that change, each printed and then handwritten. */
		handNote: 'In notes, cards and signs you will meet cursive, the handwritten letters. These eight change the most:',
		handTip: 'Copy each letter with a pen as you go. In a study, adults who wrote new letters by hand learnt them faster.',
		/** Of a letter that is taken for a Latin one with another sound: В is v, not B. */
		looksLike: (latin: string) => `Looks like the Latin ${latin}`,
		/** Then the speaker's name and the licence, as links, and `commons`. */
		recordings: 'The letters are read by',
		commons: 'on Wikimedia Commons',
		/** The licence asks that changes be said. */
		recordingsCut: 'Each recording has been cut down to the letter and cleaned of noise.',
		/** The site's own decks on AnkiWeb, for someone who practises there: the links stand between `use` and the full stop. */
		anki: { use: 'If you use Anki, we have decks for it too:', letters: 'the alphabet with sound', and: 'and', handwriting: 'handwriting' },
		mute: 'Mute recordings',
		forget: 'Start over',
		forgetConfirm: 'Forget what you have practised? Every letter becomes new again.',
		letters: 'The letters',
		/** The six groups, in the order they are best learnt (GROUP_IDS). */
		group: {
			same: { name: 'Old friends', note: 'They look and sound much as they do in English.' },
			'false-friends': {
				name: 'False friends',
				note: 'They look like Latin letters and sound different.'
			},
			'new-shapes': { name: 'New shapes', note: 'New to the eye, familiar to the ear.' },
			hushing: { name: 'Hushing sounds', note: 'One letter where Latin needs two or more.' },
			iotated: { name: 'Vowels with a y', note: 'A y and a vowel in one letter, and the y by itself.' },
			signs: { name: 'Signs', note: 'No sound of their own: they change how the letters beside them are read.' }
		} as Record<string, { name: string; note: string }>,
		/** Said of a letter's tile, for those who cannot see its mark. */
		state: { new: 'not practised yet', learning: 'learning', known: 'known' },
		/** What the soft sign and the apostrophe are called where another letter has its Latin. */
		sign: { ь: 'soft sign', "'": 'apostrophe' } as Record<string, string>,
		details: {
			latin: 'Latin',
			hand: 'By hand',
			name: 'Name',
			sound: 'Sound',
			example: 'As in',
			words: (letter: string) => `Words beginning with ${letter}`,
			listen: 'Hear the letter',
			close: 'Close'
		},
		/** Opens the choices folded away under Start; `soundIs` ends the line that says how they are set. */
		options: 'Options',
		soundIs: { on: 'with sound', off: 'no sound' },
		answerLabel: 'Answer by',
		answer: { choice: 'Choosing', type: 'Typing' },
		directionLabel: 'You are shown',
		direction: { read: 'Cyrillic', write: 'Latin' },
		contentLabel: 'Practise',
		content: { letters: 'Letters', words: 'Words', both: 'Both' },
		sound: 'Play recording after an answer',
		/** Shown only when words were asked for and too few can be read. */
		wordsTooFew: (n: number) =>
			`${n === 1 ? 'Only 1 common word' : n ? `Only ${n} common words` : 'No common word'} can be read with these letters alone, so letters will be asked. Add a group to practise words.`,
		count: (n: number, total: number) => `${n} of ${total}`,
		/** At the end of a round: words spelt with the letters met so far (alphabet/first-words.ts). */
		canRead: 'You can now read',
		/** Goes on to the next group of letters, named. */
		nextLetters: (group: string) => `Next letters: ${group}`,
		/** Over a letter shown before it is first asked, and the button under it. */
		newLetter: 'New letter',
		gotIt: 'Got it',
		ask: {
			letterChoice: 'How is this letter read?',
			letterType: 'Type it in Latin letters',
			signChoice: 'What is this sign?',
			wordChoice: 'How is this word read?',
			wordType: 'Type the word in Latin letters',
			writeChoice: 'Which letter is it?',
			writeType: 'Type the Ukrainian letter'
		},
		yourAnswer: 'Your answer',
		/** Over the on-screen keyboard when the letter to type is ґ, which has no key of its own */
		holdForG: 'Ґ is on the bottom row of the keyboard below, beside the space bar.',
		check: 'Check',
		next: 'Next',
		correct: 'Right',
		incorrect: 'Not quite',
		answerIs: 'The answer is',
		/** After a wrong answer, beside "Not quite" */
		youChose: (given: string) => `you chose “${given}”`,
		youTyped: (given: string) => `you typed “${given}”`,
		keys: 'Keys 1 to 4 choose an answer; Enter goes on.',
		done: 'Round finished',
		score: (right: number, total: number) => `${right} of ${total} right.`,
		best: (n: number) => `Longest run: ${n} in a row.`,
		missed: 'To look at again',
		allRight: 'Nothing missed.',
		again: 'Another round',
		back: 'Back to the letters'
	},
	/** Grammar practice (/practice). The rules themselves are in practice/points.ts. */
	practice: {
		none: 'There are no sentences to practise with yet.',
		answerLabel: 'Answer by',
		answer: { auto: 'Automatic', choice: 'Choosing', type: 'Typing' },
		/** Under the three, while Automatic is on. */
		autoNote: 'You choose the answer at first, and type it once you have known a rule for a week.',
		/** Over the way to the alphabet, for one who cannot read the letters yet. */
		lettersFirst: 'Grammar is easier once you know the letters',
		/** Homework: a link to the same ten sentences for everyone, and the result a student sends back. */
		homework: {
			make: 'Set as homework',
			title: 'Homework link',
			about: 'Everyone who opens the link gets the same ten sentences. At the end they see all their answers and can send them to you. No account is needed.',
			on: 'About',
			whole: 'The whole lesson',
			link: 'Homework link',
			lasts: 'The sentences can change when the dictionary is updated, so use the link within a few weeks.',
			other: 'Other sentences',
			open: 'Try it yourself',
			/** Above the sentences while it is being done. */
			is: (name: string) => `Homework: ${name}`,
			right: 'Right:',
			wrong: 'Wrong:',
			/** After an answer given once a hint was shown. */
			helped: 'with a hint',
			send: 'Your result is not saved here. Send it to your teacher before you leave this page.',
			copyResult: 'Copy the result',
			sendResult: 'Send the result',
			result: 'Your result',
			copied: 'Result copied',
			notCopied: 'Couldn’t copy the result',
			redo: 'Do it again'
		},
		/** The box over the lessons that finds one by a word: what stands in it, its name, and what it found. */
		find: {
			hint: 'Find: future, without, на…',
			label: 'Find a lesson',
			found: (n: number) => (n === 1 ? '1 lesson found' : `${n} lessons found`),
			none: 'No lesson found. Try another word.'
		},
		/** After the first three lessons of a group: how many more it has, and in its corner how many are known. */
		andMore: (n: number) => `and ${n} more`,
		lessonsKnown: (n: number, total: number) => `${n} of ${total} known`,
		start: 'Start a round',
		met: (n: number, total: number) => `${n} of ${total} rules met`,
		/** Starts a round of the rules held least well, and what such a round is. */
		weak: 'Weak spots',
		weakTitle: 'Practise the rules you find hardest',
		/** Beside a lesson's bar: how many of its rules are known ("1 of 3"). */
		ofTotal: (n: number, total: number) => `${n} of ${total}`,
		/** Names the button that starts a round of one lesson ("Practise Direction"). */
		practiseLesson: (name: string) => `Practise ${name}`,
		/** After the case a number asks for: "nominative plural", називний відмінок множини. */
		ofNumber: { singular: 'singular', plural: 'plural' },
		/** Said of a rule's row, which starts a round of that rule alone. */
		only: 'Practise this rule alone',
		/** What each preposition says with its case, in a few words. */
		meaning: {
			'u-loc': 'in, at: where something is',
			'na-loc': 'on, at: where something is',
			'u-acc': 'into, to: where something goes; on a day',
			'na-acc': 'onto, to: where something goes; for a time or a purpose',
			'z-ins': 'with, together with',
			'do-gen': 'to, up to, until',
			'who-acc': 'who does it is the dictionary form; who it is done to, the accusative',
			'present-aty': 'first set of endings: -ти comes off, the rest stays',
			'present-uvaty': 'first set of endings: -ва- drops out',
			'present-yty': 'second set of endings: all of -ити comes off',
			'past-who': 'past tense: -ти comes off, and the ending goes by who or what it is about',
			'past-self': 'past tense: -в for a man, -ла for a woman, always -ли with ви',
			'past-sia': 'past tense of verbs in -ся: it stays at the end',
			'past-ity': 'past tense of verbs made from йти',
			'future-budu': 'буду: will be, or the future of something going on',
			'future-done': 'future of something you will get done: the present’s endings, first set',
			'future-done-yty': 'future of something you will get done: second set of endings',
			'future-go': 'future of піти, поїхати, знайти, забути and others like them',
			'command-ai': 'commands in -й: -те is added for ви',
			'command-y': 'commands in -и: it becomes -іть for ви',
			'command-soft': 'commands in -ь: -те is added for ви',
			'stem-pysaty': 'the last consonant changes: пиш-, каж-, мож-, хоч-',
			'stem-zhyty': 'a stem to learn with the verb: жив-, йд-, їд-, бер-',
			'gender-who': 'he, she or it: by how the noun ends',
			'gender-this': 'this: by the gender of the noun',
			'gender-hidden': 'nouns whose ending does not show their gender',
			'plural-ending': 'more than one: the ending, by how the noun ends',
			'plural-change': 'more than one: a vowel changes or drops out',
			'plural-own': 'people, children, friends, eyes: learn them whole',
			'object-thing': 'what you eat, read or see (accusative)',
			'object-living': 'whom you see, know or love (accusative)',
			'pronoun-whom': 'me, you, him: after a verb (accusative)',
			'pronoun-to': 'to me, to you, to him (dative)',
			'pronoun-u': 'me, you, him: after у, до, для, без and про',
			'pronoun-with': 'with me, with you, with him (instrumental)',
			'call-a': 'calling someone whose name ends in -а (vocative)',
			'call-ia': 'calling someone whose name ends in -я (vocative)',
			'call-man': 'calling a man, Dad or a son (vocative)',
			'call-title': 'calling someone politely, with пане or пані',
			'poss-my': 'my, your: by the thing owned',
			'poss-our': 'our, your: by the thing owned',
			'poss-his': 'his or her: by the owner, and never changing',
			'poss-their': 'their: by the thing owned',
			'comp-ish': 'newer, warmer: -іш- before the ending',
			'comp-own': 'bigger, better, older: -ш- alone, or a stem of their own',
			'comp-most': 'the biggest, the best: най- in front',
			'adj-hard': 'most adjectives: the ending goes by the noun',
			'adj-soft': 'soft adjectives, such as синій',
			'adj-acc': 'the adjective of what you see, have or read (accusative)',
			'aspect-habit': 'repeated, or once',
			'aspect-process': 'going on, or finished',
			'aspect-future': 'in the future: going on, or done',
			'motion-way': 'on foot or by transport',
			'motion-foot': 'on foot: one trip, or how often',
			'motion-ride': 'by transport: one trip, or how often',
			'motion-four': 'both questions at once',
			'prefix-arrive': 'coming, or leaving',
			'prefix-inside': 'in, or out',
			'prefix-way': 'up to, away from, across, as far as, round',
			'prefix-often': 'one time, or again and again',
			'yakyi-gender': 'who, which: its gender comes from the noun before',
			'yakyi-case': 'who, whom: its case comes from its own part of the sentence',
			'yakyi-prep': 'in which, with whom, about which',
			'if-word': 'if it happens, or if it were so',
			'if-verb': 'will, or would',
			'shchob-word': 'a fact, or a wish',
			'shchob-verb': 'so as to, or so that someone else does',
			'participle-ending': 'written, open, sold: the ending goes by the noun',
			'participle-who': 'written by her, or the woman who wrote it',
			'participle-no': 'has been written, with no subject',
			'adverb-time': 'while doing, or having done',
			'adverb-who': 'the same person in both parts, or not',
			'because-so': 'because, or so',
			'because-although': 'although, or because',
			'own-whose': 'one’s own, or someone else’s',
			'own-subject': 'her son lives here, or she loves her son',
			'own-form': 'the ending of свій',
			'nobody-word': 'nobody, or somebody',
			'nobody-verb': 'nobody knows: не beside the verb',
			'nobody-form': 'nobody in the cases, and ні з ким',
			'number-two': 'of two, to two, with two',
			'number-five': 'of five, with five',
			'number-noun': 'which form the noun takes beside the number',
			'nemaie-gen': 'there is no, I have no',
			'z-gen': 'from, out of, off',
			'dlia-gen': 'for',
			'bez-gen': 'without',
			'pro-acc': 'about',
			'vid-gen': 'from, since, because of',
			'za-acc': 'for, in return for; than',
			'za-ins': 'behind, beyond; to fetch; according to',
			'pislia-gen': 'after',
			'pered-ins': 'in front of, before',
			'bilia-gen': 'near, by',
			'cherez-acc': 'across, through; because of; in an hour',
			'po-loc': 'along, around, about',
			'pid-ins': 'under: where something is',
			'pid-acc': 'under: where something goes; also in під час, during',
			'nad-ins': 'above, over',
			'mizh-ins': 'between, among',
			'proty-gen': 'against',
			'sered-gen': 'among, in the middle of',
			'one-nom': 'one, and numbers that end in one: the noun as the dictionary has it',
			'few-nom': 'two to four, and numbers that end in them: the plural',
			'many-gen': 'five and more, and 11 to 14: the plural in the genitive'
		} as Record<string, string>,
		count: (n: number, total: number) => `${n} of ${total}`,
		/** In place of the count, over the sentences asked for those missed. */
		onceMore: (n: number, total: number) => `Once more: ${n} of ${total}`,
		stop: 'Stop',
		/** Read by a screen reader where the word is left out of the sentence. */
		gap: 'missing word',
		ask: { choice: 'Which form fits the gap?', type: 'Type the word in the form that fits the gap' },
		/** Beside the word to put in, when the gap wants its plural. */
		plural: 'plural',
		/** Choosing among four: shows the rule before choosing. */
		hint: 'Show the case',
		/** The same for a verb, which has endings and no case. */
		hintEndings: 'Show the endings',
		/** After a right word that is not the sentence's own: ліжко, where it has ліжком. */
		rightToo: 'is right too',
		/** Typing: each press shows one more hint, the ending to change and then the rule. */
		hintMore: 'Hint',
		/** In place of "Check", once every hint is shown and nothing is typed. */
		showAnswer: 'Show the answer',
		/** A typed answer that is the right word in another form: the ending to change is shown under it. */
		nudge: 'Right word, wrong ending.',
		/**
		 * A verb typed with an ending its rule does not have (читаиш,
		 * працюваєш), by the rule: no such word exists, so it is no typing slip.
		 */
		mistaken: {
			'present-aty': 'This verb takes the first set of endings: -ю, -єш, -є…',
			'present-uvaty': 'Here -ва- drops out and the first set follows: -ю, -єш, -є…',
			'present-yty': 'This verb takes the second set of endings: -ю, -иш, -ить…',
			'past-who': 'Take off only -ти, then add -в, -ла, -ло or -ли.',
			'past-self': 'Take off only -ти, then add -в, -ла or -ли.',
			'past-sia': 'Take off -тися, then add -вся, -лася, -лося or -лися.',
			'past-ity': 'Verbs made from йти take -шов, -шла, -шло or -шли.',
			'future-budu': 'It is буду, будеш, буде, будемо, будете or будуть.',
			'future-done': 'This verb takes the first set of endings: -ю, -єш, -є…',
			'future-done-yty': 'This verb takes the second set of endings: -ю, -иш, -ить…',
			'future-go': 'This verb takes -ду, -деш, -де, -демо, -дете or -дуть.',
			'command-ai': 'This verb takes -й for ти and -йте for ви.',
			'command-y': 'This verb takes -и for ти and -іть for ви.',
			'command-soft': 'This verb takes -ь for ти and -ьте for ви.',
			'stem-pysaty': 'The last consonant changes here, and then come -у, -еш, -е, -емо, -ете, -уть.',
			'stem-zhyty': 'This verb has a stem of its own. The endings are -у, -еш, -е, -емо, -ете, -уть.',
			'gender-who': 'The words are він, вона, воно and вони.',
			'gender-this': 'It is цей, ця, це or ці, by the noun.',
			'gender-hidden': 'The words are він, вона, воно and вони.',
			'plural-ending': 'The plural of this noun has another ending.',
			'plural-change': 'The vowel changes or drops out, and then comes -и or -і.',
			'plural-own': 'This plural has to be learnt whole: люди, діти, друзі, очі.',
			'object-thing': 'Only feminine -а and -я change, to -у and -ю. Other things stay as they are.',
			'object-living': 'A man or a male animal takes -а or -я; a noun in -а or -я takes -у or -ю.',
			'pronoun-whom': 'The forms are мене, тебе, його, її, нас, вас and їх.',
			'pronoun-to': 'The forms are мені, тобі, йому, їй, нам, вам and їм.',
			'pronoun-u': 'The forms are мене, тебе, нього, неї, нас, вас and них.',
			'pronoun-with': 'The forms are мною, тобою, ним, нею, нами, вами and ними.',
			'call-a': 'Said to the person, it ends in -о. Said about them, it ends in -а.',
			'call-ia': 'In short, fond names it is -ю after a consonant. After a vowel it is -є.',
			'call-man': 'Most take -е, names in -й and -ь take -ю, and those in -ко take -у.',
			'call-title': 'пан becomes пане, and the word after пане or пані changes too.',
			'poss-my': 'It is -ій, -оя, -оє or -ої, by the thing owned.',
			'poss-our': 'It is наш, наша, наше or наші, and ваш the same way.',
			'poss-his': 'His is його, and her is її.',
			'poss-their': 'It is їхній, їхня, їхнє or їхні.',
			'comp-ish': 'Take off -ий, then add -іший, -іша, -іше or -іші.',
			'comp-own': 'This adjective does not take -іш-: learn its form for more whole.',
			'comp-most': 'Put най- before the word for more: кращий, найкращий.',
			'adj-hard': 'This adjective takes -ий, -а, -е or -і.',
			'adj-soft': 'This adjective is soft: -ій, -я, -є or -і.',
			'adj-acc': 'In the accusative it takes -ий, -ого, -у or -е.'
		} as Record<string, string>,
		/** A typed answer that is no form of the noun: "Not a form of цукор." */
		notAForm: 'Not a form of',
		/** What a wrong answer is, after it (practice/given.ts): допомо́гу "is the accusative singular". */
		given: {
			is: (names: string[]) => `is ${names.join(', or ')}`,
			/** With no number, a pronoun's: "the dative form". */
			cases: (cases: string[], number?: 'singular' | 'plural') =>
				`the ${[cases.slice(0, -1).join(', '), cases.at(-1)].filter(Boolean).join(' or ')} ${number ?? 'form'}`,
			/** Before a verb's people: чита́є "goes with" він, вона. */
			goesWith: 'goes with',
			people: (people: string[]) => people.join(', '),
			kinds: {
				masculine: 'the masculine form',
				feminine: 'the feminine form',
				neuter: 'the neuter form',
				plural: 'the plural form',
				'masculine inanimate': 'the masculine form for things',
				'masculine animate': 'the masculine form for people and animals',
				infinitive: 'the infinitive',
				imperative: 'a command',
				past: 'the past tense',
				present: 'the present tense',
				future: 'the future tense'
			} as Record<string, string>
		},
		/** A Latin answer near the word: spelled another way, or not finished. */
		close: 'Almost. Check the spelling and try once more.',
		/**
		 * Said of the answer's ending once it is given, by case, number and
		 * ending (`noteKey` in practice/round.ts). Most endings have none.
		 */
		notes: {
			'genitive:singular:у': 'Many masculine nouns for substances, places and ideas take -у, not -а: цукру, лісу, сміху.',
			'genitive:singular:ю': 'Many masculine nouns for substances, places and ideas take -ю, not -я: чаю, болю.',
			...sameNote('genitive:singular:', ['и', 'і'], '-и after a hard consonant, -і after a soft one or ж, ч, ш: води, землі, їжі.'),
			'genitive:singular:ї': 'After a vowel or an apostrophe, -і is spelled -ї: станції, Італії.',
			'locative:singular:у': 'Masculine and neuter nouns ending in к, г or х often take -у: на даху, у ліжку.',
			...sameNote('locative:singular:', ['ці', 'зі', 'сі'], 'Before -і, к turns to ц, г to з and х to с: у книжці, на дорозі.'),
			'accusative:singular:':
				'The accusative is the dictionary form for masculine and neuter things and for feminine nouns in -ь: на сніг, у місто, про смерть.',
			...sameNote('accusative:singular:', ['а', 'я'], 'Masculine nouns for people and animals take the genitive form: батька, лікаря.'),
			'genitive:plural:': 'Many feminine and neuter nouns have no ending in the genitive plural: змін, слів.'
		} as Record<string, string>,
		/** The button that shows or puts away the on-screen keyboard. */
		keyboard: 'Keyboard',
		/** Between a case's name and its questions: "genitive answers кого? чого?" */
		answers: 'answers',
		yourAnswer: 'Your answer',
		check: 'Check',
		next: 'Next',
		correct: 'Right',
		helped: 'Right, with help',
		incorrect: 'Not quite',
		keys: 'Keys 1 to 4 choose an answer; Enter goes on.',
		loading: 'Finding sentences…',
		failed: 'The sentences couldn’t be loaded.',
		retry: 'Try again',
		done: 'Round finished',
		score: (right: number, total: number) => `${right} of ${total} right.`,
		missed: 'To look at again',
		allRight: 'Nothing missed.',
		again: 'Another round',
		back: 'Back to the rules',
		/** A sentence asked as де? or куди? (PracticeMeaning.svelte): the case of one noun says which. */
		where: {
			ask: 'Where, or where to?',
			/** Under each answer: what де? and куди? ask. */
			gloss: { where: 'where', whereTo: 'where to' },
			/** The verdict names the right answer. */
			told: { where: 'Where', whereTo: 'Where to' },
			keys: 'Keys 1 and 2 choose an answer; Enter goes on.'
		},
		/** A sentence asked as who does what to whom (PracticeMeaning.svelte, practice/roles.ts), by its verb. */
		who: {
			ask: {
				see: 'Who sees whom?',
				hear: 'Who hears whom?',
				call: 'Who is calling whom?',
				look: 'Who is looking for whom?',
				love: 'Who loves whom?',
				feed: 'Who is feeding whom?'
			} as Record<string, string>,
			/** Once answered, under the two nouns and their questions. */
			order: 'The ending decides, not the order of the words.'
		},
		/** A sentence asked as which verb fits (PracticeVerb.svelte, practice/choice.ts). */
		verb: {
			ask: 'Which verb fits?',
			/** Where the choice is not between verbs: який, якби, a participle. */
			askOne: 'Which one fits?',
			/** Read by a screen reader where the verb is left out. */
			gap: 'missing verb',
			gapOne: 'missing words',
			/** Over the words that decide: щодня, нарешті. */
			clues: 'Clue words',
			keys: (n: number) => `Keys 1 ${n > 2 ? 'to' : 'and'} ${n} choose an answer; Enter goes on.`,
			/** Beside the clue words: what they say of the action. */
			when: {
				'aspect-repeated': 'Again and again',
				'aspect-once': 'Once',
				'aspect-lasting': 'Going on',
				'aspect-done': 'Finished',
				'future-lasting': 'Going on, or repeated',
				'future-done': 'Done, once',
				'motion-foot': 'On foot',
				'motion-ride': 'By transport',
				'motion-trip': 'One trip, one way',
				'motion-often': 'How often',
				'motion-general': 'A skill, moving about',
				'motion-foot-trip': 'On foot, one trip',
				'motion-foot-often': 'On foot, how often',
				'motion-ride-trip': 'By transport, one trip',
				'motion-ride-often': 'By transport, how often',
				'prefix-come': 'Coming, arriving',
				'prefix-leave': 'Leaving, setting off',
				'prefix-in': 'In',
				'prefix-out': 'Out',
				'prefix-up-to': 'Up to, closer',
				'prefix-away': 'Away from',
				'prefix-across': 'Across',
				'prefix-as-far-as': 'All the way to',
				'prefix-round': 'Round',
				'prefix-each-time': 'Again and again',
				'prefix-one-time': 'One time',
				'yakyi-masculine': 'After a masculine noun',
				'yakyi-feminine': 'After a feminine noun',
				'yakyi-neuter': 'After a neuter noun',
				'yakyi-plural': 'After a plural',
				'yakyi-subject': 'It does the action',
				'yakyi-object': 'It is seen, met, bought',
				'yakyi-other': 'The verb asks for another case',
				'yakyi-locative': 'Where: locative',
				'yakyi-instrumental': 'With, under, above: instrumental',
				'yakyi-genitive': 'To, from, without: genitive',
				'yakyi-accusative': 'About, for: accusative',
				'if-real': 'It may well happen',
				'if-unreal': 'It is only imagined',
				'would-main': 'What would happen',
				'past-after-yakby': 'Right after якби',
				'will-main': 'What will happen',
				'shcho-fact': 'A fact',
				'shchob-wish': 'A wish or an aim',
				'shchob-same': 'The same person does both',
				'shchob-other': 'Someone else does it',
				'participle-subject': 'What the sentence is about',
				'participle-case': 'After a noun in another case',
				'participle-done-to': 'It was done to it',
				'participle-doer': 'They did it',
				'no-accusative': 'The noun is accusative',
				'no-agree': 'The noun is nominative',
				'adverb-while': 'At the same time',
				'adverb-after': 'First one, then the other',
				'adverb-same': 'The same person in both parts',
				'adverb-other': 'Another subject, or none',
				'because-reason': 'The reason follows',
				'because-result': 'The result follows',
				'although-despite': 'You would not expect it',
				'although-reason': 'It is the reason',
				'own-same': 'It is the subject’s own',
				'own-other': 'It is someone else’s',
				'own-is-subject': 'It is the subject itself',
				'own-not-subject': 'It is not the subject',
				'own-form-verb': 'What the verb asks for',
				'own-form-prep': 'After a preposition',
				'nobody-with-ne': 'Beside не or немає',
				'nobody-without-ne': 'With no не',
				'nobody-needs-ne': 'After ніхто and words like it',
				'somebody-no-ne': 'After хтось and words like it',
				'nobody-case': 'The verb asks for a case',
				'nobody-split': 'With a preposition',
				'number-two-gen': 'Genitive, locative, and people you see',
				'number-two-dat': 'Dative',
				'number-two-ins': 'Instrumental',
				'number-five-y': 'Genitive, dative, locative',
				'number-five-ma': 'Instrumental',
				'number-noun-case': 'The number has changed',
				'number-noun-plain': 'The number has not changed'
			} as Record<string, string>,
			/** Once answered: why the verb fits. */
			why: {
				'aspect-repeated': 'It happened again and again, so the verb is imperfective.',
				'aspect-once': 'It happened once and was done, so the verb is perfective.',
				'aspect-lasting': 'It was going on, and nothing says it was finished, so the verb is imperfective.',
				'aspect-done': 'It was finished, with a result, so the verb is perfective.',
				'future-lasting': 'It will go on or be repeated, so it is буду with the imperfective.',
				'future-done': 'It will be done, with a result, so it is the perfective, without буду.',
				'motion-foot-trip': 'On foot, one trip one way: йти.',
				'motion-ride-trip': 'By transport, one trip one way: їхати.',
				'motion-foot-often': 'On foot, and it says how often: ходити.',
				'motion-ride-often': 'By transport, and it says how often: їздити.',
				'motion-now-yty': 'Under way now, in one direction: йти.',
				'motion-plan-yty': 'Planned for one particular time: йти.',
				'motion-often-khodyty': 'It says how often, not one trip: ходити.',
				'motion-general-khodyty': 'A skill, walking in general or moving about, not one trip: ходити.',
				'motion-now-yikhaty': 'Under way now, in one direction: їхати.',
				'motion-plan-yikhaty': 'Planned for one particular time: їхати.',
				'motion-often-yizdyty': 'It says how often, not one trip: їздити.',
				'motion-general-yizdyty': 'A skill, or riding or driving around, not one trip: їздити.',
				'prefix-come': 'They get to the place: при-.',
				'prefix-leave': 'They set off and are gone: по-, which is пі- in піти.',
				'prefix-in': 'From outside to inside: за-.',
				'prefix-out': 'From inside to outside: ви-.',
				'prefix-up-to': 'Closer to something: під-, with до.',
				'prefix-away': 'Further from something: від-, with від.',
				'prefix-across': 'From one side to the other: пере-.',
				'prefix-as-far-as': 'All the way to the goal: до-, which is ді- in дійти, with до.',
				'prefix-round': 'Round something: об-, which is обі- in обійти.',
				'prefix-each-time': 'It happens again and again, so the verb is imperfective: -ходити, -їжджати.',
				'prefix-one-time': 'It happened once and was done, so the verb is perfective: -йти, -їхати.',
				'yakyi-masculine': 'The noun before is masculine, so it is який.',
				'yakyi-feminine': 'The noun before is feminine, so it is яка.',
				'yakyi-neuter': 'The noun before is neuter, so it is яке.',
				'yakyi-plural': 'The noun before is plural, so it is які.',
				'yakyi-subject': 'It does the action in its own part of the sentence, so it is nominative.',
				'yakyi-object': 'Someone else does the action to it, so it is accusative.',
				'yakyi-other': 'The verb or word in its own part asks for this case: допомагати кому, користуватися чим.',
				'yakyi-locative': 'у, в and на, saying where, ask for the locative.',
				'yakyi-instrumental': 'з (with), під and над, saying where, ask for the instrumental.',
				'yakyi-genitive': 'до, від, без and з (from) ask for the genitive.',
				'yakyi-accusative': 'про, за (paying for), чекати на and запізнитися на ask for the accusative.',
				'if-real': 'It may well happen, and there is no би in the sentence: якщо.',
				'if-unreal': 'It is only imagined, as the past form with би shows: якби.',
				'would-main': 'After якби, the other part says what would happen: the past form with би or б.',
				'past-after-yakby': 'якби already has би in it, so the verb after it is in the past form, whatever the time.',
				'will-main': 'With якщо it may well happen, so the other part is in the future.',
				'shcho-fact': 'It is told as a fact: що.',
				'shchob-wish': 'It is wanted or aimed at, not yet a fact: щоб.',
				'shchob-same': 'The same person does both things, so after щоб comes the form in -ти.',
				'shchob-other': 'Someone else is to do it, so after щоб comes the past form.',
				'participle-subject': 'The participle takes the gender and number of its noun.',
				'participle-case': 'The participle takes the case of its noun too, as an adjective does.',
				'participle-done-to': 'The one who did it is in the instrumental, so this is what it was done to: a participle.',
				'participle-doer': 'This person did it, so it is який and the verb. The participle is only for what something is done to.',
				'no-accusative': 'The noun is accusative, so nothing here is the subject: the form in -но or -то.',
				'no-agree': 'The noun is nominative, so the participle agrees with it.',
				'adverb-while': 'Both go on at the same time: the imperfective, in -чи.',
				'adverb-after': 'One is done before the other: the perfective, in -вши.',
				'adverb-same': 'The verbal adverb names nobody, so the one who does it must be the subject of the main part.',
				'adverb-other': 'The main part has another subject, or none, so a verbal adverb can’t go with it here: say коли.',
				'because-reason': 'What follows is the reason: бо or тому що.',
				'because-result': 'What follows is the result: тому.',
				'although-despite': 'One thing happens in spite of the other: хоча.',
				'although-reason': 'One thing is the reason for the other: бо or тому що.',
				'own-same': 'It belongs to the one who does the action: свій.',
				'own-other': 'It belongs to someone other than the one who does the action: його, її or їхній.',
				'own-is-subject': 'This is the subject of its own part of the sentence, and свій does not go with it here.',
				'own-not-subject': 'It is not the subject, and it belongs to the subject: свій.',
				'own-form-verb': 'The verb asks for the case, and свій takes the gender and number of its noun.',
				'own-form-prep': 'The preposition asks for the case, and свій takes the gender and number of its noun.',
				'nobody-with-ne': 'The verb has не, or it is немає, so the word begins with ні-.',
				'nobody-without-ne': 'There is no не, and it is about somebody or something: the word ends in -сь.',
				'nobody-needs-ne': 'After ніхто, нічого or ніколи the verb still needs не.',
				'somebody-no-ne': 'хтось, щось and колись do not say no, so не is not needed here.',
				'nobody-case': 'ніхто and ніщо take the case the verb asks for, as хто and що do.',
				'nobody-split': 'The preposition goes between ні and the rest: ні з ким, ні про що.',
				'number-two-gen': 'The word before asks for the genitive or the locative, or it is people who are met or seen: -ох.',
				'number-two-dat': 'To whom: the dative, in -ом.',
				'number-two-ins': 'With, between, or what the verb asks for: the instrumental, in -ома, or чотирма.',
				'number-five-y': 'From five to twenty, and in thirty, the genitive, dative and locative are alike: -и.',
				'number-five-ma': 'With, between, in front of, or what the verb asks for: the instrumental, in -ма.',
				'number-noun-case': 'The number has changed for the case, and the noun takes the same case.',
				'number-noun-plain': 'The number is in its dictionary form, so it decides the noun: три яблука, but п’ять книжок.'
			} as Record<string, string>
		},
		/** A rule's card (RuleCard.svelte): it opens over the first sentence of a rule never met, and behind "?" after. */
		rule: {
			/** Above the rule, the first time it is met. */
			new: 'New rule',
			/** Reads the tip's sentence aloud (PracticeTip.svelte). */
			hear: 'Hear the sentence',
			/** The "?" in the corner of a sentence's card. */
			open: 'The rule',
			/** Where an ending would be, for a word that keeps its dictionary form: у місто. */
			same: 'unchanged',
			endings: 'Endings',
			examples: 'In real sentences',
			/** Closes the card the first time, onto the rule's first sentence. */
			tryIt: 'Try it',
			/** Closes it when it was opened from "?". */
			resume: 'Back to the sentence',
			close: 'Close'
		}
	},
	/** /stats: the visit counts, for the site's owner only (src/lib/server/stats.ts). */
	stats: {
		visitors: 'Visitors',
		views: 'Page views',
		searches: 'Searches',
		measure: 'What the chart shows',
		days: (n: number) => `${n} days`,
		chart: (what: string, days: number) => `${what} a day over the last ${days} days`,
		summary: (days: number, views: string, perDay: string, best: string, bestCount: string) =>
			`${days} days: ${views} page views and ${perDay} visitors a day on average; best day ${best} (${bestCount} visitors).`,
		whereGo: 'Where people go',
		sections: { words: 'Words', search: 'Search', learn: 'Learn', saved: 'Saved', other: 'Other' },
		page: 'Page',
		search: 'Search',
		times: 'Times',
		found: 'Found something',
		guessed: 'Guessed',
		nothing: 'Nothing',
		moreRows: (n: number) => `${n} more`,
		comeFrom: 'Where people come from',
		whereAre: 'Where they are',
		site: 'Site',
		country: 'Country',
		direct: 'Direct',
		phone: 'Phone',
		desktop: 'Desktop',
		newAccounts: (weeks: number) => `New accounts a week, ${weeks} weeks`,
		weeks: (n: number) => `${n} weeks`,
		fewer: 'Fewer',
		more: 'More visitors',
		dayVisitors: (day: string, n: string) => `${day}: ${n} visitors`,
		dayShown: (day: string, shown: string, all: string) => `${day}: ${shown}, ${all} counted in all`,
		surgeDay: (day: string, all: string) => `${day}: left out, a bot surge (${all} counted)`,
		surgeCell: (day: string) => `${day}: left out, a bot surge`,
		surgeSpan: (from: string, to: string) => `${from} to ${to}`,
		surgeNote: (spans: string[]) =>
			`Left out of the figures here: ${spans.join('; ')}. Programs posing as visitors swamped the counts.`,
		peopleSince: (day: string) =>
			`From ${day} the chart and the averages count only visits in which someone clicked, typed, scrolled or stayed ten seconds.`,
		accounts: 'Accounts',
		signedIn: 'of visitors are logged in',
		funnel: {
			users: 'Accounts', withSavedWords: 'With saved words', month: 'Active in 30 days',
			week: 'Active in 7 days', day: 'Active in 24 hours'
		},
		notFound: 'Not found',
		notFoundNote: 'Words people looked for that the dictionary lacks.',
		errors: 'Errors in visitors’ browsers',
		errorsNote: 'Faults in the site’s own script: what kind, in which part of the site, and where in the built files.',
		error: 'Error',
		none: 'None yet.',
		off: 'Nothing is counted here: the STATS database is not bound, or STATS_IN_DEV is not set in npm run dev.',
		noAccounts: 'No account database here.'
	},
	/** The Import page (/import): an Anki deck or a word list, read in the browser. */
	import: {
		title: 'Import words',
		intro: 'Bring in an Anki deck with its progress, so your reviews carry on where Anki left off, or a list of words from a text or CSV file.',
		choose: 'Choose a file',
		kinds: 'Anki decks (.apkg, .colpkg), text files (.txt) and spreadsheets (.csv, .tsv).',
		private: 'Pictures and sound stay in Anki. The file is read on this device and not uploaded.',
		reading: 'Reading the file…',
		matching: 'Finding the words in the dictionary…',
		errors: {
			unreadable: 'This file couldn’t be read. Is it an Anki deck or a text file?',
			empty: 'No Ukrainian words were found in this file.',
			network: 'The dictionary couldn’t be reached. Try again in a moment.',
			save: 'The words couldn’t be saved to your account. Try again in a moment.'
		},
		anki: 'Anki deck',
		text: 'Word list',
		cards: (n: number) => `${n.toLocaleString('en')} ${n === 1 ? 'card' : 'cards'}`,
		lines: (n: number) => `${n.toLocaleString('en')} ${n === 1 ? 'line' : 'lines'}`,
		another: 'Choose another file',
		ready: (n: number, progress: boolean) => `${n === 1 ? 'word' : 'words'} ready${progress ? `, with ${n === 1 ? 'its' : 'their'} progress` : ''}.`,
		known: (n: number) => `${n.toLocaleString('en')} known`,
		learning: (n: number) => `${n.toLocaleString('en')} learning`,
		fresh: (n: number) => `${n.toLocaleString('en')} new`,
		field: 'Ukrainian is in the field',
		list: 'Into the list',
		suspended: (n: number) =>
			n === 1
				? 'Also import the 1 card suspended in Anki. It comes back as an ordinary card.'
				: `Also import the ${n.toLocaleString('en')} cards suspended in Anki. They come back as ordinary cards.`,
		go: (n: number) => `Import ${n.toLocaleString('en')} ${n === 1 ? 'word' : 'words'}`,
		going: 'Importing…',
		full: (n: number) => `Saved holds 5,000 words at most: ${n.toLocaleString('en')} of these will not fit.`,
		missing: 'Words the dictionary does not have are sent to us, without your name, so that we can add them.',
		download: (n: number) => `Download the ${n.toLocaleString('en')} not imported as a text file`,
		tabs: { label: 'Show', all: 'All', none: 'No match', several: 'Several', suspended: 'Suspended' },
		columns: { include: 'Import', card: 'Anki card', line: 'In the file', word: 'Word here', progress: 'Progress', next: 'Next review' },
		state: { known: 'known', learning: 'learning', fresh: 'new', none: 'skipped', suspended: 'suspended', out: 'left out' },
		include: (what: string) => `Import ${what}`,
		noMatch: 'no match',
		guess: 'Did you mean',
		find: 'Find it',
		findLabel: (what: string) => `Find the dictionary word for ${what}`,
		findHint: 'Ukrainian or English',
		nothing: 'Nothing found',
		picked: 'chosen by you',
		undo: 'Undo',
		empty: 'No cards here.',
		more: (n: number) => `Show ${n} more`,
		done: {
			title: 'Imported',
			/** Without a list when there are as many as there may be. */
			saved: (n: number, list: string | null) =>
				`${n.toLocaleString('en')} ${n === 1 ? 'word' : 'words'} saved${list === null ? '. There was no room for another list' : `, in the list “${list}”`}.`,
			cards: (n: number) => (n === 1 ? '1 flashcard keeps its progress.' : `${n.toLocaleString('en')} flashcards keep their progress.`),
			/** Words left out because Saved is full; `kept` when some have progress, which waits for them. */
			noRoom: (n: number, kept: boolean) =>
				`${n.toLocaleString('en')} ${n === 1 ? 'word' : 'words'} did not fit, as Saved holds 5,000.${kept ? ' Progress is kept: save one of them later and it carries on from there.' : ''}`,
			review: 'Go to flashcards',
			list: 'Open the list',
			again: 'Import another file'
		}
	},
	/**
	 * The levelled path (src/lib/path.ts): the card at the top of /learn, the
	 * stage list under it, and the labels the placement test leaves on decks
	 * and lessons.
	 */
	/** The grammar-point pages (/grammar/<lesson>, practice/intros.ts) and their index on /grammar. */
	intro: {
		crumb: 'Grammar',
		cases: 'Cases',
		verbs: 'Verbs',
		lesson: (n: number) => `Lesson ${n}`,
		verbLesson: (n: number) => `Verb lesson ${n}`,
		beforeVerbs: 'Before the verb lessons',
		/** Said on a page in the Ukrainian interface: the explanations are not translated. */
		englishOnly: '',
		stem: 'stem',
		ending: 'ending',
		firstSet: '-ати verbs (1st set)',
		secondSet: '-ити verbs (2nd set)',
		/** Over a case's table of endings: "Locative endings". */
		endings: (name: string) => `${name} endings`,
		endingsOf: 'Endings of which case',
		previousIn: (topic: string) => `← Previous in ${topic}`,
		nextIn: (topic: string) => `Next in ${topic} →`,
		examples: 'Examples',
		seeAlso: 'See also',
		/** Before the pages a grammar point cites, at its foot */
		sources: 'Sources:',
		start: 'Start practising',
		next: (name: string) => `Next: ${name}`,
		allForms: (word: string) => `${word}, all forms`,
		glossary: (term: string) => `${term} (glossary)`,
		/** The index on /grammar */
		points: 'Grammar explanations',
		pointsAbout: 'Every grammar lesson explained on a page of its own: the pattern, its endings, examples and common mistakes. Read them in any order.',
		jumpTo: 'Jump to:',
		byWord: 'By word:',
		topics: {
			verbs: 'Verbs',
			'verb-cases': 'Verbs and their cases',
			nouns: 'Nouns and pronouns',
			adjectives: 'Adjectives and possessives',
			prepositions: 'Prepositions',
			sentences: 'Sentences',
			numbers: 'Numbers'
		} as Record<TopicId, string>,
		/** Said under a group's heading, where it needs saying */
		topicAbout: {
			'verb-cases': 'Each verb needs a certain case. Learn the verb together with its question, such as кому? (to whom?).'
		} as Partial<Record<TopicId, string>>,
		point: 'Lesson',
		pattern: 'Pattern',
		example: 'Example',
		/** On a rule's card in a round */
		explain: 'Read the explanation',
		/** At the end of a round, before the pages of the lessons that had a miss */
		readMissed: 'Read about these rules:',
		/** Under a case in the glossary: the grammar points that ask for it */
		usedIn: 'Grammar explanations:',
		/** The CEFR levels, by name, and the side list and index that show them */
		levels: { A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate' } as Record<Level, string>,
		level: 'Level',
		allLevels: 'All',
		showLevel: 'Show the lessons of one level',
		levelFrom: 'Level from the 2024 State Standard',
		levelEstimated: 'Level estimated: the 2024 State Standard does not list it',
		allPoints: 'All grammar explanations',
		/** The pages of the seven cases (practice/cases.ts) */
		sevenCases: 'The seven cases',
		sevenCasesAbout: 'What each case is for, its endings and the words that ask for it.',
		caseTitle: (name: string) => `The ${name.toLowerCase()} case`,
		caseUses: 'When to use it',
		caseWords: 'Words that ask for it',
		caseVerbs: 'Verbs:',
		caseMixUps: 'Easy to mix up',
		/** The link to /grammar/cases, from each case and from the lists of them */
		caseTables: 'All seven cases in tables'
	},
	/** /grammar/cases: all seven in tables. The forms are in practice/case-tables.ts. */
	cases: {
		title: 'The seven cases',
		metaTitle: 'Ukrainian cases chart: all seven with endings',
		description: 'All seven Ukrainian cases in tables: what each is for, and the endings of nouns, adjectives and personal pronouns, with stress marks. To look up or print.',
		lead: 'Ukrainian has seven cases. A noun, an adjective or a pronoun changes its form to show what it does in the sentence. Here are all the forms side by side, to look up or to print.',
		print: 'Print the tables',
		uses: 'What each case is for',
		useAndExample: 'Use and example',
		use: {
			nominative: 'Who or what does something. This is the form in the dictionary.',
			genitive: 'Whose something is, what is missing, how much or how many. It also follows many prepositions.',
			dative: 'The person who gets something, is so many years old, or likes or needs something.',
			accusative: 'What you see, read or buy. After у and на, where you are going.',
			instrumental: 'What you do something with, who you are with, what someone works as.',
			locative: 'Where something is. It always follows a preposition, most often у or на.',
			vocative: 'The person you are speaking to.'
		} as Record<CaseId, string>,
		nouns: 'Nouns',
		adjectives: 'Adjectives',
		pronouns: 'Personal pronouns',
		table: {
			one: 'One: brother, mum, city', many: 'Several: brothers, mums, cities', adjective: 'New',
			speakers: 'I, you, we, you (several people, or politely)', others: 'He, she, it, they'
		},
		nounNotes: [
			'In the accusative it matters whether a masculine word names a person or an animal: бачу брата (I see my brother), but бачу парк (I see a park), as in the nominative. In the plural that goes for every gender: бачу мам, but бачу книги.',
			'These are the commonest endings. Many masculine words have -у in the genitive (парку, цукру), soft words have endings of their own (землею, морем), and a vowel inside a word can change (стіл, стола). The page of each word has its own table.'
		],
		adjectiveNote: 'Where the accusative has two forms, the first goes with things and the second with people and animals: новий телефон, but нового лікаря. Adjectives in -ій, such as синій (blue), have soft endings: синя, синього, синьому.',
		pronounNote: 'After most prepositions він, вона, воно and вони begin with н: у нього, до неї, для них. The stress of мене and тебе moves back: у ме́не, до те́бе. The locative is only used after a preposition: на мені, на ньому.',
		toAdjectives: 'The lesson on adjectives',
		toPronouns: 'The lesson on me, you and him'
	},
	path: {
		title: 'Your path',
		allStages: 'All stages',
		hideStages: 'Hide stages',
		stage: {
			letters: 'Letters',
			'first-words': 'First words',
			everyday: 'Everyday',
			'getting-around': 'Getting around',
			conversations: 'Conversations',
			reading: 'Reading'
		} as Record<string, string>,
		/** Under the stage's name: "Stage 3 of 6 · 2 of 4 steps done". */
		progress: (n: number, of: number, done: number, steps: number) => `Stage ${n} of ${of} · ${done} of ${steps} steps done`,
		/** Under it: the words of the stage's next step, those not yet known counted too. */
		words: (known: number, need: number, learning: number) =>
			`${known} of ${need} words known${learning ? ` · ${learning} being learnt` : ''}`,
		allReached: (of: number) => `All ${of} stages reached`,
		/** Beside a stage's name in the list. */
		done: 'done',
		now: 'now',
		next: 'next',
		/** One thing a stage asks for. `key` is the deck, or the stories' level. The lessons are counted from the first stage on. */
		step: (kind: string, key: string, need: number): string => {
			if (kind === 'letters') return `All ${need} letters`;
			if (kind === 'deck') {
				if (key === 'common-500') return `${need} of the 500 most common words`;
				if (key === 'common-1000') return `${need} of the next 500 words`;
				return `${need.toLocaleString('en')} of the next 1,000 words`;
			}
			if (kind === 'lessons') return `${need} grammar ${need === 1 ? 'lesson' : 'lessons'} in all`;
			if (kind === 'texts') {
				const what = need === 1 ? 'Read one story' : `Read ${need} stories`;
				// From level 1 up is any story at all
				return key === '1' ? what : `${what} at level ${key} or above`;
			}
			return `Your words cover ${need}% of everyday Ukrainian`;
		},
		/** An open lesson step, as a link: "Lesson: For & About". Without a number: each group on /practice counts its own from 1. */
		lesson: (name: string) => `Lesson: ${name}`,
		/** The stage's lessons, under its name. */
		lessonsDone: (done: number, need: number) => `${done} of ${need} grammar ${need === 1 ? 'lesson' : 'lessons'} done`,
		/** An open lesson whose rules held in one round: done after another good one on another day. */
		again: (lesson: string, tomorrow: boolean) => `${lesson} · one more round${tomorrow ? ' tomorrow' : ''}`,
		/** The path card's one button. */
		go: (what: string) => `Next: ${what}`,
		goWhat: (kind: string, key: string): string => {
			if (kind === 'letters') return 'the letters';
			if (kind === 'deck') {
				return key === 'common-500' ? 'the 500 most common words' : key === 'common-1000' ? 'the next 500 words' : 'the next 1,000 words';
			}
			if (kind === 'texts') return key === '1' ? 'read a story' : `read a level ${key} story`;
			return 'review your words';
		},
		/** With the word "lesson": some are called "If" or "Whose". */
		goLesson: (name: string) => `lesson “${name}”`,
		keepGoing: 'Keep reviewing',
		/** At a stage whose words are had, with a lesson as the next step (path.ts grammarHolds). */
		grammarHolds: 'You have the words for this stage. Grammar is the next step.',
		/** For a learner with no placement yet, and one with a result. */
		takeTest: 'Take the placement test',
		retakeTest: 'Take the placement test again',
		/** On a newcomer's three steps. */
		newcomerAsk: 'Already know some Ukrainian?',
		/** On a lesson the placement test placed out. */
		knownFromTest: 'Known from test',
		/** Beside the decks once a placement moved where new words start. */
		startingFrom: (n: string) => `Starting from word ${n}`,
		startingNote: 'New words skip the most common ones, which the placement test says you know. Words you began before stay.'
	},
	/** The placement test (/placement, src/lib/placement.ts). */
	placement: {
		title: 'Find your starting point',
		lead: 'Say whether you know each of 80 words. Some are made up, so answer honestly. Up to 30 grammar questions follow.',
		note: 'Takes 5–7 minutes. The result only decides where your decks and lessons start.',
		start: 'Start',
		notNow: 'Not now',
		loading: 'Getting the test ready…',
		failed: 'The test couldn’t be loaded. Check your connection and try again.',
		unavailable: 'The placement test is not available right now.',
		retry: 'Try again',
		/** Over the words, and over the grammar. */
		wordCount: (n: number, of: number) => `Word ${n} of ${of}`,
		grammarCount: (n: number, of: number) => `Question ${n} of ${of}`,
		grammarLead: 'Now the grammar. Choose the form that fits.',
		know: 'I know it',
		notSure: 'Not sure',
		stop: 'Stop',
		/** A test begun earlier, over the button that goes on with it. */
		leftAtWord: (n: number, of: number) => `You stopped at word ${n} of ${of}. Your answers are still here.`,
		leftAtQuestion: (n: number, of: number) => `You stopped at grammar question ${n} of ${of}. Your answers are still here.`,
		leftAtEnd: 'You have answered everything. Only the result is left to work out.',
		resume: 'Continue',
		startOver: 'Start a new test',
		/** The answers are all in, and the server could not be asked to score them. */
		unscoredTitle: 'Your result isn’t ready yet',
		unscored: 'It couldn’t be worked out. Your answers are kept in this browser: check your connection and try again.',
		/** After fifteen words all answered "Not sure": ends the test, placed at the beginning */
		knowNone: 'I don’t know these words yet: finish here',
		scoring: 'Working out your result…',
		/** The result: the size of the learner's vocabulary, as a range. */
		knowRange: (from: string, to: string) => `You probably know ${from}–${to} words`,
		knowUnder: (to: string) => `You probably know fewer than ${to} words`,
		/** The test reads only the commonest 5,000 words, so no more can be said */
		knowOver: (from: string) => `You probably know more than ${from} words`,
		knowFew: 'You are starting at the beginning',
		/** Where new words in the flashcards begin, `n` being the commonest words skipped */
		startsFrom: (n: string) => `New flashcards skip the ${n} most common words`,
		startsAtFirst: 'New flashcards start with the most common words',
		lessonsKnown: (n: number) => (n === 1 ? '1 lesson marked “Known from test”' : `${n} lessons marked “Known from test”`),
		goLearn: 'Go to Learn',
		undo: 'Undo this result',
		unreliableTitle: 'We couldn’t place you this time',
		unreliableText: 'You said you knew several of the made-up words, so the result wouldn’t be fair to you. Nothing has changed.',
		fromStart: 'Start from the beginning instead'
	},
	/** /in-ukrainian: what an English word is in Ukrainian. The answers themselves are in in-ukrainian/answers.ts. */
	answers: {
		/** “Friend” in Ukrainian */
		title: (term: string) => `“${term[0].toUpperCase()}${term.slice(1)}” in Ukrainian`,
		listTitle: 'Which Ukrainian word to use',
		listMeta: 'How to say it in Ukrainian: which word to use',
		listLead: 'Everyday English words that have more than one answer in Ukrainian, or a catch. Each page says which word to use and when.',
		listDescription: 'How to say hello, friend, love, home and other everyday words in Ukrainian: which word to use when, how it sounds, and a sentence for each.',
		group: { sayings: 'Things to say', people: 'People', things: 'Things', describing: 'Describing words', doing: 'Doing words' },
		notes: 'Good to know',
		motion: 'Verbs of motion',
		all: 'All these words',
		/** Before links to these pages, on a word's own page */
		compare: 'Which word to use:',
		/** Over the results of an English search: Which word for “friend”? */
		which: (term: string) => `Which word for “${term}”, and when?`
	},
	pageTitle: {
		resources: 'Resources', saved: 'Saved words', about: 'About', grammar: 'Grammar terms',
		review: 'Flashcards', alphabet: 'Ukrainian Alphabet', practice: 'Grammar practice', learn: 'Learn Ukrainian', read: 'Stories',
		privacy: 'Privacy', stats: 'Usage', suggestions: 'Suggestions', import: 'Import words', updates: 'Updates',
		sources: 'Sources and licences', teachers: 'For teachers',
		extension: 'Nebokrai in your browser', placement: 'Placement test',
		phrases: 'First phrases', dialogues: 'Everyday dialogues', topics: 'Words by topic', numbers: 'Numbers, dates, time and prices', stress: 'Word stress',
		/** The index of the grammar points: what /updates names a link to it */
		'grammar/points': 'Grammar explanations',
		'review/hard': 'Words you keep forgetting',
		'grammar/cases': 'The seven cases',
		'read/your-text': 'Read your own text',
		poems: 'Poems',
		'modern-texts': 'Modern texts',
		'in-ukrainian': 'Which word to use',
		'look-alikes': 'Look-alike words', 'from-home': 'Ukrainian from home', spelling: 'Hear it, write it', typing: 'Typing in Ukrainian', listening: 'Listen and fill in', build: 'Build a sentence', check: 'Stage checks',
		'moving-to-ukraine': 'Moving to Ukraine',
		'is-ukrainian-hard': 'Is Ukrainian hard to learn?', 'russian-or-ukrainian': 'Should you learn Russian or Ukrainian?',
		list: 'Shared list',
		'your-name': 'Your name in Ukrainian',
		vocabulary: 'Words and numbers', 'sound-and-spelling': 'Sound and spelling', reading: 'Reading in Ukrainian', 'look-up': 'Look it up'
	},
	/**
	 * What search results and link previews show for each page: its title and
	 * a description of about 150 characters (PageMeta.svelte, word-seo.ts). A search
	 * engine finds each language at its own address (address.ts).
	 */
	/** /your-name: a first name in Ukrainian, and the form for calling someone (src/lib/name/). */
	yourName: {
		lead: 'See how your first name is written in Ukrainian, and how a Ukrainian would say hello to you.',
		label: 'Your first name',
		go: 'Show',
		/** Under the field; the privacy page says the same. */
		private: 'Your name stays in this browser. We never receive it.',
		empty: 'Type your first name.',
		/** What a screen reader calls the part with the answer */
		result: 'Your name in Ukrainian',
		hear: (text: string) => `Hear ${text}`,
		greet: 'To greet you, among friends',
		greetOf: { m: 'To greet a man with this name', f: 'To greet a woman with this name' },
		/** Over each, where one spelling is two names: Jean */
		nameOf: { m: 'As a man’s name', f: 'As a woman’s name' },
		same: 'This name keeps its form when someone calls you.',
		bothForms: 'Both forms are right.',
		others: 'Also written',
		othersNote: 'A foreign name can have more than one spelling in Ukrainian. If a visa or another document already has yours in Ukrainian, keep that one.',
		kin: 'Ukrainian name of the same origin',
		kinNote: 'It is a different name, not a translation of yours.',
		byRule: 'This name is not in our list. We kept your spelling and formed the greeting by the usual rules, so check it with someone who speaks Ukrainian.',
		unknown: 'We don’t have this name yet.',
		unknownHelp: 'Ukrainian writes a foreign name by its sound, not letter by letter, so we won’t guess. Try writing it in Ukrainian letters here, and we will show the greeting.',
		alphabet: 'See the letters and their sounds',
		why: 'Many names change their ending when you speak to the person: Оксана, but Привіт, Оксано!',
		vocative: 'More about this form, the vocative',
		practise: 'Practise calling people by name',
		all: (n: number) => `All ${n} names in our list`
	},
	/** /read/your-text: a text the learner pastes (src/lib/own-text.ts). The rest of its words are those of `read`. */
	ownText: {
		title: 'Read your own text',
		lead: 'Paste something in Ukrainian: a news story, a song, a message from a friend. Press a word for its meaning, and save the ones worth learning.',
		/** On the Stories page, beside the link here, whose text is the title. */
		invite: 'Paste any Ukrainian text and press its words.',
		label: 'Your text',
		limit: 'Up to 10,000 characters, about 1,700 words.',
		go: 'Read',
		going: 'Looking up the words…',
		/** Under the button; the privacy page says the same at length. */
		private: 'Your text stays in this browser. To look its words up, the page sends us a list of them in alphabetical order, and a word you press with the ones beside it. We keep neither.',
		privacy: 'More about privacy',
		empty: 'There are no Ukrainian words here. Paste a text written in Cyrillic letters.',
		failed: 'The words couldn’t be looked up. Your text is still here: try again in a minute.',
		cut: 'The text was too long, so this is its beginning, up to 10,000 characters. Paste the rest separately.',
		missing: (n: number) => (n === 1 ? '1 word is not in the dictionary' : `${n} different words are not in the dictionary`),
		/** After the line on the underlines, once the visitor has flashcards. */
		counted: 'What you know is counted from your flashcards, leaving out names.',
		noCards: 'Once you have flashcards, you will also see how much of a text you know.',
		change: 'Change the text',
		another: 'New text',
		learn: 'Words to learn from this text',
		learnNote: 'The words the text uses most come first.',
		save: (n: number) => (n === 1 ? 'Save this word' : `Save these ${n} words`),
		more: 'Show more',
		/** The name of the list the words are saved into. */
		list: 'From my texts',
		allSaved: 'Every word of this text that the dictionary has is saved or in your flashcards.'
	},
	/** /poems, the poems for adults, and /poems/<poem>, one of them (poems.ts, which has the verses and the notes on their words). */
	poems: {
		lead: 'Twelve classic poems for adults, the shortest first. Read them in Ukrainian and press any word. All but one also have an English translation to turn on when you need it.',
		/** On the Stories page, before the link here, whose text is the page's name. */
		invite: 'Twelve classics for adults, with every word explained.',
		lines: (n: number) => (n === 1 ? '1 line' : `${n} lines`),
		/** What a poem is about: on the list, and under its title. */
		about: {
			'day-and-night': 'Four lines on waiting for someone who will speak the truth, written about four months before the poet died.',
			'i-stood-and-listened': 'Spring sings to a young woman about everything she has dreamed of.',
			'at-your-window': 'A man in love tells a woman not to worry about the weeping under her window. From Franko’s book of unhappy love.',
			'joy-and-sorrow': 'Two feelings that hold each other and fight at the same time. It gave its name to the first book Oles published.',
			hope: 'Someone far from Ukraine longs to see it once more. Lesya Ukrainka wrote it as a child, after her aunt was arrested and exiled.',
			cranes: 'Cranes fly south, and in their cry is the fear of dying far from home. Set to music, it became one of the best-known Ukrainian songs of farewell.',
			seamstress: 'A woman sews from morning till night, and a rich family’s spoilt child will throw her work away. From Hrabovskyi’s first book, printed in Lviv while he was in exile in Siberia.',
			'cherry-orchard': 'A warm evening in a village: supper, a nightingale, children asleep. Shevchenko wrote it in a prison cell in St Petersburg.',
			asters: 'Autumn flowers dream of sun and spring. Written in 1905, a year of revolution in the Russian Empire.',
			groves: 'A walk on a bright day, when every sound around becomes music and joy comes for no reason. One of Tychyna’s early poems.',
			testament: 'The poet says where to bury him, and what those who live on must do. Perhaps the best-known poem in Ukrainian.',
			'contra-spem-spero': 'The title is Latin: “Against hope, I hope”. Lesya Ukrainka, seriously ill since childhood, wrote it at nineteen.'
		} as Record<PoemId, string>,
		/** On a poem whose licence allows no translation: on the list, and in place of the English switch. */
		onlyUkrainian: 'in Ukrainian only',
		noEnglish: 'This poem has no English here, because its licence does not allow a translation.',
		notes: 'Words in this poem',
		notesLead: 'Old and poetic words, and short forms that keep the rhythm.',
		/** The button that saves the poem's words, and the line under it. */
		save: (n: number) => (n === 1 ? 'Save the 1 word not in your lists' : `Save the ${n} words not in your lists`),
		saveNote: (title: string) => 
			`New words go to a list called “${title}”. Left out are little words such as і, and a few whose flashcard would show another meaning.`,
		/** In place of the button, when there is nothing left to save. */
		allListed: 'The words of this poem are in your lists.',
		next: 'Next poem:',
		colophon: 'About this text',
		/** Followed by the book, a link to its scan: From «Струни», том 2 (Берлін, 1922), as Ukrainian Wikisource has it. */
		from: 'From',
		fromSite: ', as Ukrainian Wikisource has it.',
		publicDomain: (died: number) => `The author died in ${died}, and the poem is in the public domain.`,
		/** For a poem still in copyright. Followed by the portal, a link, and `portalLicence` with the licence, a link. */
		portal: 'From the literary portal',
		portalLicence: ', under the licence',
		/** After the portal's own words of credit. */
		unchanged: (died: number) =>
			`The author died in ${died}, and the poem is still in copyright. The licence allows it to be shown only as it is, so it has no stress marks and no English. The notes on the words are Nebokrai’s.`,
		museum: 'About the poet: the Pavlo Tychyna museum in Kyiv',
		changes: 'Nebokrai put it into today’s spelling and added the stress marks, the English and the notes. The English follows each line closely and does not rhyme.'
	},
	/** /modern-texts, prose of today for adults, and /modern-texts/<text>, one of them (modern-texts.ts, which has the texts and the notes on their words). */
	modernTexts: {
		lead: 'Eight short texts by Ukrainians of today, written for other adults and not for learners. Read them in Ukrainian or listen, press any word, and turn on the English when you need it.',
		/** On the Stories page, after the link here, whose text is the page's name. */
		invite: 'A letter, essays and a comic diary, for when the stories feel childish.',
		/** What sort of text it is: "Letter · 214 words". */
		kind: { letter: 'Letter', essay: 'Essay', post: 'Blog post', story: 'Humour' } as Record<TextKind, string>,
		/** What a text is about: on the list, and under its title. */
		about: {
			'frozen-thames': 'When the Thames still froze, Londoners held fairs on it. One of them ended badly for a pub.',
			'a-letter-about-chernihiv': 'Hanna tells her sister where to spend a week’s holiday, and what it will cost.',
			'life-in-a-flat': 'The first of two answers to one question: is it better to live in a flat or in a house? Burglars, weeds and crowded buses decide it.',
			'life-in-a-house': 'The second answer, from someone who has never lived in a flat. The roof needs patching, and that is fine.',
			'chinese-style-chicken': 'How a busy person came to love a dish that takes up to two hours.',
			'the-day-i-felt-happy': 'After two months of illness, a woman walks along the shore and notices that nothing hurts.',
			'a-programmers-diary': 'A month at a company with no plan, no specification and one manager after another. Much of it is office and gamers’ slang.',
			'two-summits': 'Friends set out for a mountain in the Carpathians, in the wrong shoes and too late in the morning.'
		} as Record<TextId, string>,
		/** On the player, and the names of the button at each paragraph. */
		paragraphOf: (n: number, total: number) => `Paragraph ${n} of ${total}`,
		playParagraph: (n: number) => `Play paragraph ${n}`,
		stopParagraph: (n: number) => `Stop paragraph ${n}`,
		notes: 'Words in this text',
		notesLead: 'Everyday turns of phrase, slang, names, and words used here in a less common sense.',
		next: 'Next text:',
		colophon: 'About this text',
		/** Around two links: Written by a volunteer for <UA-GEC>, …, and published under <CC BY 4.0>. */
		from: 'Given by a native speaker to',
		fromCorpus: '(text',
		fromEnd: '), a collection of Ukrainian texts corrected by proofreaders. It does not name its authors. Licence:',
		changes: 'Where it was needed, Nebokrai corrected a few more mistakes, shortened the text and gave it a title and paragraphs. It added the stress marks, the English, the notes and the computer voice. What the author says is the author’s own opinion.'
	},
	/** /read, the stories, and /read/<story>, one of them (src/lib/texts.ts). */
	read: {
		title: 'Stories',
		lead: 'Short stories and folk tales, many of them read aloud. Press a word for its meaning.',
		/** The tabs over the list: all stories, or one level. */
		levels: 'Levels',
		all: 'All',
		level: (n: number) => `Level ${n}`,
		/** A tab on a phone, where "Level 2" does not fit: the number alone, after this word for screen readers. */
		levelShort: 'Level',
		/** Under a story on the list, once the visitor has cards: the share of its words they know. */
		known: (percent: number) => `you know ${percent}%`,
		/** After it: the share of the words that have a card and are not known yet. */
		learning: (percent: number) => `learning ${percent}%`,
		words: (n: number) => (n === 1 ? '1 word' : `${n} words`),
		pages: (n: number) => (n === 1 ? '1 page' : `${n} pages`),
		none: 'No stories to read yet.',
		/** Over Nebokrai's own stories (data/neighbours/), after those people wrote. */
		ownTitle: 'Extra practice: Olia and her neighbours',
		ownLead: 'Everyday stories of our own, in the order to read them.',
		back: 'Stories',
		english: 'English',
		/** The player: one button for the whole story, page by page. */
		play: 'Play',
		pause: 'Pause',
		playPage: (n: number) => `Play page ${n}`,
		stopPage: (n: number) => `Stop page ${n}`,
		pageOf: (n: number, total: number) => `Page ${n} of ${total}`,
		readBy: (name: string) => `Read by ${name}`,
		speed: 'Reading speed',
		/** Under the player. The first once the visitor has 20 cards, when the underlines begin. */
		key: 'Underlined words are not in your flashcards yet. Press any word for its meaning.',
		keyNew: 'Press any word for its meaning.',
		/** A switch by the player: the text waits until it has been heard. */
		listenFirst: 'Listen first',
		/** Under the player, in place of the two above, while that is on. */
		keyListen: 'Press Play. The text of each page shows once you have heard it.',
		showText: 'Show the text',
		showPage: (n: number) => `Show the text of page ${n}`,
		addWords: (n: number, title: string) =>
			n === 1 ? `Add the new word to “${title}”` : `Add the ${n} new words to “${title}”`,
		added: (n: number, title: string) =>
			n === 1 ? `1 word saved to the list “${title}”` : `${n} words saved to the list “${title}”`,
		addFailed: 'The words couldn’t be saved. Try again in a moment.',
		/** Under the player of a text no person has recorded, after the line above. */
		voice: 'The voice is a computer’s.',
		noSound: 'The recording couldn’t be played. Try again in a moment.',
		/** In place of the button, when there is nothing new left to save. */
		allSaved: 'Every word of this story is saved or in your flashcards.',
		/** Before the title of the story after this one, in its button */
		next: 'Next story:',
		/** The same button in a series */
		nextInSeries: 'Next in the series:',
		/** Under a story's title: which of a series it is, or that it is none */
		nth: (n: number, total: number) => `Story ${n} of ${total}`,
		alone: 'A story on its own',
		/** Before the series' name, a link, under the title */
		series: 'Series:',
		/** After its name over the list, where the others have only their number of stories */
		seriesOf: (n: number) => `a series of ${n}`,
		/** Under a cover on /reading, where nothing else names the series */
		partOf: (series: string, n: number, total: number) => `${series}, ${n} of ${total}`,
		/** Before the title of the first story, a link, on the later ones */
		first: 'The series begins with',
		/** Before the names below, over the list: each shows the stories from there */
		sources: 'Where they are from:',
		source: {
			storybooks: 'Storybooks Canada', bayu: '«Баю-баю», 1918', franko: 'Ivan Franko', kotsiubynsky: 'Mykhailo Kotsiubynsky',
			wikisource: 'Ukrainian Wikisource', own: 'Olia and her neighbours'
		},
		/** Over the stories of one source. Olia's have ownLead instead. */
		aboutSource: {
			storybooks: 'Children’s stories, first published by African Storybook. Each is a story on its own.',
			bayu: 'Tales from «Баю-баю», a reader for small children printed in Kyiv in 1918. Each is a story on its own.',
			franko: 'Animal tales by Ivan Franko, from his book «Коли ще звірі говорили». Each is a story on its own.',
			kotsiubynsky: 'Very short tales by Mykhailo Kotsiubynsky. Each is a story on its own.',
			wikisource: 'Tales out of copyright. Each is a story on its own.'
		},
		/** The button at a story's end, the same button once pressed, and what stands beside it then. */
		mark: 'Mark as read',
		unmark: 'Mark as not read',
		marked: 'You have read this story. It counts on your path.',
		/** On the list, after a tick. */
		isRead: 'Read',
		/** The credits, as the story's own colophon names each part. */
		role: {
			'Written by': 'written by',
			'Translated by': 'translated by',
			'Read by': 'read by',
			// The tales of data/folk-tales/
			'From the book': 'from the book',
			'First printed by': 'first printed by',
			'Compiled by': 'compiled by',
			'English by': 'English by'
		} as Record<string, string>,
		colophon: 'About this story',
		/** Storybooks Canada, CC BY 3.0 */
		from: 'From',
		/** Followed by the site's name, a link: First published as “A very tall man” by African Storybook. */
		origin: (title: string) => `First published as “${title}” by`,
		changes: 'Nebokrai added the stress marks, split the pages into sentences and corrected a few slips in the Ukrainian and the English.',
		/** The same line for a tale from the 1918 reader. */
		changesTale:
			'Nebokrai put the text into today’s spelling, shortened it in places, and added the stress marks and the English.',
		/** The same line for a tale the computer voice reads. */
		changesSpokenTale:
			'Nebokrai put the text into today’s spelling, shortened it in places, and added the stress marks, the English and the computer voice.',
		/** In place of the source, for the stories of data/neighbours/. Followed by the licence, a link. */
		own: 'One of twenty-two stories about Olia and her neighbours, to be read in order. Licence:',
		/** Who drew the symbol on the cover: "… from Game-icons.net (CC BY 3.0). Nebokrai changed its colours." */
		cover: (maker: string) => `The symbol on the cover is by ${maker}, from`,
		coverChanges: 'Nebokrai changed its colours.',
		publicDomain: 'public domain'
	},
	meta: {
		/** The site's name, after each page's title: "Learn Ukrainian · Nebokrai" */
		site: 'Nebokrai',
		/** Which language these messages are, for text written outside them (lesson titles) */
		lang: 'en' as 'en' | 'uk',
		homeTitle: 'Nebokrai: Ukrainian–English dictionary with stress and declension',
		/**
		 * A page's title in the browser tab and in search results, where its
		 * heading (pageTitle) leaves out what someone would search for: "Stories"
		 * is enough on the site, but says nothing in a list of other sites' pages.
		 */
		title: {
			alphabet: 'Ukrainian alphabet with pronunciation and cursive',
			teachers: 'Ukrainian lessons and homework, for teachers',
			isHard: 'Is Ukrainian hard to learn, and how long does it take?', russianOr: 'Should you learn Russian or Ukrainian?',
			resources: 'Resources for learning Ukrainian', grammar: 'Ukrainian grammar terms explained',
			practice: 'Ukrainian grammar practice', read: 'Stories in Ukrainian for learners, with audio',
			extension: 'Ukrainian dictionary for your browser', placement: 'Ukrainian placement test',
			phrases: 'First Ukrainian phrases', dialogues: 'Everyday Ukrainian dialogues', moving: 'Ukrainian for moving to Ukraine', topics: 'Ukrainian words by topic', numbers: 'Ukrainian numbers, dates, time and prices',
			stress: 'Ukrainian word stress practice', alike: 'Ukrainian false friends for Russian and Polish speakers', fromHome: 'Ukrainian for heritage speakers: words from home', spelling: 'Ukrainian spelling practice by ear', typing: 'How to type in Ukrainian: keyboard for phone and computer', listening: 'Ukrainian listening practice: fill in the missing word', build: 'Build Ukrainian sentences: word order practice', check: 'Ukrainian level checks: test yourself', points: 'Ukrainian grammar explained',
			vocabulary: 'Ukrainian vocabulary practice', sound: 'Ukrainian listening, stress and spelling practice', reading: 'Read in Ukrainian: stories, texts and poems', lookup: 'Ukrainian grammar and words to look up',
			ownText: 'Read your own Ukrainian text', yourName: 'Your name in Ukrainian, and how to say hello to you', poems: 'Ukrainian poems with English translation', modernTexts: 'Modern Ukrainian texts with English translation', words: 'All Ukrainian words by letter'
		},
		/** Ukrainian words beginning with П */
		letterTitle: (letter: string) => `Ukrainian words beginning with ${letter}`,
		/** Анансі і Мудрість (Anansi and Wisdom): story in Ukrainian with audio. Not "Ukrainian story": many are from Africa. */
		storyTitle: (title: string, english: string, aloud: boolean) =>
			`${title} (${english}): story in Ukrainian${aloud ? ' with audio' : ''}`,
		/** A lesson's name for a search engine; its page's heading says what the lesson lets you say. */
		pointTitle: (intro: { titleUk: string; searchTitle: string }) => intro.searchTitle,
		/** A search's own title, so ten searches are ten different lines in the history and among the tabs */
		searchTitle: (query: string) => `${query}: search · Nebokrai`,
		home: 'A free Ukrainian–English dictionary for learners. Search in Ukrainian, Latin letters or English and see the stress, full inflection tables, audio and examples.',
		isHard: 'How long it takes to learn Ukrainian, in hours and beside Spanish, Russian and Japanese; what is easy, what is hard, and where an English speaker can begin.',
		russianOr: 'Why choose Ukrainian: over 300 years of bans, what is happening to the language in the occupied territories now, and how it differs from Russian. With sources.',
		teachers: 'Teach Ukrainian with Nebokrai: grammar by level, stories, homework links with the same sentences for everyone, and pages to print. Free, with no accounts.',
		about: 'What Nebokrai is, what you can do with it, where its words come from and who makes it.',
		read: 'Short Ukrainian stories and folk tales for learners, many of them read aloud, with every word explained in English and the share of words you already know.',
		yourName: 'See how your first name is written in Ukrainian and how a Ukrainian would greet you: John is Джон, and hello is Привіт, Джоне! Your name stays in your browser.',
		ownText: 'Paste any Ukrainian text and read it with a meaning for every word you press, the share of it you already know, and the words worth learning.',
		vocabulary: 'Ukrainian vocabulary for learners: words for everyday situations, numbers, dates, the time and prices, and look-alikes for those who know Russian or Polish.',
		sound: 'Practise the sound of Ukrainian: listen to whole sentences, find the stressed vowel, spell the words you hear, and a page for those who grew up hearing Ukrainian at home.',
		reading: 'Read in Ukrainian with a meaning for every word you press: stories with audio, modern texts for adults, classic poems, or a text you paste.',
		lookup: 'Ukrainian to look up: grammar explained rule by rule, the seven cases, grammar terms, the 1,000 most common words, which word to use, and your name.',
		poems: 'Classic Ukrainian poems for adults, by Shevchenko, Lesya Ukrainka, Franko and others: stress marks and English for nearly all, and a meaning for every word.',
		/** One poem's page: Заповіт, Тарас Шевченко: poem with English translation */
		poemTitle: (title: string, author: string) => `${title}, ${author}: poem with English translation`,
		poem: (title: string, author: string, english: string) =>
			`${title} (${english}) by ${author}: the Ukrainian text with stress marks, an English line for each line, and a meaning for every word.`,
		/** A poem without English: Гаї шумлять..., Павло Тичина */
		poemOnlyTitle: (title: string, author: string) => `${title}, ${author}: poem in Ukrainian`,
		poemOnly: (title: string, author: string) =>
			`${title} by ${author}: the whole poem in Ukrainian, with a meaning for every word you press and notes on the hard ones.`,
		modernTexts: 'Eight short texts by Ukrainians of today, for adults learning the language: a letter, essays and a comic diary, with stress marks, English and the hard words explained.',
		/** One modern text's page: Чому я живу в квартирі (Why I live in a flat): Ukrainian text with English translation */
		modernTextTitle: (title: string, english: string) => `${title} (${english}): Ukrainian text with English translation`,
		modernText: (title: string, english: string, words: number) =>
			`${title} (${english}): ${words} words of everyday modern Ukrainian with stress marks, the English of each paragraph, and a meaning for every word.`,
		/** One story's page: its title, English title and level. */
		readStory: (title: string, english: string, level: number | null, aloud: boolean) =>
			`${title} (${english}): a Ukrainian story for learners${level ? ` at level ${level} of 5` : ''},${aloud ? ' read aloud,' : ''} with every word explained in English.`,
		learn: 'Start learning Ukrainian: the alphabet with a drill on its 33 letters, the 1,000 most common words, grammar terms explained, and grammar practice.',
		placement: 'Already know some Ukrainian? A 5–7 minute test of 80 words and up to 30 grammar questions says where your flashcards and grammar lessons should start.',
		extension: 'A free browser extension for Chrome, Firefox and Edge: double-click a Ukrainian word on any page to see its meaning, stress and form, and save it to your lists.',
		sources: 'Where Nebokrai’s words, frequency ranks, example sentences and recordings come from, and the licence of each source.',
		privacy: 'What Nebokrai keeps and what it does not: no ads and no third-party trackers, cookies only for logging in, settings and telling people from bots, and what an account or a report stores.',
		stats: 'Visits, searches and accounts on Nebokrai, counted without cookies. For the site’s owner only.',
		suggestions: 'Corrections to the dictionary that readers have suggested, for review. For the site’s owner only.',
		grammarPoints: 'Ukrainian grammar explained for learners, a page for each lesson: the pattern, its endings and examples, for verbs, prepositions, cases and numbers.',
		grammarPoint: (title: string) => `${title}${title.endsWith('?') ? ' The' : ': the'} pattern, its endings, examples from real Ukrainian sentences, and what trips learners up. Then practise it.`,
		/** A case's page. The question is Ukrainian; the vocative has none. */
		caseTitle: (name: string) => `Ukrainian ${name.toLowerCase()} case: uses, endings and examples`,
		casePage: (name: string, question?: string) =>
			`The ${name.toLowerCase()} case in Ukrainian${question ? ` (${question})` : ''}: when to use it, its endings, short examples with translations, and what is easy to mix up.`,
		grammar: 'Ukrainian grammar words in plain English: gender, the seven cases and the question each answers, verb aspect, and what they change in a sentence.',
		resources: 'Courses, podcasts, dictionaries and tools for learning Ukrainian, chosen by hand, with the level and the cost of each.',
		support: 'Where to donate to Ukraine: United24 and other funds for defence, medicine, aid, children, education, animals, rebuilding, culture and veterans.',
		commonWords: 'The 1,000 most common Ukrainian words in order of frequency, each with its stress mark, part of speech and meaning in English.',
		words: 'Browse the whole Ukrainian–English dictionary by letter: every word in alphabetical order, each with its stress, forms and meanings.',
		/** A later page of the common words: which places it holds, and the words it begins with */
		commonWordsPage: (range: string, words: string) =>
			`The most common Ukrainian words, numbers ${range}: ${words} and more, each with its stress mark, part of speech and meaning in English.`,
		/** Ukrainian words beginning with П, from па to перев */
		letter: (letter: string, first: string, last: string) =>
			`Ukrainian words beginning with ${letter}, from ${first} to ${last}, each with its meaning in English, stress and forms.`,
		other: 'Dictionary entries that begin with no Ukrainian letter: signs, and words written in other alphabets.',
		saved: 'The words you saved, kept in this browser or in your account.',
		import: 'Import an Anki deck with its progress, or a list of Ukrainian words from a text or CSV file. The file is read in your browser and not uploaded.',
		review: 'Flashcards for your saved words and the most common Ukrainian words, scheduled so that each word comes back shortly before you would forget it.',
		hard: 'An extra round of the flashcard words you keep forgetting. It does not change when the cards come back.',
		alphabet: 'The Ukrainian alphabet: all 33 letters with their pronunciation and Latin spelling, printed and in cursive, and a drill that remembers the ones you miss.',
		topics: 'Ukrainian vocabulary for everyday situations, ten words each: food, shopping, travel, home, family, work, weather and more. Hear, practise and keep them.',
		numbers: 'Ukrainian numbers, days of the week, months, dates, the time and prices, with stress marks and Latin spelling. Hear them, then practise by ear.',
		/** At the café: Ukrainian words */
		sharedList: 'A list of Ukrainian words that someone shared with you: hear them, practise them and save them to your flashcards.',
		topicTitle: (name: string) => `${name}: Ukrainian words`,
		topic: (name: string, words: string) =>
			`${name}: ten Ukrainian words to hear and practise, such as ${words}. Each with its stress, meaning and Latin spelling.`,
		dialogues: 'Eleven short Ukrainian dialogues with English, from the café and the doctor’s to renting a flat and taking a taxi. Listen, read, then say your own part.',
		moving: 'Ukrainian for your first weeks in Ukraine: a taxi, a flat, a repair, a parcel and a public office. Say your part, then practise understanding the replies.',
		phrases: 'First Ukrainian phrases to hear and say: hello, thank you, how are you, my name is. Each with its stress, meaning and Latin spelling, then a short practice.',
		/** A later group of the phrases, with its first few */
		phraseGroup: (phrases: string) =>
			`Ukrainian phrases to hear and say: ${phrases} and more. Each with its stress, meaning and Latin spelling, then a short practice.`,
		alike: 'Ukrainian words that look like Russian or Polish ones but mean something else: неділя is Sunday, not a week. A list and a short practice in sentences.',
		fromHome: 'You grew up hearing Ukrainian but find it hard to read or write? Where to begin, and which words are used across Ukraine for those from home: бараболя, цьоця, ровер, трак.',
		build: 'Put whole Ukrainian sentences together from the words given, or type them. Every natural word order counts as right, and the usual one is shown.',
		check: 'Short mixed Ukrainian tests from first words to reading: grammar, vocabulary, listening, a text and sentences to build. See what you can do and what to repeat.',
		typing: 'How to add a Ukrainian keyboard on iPhone, Android, Windows, Mac and Chromebook, where to find і, ї, є, ґ and the apostrophe, and ten words to try it on.',
		spelling: 'Hear a Ukrainian word and write it: the apostrophe, the soft sign, unstressed е and и, double letters. See which letter was wrong and why.',
		listening: 'Hear a Ukrainian sentence, then pick the missing word from four that sound alike. Three levels by how common the words are, with the stress marks and the English after each answer.',
		stress: 'Practise Ukrainian word stress: see a word without its mark, press the stressed vowel and check. With nouns whose stress moves in the plural.',
		practice: 'Practise Ukrainian grammar in real sentences: fill the gap after a preposition with the right case. Ten sentences a round, and each rule returns before you forget it.',
		report: 'Tell us about a mistake in the dictionary or a problem with the site.',
		updates: 'What is new on Nebokrai: the features added and the things changed, by date, newest first, each with a link to where it can be seen.',
		/** What the site is, on the picture its own link shows */
		kind: 'Ukrainian–English dictionary',
		/** What that picture shows, for those who cannot see it (src/lib/picture/pages.ts). */
		picture: 'Nebokrai, a Ukrainian–English dictionary. The word небокрай, “horizon”, with its stress marked.',
		/** What a word's title promises after its meaning: stress and declension */
		wordTitleShows: (has: WordFacts) => listOf([has.stress && 'stress', has.table], 'and'),
		/** книжечка: declension. A word only VESUM knows, which has no meaning to promise. */
		vesumTitle: (word: string, table: WordFacts['table']) =>
			`${word}: ${table ?? 'Ukrainian word'}`,
		/** книжечка (noun): a Ukrainian word with no meaning in Nebokrai yet. With a full declension table. */
		vesumDescription: (word: string, pos: string, table: WordFacts['table']) =>
			`${word} (${pos}): a Ukrainian word with no meaning in Nebokrai yet.${table ? ` With a full ${table} table.` : ''}`,
		/** The last sentence of a word's description: what its page shows besides the meanings. */
		wordShows: (has: WordFacts) => {
			const shown = listOf([
				has.stress && 'the stress marked', has.audio && 'audio',
				has.table && `a full ${has.table} table`, has.examples && 'example sentences'
			], 'and');
			return shown && `With ${shown}.`;
		}
	},
	/** The Resources page: the list itself is in resources.ts. */
	resources: {
		intro: 'Other good places to learn Ukrainian:',
		priceLabel: 'Price',
		prices: { any: 'Any', free: 'Free', paid: 'Paid' } as Record<Price, string>,
		orderLabel: 'Sort',
		orders: { easiest: 'Easiest first', hardest: 'Hardest first' } as Record<Order, string>,
		/** A group's heading */
		kinds: {
			course: 'Courses', podcast: 'Podcasts', reading: 'Reading', dictionary: 'Dictionaries',
			tool: 'Tools', tutor: 'Tutors', community: 'Community'
		} as Record<Kind, string>,
		/** On a resource's own line */
		kind: {
			course: 'Course', podcast: 'Podcast or video', reading: 'Reading and listening',
			dictionary: 'Dictionary or reference', tool: 'Tool', tutor: 'Tutors', community: 'Community'
		} as Record<Kind, string>,
		cost: { free: 'Free', freemium: 'Free + paid', paid: 'Paid' } as Record<Cost, string>,
		/** The price pill: green 'Free', gold 'Paid', or both halves for free + paid */
		pill: { free: 'Free', paid: 'Paid', plusPaid: '+ paid' },
		ukOnly: 'UK',
		ukOnlyHint: 'In Ukrainian only',
		levels: {
			beginner: 'Beginner',
			intermediate: 'Intermediate',
			advanced: 'Advanced',
			'beginner-intermediate': 'Beginner to intermediate',
			'intermediate-advanced': 'Intermediate and up',
			'beginner-intermediate-advanced': 'Every level'
		} as Record<LevelSpan, string>,
		count: (shown: number, total: number) =>
			shown === total ? `${total} ${total === 1 ? 'resource' : 'resources'}` : `${shown} of ${total}`,
		reviewed: (date: string) => `Last reviewed ${date}`,
		howTitle: 'How we choose',
		how: 'Every link here is one we have opened and looked through ourselves. Each is useful without paying, or is plainly marked as paid. Nothing here is made in Russia, and nobody pays to be listed: there are no adverts and no affiliate links.',
		suggestLead: 'Know a good one we missed?',
		suggest: 'Suggest a resource'
	},
	/** The ten words to type on /typing (TypeRound.svelte); the page's own text is in the page. */
	typing: {
		field: 'Type the word above',
		wrong: 'That is another letter. Delete it and try again.',
		right: 'Correct',
		done: 'You typed all ten'
	},
	keyboard: {
		toggle: 'Ukrainian keyboard',
		label: 'Ukrainian keyboard',
		shift: 'Capital letter',
		backspace: 'Delete',
		space: 'space',
		holdFor: (key: string, alt: string) => `${key} (hold for ${alt})`,
		stress: 'Stress mark: adds or removes it on the vowel before the cursor',
		physical: 'Type Ukrainian on your own keyboard',
		phonetic: 'Phonetic layout: P types п'
	},
	// An address with nothing behind it, or a page that failed (routes/+error.svelte)
	error: {
		missingTitle: 'There is no page here',
		failedTitle: 'Something went wrong',
		description: 'This address has no page on Nebokrai.',
		missing: 'The address may be mistyped, or the page may have moved.',
		noWord: (word: string) => `The dictionary has no page for “${word}”. A search may find it under another spelling.`,
		failed: 'The page couldn’t be shown. Try again in a moment.',
		offlineTitle: 'You are offline',
		/** Before the next line, when they have pressed Try again to no avail */
		stillOffline: 'Still no connection.',
		offline: 'This page needs a connection. It will open by itself when you are back online.',
		retry: 'Try again',
		toFlashcards: 'Practise your flashcards',
		/** On a page kept for use without a connection, once there is one */
		backOnline: 'You are online again.',
		searchFor: (word: string) => `Search for “${word}”`,
		toDictionary: 'To the dictionary',
		toLearn: 'To Learn',
		report: 'If it keeps happening, tell us.'
	},
	report: {
		title: 'Report a problem',
		kindLegend: 'What’s wrong?',
		kinds: {
			meaning: 'Wrong or missing meaning',
			stress: 'Wrong stress',
			forms: 'Wrong word form',
			missing: 'Missing word',
			example: 'Bad example sentence',
			site: 'Something on the site doesn’t work',
			resource: 'Suggest a learning resource',
			other: 'Something else'
		},
		messageLabel: 'What should it be?',
		/** For what is no word's mistake: the site, a resource, something else */
		messageLabelOther: 'Tell us more',
		placeholders: {
			meaning: 'The meaning that’s wrong or missing, and what it should be',
			stress: 'The correct stress, for example кни́га',
			forms: 'Which form is wrong, and what it should be',
			missing: 'The word, and what it means if you know',
			example: 'Which sentence, and what’s wrong with it',
			site: 'What you did, what you expected, and what happened instead',
			resource: 'The link, and who it’s good for',
			other: 'Your message'
		},
		emailLabel: 'Email (optional)',
		emailHint: 'Only if you’d like a reply. We delete it once the report is closed.',
		contextLabel: 'We’ll include:',
		contextEntry: (word: string, pos: string) => `${word} (${pos})`,
		contextQuery: (q: string) => `your search “${q}”`,
		contextPage: 'the page you came from',
		send: 'Send report',
		required: 'Describe the problem.',
		noKind: 'Choose what’s wrong.',
		badEmail: 'That email address doesn’t look right. Correct it, or leave it empty.',
		sending: 'Sending…',
		failed: 'Your report couldn’t be sent. Try again, or email contact@nebokrai.app.',
		tooMany: 'You’ve sent several reports in a short time. Wait a few minutes and try again.',
		/** The bot check (Turnstile.svelte) gave no token, or the server refused it. */
		check: 'The check that you’re not a bot hasn’t finished. Wait for the box above to show a tick, or tick it, and send again.',
		checkNote: 'Cloudflare Turnstile checks that a person, not a bot, is sending this.',
		thanks: 'Thank you!',
		thanksBody: 'We read every report.',
		fixUpstream: 'You can also fix it at the source, so everyone gets the fix:',
		onWiktionary: (word: string) => `“${word}” on Wiktionary`,
		addToWiktionary: (word: string) => `Add “${word}” to Wiktionary`,
		preview: 'What was sent',
		another: 'Report something else',
		toWord: 'Back to the word'
	},
	/** Suggesting a correction to one part of a word's page (SuggestEdit.svelte). */
	suggest: {
		toggle: 'Suggest an edit',
		how: 'Press the part you want to correct: the word, a meaning, an example or a form.',
		part: {
			headword: 'The word',
			meaning: (n: number) => `Meaning ${n}`,
			quote: 'Quotation',
			example: 'Example sentence',
			form: (tags: string) => (tags ? `Form: ${tags}` : 'Form'),
			newWord: 'New word'
		},
		open: (part: string) => `Suggest an edit: ${part}`,
		now: 'Now',
		proposed: 'Your suggestion',
		ukrainian: 'Ukrainian',
		english: 'English',
		note: 'Why (optional)',
		notePlaceholder: 'A source, or how you would say it',
		native: 'I am a native speaker',
		name: 'Name for the credit (optional)',
		licence: 'By sending, you agree your suggestion may be published under CC BY-SA 4.0.',
		cancel: 'Cancel',
		send: 'Send',
		sending: 'Sending…',
		gone: 'This part of the page has changed. Reload the page and try again.',
		tooLong: 'The text is too long. Shorten it and send again.',
		failed: 'Your suggestion couldn’t be sent. Try again.',
		tooMany: 'You’ve sent many suggestions in a short time. Wait a few minutes and try again.',
		thanks: 'Thank you! Your suggestion was sent.'
	},
	/** The comments at the foot of a grammar point's page (GrammarComments.svelte) */
	comments: {
		title: 'Comments',
		none: 'No comments yet. Ask a question or share a tip.',
		label: 'Your comment',
		placeholder: 'Ask a question or share a tip…',
		name: 'Name (optional)',
		anonymous: 'Anonymous',
		note: (max: string) => `Shown at once to everyone. Up to ${max} characters.`,
		/** Shown above the button; must name what is not allowed (Google Play asks for it of an app with comments) */
		rules: 'Be kind and stay on Ukrainian and its grammar. No insults, hate, threats, sexual or violent content, spam, or other people’s private details. We hide comments that break these rules.',
		agree: 'I agree to these rules',
		mustAgree: 'Tick the box to agree to the rules first.',
		post: 'Post comment',
		posting: 'Posting…',
		posted: 'Your comment is posted.',
		report: 'Report',
		reportLabel: (who: string) => `Report the comment by ${who}`,
		reported: 'Reported',
		reportThanks: 'Thank you. The comment was reported.',
		hiddenForYou: 'You reported this comment, so it is hidden for you.',
		showReported: 'Show',
		hide: 'Hide',
		unhide: 'Show again',
		hidden: 'Hidden',
		reports: (n: number) => (n === 1 ? '1 report' : `${n} reports`),
		empty: 'Write something first.',
		tooLong: 'The comment or the name is too long. Shorten it and post again.',
		tooMany: 'You’ve posted several comments in a short time. Wait a few minutes and try again.',
		failed: 'Your comment couldn’t be posted. Try again.',
		actionFailed: 'That didn’t work. Try again.'
	},
	/** The form for a word the dictionary does not have (AddWord.svelte) */
	addWord: {
		/** Under "No matches", and after the guesses of a search */
		add: (word: string) => `Add “${word}”`,
		notMeant: 'Not what you meant?',
		/** On the card of a word only VESUM knows */
		addMeaning: 'Add a meaning',
		stressHint: 'Press a vowel to mark the stress.',
		stressOn: (letter: string, n: number) => `Stress on ${letter}, letter ${n}`,
		meaning: 'What it means in English',
		meaningPlaceholder: 'In a few words',
		posLegend: 'Part of speech',
		pos: {
			noun: 'noun',
			verb: 'verb',
			adjective: 'adjective',
			adverb: 'adverb',
			other: 'other',
			unknown: 'not sure'
		},
		more: '+ An example, or your name for the credit',
		note: 'An example, or where you saw it (optional)',
		exists: 'This word is in the dictionary now. Reload the page to see it.',
		/** After an English search (dog): the reader gives the Ukrainian word */
		addEnglish: (english: string) => `Add a Ukrainian word for “${english}”`,
		ukrainian: 'The word in Ukrainian',
		ukrainianPlaceholder: 'For example: ґудзик',
		known: (word: string) => `“${word}” is already in the dictionary.`,
		open: 'Open its page',
		thanks: (others: number) =>
			others
				? `Thank you! You’re not the first: ${others === 1 ? 'one reader' : `${others} readers`} asked for this word before you.`
				: 'Thank you! We’ll check the word before it goes in.'
	},
	/** /suggestions: readers' suggested corrections, for the site's owner only. */
	suggestReview: {
		tabs: { new: 'New', accepted: 'Accepted', rejected: 'Rejected', applied: 'Applied' },
		none: 'Nothing here.',
		now: 'Now',
		suggested: 'Suggested',
		why: 'Why',
		native: 'native speaker',
		signedIn: 'logged in',
		anonymous: 'not logged in',
		accept: 'Accept',
		reject: 'Reject',
		reopen: 'Reopen',
		markApplied: 'Mark as applied',
		failed: 'That didn’t work. Try again.',
		/** A new word: what stands under "Now", and the label of its note */
		noEntry: 'No entry yet.',
		seen: 'Example or where seen',
		/** How many readers in this list asked for the same new word */
		asks: (n: number) => (n === 1 ? 'asked once' : `asked ${n} times`),
		/** The button on /stats that opens the list. */
		link: (n: number) => (n ? `Suggestions to review (${n})` : 'Suggestions')
	}
};

export type Messages = typeof en;

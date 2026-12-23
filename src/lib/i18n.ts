// Interface text in English and Ukrainian. The meanings stay in English: they
// come from English Wiktionary. Its grammar tags ("feminine", "genitive") are
// named and explained here in both languages (`grammar`); a tag with no name
// here is shown as it is stored.
import { termOf, type Group, type HeadFormKey, type OtherFormKey, type TermId } from './grammar.ts';
import type { GroupId } from './phrases.ts';
import type { DialogueId } from './dialogues.ts';
import type { TextId, TextKind } from './modern-texts.ts';
import type { PoemId } from './poems.ts';
import type { WordTopicId } from './word-topics.ts';
import type { NumberPart, NumberSetId } from './numbers/sets.ts';
import type { Cost, Kind, LevelSpan, Order, Price } from './resources.ts';
import type { Level, TopicId } from './practice/intros.ts';
import type { Lang } from './settings.ts';

/** What a word's page has to show, for its title and description (see seo.ts). */
export interface WordFacts {
	/** The headword carries a stress mark */
	stress: boolean;
	/** A recording, not the browser's synthetic voice */
	audio: boolean;
	table: 'declension' | 'conjugation' | null;
	examples: boolean;
}

/** "a, b and c" from the items that are there. */
function listOf(items: (string | false | null)[], and: string): string {
	const have = items.filter((item): item is string => Boolean(item));
	return have.length > 1 ? `${have.slice(0, -1).join(', ')} ${and} ${have.at(-1)}` : (have[0] ?? '');
}

/**
 * A counted Ukrainian noun: 1 ресурс, 2 ресурси, 5 ресурсів. The first form
 * is for a number ending in 1 but not 11, the second for one ending in 2 to 4
 * but not 12 to 14, the third for the rest.
 */
function counted(n: number, one: string, few: string, many: string): string {
	const tens = n % 100;
	const units = n % 10;
	if (units === 1 && tens !== 11) return `${n} ${one}`;
	if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return `${n} ${few}`;
	return `${n} ${many}`;
}

/** One note under several keys: the endings it is said of, `genitive:singular:` and then each ending. */
function sameNote(prefix: string, endings: string[], note: string): Record<string, string> {
	return Object.fromEntries(endings.map((ending) => [prefix + ending, note]));
}

const en = {
	nav: {
		label: 'Main',
		/** Over the list of a text page's sections, beside it on a wide screen */
		onThisPage: 'On this page',
		dictionary: 'Dictionary',
		learn: 'Learn',
		resources: 'Resources',
		saved: 'Saved',
		skip: 'Skip to content'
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
		transfer: 'Export or import'
	},
	/** Downloading the saved words as a file (the Saved page). */
	export: {
		button: 'Export',
		working: 'Exporting…',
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
				body: 'Safari, and every browser on an iPhone or iPad, keeps websites from talking to Anki. Choose “Anki (text file)” instead, or use Chrome or Firefox on a computer.'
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
		delete: 'Delete account',
		deleteConfirm: 'Delete your account, with its saved words, lists and progress? This cannot be undone.',
		deleteFailed: 'Your account couldn’t be deleted. Try again.'
	},
	footer: {
		label: 'Footer',
		teachers: 'For teachers',
		/** The site's name, set as a dictionary entry of its own. */
		nameGloss: 'horizon, literally “the sky’s edge”',
		report: 'Report a problem',
		data: 'Dictionary data from Wiktionary and Tatoeba',
		about: 'About',
		/** Short in the footer, so that its links stay on one row beside the name */
		sources: 'Sources',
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
		/** Each lesson in a word or two, in the list beside the open one. */
		rulesKnown: (n: number, total: number) => `${n} of ${total} rules known`,
		practise: 'Practise',
		/** The columns of the open lesson's table. */
		column: { after: 'After', verb: 'Verb', word: 'Word', takes: 'The noun takes', means: 'Means', example: 'Example', state: 'State' },
		state: { new: 'Not started', weak: 'Needs practice', learning: 'Learning', known: 'Known' },
		/** Every page for learners, in one list (learn/features.ts): the rows, the pages in them, and what is said after a page's name. */
		features: {
			title: 'Ways to practise',
			group: { words: 'Words', speaking: 'Speaking', letters: 'Letters and sound', grammar: 'Grammar', reading: 'Reading' },
			name: {
				cards: 'Flashcards', common: 'Common words', topics: 'Words by topic', numbers: 'Numbers, dates and time', which: 'Which word to use', alike: 'Look-alike words', home: 'Words from home', phrases: 'First phrases', dialogues: 'Dialogues', moving: 'Moving to Ukraine', name: 'Your name',
				alphabet: 'Alphabet', stress: 'Word stress', spelling: 'Hear it, write it', practice: 'Practice', explained: 'Explanations', terms: 'Terms', stories: 'Stories', modern: 'Modern texts', poems: 'Poems', own: 'Your own text'
			},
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
			heard: { name: 'I grew up hearing it', text: 'You understand Ukrainian, but reading or writing it is hard.' }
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
		/** The switch above the tables: the table as it is, or covered to test oneself */
		mode: 'Show the forms or test yourself',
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
		silent: 'The sound couldn’t be played. Try again.'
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
			'adverbial-participle': { name: 'Adverbial participle', text: 'A form of a verb for a second action by the same person: “while doing” (present) or “having done” (past). It never changes its form.' },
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
			infinitive: 'infinitive', presentAdverbial: 'present adverbial participle',
			pastAdverbial: 'past adverbial participle', impersonalPast: 'impersonal past',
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
		imports: { deck: 'Import a deck', list: 'Import into a list' },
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
		nothingToday: 'Nothing left to review today.',
		/** New words kept back while a long pile of cards is due (NEW_HOLD in review/cards.ts) */
		held: (n: number, limit: number) =>
			`${n === 1 ? '1 new word waits' : `${n} new words wait`} until ${limit} cards or fewer are due.`,
		learnNow: 'Learn new words now',
		noWords: 'Save some words, or tick a deck of common words, to begin.',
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
			learned: 'Days learned',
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
	/** The phrases, dialogues and topics without a connection (/phrases/offline). */
	offlinePhrases: {
		title: 'Phrases, dialogues and topics',
		works: 'You are offline, but these pages still work.',
		all: 'All phrases, dialogues and topics',
		open: 'Open this page online',
		/** Under a list whose recordings are not kept */
		voice: 'Recordings need a connection. Offline, your device’s Ukrainian voice reads these instead, if it has one.',
		noVoice: 'Recordings need a connection, and your device has no Ukrainian voice to read these offline.',
		/** Under a dialogue whose lines were not kept, on a device with no voice of its own */
		silent: 'The sound of this dialogue is not kept in this browser.'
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
		/** Who has checked the Ukrainian: to stay true, changed only when a person has read it. */
		unchecked: 'Written and checked by AI, not yet by a native speaker.',
		report: 'Report a problem',
		playAll: 'Play the dialogue',
		stopAll: 'Stop',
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
			`Practise these again ${days === 1 ? 'tomorrow' : `in ${days} days`}. They will be marked on the Moving to Ukraine page.`,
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
		full: 'Your saved words are full. Remove some to add these.'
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
			months: 'The twelve months in Ukrainian with stress marks and Latin spelling, how to say in January, and a short practice by ear.',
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
		noVoice: 'Your browser has no Ukrainian voice, so lines without a recording cannot be played here. In practice they are shown in writing.',
		unchecked: 'Written and checked by AI, not yet by a native speaker.'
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
		ask: 'What does the marked word mean?',
		/** "In Russian, город means “city”. In Ukrainian that is мі́сто." */
		inLang: { ru: 'In Russian,', pl: 'In Polish,' },
		means: 'means',
		/** Where it has the Ukrainian meaning too: мир is peace and the world */
		alsoMeans: 'also means',
		say: 'In Ukrainian that is',
		more: 'More look-alike words',
		saveHint: 'Save a word with its bookmark, and your flashcards will bring it back.',
		unchecked: 'The meanings were checked in Wiktionary. The sentences were written and checked by AI, not yet by a native speaker.'
	},
	/** Words from home (/from-home, home/words.ts), and the line about one in a search and on a word's page. */
	fromHome: {
		lead: 'You grew up hearing Ukrainian, so you know more than you think. What is missing is mostly letters and spelling, not the language.',
		steps: 'Where to begin',
		step: {
			letters: { name: 'Learn the letters', text: 'You know how the words sound, so the 33 letters come quickly.' },
			listen: { name: 'Hear a story, then read it', text: 'Choose “Listen first” on a story: you hear it before you see the words.' },
			family: { name: 'Read what you already say', text: 'A visit to Grandma, written down line by line.' },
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
		unchecked: 'The list was written and checked by AI, not yet by a native speaker. Your family may have used a word differently.'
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
		noSound: 'This word can’t be played right now.',
		skip: 'Next word',
		you: 'You wrote',
		related: 'Compare:',
		unchecked: 'The rules were written and checked by AI, not yet by a native speaker.'
	},
	/** The alphabet trainer (/alphabet). The letters themselves are in alphabet/letters.ts. */
	alphabet: {
		lead: 'Learn to read the 33 letters, a few at a time. Press a letter to hear it.',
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
		style: { print: 'Printed', hand: 'Handwritten' },
		/** Over the letters that change, each printed and then handwritten. */
		handNote: 'In notes, cards and signs you will meet handwritten letters. These eight change the most:',
		handTip: 'Copy each letter with a pen as you go. In a study, adults who wrote new letters by hand learned them faster.',
		/** Of a letter that is taken for a Latin one with another sound: В is v, not B. */
		looksLike: (latin: string) => `Looks like the Latin ${latin}`,
		/** Then the speaker's name and the licence, as links, and `commons`. */
		recordings: 'The letters are read by',
		commons: 'on Wikimedia Commons',
		/** The licence asks that changes be said. */
		recordingsCut: 'Each recording has been cut down to the letter and cleaned of noise.',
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
			'nemaie-gen': 'there is no, I have no',
			'z-gen': 'from, out of, off',
			'dlia-gen': 'for',
			'bez-gen': 'without',
			'pro-acc': 'about',
			'vid-gen': 'from, since, because of',
			'za-acc': 'for, in return for; than',
			'za-ins': 'behind, beyond; to fetch',
			'pislia-gen': 'after',
			'pered-ins': 'in front of, before',
			'bilia-gen': 'near, by',
			'cherez-acc': 'across, through; because of; in an hour',
			'po-loc': 'along, around, about',
			'pid-ins': 'under: where something is',
			'pid-acc': 'under: where something goes',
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
		/** Typing: each press shows one more hint, the ending to change and then the rule. */
		hintMore: 'Hint',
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
			...sameNote('locative:singular:', ['ці', 'зі', 'сі'], 'Before -і, к turns to ц, г to з and х to с: у вечірці, на дорозі.'),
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
				'adverb-other': 'Another subject, or none'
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
				'adverb-other': 'The main part has another subject, or none, so a verbal adverb can’t go with it: say коли.'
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
		caseMixUps: 'Easy to mix up'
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
		/** One thing a stage asks for. `key` is the deck, or the lessons' group and how far. */
		step: (kind: string, key: string, need: number): string => {
			if (kind === 'letters') return `All ${need} letters`;
			if (kind === 'deck') {
				if (key === 'common-500') return `${need} of the 500 most common words`;
				if (key === 'common-1000') return `${need} of the next 500 words`;
				return `${need.toLocaleString('en')} of the next 1,000 words`;
			}
			if (kind === 'lessons') {
				const [group, upTo] = key.split(':');
				if (group === 'government') return upTo === 'all' ? 'Every verb lesson' : 'The first verb lesson';
				if (upTo === 'all') return 'Every lesson on cases';
				return upTo === '1' ? 'Lesson 1' : `Lessons 1–${upTo}`;
			}
			if (kind === 'texts') {
				const what = need === 1 ? 'Read one story' : `Read ${need} stories`;
				// From level 1 up is any story at all
				return key === '1' ? what : `${what} at level ${key} or above`;
			}
			return `Your words cover ${need}% of everyday Ukrainian`;
		},
		/** An open lesson step, as a link: "Lesson 4: For & About". */
		lesson: (n: number, name: string) => `Lesson ${n}: ${name}`,
		verbLesson: (n: number, name: string) => `Verb lesson ${n}: ${name}`,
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
		goLesson: (n: number, name: string) => `lesson ${n} · ${name}`,
		goVerbLesson: (n: number, name: string) => `verb lesson ${n} · ${name}`,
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
		unchecked: 'Written and checked by AI, not yet by a native speaker.',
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
		'read/your-text': 'Read your own text',
		poems: 'Poems',
		'modern-texts': 'Modern texts',
		'in-ukrainian': 'Which word to use',
		'look-alikes': 'Look-alike words', 'from-home': 'Ukrainian from home', spelling: 'Hear it, write it',
		'moving-to-ukraine': 'Moving to Ukraine',
		list: 'Shared list',
		'your-name': 'Your name in Ukrainian'
	},
	/**
	 * What search results and link previews show for each page: its title and
	 * a description of about 150 characters (PageMeta.svelte, seo.ts). A search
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
		all: (n: number) => `All ${n} names in our list`,
		unchecked: 'The names were checked by AI in Ukrainian dictionaries and on the web, not yet by a native speaker.'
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
		failed: 'The words could not be looked up. Your text is still here: try again in a minute.',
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
		lead: 'Ten classic poems for adults, the shortest first. Read them in Ukrainian, press any word, and turn on the English when you need it.',
		/** On the Stories page, before the link here, whose text is the page's name. */
		invite: 'Ten classics for adults, with every word explained.',
		lines: (n: number) => (n === 1 ? '1 line' : `${n} lines`),
		/** What a poem is about: on the list, and under its title. */
		about: {
			'day-and-night': 'Four lines on waiting for someone who will speak the truth, written about four months before the poet died.',
			'i-stood-and-listened': 'Spring sings to a young woman about everything she has dreamed of.',
			'at-your-window': 'A man in love tells a woman not to worry about the weeping under her window. From Franko’s book of unhappy love.',
			'joy-and-sorrow': 'Two feelings that hold each other and fight at the same time. It gave its name to the first book Oles published.',
			hope: 'Someone far from Ukraine longs to see it once more. Lesya Ukrainka wrote it as a child, after her aunt was arrested and exiled.',
			cranes: 'Cranes fly south, and in their cry is the fear of dying far from home. Set to music, it became one of the best-known Ukrainian songs of farewell.',
			'cherry-orchard': 'A warm evening in a village: supper, a nightingale, children asleep. Shevchenko wrote it in a prison cell in St Petersburg.',
			asters: 'Autumn flowers dream of sun and spring. Written in 1905, a year of revolution in the Russian Empire.',
			testament: 'The poet says where to bury him, and what those who live on must do. Perhaps the best-known poem in Ukrainian.',
			'contra-spem-spero': 'The title is Latin: “Against hope, I hope”. Lesya Ukrainka, seriously ill since childhood, wrote it at nineteen.'
		} as Record<PoemId, string>,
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
		changes: 'Nebokrai put it into today’s spelling and added the stress marks, the English and the notes. The English follows each line closely and does not rhyme.',
		unchecked: 'The stress marks, the English and the notes were written with AI and have not yet been checked by a native speaker.'
	},
	/** /modern-texts, prose of today for adults, and /modern-texts/<text>, one of them (modern-texts.ts, which has the texts and the notes on their words). */
	modernTexts: {
		lead: 'Eight short texts by Ukrainians of today, written for other adults and not for learners. Read them in Ukrainian, press any word, and turn on the English when you need it.',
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
		notes: 'Words in this text',
		notesLead: 'Everyday turns of phrase, slang, names, and words used here in a less common sense.',
		next: 'Next text:',
		colophon: 'About this text',
		/** Around two links: Written by a volunteer for <UA-GEC>, …, and published under <CC BY 4.0>. */
		from: 'Given by a native speaker to',
		fromCorpus: '(text',
		fromEnd: '), a collection of Ukrainian texts corrected by proofreaders. It does not name its authors. Licence:',
		changes: 'Where it was needed, Nebokrai corrected a few more mistakes, shortened the text and gave it a title and paragraphs. It added the stress marks, the English and the notes. What the author says is the author’s own opinion.',
		unchecked: 'The stress marks, the English and the notes were written with AI and have not yet been checked by a native speaker.'
	},
	/** /read, the stories, and /read/<story>, one of them (src/lib/texts.ts). */
	read: {
		title: 'Stories',
		lead: 'Short illustrated stories, most of them read aloud. Press a word for its meaning.',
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
		noSound: 'The recording couldn’t be played. Try again in a moment.',
		/** In place of the button, when there is nothing new left to save. */
		allSaved: 'Every word of this story is saved or in your flashcards.',
		/** Before the title of the story after this one, in its button */
		next: 'Next story:',
		/** The button at a story's end, the same button once pressed, and what stands beside it then. */
		mark: 'Mark as read',
		unmark: 'Mark as not read',
		marked: 'You have read this story. It counts on your path.',
		/** On the list, after a tick. */
		isRead: 'Read',
		/** The credits, as the story's own colophon names each part. */
		role: {
			'Written by': 'written by',
			'Illustrated by': 'illustrated by',
			'Translated by': 'translated by',
			'Read by': 'read by',
			// The tales of data/folk-tales/
			'From the book': 'from the book',
			'Compiled by': 'compiled by',
			'English by': 'English by'
		} as Record<string, string>,
		colophon: 'About this story',
		/** Storybooks Canada, CC BY 3.0 */
		from: 'From',
		/** Followed by the site's name, a link: First published as “A very tall man” by African Storybook. */
		origin: (title: string) => `First published as “${title}” by`,
		changes: 'Nebokrai added the stress marks and split the pages into sentences.',
		/** The same line for a tale from the 1918 reader. */
		changesTale:
			'Nebokrai put the text into today’s spelling, shortened it in places, and added the stress marks, the English and the cover.',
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
			teachers: 'Ukrainian lessons and homework, for teachers',
			resources: 'Resources for learning Ukrainian', grammar: 'Ukrainian grammar terms explained',
			practice: 'Ukrainian grammar practice', read: 'Stories in Ukrainian for learners, with audio',
			extension: 'Ukrainian dictionary for your browser', placement: 'Ukrainian placement test',
			phrases: 'First Ukrainian phrases', dialogues: 'Everyday Ukrainian dialogues', moving: 'Ukrainian for moving to Ukraine', topics: 'Ukrainian words by topic', numbers: 'Ukrainian numbers, dates, time and prices',
			stress: 'Ukrainian word stress practice', alike: 'Ukrainian false friends for Russian and Polish speakers', fromHome: 'Ukrainian for heritage speakers: words from home', spelling: 'Ukrainian spelling practice by ear', points: 'Ukrainian grammar explained',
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
		teachers: 'Teach Ukrainian with Nebokrai: grammar by level, stories, homework links with the same sentences for everyone, and pages to print. Free, with no accounts.',
		about: 'What Nebokrai is, what you can do with it, where its words come from and who makes it.',
		read: 'Short illustrated Ukrainian stories and folk tales for learners, most of them read aloud, with every word explained in English and the share of words you already know.',
		yourName: 'See how your first name is written in Ukrainian and how a Ukrainian would greet you: John is Джон, and hello is Привіт, Джоне! Your name stays in your browser.',
		ownText: 'Paste any Ukrainian text and read it with a meaning for every word you press, the share of it you already know, and the words worth learning.',
		poems: 'Ten classic Ukrainian poems for adults, by Shevchenko, Lesya Ukrainka, Franko and others: stress marks, an English line for each line, and a meaning for every word.',
		/** One poem's page: Заповіт, Тарас Шевченко: poem with English translation */
		poemTitle: (title: string, author: string) => `${title}, ${author}: poem with English translation`,
		poem: (title: string, author: string, english: string) =>
			`${title} (${english}) by ${author}: the Ukrainian text with stress marks, an English line for each line, and a meaning for every word.`,
		modernTexts: 'Eight short texts by Ukrainians of today, for adults who learn the language: a letter, essays and a comic diary, with stress marks, English and the hard words explained.',
		/** One modern text's page: Чому я живу в квартирі (Why I live in a flat): Ukrainian text with English translation */
		modernTextTitle: (title: string, english: string) => `${title} (${english}): Ukrainian text with English translation`,
		modernText: (title: string, english: string, words: number) =>
			`${title} (${english}): ${words} words of everyday modern Ukrainian with stress marks, the English of each paragraph, and a meaning for every word.`,
		/** One story's page: its title, English title and level. */
		readStory: (title: string, english: string, level: number | null, aloud: boolean) =>
			`${title} (${english}): an illustrated Ukrainian story for learners${level ? ` at level ${level} of 5` : ''},${aloud ? ' read aloud,' : ''} with every word explained in English.`,
		learn: 'Start learning Ukrainian: the alphabet with a drill on its 33 letters, the 1,000 most common words, grammar terms explained, and grammar practice.',
		placement: 'Already know some Ukrainian? A 5–7 minute test of 80 words and up to 30 grammar questions says where your flashcards and grammar lessons should start.',
		extension: 'A free browser extension for Chrome, Firefox and Edge: double-click a Ukrainian word on any page to see its meaning, stress and form, and save it to your lists.',
		sources: 'Where Nebokrai’s words, frequency ranks, example sentences and recordings come from, and the licence of each source.',
		privacy: 'What Nebokrai keeps and what it does not: no ads and no third-party trackers, cookies only for logging in and settings, and what an account or a report stores.',
		stats: 'Visits, searches and accounts on Nebokrai, counted without cookies. For the site’s owner only.',
		suggestions: 'Corrections to the dictionary that readers have suggested, for review. For the site’s owner only.',
		grammarPoints: 'Ukrainian grammar explained for learners, a page for each lesson: the pattern, its endings and examples, for verbs, prepositions, cases and numbers.',
		grammarPoint: (title: string) => `${title}: the pattern, its endings, examples from real Ukrainian sentences, and what trips learners up. Then practise it.`,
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
		alphabet: 'Learn to read the Ukrainian alphabet: all 33 letters with their sounds and Latin spelling, and a drill on letters and real words that remembers the ones you miss.',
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
		spelling: 'Hear a Ukrainian word and write it: the apostrophe, the soft sign, unstressed е and и, double letters. See which letter was wrong and why.',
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

const uk: Messages = {
	nav: {
		label: 'Головне меню',
		onThisPage: 'На цій сторінці',
		dictionary: 'Словник',
		learn: 'Навчання',
		resources: 'Ресурси',
		saved: 'Збережене',
		skip: 'Перейти до вмісту'
	},
	support: { label: 'Підтримати Україну', hint: 'Кому допомогти: United24 та інші фонди, за напрямами роботи' },
	appeal: {
		label: 'Збір коштів',
		picture: 'Volt 4 Victory: живлення для захисників України',
		text: 'Шведський фонд Aurora Frontline Aid збирає 250 000 €, щоб придбати до 300 зарядних станцій для українських підрозділів на Харківському й Донецькому напрямках. Вони живлять Starlink, радіостанції й медичні холодильники.',
		donate: 'Допомогти на auroraaid.eu',
		with: 'Разом із Денисом Давидовим і Брендоном Мітчеллом',
		close: 'Закрити на місяць'
	},
	quick: {
		open: 'Пошук',
		title: 'Швидкий пошук',
		hint: 'Введіть слово українською чи англійською.',
		results: 'Результати',
		navigate: 'вибрати',
		select: 'відкрити',
		close: 'закрити'
	},
	toast: {
		saved: 'Збережено',
		savedTo: 'Збережено до:',
		removed: 'Прибрано зі збереженого',
		meaningChanged: 'Тепер на картці це значення:',
		notSaved: 'Не вдалося зберегти. Спробуйте пізніше.',
		notRemoved: 'Не вдалося прибрати. Спробуйте пізніше.',
		loginToSave: 'Строк дії входу закінчився. Увійдіть, щоб зберегти слово',
		loginToRemove: 'Строк дії входу закінчився. Увійдіть, щоб прибрати слово',
		loginAgain: 'Строк дії входу закінчився. Увійдіть і спробуйте ще раз.',
		copied: 'Посилання скопійовано',
		notCopied: 'Не вдалося скопіювати посилання',
		undo: 'Скасувати',
		dismiss: 'Закрити'
	},
	savedPage: {
		due: (n) => `Повторити: ${n}`,
		fresh: (n) => `нових:\u00a0${n}`,
		filter: 'Показати слова за рівнем засвоєння',
		progress: { new: 'Нові', learning: 'Вивчаються', known: 'Засвоєні' },
		state: { new: 'нове', learning: 'вивчається', known: 'засвоєне' },
		find: 'Знайти збережене слово',
		found: (n) => counted(n, 'слово', 'слова', 'слів'),
		noMatch: 'Серед цих слів нічого не знайдено.',
		showAll: 'Показати всі',
		remove: 'Прибрати зі збереженого',
		removed: (n) => `Прибрано зі збереженого: ${counted(n, 'слово', 'слова', 'слів')}`,
		notRestored: 'Не вдалося повернути слова. Спробуйте пізніше.',
		transfer: 'Експорт та імпорт'
	},
	export: {
		button: 'Експортувати',
		working: 'Експортуємо…',
		anki: 'Anki (текстовий файл)',
		csv: 'CSV (таблиця)',
		readlang: 'Readlang (CSV)',
		readlangFile: 'Ще один крок, у Readlang',
		readlangHint:
			'У Readlang на сторінці «Import Words From CSV» завантажте отриманий файл. У кожному рядку слово, його значення і, якщо в прикладі слово стоїть саме в цій формі, речення.',
		readlangPart: (from, to, total) =>
			`Readlang бере до 200 слів з одного файлу, тому в цьому слова ${from}–${to} із ${total}.`,
		readlangNext: (from, to) => `Наступний файл: слова ${from}–${to}`,
		json: 'JSON',
		failed: 'Не вдалося експортувати. Спробуйте ще раз.',
		ankiHint:
			'В Anki виберіть «Файл» › «Імпортувати» й укажіть завантажений файл. Кожне слово має три поля: слово, значення й подробиці (граматика, вимова, приклад). Тип нотатки з двома полями візьме перші два.',
		send: 'Надіслати',
		ankiSend: 'Anki, просто в застосунок',
		ankiNeeds: 'Потрібен відкритий Anki з додатком AnkiConnect',
		ankiGet: 'Отримати AnkiConnect',
		ankiRetry: 'Спробувати ще раз',
		ankiSettings: {
			open: 'Налаштування Anki…',
			title: 'Налаштування Anki',
			intro: 'Куди «Anki, просто в застосунок» кладе ваші слова. Зберігається в цьому браузері.',
			deck: 'Колода',
			deckHint: 'Назва, якої в Anki ще немає, створить нову колоду. Пишіть :: для колоди всередині іншої: Мови::Українська.',
			noteType: 'Тип нотатки',
			own: 'Небокрай (створений для цих слів)',
			fields: 'Що йде в кожне поле',
			values: { none: 'Нічого', word: 'Слово', meaning: 'Значення', details: 'Подробиці', both: 'Значення й подробиці' },
			problem: {
				word: 'Слово має бути рівно в одному полі: за ним нотатку знаходять знову.',
				first: 'Anki не приймає нотатку з порожнім першим полем.',
				tags: 'Потрібна хоча б одна мітка.'
			},
			ownNote: 'У вашому власному типі нотатки надісланими звідси вважаються лише нотатки з першою міткою нижче. Картки, які ви написали самі, лишаються як є.',
			tags: 'Мітки',
			tagsHint: 'Через пробіл. Кожна нотатка також отримує мітку з частиною мови (noun, verb…).',
			update: 'Тримати надіслані нотатки актуальними',
			updateHint:
				'Якщо словникова стаття змінилася, повторне надсилання оновить його нотатку в Anki. Ваш поступ у повторенні збережеться. Вимкніть, якщо редагуєте ці нотатки в Anki, інакше ваші правки буде перезаписано.',
			offline: 'Anki не відповідає, тож його колоди й типи нотаток не можна показати.',
			loading: 'Питаємо Anki…',
			save: 'Зберегти',
			cancel: 'Скасувати'
		},
		ankiFile: 'Ще один крок, в Anki',
		ankiSent: {
			title: (deck: string) => `Надіслано до «${deck}» в Anki`,
			body: (added: number, updated: number, unchanged: number) =>
				`Додано: ${added} · оновлено: ${updated} · без змін: ${unchanged}.`
		},
		ankiError: {
			unreachable: {
				title: 'Anki не відповідає',
				steps: [
					'Відкрийте Anki на цьому комп’ютері.',
					'Установіть додаток AnkiConnect: «Інструменти» › «Додатки» › «Отримати додатки», код 2055492159. Потім перезапустіть Anki.',
					'Якщо браузер спитає, чи може цей сайт звертатися до застосунків на вашому пристрої, дозвольте.'
				]
			},
			blocked: {
				title: 'Цей браузер не дає доступу до Anki',
				body: 'Safari, як і всі браузери на iPhone та iPad, не дозволяє сайтам звертатися до Anki. Виберіть «Anki (текстовий файл)» або скористайтеся Chrome чи Firefox на комп’ютері.'
			},
			denied: {
				title: 'Anki відхилив з’єднання',
				body: 'Спробуйте ще раз і виберіть «Так», коли Anki спитає, чи може цей сайт під’єднатися.'
			},
			key: {
				title: 'AnkiConnect вимагає ключ API',
				body: 'Ця сторінка не може його надіслати. Текстовий файл працює без нього.'
			},
			setup: {
				title: 'Налаштування Anki більше не підходять',
				body: 'Вибраного типу нотатки немає в Anki, або його поля змінилися. Відкрийте налаштування й виберіть знову.'
			},
			failed: { title: 'Anki не зміг прийняти слова' }
		},
		which: 'Які слова',
		scope: { all: 'Усі слова', selected: 'Вибрані', fresh: 'Ще не експортовані' },
		as: 'Файл',
		exported: 'Експортовано',
		exportedOn: (date: string) => `Експортовано ${date}`,
		select: (word: string) => `Вибрати ${word}`,
		selectAll: 'Вибрати всі',
		// "Вибрано: 5" needs no plural form of its own
		selectedCount: (n: number) => `Вибрано: ${n}`
	},
	lists: {
		heading: 'Списки',
		all: 'Усі',
		choose: 'Додати до списку',
		none: 'Списків ще немає. Назвіть перший.',
		newName: 'Новий список',
		create: 'Створити',
		name: 'Назва',
		rename: 'Перейменувати',
		save: 'Зберегти',
		cancel: 'Скасувати',
		delete: 'Видалити список',
		deleted: (name: string) => `Список «${name}» видалено`,
		empty: 'У цьому списку ще немає слів. Щоб додати слово, натисніть кнопку списків біля збереженого слова.',
		taken: 'Список із такою назвою вже є.',
		full: (max: number) => `Можна мати до ${max} списків.`,
		whichIn: (name: string) => `Які слова зі списку «${name}»`,
		makeDefault: 'Зробити типовим',
		makeDefaultHint: 'Наступні збережені слова потраплятимуть до вибраних вище списків без цього запиту.',
		defaultIs: (names: string) =>
			names ? `Нові слова зберігаються до: ${names}, без запиту.` : 'Нові слова зберігаються без списку, без запиту.',
		askAgain: 'Питати щоразу',
		share: 'Поділитися',
		shareTitle: 'Поділитися списком',
		shareAbout: 'Кожен, хто має посилання, побачить назву списку й слова та зможе тренувати й зберегти ці слова. Хто склав список, у посиланні не вказано.',
		shareCopy: 'Посилання містить список у його теперішньому вигляді. Пізніших змін у ньому не буде, а надіслане посилання вже не можна відкликати.',
		shareLink: 'Посилання на список',
		copyLink: 'Скопіювати посилання',
		sendLink: 'Надіслати посилання',
		shareDone: 'Закрити',
		tooLong: (n, max) => `Посилання вміщує до ${max} слів, а в цьому списку їх ${n}. Щоб поділитися ним, розділіть його на менші списки.`
	},
	sharedList: {
		lead: (n) => `З вами поділилися списком: ${counted(n, 'слово', 'слова', 'слів')}.`,
		how: 'Послухайте кожне слово й повторіть його вголос. Тренуйте слова тут або додайте їх до карток. Обліковий запис не потрібен.',
		practise: (from, to) => (from === to ? `Тренувати слово ${from}` : `Тренувати слова ${from}–${to}`),
		lost: (n) => `Посилання обрізалося, тому бракує ${counted(n, 'слова', 'слів', 'слів')}. Щоб отримати весь список, попросіть надіслати посилання ще раз.`,
		unknown: (n) => `Не вдалося знайти в словнику ${counted(n, 'слово', 'слова', 'слів')} із цього списку.`,
		loading: 'Завантажуємо слова…',
		failed: 'Не вдалося завантажити слова.',
		retry: 'Спробувати ще раз',
		none: 'У цьому посиланні немає списку. Можливо, частина посилання загубилася, тож попросіть надіслати його ще раз.',
		own: 'Щоб поділитися власним списком, відкрийте його на сторінці «Збережені слова» й натисніть «Поділитися».',
		savedWords: 'Збережені слова',
		topics: 'Слова за темами'
	},
	settings: {
		open: 'Налаштування',
		tabs: { look: 'Вигляд', reading: 'Читання', more: 'Інше' },
		appearance: 'Тема',
		system: 'Як у системі',
		light: 'Світла',
		sepia: 'Сепія',
		dark: 'Темна',
		language: 'Мова інтерфейсу',
		layout: 'Розкладка клавіатури',
		standard: 'ЙЦУКЕН',
		phonetic: 'Фонетична',
		layoutHints: {
			standard: 'Звичайна українська розкладка.',
			phonetic: 'Кожна літера стоїть на латинській клавіші з подібним звуком.'
		},
		layoutUse: 'Діє, коли ви пишете українською в пошуку та вправах.',
		background: 'Тло',
		backgrounds: { plain: 'Однотонне', field: 'Поле', hills: 'Пагорби' },
		font: 'Шрифт',
		fonts: { serif: 'Із засічками', sans: 'Без засічок' },
		fontHint: '«Із засічками» набирає заголовки, приклади речень і сторінки тексту шрифтом Zakon, новим національним шрифтом України!',
		radio: 'Радіо',
		radioHint: 'Кнопка в кутку, що вмикає українські радіостанції.',
		roman: 'Запис латиницею',
		romanHint: 'Слова й фрази показано ще й латинськими літерами: вода́, vodá.',
		ipa: 'Фонетичний запис',
		ipaHint: 'На сторінках слів і на картках показано, як слово звучить, знаками Міжнародного фонетичного алфавіту: [wɔ\u2060ˈda].',
		blur: 'Приховувати переклад',
		blurHint: 'На сторінках слів, у слові дня та в граматичних вправах англійський переклад розмитий, доки ви на нього не натиснете.',
		cards: 'Налаштування карток',
		cardsHint: 'Нові слова на день, мета на тиждень і спосіб відповіді.'
	},
	radio: {
		open: 'Радіо',
		openPlaying: (station: string) => `Радіо: грає ${station}`,
		play: 'Слухати',
		stop: 'Зупинити',
		loading: 'З’єднуємо…',
		playing: 'В ефірі',
		failed: 'Станція не відповідає. Спробуйте ще раз або виберіть іншу.',
		volume: 'Гучність',
		kinds: { talk: 'Розмовні', music: 'Музичні' },
		site: 'Сайт станції',
		minimise: 'Згорнути',
		move: 'Перетягніть, щоб пересунути радіо',
		hide: 'Сховати радіо',
		hidden: 'Радіо сховано. Повернути його можна в налаштуваннях.'
	},
	account: {
		legend: 'Обліковий запис',
		logIn: 'Увійти',
		signInWith: (provider: string) => `Увійти через ${provider}`,
		signInHint: 'Увійдіть, щоб ваші слова й поступ були на всіх ваших пристроях.',
		kept: 'Ваш поступ зберігається лише в цьому браузері.',
		keptLogIn: 'Увійдіть, щоб мати його на всіх своїх пристроях.',
		haveOne: 'Уже маєте обліковий запис?',
		forget: {
			title: 'Ваш поступ може зникнути',
			text: 'Якщо не заходити на сайт тиждень, цей браузер може видалити ваші картки, збережені слова й вивчені літери. Увійдіть, щоб їх не втратити.',
			notNow: 'Не зараз'
		},
		signedIn: 'Ви увійшли',
		signedInAs: (name: string) => `Ви увійшли як ${name}`,
		signOut: 'Вийти',
		delete: 'Видалити обліковий запис',
		deleteConfirm: 'Видалити обліковий запис разом зі збереженими словами, списками й поступом? Цього не можна скасувати.',
		deleteFailed: 'Не вдалося видалити обліковий запис. Спробуйте ще раз.'
	},
	footer: {
		label: 'Нижнє меню',
		teachers: 'Учителям',
		nameGloss: 'горизонт, дослівно — «край неба»',
		report: 'Повідомити про помилку',
		data: 'Дані словника з Вікісловника й Tatoeba',
		about: 'Про проєкт',
		sources: 'Джерела',
		sourcesPage: 'Джерела й ліцензії',
		extension: 'Розширення',
		privacy: 'Приватність',
		words: 'Усі слова',
		updates: 'Оновлення',
		updatesUnread: 'є нове',
		discord: 'Discord'
	},
	updates: {
		intro: 'Що додано в Небокраї і що змінилося, від найновішого.',
		kinds: { new: 'Нове', changed: 'Змінено' },
		fixes: 'Дрібні виправлення'
	},
	learn: {
		kind: { cards: 'Картки', grammar: 'Граматика', stories: 'Оповідання' },
		action: {
			cardsDue: (n) => `${counted(n, 'картка', 'картки', 'карток')} на повторення`,
			cardsNone: 'Сьогодні карток на повторення немає',
			cardsGo: 'Повторювати',
			rulesDue: (n) => `${counted(n, 'правило', 'правила', 'правил')} на повторення`,
			rulesNone: 'Сьогодні правил на повторення немає',
			rulesGo: 'Тренувати'
		},
		activity: 'Активність',
		inDays: (n) => `${n} за 14 днів`,
		vocabulary: 'Лексика',
		grammar: 'Граматика',
		wordsKnown: (total) => `з ${total} слів засвоєно`,
		noWordsKnown: (total) => `Із ${total} слів ще жодного не засвоєно`,
		byTest: 'За тестом на рівень',
		knownByCards: (n) => (n ? `засвоєно з карток: ${n}` : 'з карток ще нічого не засвоєно'),
		learning: (n) => `вивчається: ${n}`,
		coverage: (percent) => `Ваші засвоєні слова охоплюють ~${percent}% повсякденної української`,
		coverageLearning: (percent) => `+${percent}%, коли засвоїте слова, які вивчаєте`,
		coverageNote:
			'Кожне слово враховується стільки разів, скільки його вживають у субтитрах фільмів і серіалів (FrequencyWords). ' +
			'Рахуються лише слова словника, без імен і граматики, тож це приблизна оцінка, а не частка тексту, ' +
			'яку ви зрозумієте.',
		cases: 'Відмінки',
		verbPatterns: 'Дієслівне керування',
		verbEndings: 'Закінчення дієслів',
		adjectives: 'Прикметники та присвійні займенники',
		nouns: 'Іменники й займенники',
		verbChoice: 'Вибір дієслова',
		joining: 'Складніші речення',
		// "з" takes the genitive: з 1 правила, з 3 правил
		rulesKnown: (n, total) => `засвоєно ${n} з ${total} ${total % 10 === 1 && total % 100 !== 11 ? 'правила' : 'правил'}`,
		practise: 'Тренувати',
		column: { after: 'Після', verb: 'Дієслово', word: 'Слово', takes: 'Відмінок', means: 'Значення', example: 'Приклад', state: 'Стан' },
		state: { new: 'Не розпочато', weak: 'Потребує практики', learning: 'Вивчається', known: 'Засвоєно' },
		features: {
			title: 'Усе для практики',
			group: { words: 'Слова', speaking: 'Мовлення', letters: 'Літери й звуки', grammar: 'Граматика', reading: 'Читання' },
			name: {
				cards: 'Картки', common: 'Найуживаніші слова', topics: 'Слова за темами', numbers: 'Числа, дати й час', which: 'Яке слово вибрати', alike: 'Оманливо схожі слова', home: 'Слова з дому', phrases: 'Перші фрази', dialogues: 'Діалоги', moving: 'Переїзд до України', name: 'Ваше ім’я',
				alphabet: 'Абетка', stress: 'Наголос', spelling: 'Почуйте й напишіть', practice: 'Вправи', explained: 'Пояснення', terms: 'Терміни', stories: 'Оповідання', modern: 'Сучасні тексти', poems: 'Вірші', own: 'Ваш текст'
			},
			note: {
				due: (n) => `${n} на сьогодні`,
				letters: (n, total) => `${n} з ${total}`,
				lessons: (n) => counted(n, 'урок', 'уроки', 'уроків')
			}
		},
		first: { letters: { skip: 'Я вже вмію їх читати' } },
		start: {
			title: 'Вивчайте українську',
			lead: 'З чого ви починаєте? Це можна змінити пізніше.',
			fresh: {
				name: 'Я тільки починаю вчити українську',
				text: (n) => `Послухайте й повторіть перші фрази, а тоді навчіться читати ${counted(n, 'літеру', 'літери', 'літер')}.`
			},
			reads: { name: 'Я вмію читати кирилицю', text: 'Почніть із перших фраз, а тоді беріться до 500 найуживаніших слів.' },
			knows: { name: 'Я вже трохи знаю українську', text: 'Короткий тест на рівень підкаже, з чого вам почати.' },
			heard: { name: 'Українською говорили вдома', text: 'Ви розумієте українську, але читати чи писати нею важко.' }
		},
		plan: {
			ask: 'Хочете вчитися за планом?',
			follow: 'Пройти шлях',
			about: 'шість етапів від літер до читання.',
			hide: 'Сховати шлях'
		},
		today: {
			title: 'Сьогодні',
			letters: 'Наступні літери',
			met: (n, total) => (n ? `переглянуто ${n} з ${total} літер` : `${counted(total, 'літера', 'літери', 'літер')} попереду`),
			known: (n, total) => `вивчено ${n} з ${total} літер`,
			firstWords: (n) => (n === 1 ? 'Ваше перше слово' : `Ваші перші ${counted(n, 'слово', 'слова', 'слів')}`),
			newWords: (n) => counted(n, 'нове слово', 'нові слова', 'нових слів'),
			cards: 'Картки',
			done: 'На сьогодні зроблено',
			go: 'Почати',
			more: 'Ще раунд',
			see: 'Відкрити',
			aRound: (n) => `по ${n} за раз`,
			storyOr: 'Або вірш чи власний текст',
			placement: 'Завершити тест на рівень',
			placementKept: 'Ваші відповіді збережено',
			allDone: 'На сьогодні все.',
			grammarNote: 'Буде легше, коли знатимете літери',
			grammarGo: 'Переглянути зараз',
			everything: 'Показати все на цій сторінці',
			onlyToday: 'Показати лише кроки на сьогодні'
		},
		vocab: {
			chooseDecks: 'Вибрати колоди',
			reviewNow: 'Повторити зараз',
			dueWords: (words, more) => (more ? `${words} і ще ${more}` : words),
			learnNew: (n) => `Вивчити ${counted(n, 'нове слово', 'нові слова', 'нових слів')}`,
			newDone: 'На сьогодні нових слів більше немає',
			browse: 'Переглянути 1000 найуживаніших слів'
		},
		points: {
			title: 'Уроки граматики',
			next: 'Тренувати далі',
			allLessons: (n) => `Тренувати всі уроки (${n})`,
			allPoints: (n) => `Читати всі пояснення (${n})`
		}
	},
	browse: {
		commonTitle: '1000 найуживаніших українських слів',
		commonLead: 'Слова, які трапляються найчастіше: спершу найуживаніші.',
		commonSource: 'Підраховано за субтитрами до фільмів і серіалів, тому розмовна мова важить більше за книжну.',
		commonMore: 'Шукаєте менш уживане слово?',
		commonAll: 'Перегляньте всі слова за літерами',
		commonPages: 'Частини списку',
		commonPagesEnd: 'Частини списку, унизу',
		wordsTitle: 'Усі слова',
		wordsLead: 'Кожне слово словника під своєю першою літерою, за абеткою.',
		wordsCommon: 'Або почніть із 1000 найуживаніших слів.',
		wordsAlphabet: 'Ще не знаєте літер? Спершу вивчіть абетку.',
		letterTitle: (letter) => `Слова на літеру ${letter}`,
		otherTitle: 'Інші статті',
		otherLead: 'Статті, що не починаються з української літери.',
		other: 'Інше',
		alphabet: 'Літери',
		pages: 'Сторінки',
		previous: 'Попередня сторінка',
		next: 'Наступна сторінка',
		all: 'Усі літери'
	},
	home: {
		titlePair: 'Українсько-англійський',
		tryLabel: 'Спробуйте',
		wordOfDay: 'Слово дня',
		placeholder: 'Шукати слово…',
		pickUp: 'Продовжити з того, на чому зупинилися',
		savedCount: (n) => counted(n, 'слово', 'слова', 'слів'),
		savedGo: 'Відкрити',
		newHere: 'Вивчайте українську безкоштовно',
		newHereLead: 'Почніть із того, що вам підходить. Реєструватися не потрібно.',
		start: {
			phrases: 'Перші фрази',
			phrasesText: '«Привіт», «дякую» та інші: слухайте й повторюйте',
			phrasesGo: 'Слухати',
			letters: 'Абетка',
			lettersText: (n) => `${counted(n, 'літера', 'літери', 'літер')} і як вони звучать`,
			lettersGo: 'Почати',
			words: 'Перші слова',
			wordsText: '500 найуживаніших, на картках',
			wordsGo: 'Вчити',
			placement: 'Тест на рівень',
			placementText: 'Уже трохи знаєте? Визначте свій рівень',
			placementGo: 'Пройти',
			grammarText: 'Уроки, яких ви ще не проходили'
		},
		firstWords: 'Слова для початку',
		firstWordsAll: (n) => `${n.toLocaleString('uk-UA')} найуживаніших`,
		clear: 'Очистити пошук',
		failed: 'Пошук зараз не працює. Спробуйте ще раз за хвилину.',
		searching: 'Шукаю…',
		offline: 'Немає з’єднання. Для пошуку потрібен інтернет.',
		retry: 'Спробувати ще раз',
		didYouMean: 'Можливо, ви мали на увазі:',
		orDidYouMean: 'Або, можливо:',
		noMatches: (q: string) => `Нічого не знайдено за запитом «${q}».`,
		wordByWord: 'Шукати по одному слову:',
		showingFor: (q: string, meant: string) => `За запитом «${q}» нічого не знайдено. Показано результати для «${meant}».`,
		orEnglish: 'Або:',
		meantEnglish: 'Шукаєте англійське слово?',
		sentences: 'Схожі речення:',
		readText: 'Читати цілий текст із поясненням слів',
		count: (n: number) => `Знайдено: ${counted(n, 'слово', 'слова', 'слів')}`,
		reportMissing: 'Повідомте, що цього слова бракує'
	},
	meaning: {
		change: 'Змінити значення',
		which: 'Яке значення вивчати'
	},
	card: {
		play: 'Прослухати вимову',
		save: 'Зберегти слово',
		unsave: 'Прибрати зі збереженого',
		useMeaning: 'Показувати на картці це значення',
		share: 'Поділитися словом',
		details: 'Докладніше',
		genitive: 'р. в.',
		noEntry: 'Українське слово, якого ще немає в словнику.',
		kind: {
			distorted: 'Слово поза літературною нормою.',
			'given-name': 'Ім’я, якого ще немає в словнику.',
			patronymic: 'По батькові, якого ще немає в словнику.',
			surname: 'Прізвище, якого ще немає в словнику.',
			abbreviation: 'Скорочення, якого ще немає в словнику.'
		},
		through: {
			nonstandard: '— слово поза літературною нормою.',
			reflexive: '— зворотна форма (-ся) цього дієслова.',
			alternative: '— інше написання цього слова.',
			adverb: '— подано як прислівник від цього слова.',
			adjective: '— подано як прикметник від цього слова.',
			'abstract-noun': '— подано як абстрактний іменник від цього слова.',
			perfective: '— подано як доконаний вид цього дієслова.',
			imperfective: '— подано як недоконаний вид цього дієслова.',
			feminine: '— подано як жіночий відповідник цього слова.',
			diminutive: '— подано як зменшувальна форма цього слова.',
			augmentative: '— подано як збільшувальна форма цього слова.',
			comparative: '— подано як вищий ступінь порівняння цього слова.',
			superlative: '— подано як найвищий ступінь порівняння цього слова.',
			form: '— подано як одна з форм цього слова.'
		},
		alsoUse: 'Також:',
		inUkrainian: 'Українською',
		formFound: 'Знайдена форма:',
		moreForms: (n: number) => `ще ${n}`,
		moreMeanings: (n: number) => `ще ${n}`,
		someForm: 'Ваш запит є формою цього слова.'
	},
	word: {
		back: 'До пошуку',
		lists: 'Це слово в переліках словника',
		common: 'Найуживаніші слова',
		entries: 'Статті на цій сторінці',
		playRecording: 'Прослухати запис',
		playVoice: 'Прослухати синтезовану вимову',
		meanings: 'Значення',
		examples: 'Приклади речень',
		adapted: 'виправлено',
		editedNote: 'Виправлено в Небокраї. У Tatoeba:',
		gloss: {
			open: 'Відкрити слово',
			also: 'Також',
			more: 'Інші значення:',
			left: (n) => `і ще ${n}`,
			missing: 'Цього слова в словнику ще немає.',
			search: 'Пошукати його',
			loading: 'Шукаю…',
			failed: 'Не вдалося завантажити слово.',
			retry: 'Спробувати ще раз',
			hint: 'Хочете таку картку на будь-якій сторінці?',
			getExtension: 'Встановити розширення',
			hideHint: 'Приховати'
		},
		sameSpelling: 'Однакове написання, різний наголос: від нього залежить значення.',
		forms: 'Форми',
		conjugation: 'Дієвідмінювання',
		cover: 'Перевірити себе',
		coverHow: 'Назвіть кожну форму, а тоді натисніть на її місце, щоб перевірити.',
		coverCount: (n, total) => `Відкрито ${n} з ${total}`,
		coverAgain: 'Сховати знову',
		coverShow: 'Показати форму',
		mode: 'Показати форми чи перевірити себе',
		reveal: 'Показати переклад',
		always: 'Завжди показувати переклад',
		alwaysShown: 'Тепер переклад завжди видно. Сховати його знову можна в налаштуваннях.',
		table: 'Таблиця',
		moreMeanings: (n: number) => `Ще ${counted(n, 'значення', 'значення', 'значень')}`,
		stressMoves: 'Підкреслено наголошені літери там, де наголос падає не так, як у слові',
		stressStays: 'У всіх формах наголос падає на той самий склад.',
		twoWordFuture: 'Майбутній час утворюють і двома словами:',
		twoWordFutureThen: ' та інфінітив, наприклад',
		synonyms: 'Синоніми',
		antonyms: 'Антоніми',
		family: 'Споріднені слова',
		phrases: 'Сталі вислови',
		phrasesNamed: 'Уживають і такі, але їхніх значень у нас ще немає:',
		derived: 'Похідні',
		sameRoot: 'Спільний корінь',
		relatedRows: {
			relatedAdjective: 'Прикметники',
			diminutive: 'Зменшувальні',
			relatedNoun: 'Іменники',
			relatedAdverb: 'Прислівники',
			augmentative: 'Збільшувальні'
		},
		showAll: (n: number) => `показати всі ${n}`,
		etymology: 'Етимологія',
		from: 'Джерело:',
		wiktionary: 'Вікісловник',
		ownEntry: 'Джерело: Небокрай',
		unchecked: 'людина ще не перевіряла',
		wiktionaryTables: 'таблиці перекладів Вікісловника',
		fromTranslations:
			'У Вікісловнику ще немає статті про це слово. Ці значення взято з таблиць перекладів в англійських статтях, тож деяких може бракувати.',
		ukWiktionary: 'Український Вікісловник',
		fromUkWiktionary:
			'В англійському Вікісловнику ще немає статті про це слово. Ці значення взято з таблиці перекладів його сторінки в українському Вікісловнику, тож деяких може бракувати.',
		offensive: 'Вкрай образливе',
		offensiveNote: 'Це слово вживають, щоб образити. Його подано, щоб ви могли його впізнати, а не вживати.',
		takes: 'вимагає',
		recording: 'Запис на Вікісховищі',
		noMeaning: 'Значення ще немає. Небокрай ще не написав його для цього слова; форми взято з ВЕСУМ, а наголос поки невідомий.',
		whyNoMeaning: 'Чому немає значення?',
		whyNoMeaningText: 'Це слово взято з ВЕСУМ — словника українських слів та їхніх форм без перекладів. Англійського значення цього слова тут ще ніхто не написав. Слово подано, щоб ви могли знайти форму, яка трапилася вам у тексті.',
		whyNoMeaningAdd: 'Якщо ви знаєте, що воно означає, додайте значення.',
		vesum: 'ВЕСУМ',
		tableFrom: 'Таблиця:',
		sayInstead: 'Кажіть натомість:',
		rankTitle: (rank: string) => `Місце ${rank} серед найуживаніших українських слів`,
		unranked: 'Надто рідкісне для рейтингу',
		report: 'Повідомити про помилку'
	},
	record: {
		toggle: 'Записати свою вимову',
		how: 'Послухайте зразок, а тоді запишіть, як це вимовляєте ви. Ваш запис нікуди не надсилається й зникне, щойно ви залишите цю сторінку.',
		start: 'Записати',
		stop: 'Зупинити',
		again: 'Записати ще раз',
		asking: 'Якщо браузер спитає, дозвольте доступ до мікрофона.',
		speak: 'Говоріть.',
		speaker: 'Зразок',
		you: 'Ви',
		both: 'Прослухати обидва',
		compareStress: 'Чи збігається ваш наголос із наголосом у зразку? Потім прислухайтеся до решти голосних: в українській вони звучать чітко.',
		compareSounds: 'Порівнюйте по одному звуку: спершу голосний, а тоді приголосні біля нього.',
		blocked: 'Доступ до мікрофона заблоковано. Дозвольте його для цього сайту в налаштуваннях браузера й спробуйте ще раз.',
		missing: 'На цьому пристрої не знайдено мікрофона.',
		failed: 'Записати не вдалося. Спробуйте ще раз.',
		silent: 'Не вдалося відтворити звук. Спробуйте ще раз.'
	},
	tiers: { 'very-common': 'Дуже вживане', common: 'Вживане', uncommon: 'Рідковживане', rare: 'Рідкісне' },
	pos: {
		noun: 'Іменник', verb: 'Дієслово', adj: 'Прикметник', adv: 'Прислівник', name: 'Власна назва',
		pron: 'Займенник', num: 'Числівник', prep: 'Прийменник', conj: 'Сполучник',
		particle: 'Частка', intj: 'Вигук', phrase: 'Фраза',
		suffix: 'Суфікс', prefix: 'Префікс', interfix: 'Інтерфікс', combining_form: 'Основа складних слів',
		det: 'Займенник', postp: 'Післяйменник', prep_phrase: 'Прийменникове сполучення',
		proverb: 'Прислів’я', character: 'Літера', symbol: 'Символ', punct: 'Розділовий знак'
	},
	forms: {
		Declension: 'Відмінювання', Present: 'Теперішній час', Future: 'Майбутній час',
		Past: 'Минулий час', Imperative: 'Наказовий спосіб',
		Nominative: 'Називний', Genitive: 'Родовий', Dative: 'Давальний', Accusative: 'Знахідний',
		Instrumental: 'Орудний', Locative: 'Місцевий', Vocative: 'Кличний',
		Singular: 'Однина', Plural: 'Множина',
		Masculine: 'Чоловічий рід', Neuter: 'Середній рід', Feminine: 'Жіночий рід',
		'1st person': '1-ша особа', '2nd person': '2-га особа', '3rd person': '3-тя особа',
		'2nd person singular': '2-га особа однини', '1st person plural': '1-ша особа множини',
		'2nd person plural': '2-га особа множини'
	},
	grammar: {
		more: 'Докладніше в довіднику',
		explained: 'Граматичні терміни',
		presentExplained: 'Як утворюється теперішній час',
		numbersExplained: 'Як число змінює іменник',
		short: { perfective: 'док.', imperfective: 'недок.' },
		groups: {
			pos: 'Частини мови',
			gender: 'Рід',
			animacy: 'Істоти й неістоти',
			number: 'Число',
			cases: 'Відмінки',
			verbs: 'Дієслова',
			words: 'Споріднені форми',
			usage: 'Де вживається слово'
		},
		intros: {
			gender: 'Кожен український іменник належить до одного з трьох родів. Від роду залежать закінчення слів, що стоять при іменнику, і займенник, який його заступає.',
			animacy: 'Українська граматика розрізняє назви предметів і назви живих істот. Від цього залежить форма в одному відмінку, знахідному.',
			number: 'Один чи більше ніж один, а також слова, що мають тільки одне з двох чисел.',
			cases: 'Іменник змінює закінчення залежно від ролі в реченні. Таких ролей сім, вони звуться відмінками, і в українській школі кожен вивчають за питанням, на яке він відповідає.',
			verbs: 'Закінчення дієслова показують, хто діє і коли. Більшість дієслів утворює пари: одне для дії в процесі, друге для завершеної дії.',
			words: 'Форми, утворені від слова, які словник подає поруч із ним.',
			usage: 'Позначки при значенні, що кажуть, де або коли його вживають.'
		},
		caseTable: { name: 'Відмінок', question: 'Питання', example: 'Приклад' },
		sections: 'Розділи',
		toSections: 'Усі розділи',
		practise: 'Тренуватися на справжніх реченнях',
		count: (n: number) => counted(n, 'термін', 'терміни', 'термінів'),
		terms: {
			noun: { name: 'Іменник', text: 'Слово, що називає предмет, людину, місце чи поняття. Має рід і змінює закінчення залежно від ролі в реченні.' },
			verb: { name: 'Дієслово', text: 'Слово, що називає дію або стан. Його закінчення показує, хто діє і коли.' },
			adjective: { name: 'Прикметник', text: 'Слово, що описує іменник. Узгоджується з ним у роді, числі й відмінку.' },
			adverb: { name: 'Прислівник', text: 'Слово, що описує дію чи ознаку: як, коли, де. Не змінює форми.' },
			pronoun: { name: 'Займенник', text: 'Слово, що вживається замість іменника.' },
			numeral: { name: 'Числівник', text: 'Слово, що називає число. Числівники відмінюються, а іменник після них теж змінює форму.' },
			preposition: { name: 'Прийменник', text: 'Коротке слово перед іменником: у, на, з, для. Кожен прийменник вимагає певного відмінка.' },
			conjunction: { name: 'Сполучник', text: 'Слово, що поєднує слова або речення.' },
			particle: { name: 'Частка', text: 'Коротке слово, що додає відтінок значення: питання, заперечення, підсилення. Не змінює форми.' },
			interjection: { name: 'Вигук', text: 'Слово, яке вимовляють окремо: вітання, реакція, оклик.' },
			determiner: { name: 'Детермінатив', text: 'Слово перед іменником, що вказує, який саме або скільки: цей, такий, кілька. Шкільна граматика відносить більшість із них до займенників або числівників.' },
			masculine: { name: 'Чоловічий рід', text: 'Один із трьох родів. Про такий іменник кажуть «він», а прикметник при ньому закінчується на -ий або -ій. Більшість іменників чоловічого роду закінчується на приголосний.' },
			feminine: { name: 'Жіночий рід', text: 'Один із трьох родів. Про такий іменник кажуть «вона», а прикметник при ньому закінчується на -а або -я. Більшість іменників жіночого роду закінчується на -а або -я.' },
			neuter: { name: 'Середній рід', text: 'Один із трьох родів. Про такий іменник кажуть «воно», а прикметник при ньому закінчується на -е або -є. Більшість іменників середнього роду закінчується на -о, -е або -я.' },
			inanimate: { name: 'Неістота', text: 'Предмет, а не людина чи тварина. Це важить у знахідному відмінку, тобто після «бачу»: іменник чоловічого роду і будь-який іменник у множині має там форму називного відмінка, якщо це неістота, і родового, якщо істота.' },
			animate: { name: 'Істота', text: 'Жива істота: людина чи тварина. У знахідному відмінку, тобто після «бачу», назва істоти чоловічого роду і будь-яка назва істоти в множині має форму родового відмінка.' },
			person: { name: 'Особа', text: 'Назва людини. Граматично це істота: після «бачу» назва людини чоловічого роду і будь-яка назва людини в множині має форму родового відмінка.' },
			animal: { name: 'Тварина', text: 'Назва тварини. Граматично це істота, як і людина. У множині після «бачу» вона теж зазвичай має форму родового відмінка, хоча деякі назви тварин можуть мати й форму називного.' },
			'common-gender': { name: 'Спільний рід', text: 'Назва людини, що буває чоловічого або жіночого роду залежно від того, про кого мова.' },
			singular: { name: 'Однина', text: 'Один предмет чи одна особа.' },
			plural: { name: 'Множина', text: 'Більше ніж один. Якщо «множина» стоїть у рядку самого іменника, слово вживається тільки в множині, як-от двері чи гроші.' },
			'plural-only': { name: 'Лише множина', text: 'Слово або це його значення вживається тільки в множині, навіть коли предмет один.' },
			countable: { name: 'Злічуване', text: 'Те, що можна порахувати, тож слово має множину.' },
			uncountable: { name: 'Незлічуване', text: 'Те, чого не рахують, тож слово зазвичай уживається тільки в однині.' },
			collective: { name: 'Збірне', text: 'Слово в однині, що називає сукупність як одне ціле.' },
			indeclinable: { name: 'Невідмінюване', text: 'Слово має одну форму для всіх відмінків і чисел. Здебільшого це запозичення.' },
			declension: { name: 'Відмінювання', text: 'Зміна закінчень іменника, прикметника чи займенника за сімома відмінками в однині й множині.' },
			nominative: { name: 'Називний відмінок', text: 'Словникова форма. Називає того, хто діє, або те, про що мова.' },
			genitive: { name: 'Родовий відмінок', text: 'Належність, відсутність, кількість. Стоїть після «немає», після багатьох прийменників і слів, що означають кількість. Словники подають цю форму, бо з неї видно, як слово відмінюється.' },
			dative: { name: 'Давальний відмінок', text: 'Той, кому щось дають або для кого щось роблять. У давальному відмінку також стоїть той, чий вік називають, і той, кому щось подобається.' },
			accusative: { name: 'Знахідний відмінок', text: 'Прямий додаток: предмет чи особа, на яких спрямована дія.' },
			instrumental: { name: 'Орудний відмінок', text: 'Без прийменника називає знаряддя або спосіб дії: чим. Після прийменника «з» називає того, з ким діють.' },
			locative: { name: 'Місцевий відмінок', text: 'Місце. Вживається тільки з прийменником, найчастіше з «в», «у» або «на».' },
			vocative: { name: 'Кличний відмінок', text: 'Форма звертання до когось.' },
			conjugation: { name: 'Дієвідмінювання', text: 'Зміна закінчень дієслова за особами, числами й часами.' },
			imperfective: { name: 'Недоконаний вид', text: 'Дія як процес, повторювана чи звична, без вказівки на те, що її завершено. Більшість дієслів утворює пару: одне недоконаного виду, друге доконаного.' },
			perfective: { name: 'Доконаний вид', text: 'Дія як завершене ціле: зроблена один раз і до кінця. Дієслово доконаного виду не має теперішнього часу: його форми, схожі на теперішній час, означають майбутнє.' },
			infinitive: { name: 'Інфінітив', text: 'Словникова форма дієслова. Закінчується на -ти, а в дієслів на -ся — на -тися.' },
			'first-person': { name: '1-ша особа', text: 'Той, хто говорить: я і ми.' },
			'second-person': { name: '2-га особа', text: 'Той, до кого говорять: ти (одна близька людина) і ви (кілька людей або ввічливо до однієї).' },
			'third-person': { name: '3-тя особа', text: 'Хтось або щось інше: він, вона, воно і вони.' },
			imperative: { name: 'Наказовий спосіб', text: 'Форма, якою просять або наказують щось зробити.' },
			transitive: { name: 'Перехідне', text: 'Дієслово має прямий додаток у знахідному відмінку: читати щось.' },
			intransitive: { name: 'Неперехідне', text: 'Дієслово не має прямого додатка: дія не переходить на предмет.' },
			impersonal: { name: 'Безособове', text: 'Вживається без того, хто діє. Так працюють і форми на -но та -то: вони кажуть, що щось зроблено, але не кажуть ким.' },
			participle: { name: 'Дієприкметник', text: 'Форма дієслова, що працює як прикметник.' },
			'adverbial-participle': { name: 'Дієприслівник', text: 'Форма дієслова, що називає другу дію тієї самої особи: «роблячи» (теперішній час) або «зробивши» (минулий час). Не змінює форми.' },
			comparative: { name: 'Вищий ступінь', text: 'Форма прикметника чи прислівника зі значенням «більш».' },
			superlative: { name: 'Найвищий ступінь', text: 'Форма зі значенням «най». Утворюється додаванням най- до вищого ступеня.' },
			relational: { name: 'Відносний прикметник', text: 'Прикметник, що називає ознаку через стосунок до чогось; найчастіше утворений від іменника. Не має ступенів порівняння.' },
			predicative: { name: 'Присудкове слово', text: 'Вживається як головний член речення без дієслова, зазвичай про стан або потребу.' },
			diminutive: { name: 'Зменшувальна форма', text: 'Форма, що надає слову значення малого або пестливого. В українській мові такі форми дуже поширені.' },
			augmentative: { name: 'Збільшувальна форма', text: 'Форма, що надає слову значення великого, сильного або грубого.' },
			derived: { name: 'Похідне слово', text: 'Слово, утворене від цього за допомогою префікса, суфікса чи іншого слова, часто з власним значенням.' },
			'same-root': { name: 'Спільнокореневе слово', text: 'Слово з тим самим коренем, носієм значення, хоч жодне з двох не утворене від іншого.' },
			colloquial: { name: 'Розмовне', text: 'Уживається в повсякденному мовленні, а не в офіційних текстах.' },
			dialectal: { name: 'Діалектне', text: 'Уживається в окремих регіонах, а не всюди в літературній мові.' },
			dated: { name: 'Застаріле', text: 'Колись було звичним і ще часом трапляється, але звучить старомодно.' },
			archaic: { name: 'Архаїчне', text: 'Вийшло із загального вжитку, але ще зрозуміле; трапляється в давніх текстах і в текстах, стилізованих під давнину.' },
			figurative: { name: 'Переносне значення', text: 'Не пряме значення: слово вжито як образ.' },
			slang: { name: 'Сленг', text: 'Дуже неформальні слова, що їх уживають у певному колі людей: за фахом, віком чи захопленням.' },
			surzhyk: { name: 'Суржик', text: 'Суміш української та російської: трапляється в повсякденному мовленні, але не належить до літературної мови.' }
		},
		headForms: {
			genitive: 'родовий відмінок', plural: 'множина', genitivePlural: 'родовий множини',
			relatedAdjective: 'прикметник', relatedAdverb: 'прислівник', relatedNoun: 'іменник',
			perfectivePartner: 'пара доконаного виду', imperfectivePartner: 'пара недоконаного виду',
			feminineForm: 'жіноча форма', masculineForm: 'чоловіча форма', also: 'також',
			diminutive: 'зменшувальна форма', augmentative: 'збільшувальна форма', comparative: 'вищий ступінь',
			superlative: 'найвищий ступінь', uppercase: 'велика літера', lowercase: 'мала літера'
		},
		otherForms: {
			infinitive: 'інфінітив', presentAdverbial: 'дієприслівник теперішнього часу',
			pastAdverbial: 'дієприслівник минулого часу', impersonalPast: 'безособова форма на -но, -то',
			presentActive: 'активний дієприкметник теперішнього часу',
			pastActive: 'активний дієприкметник минулого часу',
			presentPassive: 'пасивний дієприкметник теперішнього часу',
			pastPassive: 'пасивний дієприкметник минулого часу'
		},
		// The commonest tags that are no term of their own. The rest of
		// Wiktionary's 200-odd tags stay in English, as the meanings do.
		tags: {
			rare: 'рідкісне', uncommon: 'рідковживане', obsolete: 'вийшло з ужитку', historical: 'історичне',
			literary: 'книжне', poetic: 'поетичне', informal: 'неформальне', vulgar: 'вульгарне',
			derogatory: 'зневажливе', pejorative: 'зневажливе', taboo: 'табуйоване', offensive: 'образливе', 'highly-offensive': 'вкрай образливе',
			slur: 'образа', 'ethnic-slur': 'етнічна образа', 'religious-slur': 'релігійна образа',
			proscribed: 'позанормативне', nonstandard: 'позанормативне', regional: 'регіональне', Southwestern: 'південно-західне', Canadian: 'канадське', archaic: 'архаїчне', dialectal: 'діалектне',
			Internet: 'інтернет-мова', endearing: 'пестливе', euphemistic: 'евфемізм', childish: 'дитяче',
			sometimes: 'іноді', 'gender-neutral': 'гендерно нейтральне', humorous: 'жартівливе', ironic: 'іронічне',
			neologism: 'неологізм', abbreviation: 'скорочення', literally: 'буквально', idiomatic: 'ідіома',
			usually: 'зазвичай', often: 'часто', broadly: 'у ширшому значенні', reflexive: 'зворотне',
			present: 'теперішній час', past: 'минулий час', future: 'майбутній час',
			active: 'активний стан', passive: 'пасивний стан'
		}
	},
	review: {
		open: 'Картки',
		help: {
			open: 'Як працюють картки',
			close: 'Закрити',
			title: 'Як працюють картки',
			intro: 'На кожній картці українське слово. Згадайте його значення, покажіть відповідь і скажіть, чи знали ви його.',
			sections: [
				{ heading: '«Ще раз» і «Добре»', body: ['Натисніть «Добре», якщо згадали, хай і не одразу, і «Ще раз», якщо ні. Час над кожною кнопкою показує, коли картка повернеться. Нові слова спершу показуються зі значенням. На телефоні натисніть картку, щоб побачити відповідь, а тоді змахніть її ліворуч («Ще раз») або праворуч («Добре»).'] },
				{ heading: 'Коли картка повертається', body: ['Незадовго до того, як ви забули б слово: спершу через дні, далі через тижні й місяці. Складні слова повертаються раніше.'] },
				{ heading: 'Коли карток багато', body: ['Вони йдуть раундами по 20. Поки на повторення чекає понад 50 карток, нові слова не з’являються. Зупинитися можна будь-коли: ваші відповіді збережуться.'] },
				{ heading: 'Введення відповіді', body: ['Добре знайомі слова перевіряються навпаки: ви бачите значення і вводите слово, кирилицею або латиницею. Це можна вимкнути під колодами.'] },
				{ heading: 'На слух', body: ['Нові слова звучать, щойно з’являються. Добре знайомі іноді перевіряються лише на слух. Натисніть «Зараз без звуку», щоб до кінця раунду бачити слова, або гучномовець, щоб вимкнути звук.'] },
				{ heading: 'Колоди', body: ['Нові слова беруться з позначених колод. Слова, які ви почали вчити, повертаються й далі, позначено колоду чи ні. Щоб їх зупинити, призупиніть колоду в її меню.'] },
				{ heading: 'Без інтернету', body: ['Якщо ви вже відкривали картки онлайн, вони відкриються й без інтернету: приблизно на тиждень уперед, але без записів вимови. Якщо ви ввійшли, відповіді потраплять до вашого облікового запису, коли з’явиться з’єднання.'] }
			],
			more: 'Докладніше про FSRS:',
			moreLink: 'алгоритм від проєкту Open Spaced Repetition (англійською)'
		},
		imports: { deck: 'Імпортувати колоду', list: 'Імпортувати до списку' },
		openDue: (n) => `Картки: ${counted(n, 'слово', 'слова', 'слів')} на повторення`,
		goal: {
			label: 'Мета на тиждень',
			none: 'Немає',
			hint: 'Днів на тиждень. Пропущений день нічого не забирає.',
			plan: 'Ваш план',
			planExample: 'Коли п’ю ранкову каву',
			planHint: 'Коли й де ви займатиметеся, своїми словами.',
			estimate: (answers, minutes) =>
				`Приблизно ${counted(answers, 'повторення', 'повторення', 'повторень')} на день через три місяці (${counted(minutes, 'хвилина', 'хвилини', 'хвилин')}).`,
			thisWeek: 'Цього тижня',
			ofDays: (n, goal) => `${n} з ${counted(goal, 'дня', 'днів', 'днів')}`,
			met: (goal) => `Мету досягнуто: ${counted(goal, 'день', 'дні', 'днів')}`,
			week: (n, goal) =>
				n >= goal
					? `Цього тижня: ${counted(n, 'день', 'дні', 'днів')}, мету досягнуто`
					: `Цього тижня: ${n} з ${counted(goal, 'дня', 'днів', 'днів')}`,
			practised: 'Дні занять',
			thisMonth: 'із заняттями цього місяця',
			noneThisMonth: 'Цього місяця занять ще не було',
			set: 'Поставити мету на тиждень',
			settings: 'Налаштування мети'
		},
		reminder: {
			heading: 'Нагадування в календарі',
			time: 'Час нагадування',
			file: 'Додати до календаря',
			google: 'Google Календар',
			hint: 'Повторюється щотижня, а ваш план буде в примітці. Щоб вимкнути, видаліть подію в календарі.',
			event: 'Картки з української'
		},
		offline: {
			works: 'Інтернету немає, але картки працюють.',
			none: 'Інтернету немає, а карток із позначених колод у цьому браузері не збережено. Відкрийте картки один раз, коли буде з’єднання, і в браузері збережеться запас приблизно на тиждень.',
			later: 'Відповіді потраплять до вашого облікового запису, коли з’явиться з’єднання.',
			here: 'Відповіді зберігаються в цьому браузері.',
			send: 'Зберегти відповіді в обліковому записі',
			open: 'Відкрити картки онлайн'
		},
		practise: 'Тренувати ці слова',
		practiseCommon: 'Тренувати ці слова на картках',
		nextRound: (n) => `Далі: ${counted(n, 'картка', 'картки', 'карток')}`,
		aboutMinutes: (n) => `приблизно ${counted(n, 'хвилина', 'хвилини', 'хвилин')}`,
		inAll: (n) => `усього ${n}`,
		newAmong: (n) => `нових: ${n}`,
		doneToday: (done, left) => `Сьогодні зроблено ${done} · залишилося ${left}`,
		start: 'Почати',
		nothingToday: 'На сьогодні повторювати більше нічого.',
		held: (n, limit) => `Нові слова (${n}) чекають, доки на повторення не залишиться ${limit} карток або менше.`,
		learnNow: 'Вчити нові слова вже зараз',
		noWords: 'Щоб почати, збережіть кілька слів або позначте колоду найуживаніших слів.',
		pastDecks: 'За тестом на рівень, ви знаєте всі найуживаніші слова, для яких у нас є картки. Зберігайте слова, що трапляються вам під час читання, і вони стануть вашими картками.',
		pastDecksText: 'Знайти нові слова у власному тексті',
		newFrom: 'Звідки брати нові слова',
		newFromNote: 'Слова, які ви почали вчити, повертаються, навіть якщо зняти позначку з їхньої колоди.',
		ofTotal: (n, total) => `${n} з ${total}`,
		keyKnown: 'засвоєно',
		keyLearning: 'вивчається',
		pace: {
			heading: 'Ваш темп',
			lead: (n, perWeek, basis) =>
				`${n} нових слів на день, ${
					basis === 'lately' ? `якщо займатися ${perWeek} дн. на тиждень, як останнім часом`
					: basis === 'goal' ? `якщо займатися ${perWeek} дн. на тиждень, як ви запланували`
					: 'якщо займатися щодня'
				}:`,
			begun: (n, total) => `Розпочато ${n} з ${total} найуживаніших слів.`,
			mark: (count) => String(count),
			done: 'готово',
			never: 'не за цього темпу',
			none: 'Без нових слів на день найуживаніші слова лишаються, де були.',
			allBegun: (total) => `Усі ${total} найуживаніших слів розпочато.`,
			reached: (count, when) => `${count}: ${when}`
		},
		habit: {
			heading: 'Звичка',
			toggle: 'Мета, план, нагадування й відповіді',
			days: (n) => `${n} дн. на тиждень`,
			noGoal: 'Без мети на тиждень',
			typingOn: 'введення слів увімкнено',
			typingOff: 'введення слів вимкнено',
			soundOn: 'звук увімкнено',
			soundOff: 'звук вимкнено'
		},
		savedScope: {
			heading: 'Які збережені слова',
			all: 'Усі збережені слова',
			list: (name) => `Список: ${name}`
		},
		deckMenu: (name) => `Більше: ${name}`,
		pause: 'Призупинити повторення',
		pauseNote: (n) =>
			`Розпочаті слова цієї колоди (${n}) не повторюватимуться, доки ви її не відновите, хіба що вони є і в іншій колоді.`,
		resume: 'Відновити повторення',
		resumeShort: 'Відновити',
		paused: 'Призупинено',
		showWords: 'Показати слова',
		deck: {
			saved: 'Збережені слова',
			'common-500': 'Найуживаніші слова 1–500',
			'common-1000': 'Найуживаніші слова 501–1000',
			'common-2000': 'Найуживаніші слова 1001–2000',
			'common-3000': 'Найуживаніші слова 2001–3000',
			'common-5000': 'Найуживаніші слова 3001–5000'
		},
		row: {
			saved: 'Ваші збережені слова',
			'common-500': 'Перші 500',
			'common-1000': 'Наступні 500',
			'common-2000': 'Ще 1000 після них',
			'common-3000': 'До 3000',
			'common-5000': 'До 5000'
		},
		commonHeading: 'Найуживаніші слова',
		known: (n) => `засвоєно: ${n}`,
		learningCount: (n) => `вивчається: ${n}`,
		toGo: (n) => `залишилося: ${n}`,
		notStarted: 'Ще не розпочато',
		onlyList: (name) => `Лише колода «${name}».`,
		allDecks: 'Тренувати всі колоди',
		newPerDay: 'Нових слів на день',
		show: 'Показати відповідь',
		newWord: 'Нове слово',
		gotIt: 'Зрозуміло',
		again: 'Ще раз',
		good: 'Добре',
		keys: {
			action: {
				show: 'Показати відповідь, далі «Добре»',
				again: 'Ще раз',
				good: 'Добре',
				replay: 'Відтворити запис',
				undo: 'Скасувати'
			},
			hint: 'Клацніть клавішу, щоб змінити її.',
			press: 'Натисніть нову клавішу або Esc, щоб залишити стару.',
			reset: 'Повернути звичні клавіші',
			change: (action, key) => `${action}: ${key}. Змінити клавішу`
		},
		heatmap: {
			thisMonth: 'Цього місяця',
			bestMonth: 'Найкращий місяць',
			average: 'У середньому за день',
			learned: 'Днів із заняттями',
			days: (n) => counted(n, 'день', 'дні', 'днів'),
			cards: (n) => (Number.isInteger(n) ? counted(n, 'картка', 'картки', 'карток') : `${n} картки`),
			reviewed: (n, when) => `${counted(n, 'повторення', 'повторення', 'повторень')}: ${when}`,
			none: (when) => `Без повторень: ${when}`,
			practised: (when) => `Заняття: ${when}`,
			due: (n, when) => `${counted(n, 'картка', 'картки', 'карток')} на повторення: ${when}`,
			noneDue: (when) => `Нічого на повторення: ${when}`,
			less: 'Менше',
			more: 'Більше',
			dueLegend: 'Заплановано',
			label: (total, days) =>
				`Повторення за днями за останні вісім місяців і картки на наступні два: повторень ${total}, днів ${days}.`
		},
		undo: 'Скасувати',
		undone: 'Відповідь скасовано',
		openWord: 'Відкрити у словнику',
		recall: {
			heading: 'Відповіді',
			setting: 'Вводити слова, які ви добре знаєте',
			settingNote: 'Показується значення, а ви вводите українське слово, потім його форму в реченні.',
			inUkrainian: 'Українською:',
			typeWord: 'Надрукуйте слово',
			typeForm: 'Слово в тій формі, якої потребує речення',
			latin: 'Можна й латиницею.',
			close: 'Майже: перевірте написання і спробуйте ще раз.',
			formAsk: 'Тепер форма, якої потребує це речення.',
			formIs: (name) => `Слово правильне, форма інша. Речення потребує форми: ${name}.`,
			formLook: 'Слово правильне, форма інша. Яка саме, підкажуть слова довкола пропуску.',
			youTyped: 'Ви надрукували',
			dontKnow: 'Не знаю',
			check: 'Перевірити',
			firstLetter: 'Показати першу літеру',
			chooseFour: 'Вибрати з чотирьох',
			pick: 'Виберіть слово',
			startsWith: (letter) => `Починається на ${letter}`,
			gap: 'пропуск'
		},
		sound: {
			label: 'Звук',
			setting: 'Озвучувати слова',
			settingNote: 'Нове слово звучить, щойно з’являється, а добре знане іноді перевіряється лише на слух.',
			ask: 'Послухайте. Що це означає?',
			notNow: 'Зараз без звуку'
		},
		left: (n) => `ще ${n}`,
		end: 'Зупинити',
		loading: 'Завантаження карток…',
		loadFailed: 'Не вдалося завантажити картки. Перевірте з’єднання і спробуйте ще раз.',
		retry: 'Спробувати ще раз',
		done: 'На зараз усе',
		remembered: (n, words) => `Ви згадали ${n} з ${counted(words, 'слова', 'слів', 'слів')}`,
		lookAgain: 'Варто переглянути ще раз:',
		another: (n) => `Ще ${n}`,
		keepGoing: 'Продовжити',
		stopHere: 'Досить',
		next: (when) => `Наступна картка через ${when}.`,
		backIn: (when) => `через ${when}`,
		nextAfterRound: (when) => `На зараз це всі картки. Наступна буде через ${when}.`,
		backToDecks: 'Назад до колод',
		span: {
			min: (n) => `${n} хв`,
			h: (n) => `${n} год`,
			d: (n) => `${n} дн`,
			mo: (n) => `${n} міс`,
			y: (n) => `${n} р`
		}
	},
	phrases: {
		place: (n, total) => `Перші фрази · ${n} з ${total}`,
		group: {
			hello: 'Вітання й прощання',
			thanks: 'Подяка й вибачення',
			'yes-no': '«Так», «ні» та «як справи?»',
			meeting: 'Знайомство',
			'out-and-about': 'У місті та побажання',
			family: 'Для рідних і коханих'
		},
		lead: 'Послухайте фразу, трохи зачекайте й повторіть її вголос. Коли будете готові, потренуйтеся.',
		playAll: 'Прослухати всі',
		stopAll: 'Зупинити',
		practise: (n) => `Тренувати ${counted(n, 'фразу', 'фрази', 'фраз')}`,
		made: 'Фрази без запису читає комп’ютерний голос.',
		voice: 'Фрази без запису читає український голос вашого браузера, якщо він є.',
		noVoice: 'У вашому браузері немає українського голосу, тому фрази без запису прослухати тут не можна.',
		groups: 'Усі фрази',
		practised: 'потреновано',
		onward: 'Готові йти далі?',
		letters: 'Вивчити літери',
		words: 'Вивчити перші слова',
		ask: 'Що це означає?',
		show: 'Показати фразу',
		back: 'Назад до списку',
		score: (right, total) => `З першого разу правильно: ${right} з ${total}.`,
		next: (group) => `Далі: ${group}`,
		again: 'Час потренувати ці фрази ще раз. Цього разу скажіть кожну з пам’яті.',
		dueMark: 'потренувати ще раз',
		returns: (days) =>
			`Потренуйте ці фрази знову ${days === 1 ? 'завтра' : `через ${counted(days, 'день', 'дні', 'днів')}`}. Нагадування буде на сторінці навчання та на сторінці пошуку.`,
		finished: 'Це було останнє повторення. Повертайтеся до цих фраз, коли захочете.',
		remind: 'Потренуйте перші фрази ще раз',
		groupsDue: (n) => `${counted(n, 'група', 'групи', 'груп')} на повторення`
	},
	offlinePhrases: {
		title: 'Фрази, діалоги й теми',
		works: 'Інтернету немає, але ці сторінки працюють.',
		all: 'Усі фрази, діалоги й теми',
		open: 'Відкрити цю сторінку онлайн',
		voice: 'Для записів потрібен інтернет. Без нього фрази й слова читає український голос вашого пристрою, якщо він є.',
		noVoice: 'Для записів потрібен інтернет, а українського голосу, який читав би фрази й слова без нього, на вашому пристрої немає.',
		silent: 'Озвучення цього діалогу в цьому браузері не збережено.'
	},
	dialogues: {
		place: (n, total) => `${n} з ${total}`,
		name: {
			cafe: 'У кав’ярні',
			shop: 'У магазині',
			directions: 'Як пройти?',
			meeting: 'Знайомство',
			doctor: 'У лікаря',
			grandma: 'Дзвінок до бабусі',
			taxi: 'У таксі',
			flat: 'Оренда квартири',
			repair: 'Немає гарячої води',
			parcel: 'Отримання посилки',
			office: 'У ЦНАПі'
		},
		scene: {
			cafe: 'Ви замовляєте каву й щось до неї.',
			shop: 'Ви купуєте яблука, хліб і молоко.',
			directions: 'Ви питаєте в перехожого, як дійти до вокзалу.',
			meeting: 'Ви знайомитеся з Мартою. Вона приблизно вашого віку.',
			doctor: 'У вас болить горло, і ви прийшли до лікаря.',
			grandma: 'Ви телефонуєте бабусі, щоб дізнатися, як вона.',
			taxi: 'Ви їдете на таксі до свого нового дому.',
			flat: 'Ви оглядаєте квартиру й розпитуєте про оренду.',
			repair: 'Ви телефонуєте власниці квартири, бо щось зламалося.',
			parcel: 'Ви забираєте посилку у відділенні.',
			office: 'Ви реєструєте місце проживання й заповнюєте заяву.'
		},
		tip: {
			cafe: '«Мені каву» — звичний спосіб щось замовити. Те, що ви просите, стоїть у знахідному відмінку: не «кава», а «каву».',
			shop: '«Будь ласка» тут має два значення: так кажуть, коли просять і коли щось подають.',
			directions: '«Хвилин десять» означає «приблизно десять хвилин». Якщо число стоїть першим, «десять хвилин», то це просто десять хвилин.',
			meeting: 'Марта каже «ти», як часто роблять ровесники. До старших, незнайомих і в офіційних розмовах звертайтеся на «ви». Підставте своє ім’я та країну; після «з» вона стоїть у родовому відмінку: Канада, «з Канади».',
			doctor: '«Перший поверх» — це той, що на рівні вулиці: в Україні поверхи рахують від нього.',
			grandma: 'Коли ми до когось звертаємося, слово стоїть у кличному відмінку: бабуся — «бабусю!», мама — «мамо!», тато — «тату!». До своєї бабусі здебільшого звертаються на «ти», хоча в деяких родинах — на «ви». З бабусею коханої людини починайте з «ви».',
			taxi: '«Під’їзд» — це вхід до багатоквартирного будинку. У довгому будинку їх кілька, і кожен має номер, тому водії та кур’єри питають, який саме ваш.',
			flat: '«Комунальні» — це скорочення від «комунальні послуги»: опалення, вода, електроенергія тощо. Ціну часто називають без них, тому запитайте, що до неї входить.',
			repair: 'Після «немає» іменник стоїть у родовому відмінку: гаряча вода, «немає гарячої води». Так само кажуть «немає світла» та «немає газу».',
			parcel: '«Накладна» — це документ на посилку, а за її номером посилку відстежують. Замість «Сміт» назвіть своє прізвище.',
			office: 'ЦНАП — це Центр надання адміністративних послуг. Які документи потрібні, залежить від вашої ситуації, тому запитайте про це в самому центрі, перш ніж іти.'
		},
		other: { cafe: 'Бариста', shop: 'Продавець', directions: 'Перехожий', meeting: 'Марта', doctor: 'Лікар', grandma: 'Бабуся', taxi: 'Водійка', flat: 'Власниця', repair: 'Власниця', parcel: 'Працівниця', office: 'Працівниця' },
		you: 'Ви',
		lead: 'Послухайте розмову, а тоді скажіть свої репліки з пам’яті.',
		unchecked: 'Ці діалоги написав і перевірив штучний інтелект. Носій мови їх ще не перевіряв.',
		report: 'Повідомити про помилку',
		playAll: 'Прослухати діалог',
		stopAll: 'Зупинити',
		voice: 'Репліки читає комп’ютерний голос.',
		practise: 'Тренувати свою роль',
		practised: 'потреновано',
		all: 'Усі діалоги',
		ask: 'Що ви скажете?',
		hint: 'Скажіть це вголос українською, а тоді перевірте.',
		show: 'Показати репліку',
		knew: 'Мені вдалося',
		notYet: 'Ще ні',
		wording: 'Можна сказати й інакше. Чи вдалося вам передати зміст?',
		back: 'Назад до діалогу',
		done: 'Ви сказали всі свої репліки',
		score: (right, total) => `З першого разу: ${right} з ${total}.`,
		missed: 'Варто переглянути ще раз',
		next: (name) => `Далі: ${name}`,
		again: 'Час потренувати цей діалог ще раз. Перш ніж слухати, перевірте, що ви пам’ятаєте.',
		dueMark: 'потренувати ще раз',
		returns: (days) =>
			`Потренуйте цей діалог знову ${days === 1 ? 'завтра' : `через ${counted(days, 'день', 'дні', 'днів')}`}. Нагадування буде на сторінці навчання.`,
		finished: 'Це було останнє повторення. Повертайтеся до цього діалогу, коли захочете.',
		remind: 'Потренуйте діалоги ще раз'
	},
	moving: {
		lead: 'П’ять ситуацій із ваших перших тижнів в Україні. У кожній спершу візьміть участь у розмові, а тоді потренуйтеся розуміти, що вам відповідають.',
		done: (n, total) => `Виконано ${n} з ${total}`,
		conversation: 'Розмова',
		replies: 'Розуміння відповідей',
		start: (what) => `Почати: ${what}`,
		next: (what) => `Далі: ${what}`,
		repeat: (what) => `Повторити: ${what}`,
		finished: 'Ви пройшли всі п’ять ситуацій. Коли настане час щось повторити, ви побачите це тут.',
		repliesOf: (name) => `${name}, відповіді`,
		useful: 'Також стане в пригоді',
		phrases: 'Перші фрази',
		topic: (name) => `Слова: ${name}`,
		rules: 'Ця сторінка вчить мови, а не правил. Які документи потрібні, запитайте в самій установі.',
		place: (n, total) => `Переїзд до України · ${n} з ${total}`,
		repliesLead: 'Ви ставите запитання й чуєте одну з трьох відповідей. Виберіть, що вона означає.',
		willAsk: 'Що ви запитаєте',
		begin: 'Почати слухати',
		readFirst: 'Спершу прочитати відповіді',
		youAsk: 'Ви питаєте',
		hear: 'Прослухати відповідь',
		whatSaid: 'Що означає відповідь?',
		inWriting: 'Показати текст',
		keys: 'Клавіші: 1–3 — вибрати відповідь, R — прослухати її, Enter — далі.',
		back: 'Назад до запитань',
		returns: (days) =>
			`Повторіть ці відповіді ${days === 1 ? 'завтра' : `через ${counted(days, 'день', 'дні', 'днів')}`}. Ми позначимо їх на сторінці «Переїзд до України».`,
		all: 'Усі п’ять ситуацій'
	},
	topics: {
		name: {
			cafe: 'У кав’ярні',
			cooking: 'Готуємо вечерю',
			market: 'На ринку',
			town: 'У місті',
			journey: 'Подорож поїздом',
			home: 'Удома',
			clothes: 'Одяг',
			family: 'Родинне свято',
			work: 'Робочий день',
			study: 'На уроці',
			walk: 'Погода й прогулянка',
			doctor: 'У лікаря'
		},
		lead: 'Десять корисних слів для кожної повсякденної ситуації. Почніть із тієї, яка вам потрібна.',
		listLead: 'Послухайте слово, трохи зачекайте й повторіть його вголос. Коли будете готові, потренуйтеся.',
		place: (n, total) => `${n} з ${total}`,
		kept: (n, total) => (n === total ? `Збережено всі ${total}` : `Збережено ${n} з ${total}`),
		practise: (n) => `Тренувати ${counted(n, 'слово', 'слова', 'слів')}`,
		add: (n, total) => (n === total ? `Додати всі ${n} до карток` : `Додати ще ${counted(n, 'слово', 'слова', 'слів')} до карток`),
		cards: 'Тренувати на картках',
		show: 'Показати слово',
		say: 'Сказати слова з пам’яті',
		keep: 'Додайте ці слова до карток, і кожне повернеться незадовго до того, як ви могли б його забути.',
		keeping: 'Ці слова є у ваших картках: кожне повертається незадовго до того, як ви могли б його забути.',
		voice: 'Слова без запису читає український голос вашого браузера, якщо він є.',
		noVoice: 'У вашому браузері немає українського голосу, тому слова без запису прослухати тут не можна.',
		dialogue: (name) => `Діалог: ${name}`,
		full: 'Список збережених слів заповнено. Вилучіть деякі, щоб додати ці.'
	},
	numbers: {
		name: {
			'to-20': 'Числа від 0 до 20',
			'to-1000': 'Числа до 1000',
			days: 'Дні тижня',
			months: 'Місяці',
			dates: 'Дати',
			time: 'Котра година?',
			prices: 'Ціни'
		},
		scene: {
			'to-20': 'один, два, три…',
			'to-1000': 'двадцять, сто, тисяча…',
			days: 'понеділок, вівторок, середа…',
			months: 'січень, лютий, березень…',
			dates: 'п’яте березня, 05.03',
			time: 'пів на восьму, 7:30',
			prices: 'двадцять одна гривня, 21 ₴'
		},
		title: {
			'to-20': 'Українські числа від 0 до 20',
			'to-1000': 'Українські числа до 1000',
			days: 'Дні тижня українською',
			months: 'Назви місяців українською',
			dates: 'Як називати дати українською',
			time: 'Як сказати українською, котра година',
			prices: 'Ціни українською'
		},
		description: {
			'to-20': 'Українські числа від 0 до 20 з наголосами й записом латинкою. Послухайте кожне, а тоді потренуйтеся: почуйте число й запишіть його цифрами.',
			'to-1000': 'Українські десятки й сотні до тисячі та як їх поєднувати. Послухайте кожне число, а тоді потренуйтеся: почуйте його й запишіть цифрами.',
			days: 'Дні тижня українською з наголосами й записом латинкою, як сказати «у понеділок», і коротка вправа на слух.',
			months: 'Дванадцять місяців українською з наголосами й записом латинкою, як сказати «у січні», і коротка вправа на слух.',
			dates: 'Як називати дати українською: яке число — «п’яте березня», коли — «п’ятого березня». З короткою вправою на слух.',
			time: 'Як спитати й сказати українською, котра година: повні години, «пів на», «чверть на» й «за чверть». Почуйте час і запишіть його цифрами.',
			prices: 'Ціни українською: як спитати, скільки це коштує, і коли казати «гривня», «гривні» чи «гривень». Почуйте ціну й запишіть її цифрами.'
		},
		lead: 'Послухайте, а тоді потренуйтеся: ви чуєте число, дату, час або ціну й відповідаєте.',
		part: {
			numbers: 'Від 0 до 20',
			tens: 'Десятки',
			hundreds: 'Сотні',
			week: 'Дні тижня',
			'on-day': 'У який день?',
			around: 'Запитання й відповіді',
			months: 'Місяці',
			'in-month': 'У якому місяці?',
			ordinals: 'Числа місяця',
			dates: 'Повні дати',
			hours: 'Години',
			clock: 'Запитання й відповіді',
			prices: 'Ціни',
			paying: 'Оплата'
		},
		tips: {
			'to-20': [
				'Числа від 11 до 19 закінчуються на «-надцять», і наголос завжди падає на «на»: 5 — «п’ять», 15 — «п’ятнадцять».',
				'«Один» і «два» змінюються за родами: «один стіл», «одна книга», «одне вікно»; «два столи», «дві книги».'
			],
			'to-1000': [
				'Спершу називають сотні, потім десятки й одиниці, без сполучника «і»: 352 — «триста п’ятдесят два».',
				'Дві назви десятків утворено не так, як інші: 40 — «сорок», 90 — «дев’яносто».',
				'Деякі числа легко сплутати на слух: 12 — «дванадцять», а 20 — «двадцять»; 15 — «п’ятнадцять», а 50 — «п’ятдесят».'
			],
			days: [
				'Тиждень починається з понеділка, а назви днів пишуть з малої літери.',
				'Три назви походять від чисел: «вівторок» — другий день, «четвер» — четвертий, «п’ятниця» — п’ятий. «Середа» — це середина тижня.',
				'На запитання «коли?» відповідають із прийменником «у» або «в». Назви на «-а» та «-я» при цьому змінюються: «середа» — «у середу» (наголос переходить на перший склад), «п’ятниця» — «у п’ятницю».'
			],
			months: [
				'Українські назви місяців — питомі слова. «Листопад» — це коли опадає листя, «липень» походить від слова «липа», а «серпень» — від слова «серп».',
				'На запитання «коли?» відповідають із прийменником «у» або «в» і закінченням «-і»: «у січні». «Лютий» змінюється як прикметник: «у лютому».'
			],
			dates: [
				'День називають порядковим числівником, а місяць стоїть у родовому відмінку: «п’яте березня».',
				'На запитання «коли?» відповідають без прийменника, у родовому відмінку: «п’ятого березня».',
				'Якщо в назві дня два слова, змінюється лише останнє: «двадцять четверте», «двадцять четвертого».',
				'Цифрами спершу пишуть день, а потім місяць: 05.03 — це п’яте березня.'
			],
			time: [
				'Годину називають порядковим числівником: «сьома година». Слово «година» часто пропускають: 7:20 — «сьома двадцять».',
				'«Пів на восьму» — це 7:30, а «чверть на восьму» — 7:15. Про 7:15 кажуть також «чверть по сьомій».',
				'На запитання «о котрій?» відповідають із прийменником «о» (перед «одинадцятій» — «об»): «о сьомій». Перед «пів на» теж ставлять «о»: «о пів на восьму».',
				'У розкладах час вказують у 24-годинному форматі: 18:00 — «вісімнадцята».'
			],
			prices: [
				'Форма слова залежить від числа: 1 «гривня», 2, 3 і 4 «гривні», 5 і більше «гривень».',
				'Важить останнє слово числа: 21 «гривня», 34 «гривні». Але після 11–14 — «гривень».',
				'«Гривня» — жіночого роду, тому «одна гривня» і «дві гривні». У магазинах пишуть «₴» або «грн».'
			]
		},
		grammar: 'Докладніше про лічбу',
		practise: (n) => `Тренувати ${n}`,
		byEar: 'Запитувати на слух',
		ask: {
			number: 'Яке це число? Запишіть його цифрами.',
			time: 'Котра година? Запишіть час цифрами, наприклад 7:30 або 730.',
			price: 'Скільки гривень? Запишіть цифрами.',
			pick: 'Що це означає?'
		},
		show: 'Показати слова',
		unread: { number: 'Запишіть число цифрами, наприклад 25.', time: 'Запишіть час цифрами, наприклад 7:30.' },
		back: 'Назад до списку',
		again: 'Час потренувати це ще раз.',
		returns: (days) =>
			`Потренуйте це знову ${days === 1 ? 'завтра' : `через ${counted(days, 'день', 'дні', 'днів')}`}. Нагадування буде на сторінці навчання.`,
		finished: 'Це було останнє повторення. Повертайтеся сюди, коли захочете.',
		remind: 'Потренуйте числа ще раз',
		made: 'Те, що не має запису, читає комп’ютерний голос.',
		voice: 'Те, що не має запису, читає український голос вашого браузера, якщо він є.',
		noVoice: 'У вашому браузері немає українського голосу, тому те, що не має запису, прослухати тут не можна. У вправі воно буде написане.',
		unchecked: 'Цю сторінку написав і перевірив штучний інтелект. Носій мови її ще не перевіряв.'
	},
	stress: {
		lead: 'В українських текстах наголос зазвичай не позначають, а падати він може на будь-який склад. Прочитайте слово, натисніть голосну, яку б ви наголосили, і перевірте себе.',
		start: 'Тренувати десять слів',
		sound: 'Відтворювати запис після відповіді',
		know: 'Варто знати',
		knowMoves: 'Багато іменників мають рухомий наголос: у деяких формах він переходить на інший склад.',
		knowStays: 'В інших він лишається на місці.',
		knowMeaning: 'Іноді два слова різняться лише наголосом: за́мок стоїть на горі, а замо́к висить на дверях.',
		kept: 'Спершу нові слова беруться з ваших карток, а потім — зі списку найуживаніших. Те, у чому ви помилилися, наступного разу буде на початку.',
		ask: 'Натисніть наголошену голосну',
		vowel: (letter, n, total) => `${letter}, голосна ${n} з ${total}`,
		formOf: { plural: 'множина слова', accusative: 'знахідний відмінок слова' },
		moves: 'Наголос переходить:',
		stays: 'Наголос лишається:',
		both: 'Правильні обидва варіанти:',
		keys: (vowels) => `Клавіші 1–${vowels} обирають голосну; Enter веде далі.`,
		back: 'Завершити'
	},
	alike: {
		lead: 'Якщо ви знаєте російську чи польську, багато українських слів вам уже знайомі. А ці можуть збити з пантелику: вони схожі на відомі вам слова, але означають інше.',
		know: 'Я знаю',
		lang: { ru: 'російську', pl: 'польську' },
		all: (n) => `Усі слова: ${n}`,
		ask: 'Що означає виділене слово?',
		inLang: { ru: 'Російською', pl: 'Польською' },
		means: 'означає',
		alsoMeans: 'означає також',
		say: 'Українською це',
		more: 'Інші оманливо схожі слова',
		saveHint: 'Збережіть слово закладкою, і картки нагадають вам його.',
		unchecked: 'Значення перевірено за Вікісловником. Речення написав і перевірив штучний інтелект. Носій мови їх ще не перевіряв.'
	},
	fromHome: {
		lead: 'Ви чули українську змалку, тож знаєте більше, ніж здається. Бракує здебільшого літер і правопису, а не самої мови.',
		steps: 'З чого почати',
		step: {
			letters: { name: 'Вивчіть літери', text: 'Ви знаєте, як звучать слова, тож 33 літери запам’ятаються швидко.' },
			listen: { name: 'Послухайте оповідання, а тоді прочитайте', text: 'Натисніть «Спершу послухати», і текст з’явиться після запису.' },
			family: { name: 'Прочитайте те, що й так кажете', text: 'Розмова в гостях у бабусі, записана репліка за реплікою.' },
			spelling: { name: 'Почуйте й напишіть', text: 'Послухайте слово, напишіть його й дізнайтеся, на які літери зважати.' },
			cases: { name: 'Дізнайтеся, чому ви так кажете', text: 'Ви не замислюючись кажете «до ма́ми», а не «до ма́ма». Чому саме так, пояснюють сім відмінків.' }
		},
		words: 'Слова з дому',
		wordsLead: 'Родини бережуть слова, які привезли із собою. Регіональне слово — не помилка. Ось що ви могли чути вдома і як кажуть по всій Україні.',
		heard: 'Удома',
		across: 'По всій Україні',
		part: {
			family: 'Родина й люди', food: 'Їжа й кухня', house: 'Дім, одяг і місто', everyday: 'Щоденні слова',
			older: 'Давніший правопис', russian: 'З російської', english: 'З англійської'
		},
		partNote: {
			family: '', food: '', house: '', everyday: '',
			older: 'Так писали за правописом 1928 року. 1933-го радянська влада його змінила, а багато родин за кордоном писали по-старому.',
			russian: 'Суміш української з російською називають суржиком. Так говорить багато людей, але на письмі та в офіційній розмові вживайте українське слово.',
			english: 'Ці слова українці в Канаді утворили від англійських. В Україні їх можуть не зрозуміти.'
		},
		is: {
			region: ' — слово, яке частіше чути в окремих регіонах.', older: ' — давніше написання, яке досі бережуть деякі родини за кордоном.',
			russian: ' — слово з російської.', english: ' — слово з англійської.'
		},
		instead: { region: 'По всій Україні кажуть', older: 'Тепер пишуть', russian: 'Українською:', english: 'В Україні кажуть' },
		more: 'Інші слова з дому',
		unchecked: 'Список склав і перевірив штучний інтелект. Носій мови його ще не перевіряв. У вашій родині слово могли вживати інакше.'
	},
	spelling: {
		lead: 'Послухайте слово й напишіть його українською. Якщо помилитеся, побачите, у якій літері й чому.',
		choose: 'Що тренувати',
		all: 'Усього потроху',
		group: {
			apostrophe: 'Апостроф', vowels: 'е чи и', soft: 'М’який знак', double: 'Подвоєні літери',
			changed: 'Приголосні, що змінюються', breath: 'г, ґ чи х', joined: 'щ, дж і дз'
		},
		rule: {
			apostrophe: 'Після «б», «п», «в», «м», «ф» та «р» апостроф показує, що «я», «ю», «є» чи «ї» починається зі звука [й]: «п’ять». Де [й] не чуємо, апострофа зазвичай немає: «свя́то».',
			vowels: 'Без наголосу «е» та «и» звучать майже однаково. Згадайте споріднене слово, де цей голосний під наголосом.',
			soft: 'М’який знак показує, що приголосний перед ним м’який. Власного звука він не має.',
			double: 'Довгий приголосний пишемо двома літерами, часто перед «я» в кінці слова: «життя́», «весі́лля».',
			changed: 'У деяких словах приголосний поруч з іншим звучить інакше або не вимовляється, але його все одно пишемо: у слові «боротьба́» на місці «т» чуємо [д′].',
			breath: '«Г» — дзвінкий звук, майже видих. «Х» глухий і шорсткіший. «Ґ» дзвінкий, як «г», але різкий і короткий: «ґа́нок». Він трапляється лише в небагатьох словах.',
			joined: '«Щ» — одна літера, що позначає два звуки, [ш] і [ч]. А «дж» і «дз» — дві літери, які зазвичай позначають один звук.'
		},
		verbs: 'І ще одне: дієслова на «-ться» звучать як «-цця». Чуємо «сміє́цця», а пишемо «сміє́ться».',
		rules: 'На що зважати',
		start: 'Послухати десять слів',
		kept: 'Слова, у яких ви помилилися, наступного разу будуть першими. Їх пам’ятає цей браузер.',
		ask: 'Напишіть слово, яке чуєте',
		again: 'Послухати ще раз',
		field: 'Слово українською',
		check: 'Перевірити',
		giveUp: 'Показати слово',
		latin: 'Тут пишіть українськими літерами. Їх відкриває кнопка «Клавіатура».',
		noSound: 'Зараз не вдається відтворити це слово.',
		skip: 'Наступне слово',
		you: 'Ви написали',
		related: 'Порівняйте:',
		unchecked: 'Правила написав і перевірив штучний інтелект. Носій мови їх ще не перевіряв.'
	},
	alphabet: {
		lead: 'Навчіться читати 33 літери, по кілька за раз. Натисніть літеру, щоб почути її.',
		onward: 'Уже знаєте літери?',
		onwardGo: 'Перейдіть до найуживаніших слів',
		start: (n) => `Тренувати ${counted(n, 'літеру', 'літери', 'літер')}`,
		choose: 'Які літери тренувати',
		selectAll: 'Вибрати всі',
		deselectAll: 'Скасувати вибір',
		chooseOne: 'Виберіть принаймні одну групу, щоб почати.',
		legend: { known: 'Вивчені', learning: 'Вивчаються', round: 'У цьому раунді' },
		styleLabel: 'Вигляд літер',
		style: { print: 'Друковані', hand: 'Рукописні' },
		handNote: 'Рукописні літери трапляються в записках, на листівках і вивісках. Найбільше змінюються ці вісім:',
		handTip: 'Вивчаючи літери, переписуйте кожну ручкою. В одному дослідженні дорослі, які писали нові літери від руки, запам’ятовували їх швидше.',
		looksLike: (latin) => `Схожа на латинську ${latin}`,
		recordings: 'Літери читає',
		commons: 'на Вікісховищі',
		recordingsCut: 'Кожен запис обрізано до самої літери й очищено від шуму.',
		mute: 'Вимкнути звук записів',
		forget: 'Почати спочатку',
		forgetConfirm: 'Забути все, що ви вже тренували? Кожна літера знову стане новою.',
		letters: 'Літери',
		group: {
			same: { name: 'Давні знайомі', note: 'На вигляд і на слух майже такі самі, як латинські.' },
			'false-friends': {
				name: 'Оманливі друзі',
				note: 'Схожі на латинські літери, а звучать інакше.'
			},
			'new-shapes': { name: 'Нові обриси', note: 'Нові для ока, знайомі для вуха.' },
			hushing: { name: 'Шиплячі та Ц', note: 'Одна літера там, де латинкою треба дві або більше.' },
			iotated: { name: 'Голосні з й', note: 'Звук й і голосний в одній літері, а ще сам звук й.' },
			signs: { name: 'Знаки', note: 'Власного звука не мають: змінюють вимову сусідніх літер.' }
		},
		state: { new: 'ще не тренували', learning: 'вивчається', known: 'вивчено' },
		sign: { ь: 'м’який знак', "'": 'апостроф' },
		details: {
			latin: 'Латинкою',
			hand: 'Від руки',
			name: 'Назва',
			sound: 'Звук',
			example: 'Як у слові',
			words: (letter) => `Слова на літеру ${letter}`,
			listen: 'Послухати літеру',
			close: 'Закрити'
		},
		options: 'Налаштування вправи',
		soundIs: { on: 'зі звуком', off: 'без звуку' },
		answerLabel: 'Відповідь',
		answer: { choice: 'Вибирати', type: 'Вводити' },
		directionLabel: 'Показувати',
		direction: { read: 'Кирилицю', write: 'Латинку' },
		contentLabel: 'Тренувати',
		content: { letters: 'Літери', words: 'Слова', both: 'І те, і те' },
		sound: 'Відтворювати запис після відповіді',
		wordsTooFew: (n) =>
			`${n ? `Із самих цих літер можна прочитати лише ${counted(n, 'поширене слово', 'поширені слова', 'поширених слів')}` : 'Із самих цих літер не прочитати жодного поширеного слова'}, тож питатимуть літери. Додайте групу, щоб тренуватися на словах.`,
		count: (n, total) => `${n} з ${total}`,
		canRead: 'Тепер ви можете прочитати',
		nextLetters: (group) => `Далі: ${group}`,
		newLetter: 'Нова літера',
		gotIt: 'Зрозуміло',
		ask: {
			letterChoice: 'Як читається ця літера?',
			letterType: 'Наберіть її латинкою',
			signChoice: 'Що це за знак?',
			wordChoice: 'Як читається це слово?',
			wordType: 'Наберіть слово латинкою',
			writeChoice: 'Яка це літера?',
			writeType: 'Наберіть українську літеру'
		},
		yourAnswer: 'Ваша відповідь',
		holdForG: 'Ґ — у нижньому ряду клавіатури, поруч із пробілом.',
		check: 'Перевірити',
		next: 'Далі',
		correct: 'Правильно',
		incorrect: 'Не зовсім',
		answerIs: 'Правильна відповідь:',
		youChose: (given) => `ви обрали «${given}»`,
		youTyped: (given) => `ви ввели «${given}»`,
		keys: 'Клавіші 1–4 обирають відповідь; Enter веде далі.',
		done: 'Раунд завершено',
		score: (right, total) => `Правильно: ${right} з ${total}.`,
		best: (n) => `Найдовша серія: ${n} поспіль.`,
		missed: 'Варто глянути ще раз',
		allRight: 'Жодної помилки.',
		again: 'Ще раунд',
		back: 'Назад до літер'
	},
	practice: {
		none: 'Речень для вправ поки що немає.',
		answerLabel: 'Відповідь',
		answer: { auto: 'Автоматично', choice: 'Вибирати', type: 'Вводити' },
		autoNote: 'Спершу ви вибираєте відповідь, а коли пам’ятаєте правило вже тиждень, вводите її самі.',
		homework: {
			make: 'Задати додому',
			title: 'Посилання на домашнє завдання',
			about: 'Усі, хто відкриє посилання, отримають ті самі десять речень. Наприкінці вони побачать усі свої відповіді й зможуть надіслати їх вам. Обліковий запис не потрібен.',
			on: 'Тема',
			whole: 'Увесь урок',
			link: 'Посилання на домашнє завдання',
			lasts: 'Після оновлення словника речення можуть змінитися, тож скористайтеся посиланням протягом кількох тижнів.',
			other: 'Інші речення',
			open: 'Спробувати вправу',
			is: (name) => `Домашнє завдання: ${name}`,
			right: 'Правильно:',
			wrong: 'Неправильно:',
			helped: 'з підказкою',
			send: 'Результат тут не зберігається. Надішліть його вчителеві, перш ніж закрити сторінку.',
			copyResult: 'Скопіювати результат',
			sendResult: 'Надіслати результат',
			result: 'Ваш результат',
			copied: 'Результат скопійовано',
			notCopied: 'Не вдалося скопіювати результат',
			redo: 'Пройти ще раз'
		},
		start: 'Почати раунд',
		met: (n, total) => `Знайомі правила: ${n} з ${total}`,
		weak: 'Слабкі місця',
		weakTitle: 'Тренувати правила, які даються вам найважче',
		ofTotal: (n, total) => `${n} з ${total}`,
		practiseLesson: (name) => `Тренувати: ${name}`,
		ofNumber: { singular: 'однини', plural: 'множини' },
		only: 'Тренувати лише це правило',
		meaning: {
			'u-loc': 'місце: де?',
			'na-loc': 'місце: де?',
			'u-acc': 'напрямок: куди?; день тижня',
			'na-acc': 'напрямок: куди?; час або мета',
			'z-ins': 'разом із кимось або чимось',
			'do-gen': 'напрямок або межа: куди? до якого часу?',
			'who-acc': 'хто діє — називний відмінок; на кого спрямована дія — знахідний',
			'present-aty': 'перша дієвідміна: відпадає лише -ти',
			'present-uvaty': 'перша дієвідміна: -ва- випадає',
			'present-yty': 'друга дієвідміна: відпадає все -ити',
			'past-who': 'минулий час: -ти відпадає, а форма залежить від роду й числа підмета',
			'past-self': 'минулий час із «я», «ти» та «ви»: -в про чоловіка, -ла про жінку, з «ви» завжди -ли',
			'past-sia': 'минулий час дієслів на -ся: -ся лишається в кінці',
			'past-ity': 'минулий час дієслів, утворених від «йти»',
			'future-budu': 'майбутній час із «буду»: «буду вдома», «буду читати»',
			'future-done': 'майбутній час доконаних дієслів, перша дієвідміна',
			'future-done-yty': 'майбутній час доконаних дієслів, друга дієвідміна',
			'future-go': 'майбутній час дієслів «піти», «поїхати», «знайти», «забути» та подібних',
			'command-ai': 'наказовий спосіб на -й: з «ви» додається -те',
			'command-y': 'наказовий спосіб на -и: з «ви» закінчення -іть',
			'command-soft': 'наказовий спосіб на -ь: з «ви» додається -те',
			'stem-pysaty': 'останній приголосний основи змінюється: пиш-, каж-, мож-, хоч-',
			'stem-zhyty': 'основу треба запам’ятати: жив-, йд-, їд-, бер-',
			'gender-who': '«він», «вона» чи «воно»: за закінченням іменника',
			'gender-this': 'вказівний займенник: за родом іменника',
			'gender-hidden': 'іменники, рід яких не видно із закінчення',
			'plural-ending': 'множина: закінчення залежить від кінця слова',
			'plural-change': 'множина: голосний змінюється або випадає',
			'plural-own': 'множина, яку треба запам’ятати',
			'object-thing': 'неживий предмет, на який спрямована дія (знахідний відмінок)',
			'object-living': 'людина або тварина, на яку спрямована дія (знахідний відмінок)',
			'pronoun-whom': 'особові займенники після дієслова (знахідний відмінок)',
			'pronoun-to': 'особові займенники в давальному відмінку',
			'pronoun-u': 'особові займенники після «у», «до», «для», «без» і «про»',
			'pronoun-with': 'особові займенники в орудному відмінку',
			'poss-my': '«мій», «твій»: форма залежить від того, що належить',
			'poss-our': '«наш», «ваш»: форма залежить від того, що належить',
			'poss-his': '«його» чи «її»: залежить від власника, форма незмінна',
			'poss-their': '«їхній»: форма залежить від того, що належить',
			'comp-ish': 'вищий ступінь порівняння із суфіксом -іш-',
			'comp-own': 'вищий ступінь порівняння із суфіксом -ш- або іншою основою',
			'comp-most': 'найвищий ступінь порівняння: префікс най-',
			'adj-hard': 'тверда група: закінчення залежить від іменника',
			'adj-soft': 'м’яка група, як-от «синій»',
			'adj-acc': 'прикметник з іменником у знахідному відмінку',
			'aspect-habit': 'багато разів чи один раз',
			'aspect-process': 'процес чи результат',
			'aspect-future': 'майбутній час: процес чи результат',
			'motion-way': 'пішки чи транспортом',
			'motion-foot': 'пішки: один раз чи взагалі',
			'motion-ride': 'транспортом: один раз чи взагалі',
			'motion-four': 'обидва питання разом',
			'prefix-arrive': 'прибути чи вирушити',
			'prefix-inside': 'усередину чи назовні',
			'prefix-way': 'ближче, далі, на другий бік, до самої мети, навколо',
			'prefix-often': 'один раз чи багато разів',
			'yakyi-gender': 'рід і число — від іменника перед «який»',
			'yakyi-case': 'відмінок залежить від ролі у своїй частині речення',
			'yakyi-prep': '«який» після прийменника',
			'if-word': 'реальна умова чи уявна',
			'if-verb': 'майбутній час чи умовний спосіб',
			'shchob-word': 'факт чи бажання',
			'shchob-verb': 'дію виконує та сама особа чи інша',
			'participle-ending': 'дієприкметник узгоджується з іменником',
			'participle-who': 'що зроблено чи хто зробив',
			'participle-no': 'форми на -но, -то: підмета немає',
			'adverb-time': 'водночас чи спершу',
			'adverb-who': 'одна особа в обох частинах чи різні',
			'nemaie-gen': 'відсутність: кого? чого? немає',
			'z-gen': 'звідки?; з якого матеріалу чи з якої групи',
			'dlia-gen': 'призначення: для кого? для чого?',
			'bez-gen': 'відсутність когось або чогось',
			'pro-acc': 'тема: про кого? про що?',
			'vid-gen': 'джерело, початок або причина',
			'za-acc': 'в обмін на щось, на користь когось; порівняння',
			'za-ins': 'позаду, по той бік; по що йдуть',
			'pislia-gen': 'пізніше за щось',
			'pered-ins': 'попереду; раніше за щось',
			'bilia-gen': 'поруч із чимось',
			'cherez-acc': 'упоперек, крізь; причина; за якийсь час',
			'po-loc': 'рух поверхнею або в межах чогось',
			'pid-ins': 'місце внизу: де?',
			'pid-acc': 'напрямок униз: куди?',
			'nad-ins': 'вище за щось',
			'mizh-ins': 'посередині між кимось або чимось',
			'proty-gen': 'усупереч комусь або чомусь',
			'sered-gen': 'у колі когось, усередині чогось',
			'one-nom': 'один і числа, що закінчуються на один: однина, як у словнику',
			'few-nom': 'два, три, чотири й числа, що закінчуються на них: множина',
			'many-gen': 'п’ять і більше, а також 11–14: множина в родовому відмінку'
		},
		count: (n, total) => `${n} з ${total}`,
		onceMore: (n, total) => `Ще раз: ${n} з ${total}`,
		stop: 'Зупинити',
		gap: 'пропущене слово',
		ask: { choice: 'Яка форма пасує до пропуску?', type: 'Наберіть слово у формі, що пасує до пропуску' },
		plural: 'множина',
		hint: 'Показати відмінок',
		hintEndings: 'Показати закінчення',
		hintMore: 'Підказка',
		nudge: 'Слово правильне, а закінчення ні.',
		mistaken: {
			'present-aty': 'Це дієслово першої дієвідміни: -ю, -єш, -є…',
			'present-uvaty': 'Тут -ва- випадає, а далі закінчення першої дієвідміни: -ю, -єш, -є…',
			'present-yty': 'Це дієслово другої дієвідміни: -ю, -иш, -ить…',
			'past-who': 'Відкиньте лише -ти й додайте -в, -ла, -ло або -ли.',
			'past-self': 'Відкиньте лише -ти й додайте -в, -ла або -ли.',
			'past-sia': 'Відкиньте -тися й додайте -вся, -лася, -лося або -лися.',
			'past-ity': 'Дієслова, утворені від «йти», мають -шов, -шла, -шло або -шли.',
			'future-budu': 'Тут може бути лише «буду», «будеш», «буде», «будемо», «будете» або «будуть».',
			'future-done': 'Це дієслово першої дієвідміни: -ю, -єш, -є…',
			'future-done-yty': 'Це дієслово другої дієвідміни: -ю, -иш, -ить…',
			'future-go': 'Це дієслово має -ду, -деш, -де, -демо, -дете або -дуть.',
			'command-ai': 'Це дієслово має -й з «ти» і -йте з «ви».',
			'command-y': 'Це дієслово має -и з «ти» і -іть з «ви».',
			'command-soft': 'Це дієслово має -ь з «ти» і -ьте з «ви».',
			'stem-pysaty': 'Тут змінюється останній приголосний, а далі -у, -еш, -е, -емо, -ете, -уть.',
			'stem-zhyty': 'Це дієслово має особливу основу. Закінчення: -у, -еш, -е, -емо, -ете, -уть.',
			'gender-who': 'Тут «він», «вона», «воно» або «вони».',
			'gender-this': 'Тут «цей», «ця», «це» або «ці», залежно від іменника.',
			'gender-hidden': 'Тут «він», «вона», «воно» або «вони».',
			'plural-ending': 'У множині цей іменник має інше закінчення.',
			'plural-change': 'Голосний змінюється або випадає, а далі -и або -і.',
			'plural-own': 'Цю форму треба запам’ятати: люди, діти, друзі, очі.',
			'object-thing': 'Змінюються лише -а та -я жіночого роду: на -у та -ю. Інші назви предметів не змінюються.',
			'object-living': 'Чоловічий рід має -а або -я, а слова на -а чи -я мають -у або -ю.',
			'pronoun-whom': 'Форми: мене, тебе, його, її, нас, вас, їх.',
			'pronoun-to': 'Форми: мені, тобі, йому, їй, нам, вам, їм.',
			'pronoun-u': 'Форми: мене, тебе, нього, неї, нас, вас, них.',
			'pronoun-with': 'Форми: мною, тобою, ним, нею, нами, вами, ними.',
			'poss-my': 'Тут -ій, -оя, -оє або -ої, залежно від іменника.',
			'poss-our': 'Тут «наш», «наша», «наше» або «наші», і так само «ваш».',
			'poss-his': 'Про нього кажуть «його», а про неї — «її».',
			'poss-their': 'Тут «їхній», «їхня», «їхнє» або «їхні».',
			'comp-ish': 'Відкиньте -ий і додайте -іший, -іша, -іше або -іші.',
			'comp-own': 'Цей прикметник утворює вищий ступінь не з -іш-: його форму треба запам’ятати.',
			'comp-most': 'Додайте най- до форми вищого ступеня: кращий, найкращий.',
			'adj-hard': 'Цей прикметник має закінчення -ий, -а, -е або -і.',
			'adj-soft': 'Це прикметник м’якої групи: -ій, -я, -є або -і.',
			'adj-acc': 'У знахідному відмінку закінчення -ий, -ого, -у або -е.'
		},
		notAForm: 'Це не форма слова',
		close: 'Майже. Перевірте написання і спробуйте ще раз.',
		notes: {
			'genitive:singular:у':
				'Багато іменників чоловічого роду, що називають речовини, місця й поняття, мають -у, а не -а: цукру, лісу, сміху.',
			'genitive:singular:ю':
				'Багато іменників чоловічого роду, що називають речовини, місця й поняття, мають -ю, а не -я: чаю, болю.',
			...sameNote('genitive:singular:', ['и', 'і'], '-и після твердого приголосного, -і після м’якого та після ж, ч, ш: води, землі, їжі.'),
			'genitive:singular:ї': 'Після голосного чи апострофа -і пишеться як -ї: станції, Італії.',
			'locative:singular:у': 'Іменники чоловічого й середнього роду на к, г, х часто мають -у: на даху, у ліжку.',
			...sameNote('locative:singular:', ['ці', 'зі', 'сі'], 'Перед -і к змінюється на ц, г — на з, х — на с: у вечірці, на дорозі.'),
			'accusative:singular:':
				'Знахідний збігається зі словниковою формою в іменників чоловічого й середнього роду, що називають неістот, та в жіночого роду на -ь: на сніг, у місто, про смерть.',
			...sameNote('accusative:singular:', ['а', 'я'], 'Іменники чоловічого роду, що називають людей і тварин, у знахідному мають форму родового: батька, лікаря.'),
			'genitive:plural:': 'Багато іменників жіночого й середнього роду в родовому множини не мають закінчення: змін, слів.'
		},
		keyboard: 'Клавіатура',
		answers: 'відповідає на питання',
		yourAnswer: 'Ваша відповідь',
		check: 'Перевірити',
		next: 'Далі',
		correct: 'Правильно',
		helped: 'Правильно, з підказкою',
		incorrect: 'Не зовсім',
		keys: 'Клавіші 1–4 обирають відповідь; Enter веде далі.',
		loading: 'Шукаємо речення…',
		failed: 'Не вдалося завантажити речення.',
		retry: 'Спробувати ще раз',
		done: 'Раунд завершено',
		score: (right, total) => `Правильно: ${right} з ${total}.`,
		missed: 'Варто глянути ще раз',
		allRight: 'Жодної помилки.',
		again: 'Ще раунд',
		back: 'Назад до правил',
		where: {
			ask: 'Де чи куди?',
			gloss: { where: 'місце', whereTo: 'напрямок' },
			told: { where: 'Де', whereTo: 'Куди' },
			keys: 'Клавіші 1 і 2 обирають відповідь; Enter веде далі.'
		},
		who: {
			ask: {
				see: 'Хто кого бачить?',
				hear: 'Хто кого чує?',
				call: 'Хто кого кличе?',
				look: 'Хто кого шукає?',
				love: 'Хто кого любить?',
				feed: 'Хто кого годує?'
			},
			order: 'Вирішує закінчення, а не порядок слів.'
		},
		verb: {
			ask: 'Яке дієслово пасує?',
			askOne: 'Що тут пасує?',
			gap: 'пропущене дієслово',
			gapOne: 'пропущені слова',
			clues: 'Слова-підказки',
			keys: (n) => `Клавіші ${n > 2 ? `1–${n}` : '1 і 2'} обирають відповідь; Enter веде далі.`,
			when: {
				'aspect-repeated': 'Багато разів',
				'aspect-once': 'Один раз',
				'aspect-lasting': 'Дія тривала',
				'aspect-done': 'Дію завершено',
				'future-lasting': 'Дія триватиме або повторюватиметься',
				'future-done': 'Дію буде завершено',
				'motion-foot': 'Пішки',
				'motion-ride': 'Транспортом',
				'motion-trip': 'Один раз, в один бік',
				'motion-often': 'Як часто',
				'motion-general': 'Уміння, рух туди й сюди',
				'motion-foot-trip': 'Пішки, один раз',
				'motion-foot-often': 'Пішки, як часто',
				'motion-ride-trip': 'Транспортом, один раз',
				'motion-ride-often': 'Транспортом, як часто',
				'prefix-come': 'Прибуття',
				'prefix-leave': 'Вирушання',
				'prefix-in': 'Усередину',
				'prefix-out': 'Назовні',
				'prefix-up-to': 'Ближче',
				'prefix-away': 'Далі від чогось',
				'prefix-across': 'На другий бік',
				'prefix-as-far-as': 'До самої мети',
				'prefix-round': 'Навколо',
				'prefix-each-time': 'Багато разів',
				'prefix-one-time': 'Один раз',
				'yakyi-masculine': 'Після іменника чоловічого роду',
				'yakyi-feminine': 'Після іменника жіночого роду',
				'yakyi-neuter': 'Після іменника середнього роду',
				'yakyi-plural': 'Після множини',
				'yakyi-subject': 'Виконує дію',
				'yakyi-object': 'На нього спрямована дія',
				'yakyi-other': 'Дієслово вимагає іншого відмінка',
				'yakyi-locative': 'Місцевий відмінок',
				'yakyi-instrumental': 'Орудний відмінок',
				'yakyi-genitive': 'Родовий відмінок',
				'yakyi-accusative': 'Знахідний відмінок',
				'if-real': 'Це може статися',
				'if-unreal': 'Це лише уявне',
				'would-main': 'Що сталося б',
				'past-after-yakby': 'Одразу після «якби»',
				'will-main': 'Що станеться',
				'shcho-fact': 'Факт',
				'shchob-wish': 'Бажання або мета',
				'shchob-same': 'Обидві дії виконує одна особа',
				'shchob-other': 'Дію виконує хтось інший',
				'participle-subject': 'При підметі',
				'participle-case': 'При іменнику в іншому відмінку',
				'participle-done-to': 'Це зроблено',
				'participle-doer': 'Ця особа зробила',
				'no-accusative': 'Іменник у знахідному відмінку',
				'no-agree': 'Іменник у називному відмінку',
				'adverb-while': 'Водночас',
				'adverb-after': 'Спершу одне, потім інше',
				'adverb-same': 'Одна особа в обох частинах',
				'adverb-other': 'Інший підмет або його немає'
			},
			why: {
				'aspect-repeated': 'Дія повторювалася, тому дієслово недоконаного виду.',
				'aspect-once': 'Дія відбулася один раз і завершилася, тому дієслово доконаного виду.',
				'aspect-lasting': 'Дія тривала, а про її завершення не йдеться, тому дієслово недоконаного виду.',
				'aspect-done': 'Дію завершено, є результат, тому дієслово доконаного виду.',
				'future-lasting': 'Дія триватиме або повторюватиметься, тому «буду» й дієслово недоконаного виду.',
				'future-done': 'Дію буде завершено, буде результат, тому дієслово доконаного виду, без «буду».',
				'motion-foot-trip': 'Пішки, один раз і в один бік: йти.',
				'motion-ride-trip': 'Транспортом, один раз і в один бік: їхати.',
				'motion-foot-often': 'Пішки, і йдеться про те, як часто це буває: ходити.',
				'motion-ride-often': 'Транспортом, і йдеться про те, як часто це буває: їздити.',
				'motion-now-yty': 'Рух відбувається зараз і в один бік: йти.',
				'motion-plan-yty': 'Ідеться про один запланований раз: йти.',
				'motion-often-khodyty': 'Ідеться про те, як часто це буває, а не про один раз: ходити.',
				'motion-general-khodyty': 'Ідеться про вміння, ходьбу загалом або рух туди й сюди, а не про один раз: ходити.',
				'motion-now-yikhaty': 'Рух відбувається зараз і в один бік: їхати.',
				'motion-plan-yikhaty': 'Ідеться про одну заплановану поїздку: їхати.',
				'motion-often-yizdyty': 'Ідеться про те, як часто це буває, а не про один раз: їздити.',
				'motion-general-yizdyty': 'Ідеться про вміння або рух у різних напрямках, а не про одну поїздку: їздити.',
				'prefix-come': 'Хтось прибуває на місце: при-.',
				'prefix-leave': 'Хтось вирушає, і його вже немає: по- (у «піти» — пі-).',
				'prefix-in': 'Ззовні всередину: за-.',
				'prefix-out': 'Зсередини назовні: ви-.',
				'prefix-up-to': 'Ближче до чогось: під-, з прийменником «до».',
				'prefix-away': 'Далі від чогось: від-, з прийменником «від».',
				'prefix-across': 'З одного боку на другий: пере-.',
				'prefix-as-far-as': 'До самої мети: до- (у «дійти» — ді-), з прийменником «до».',
				'prefix-round': 'Навколо чогось: об- (в «обійти» — обі-).',
				'prefix-each-time': 'Дія повторюється, тому дієслово недоконаного виду: -ходити, -їжджати.',
				'prefix-one-time': 'Дія відбулася один раз і завершилася, тому дієслово доконаного виду: -йти, -їхати.',
				'yakyi-masculine': 'Іменник перед ним чоловічого роду, тому «який».',
				'yakyi-feminine': 'Іменник перед ним жіночого роду, тому «яка».',
				'yakyi-neuter': 'Іменник перед ним середнього роду, тому «яке».',
				'yakyi-plural': 'Іменник перед ним у множині, тому «які».',
				'yakyi-subject': 'У своїй частині речення це підмет, тому називний відмінок.',
				'yakyi-object': 'Дію виконує хтось інший, а це прямий додаток, тому знахідний відмінок.',
				'yakyi-other': 'Цього відмінка вимагає дієслово або прикметник у тій самій частині речення: допомагати кому, вдячний кому, користуватися чим.',
				'yakyi-locative': 'Прийменники «у», «в» і «на» про місце вимагають місцевого відмінка.',
				'yakyi-instrumental': 'Прийменники «з» (разом із кимось), «під» і «над» про місце вимагають орудного відмінка.',
				'yakyi-genitive': 'Прийменники «до», «від», «без» і «з» (звідки) вимагають родового відмінка.',
				'yakyi-accusative': 'Після «про», «заплатити за», «чекати на» і «запізнитися на» — знахідний відмінок.',
				'if-real': 'Це цілком може статися, і в реченні немає «би»: якщо.',
				'if-unreal': 'Це лише уявне, що видно з минулого часу й «би»: якби.',
				'would-main': 'Після «якби» друга частина каже, що сталося б: форма минулого часу з «би» або «б».',
				'past-after-yakby': 'У слові «якби» вже є «би», тому після нього форма минулого часу, хоч би про який час ішлося.',
				'will-main': 'Умова з «якщо» реальна, тому друга частина в майбутньому часі.',
				'shcho-fact': 'Про це сказано як про факт: що.',
				'shchob-wish': 'Це бажання або мета, а не факт: щоб.',
				'shchob-same': 'Обидві дії виконує та сама особа, тому після «щоб» інфінітив.',
				'shchob-other': 'Дію має виконати хтось інший, тому після «щоб» форма минулого часу.',
				'participle-subject': 'Дієприкметник має той самий рід і число, що й іменник.',
				'participle-case': 'Дієприкметник має і той самий відмінок, що й іменник.',
				'participle-done-to': 'Виконавця названо в орудному відмінку, тож ідеться про те, що зроблено: дієприкметник.',
				'participle-doer': 'Ця особа сама виконала дію, тому «який» і дієслово. Пасивний дієприкметник — лише про те, що зроблено.',
				'no-accusative': 'Іменник у знахідному відмінку, отже, підмета немає: форма на -но або -то.',
				'no-agree': 'Іменник у називному відмінку, тому дієприкметник узгоджується з ним.',
				'adverb-while': 'Обидві дії відбуваються водночас: недоконаний вид, -чи.',
				'adverb-after': 'Одна дія завершилася раніше за другу: доконаний вид, -вши.',
				'adverb-same': 'Дієприслівник не називає виконавця, тому ним має бути підмет головної частини.',
				'adverb-other': 'У головній частині інший підмет або його немає, тому дієприслівник тут не можна вжити: потрібне «коли».'
			}
		},
		rule: {
			new: 'Нове правило',
			hear: 'Послухати речення',
			open: 'Правило',
			same: 'без змін',
			endings: 'Закінчення',
			examples: 'У справжніх реченнях',
			tryIt: 'Спробувати',
			resume: 'Назад до речення',
			close: 'Закрити'
		}
	},
	stats: {
		visitors: 'Відвідувачі',
		views: 'Перегляди',
		searches: 'Пошуки',
		measure: 'Що показує графік',
		days: (n: number) => `${n} днів`,
		chart: (what: string, days: number) => `${what} за день протягом останніх ${days} днів`,
		summary: (days: number, views: string, perDay: string, best: string, bestCount: string) =>
			`За ${days} днів: ${views} переглядів сторінок і в середньому ${perDay} відвідувачів на день; найкращий день — ${best} (${bestCount}).`,
		whereGo: 'Куди заходять',
		sections: { words: 'Слова', search: 'Пошук', learn: 'Навчання', saved: 'Збережене', other: 'Інше' },
		page: 'Сторінка',
		search: 'Запит',
		times: 'Разів',
		found: 'Щось знайдено',
		guessed: 'Підказано',
		nothing: 'Нічого',
		moreRows: (n: number) => `ще ${n}`,
		comeFrom: 'Звідки приходять',
		whereAre: 'Де вони',
		site: 'Сайт',
		country: 'Країна',
		direct: 'Напряму',
		phone: 'Телефон',
		desktop: 'Комп’ютер',
		newAccounts: (weeks: number) => `Нові облікові записи за тиждень, ${weeks} тижнів`,
		weeks: (n: number) => `${n} тижнів`,
		fewer: 'Менше',
		more: 'Більше відвідувачів',
		dayVisitors: (day: string, n: string) => `${day}: відвідувачів — ${n}`,
		dayShown: (day: string, shown: string, all: string) => `${day}: ${shown}, усього зафіксовано ${all}`,
		surgeDay: (day: string, all: string) => `${day}: не враховано, наплив ботів (зафіксовано ${all})`,
		surgeCell: (day: string) => `${day}: не враховано, наплив ботів`,
		surgeSpan: (from: string, to: string) => `${from} – ${to}`,
		surgeNote: (spans: string[]) =>
			`У показниках на цій сторінці не враховано деякі дні (${spans.join('; ')}): програми, що вдавали із себе відвідувачів, спотворили підрахунок.`,
		peopleSince: (day: string) =>
			`З ${day} графік і середні показники враховують лише відвідування, під час яких хтось клацав, друкував, гортав сторінку або пробув на ній десять секунд.`,
		accounts: 'Облікові записи',
		signedIn: 'відвідувачів увійшли в обліковий запис',
		funnel: {
			users: 'Облікові записи', withSavedWords: 'Зі збереженими словами', month: 'Активні за 30 днів',
			week: 'Активні за 7 днів', day: 'Активні за 24 години'
		},
		notFound: 'Не знайдено',
		notFoundNote: 'Слова, які шукали, але яких у словнику немає.',
		errors: 'Помилки в браузерах відвідувачів',
		errorsNote: 'Збої у власному коді сайту: які саме, у якому розділі та в якому місці файлів збірки.',
		error: 'Помилка',
		none: 'Поки нічого.',
		off: 'Тут нічого не рахується: базу STATS не підключено, або в npm run dev не задано STATS_IN_DEV.',
		noAccounts: 'Тут немає бази облікових записів.'
	},
	import: {
		title: 'Імпорт слів',
		intro: 'Перенесіть колоду Anki разом із поступом, щоб повторення тривали з того місця, де ви зупинилися в Anki, або список слів із текстового чи CSV-файлу.',
		choose: 'Вибрати файл',
		kinds: 'Колоди Anki (.apkg, .colpkg), текстові файли (.txt) і таблиці (.csv, .tsv).',
		private: 'Зображення й звук лишаються в Anki. Файл читається на цьому пристрої й нікуди не надсилається.',
		reading: 'Читаю файл…',
		matching: 'Шукаю слова в словнику…',
		errors: {
			unreadable: 'Не вдалося прочитати файл. Це колода Anki чи текстовий файл?',
			empty: 'У файлі не знайдено українських слів.',
			network: 'Словник недоступний. Спробуйте ще раз за хвилину.',
			save: 'Не вдалося зберегти слова в обліковому записі. Спробуйте ще раз за хвилину.'
		},
		anki: 'Колода Anki',
		text: 'Список слів',
		cards: (n) => counted(n, 'картка', 'картки', 'карток'),
		lines: (n) => counted(n, 'рядок', 'рядки', 'рядків'),
		another: 'Вибрати інший файл',
		ready: (n, progress) =>
			`${counted(n, 'слово готове', 'слова готові', 'слів готово').replace(/^\d+ /, '')}${progress ? ' разом із поступом' : ''}.`,
		known: (n) => `вивчені: ${n}`,
		learning: (n) => `вивчаються: ${n}`,
		fresh: (n) => `нові: ${n}`,
		field: 'Українська в полі',
		list: 'До списку',
		suspended: (n) => `Також імпортувати картки, призупинені в Anki (${n}). Вони стануть звичайними.`,
		go: (n) => `Імпортувати ${counted(n, 'слово', 'слова', 'слів')}`,
		going: 'Імпортую…',
		full: (n) => `До збереженого вміщається щонайбільше 5000 слів. Із цих не вміститься: ${n}.`,
		missing: 'Слова, яких немає в словнику, надсилаються нам без вашого імені, щоб ми могли їх додати.',
		download: (n) => `Завантажити неімпортовані (${n}) текстовим файлом`,
		tabs: { label: 'Показати', all: 'Усі', none: 'Без відповідника', several: 'Кілька слів', suspended: 'Призупинені' },
		columns: { include: 'Імпортувати', card: 'Картка Anki', line: 'У файлі', word: 'Слово тут', progress: 'Поступ', next: 'Наступне повторення' },
		state: { known: 'вивчене', learning: 'вивчається', fresh: 'нове', none: 'пропущено', suspended: 'призупинене', out: 'вилучено' },
		include: (what) => `Імпортувати «${what}»`,
		noMatch: 'немає в словнику',
		guess: 'Можливо',
		find: 'Знайти',
		findLabel: (what) => `Знайти слово в словнику для «${what}»`,
		findHint: 'Українською чи англійською',
		nothing: 'Нічого не знайдено',
		picked: 'вибрано вами',
		undo: 'Скасувати',
		empty: 'Тут немає карток.',
		more: (n) => `Показати ще ${n}`,
		done: {
			title: 'Імпортовано',
			saved: (n, list) =>
				`${counted(n, 'слово збережено', 'слова збережено', 'слів збережено')}${list === null ? '. Місця для ще одного списку немає' : ` до списку «${list}»`}.`,
			cards: (n) => `${counted(n, 'картка зберігає', 'картки зберігають', 'карток зберігають')} свій поступ.`,
			review: 'До карток',
			list: 'Відкрити список',
			again: 'Імпортувати інший файл'
		}
	},
	intro: {
		crumb: 'Граматика',
		cases: 'Відмінки',
		verbs: 'Дієслова',
		lesson: (n: number) => `Урок ${n}`,
		verbLesson: (n: number) => `Урок про дієслова ${n}`,
		beforeVerbs: 'Перед уроками дієслів',
		englishOnly: 'Пояснення подано англійською.',
		stem: 'основа',
		ending: 'закінчення',
		firstSet: '-ати (перша дієвідміна)',
		secondSet: '-ити (друга дієвідміна)',
		endings: (name: string) => `Закінчення: ${name.toLocaleLowerCase('uk')}`,
		endingsOf: 'Закінчення якого відмінка',
		previousIn: (topic: string) => `← Попередня тема: ${topic.toLocaleLowerCase('uk')}`,
		nextIn: (topic: string) => `Наступна тема: ${topic.toLocaleLowerCase('uk')} →`,
		examples: 'Приклади',
		seeAlso: 'Див. також',
		sources: 'Джерела:',
		start: 'Почати тренування',
		next: (name: string) => `Далі: ${name}`,
		allForms: (word: string) => `${word}: усі форми`,
		glossary: (term: string) => `${term} (словничок)`,
		points: 'Пояснення граматики',
		pointsAbout: 'Кожен урок граматики пояснено на окремій сторінці: схема, закінчення, приклади й типові помилки. Читайте в будь-якому порядку.',
		jumpTo: 'Перейти до:',
		byWord: 'За словом:',
		topics: {
			verbs: 'Дієслова',
			'verb-cases': 'Дієслова та відмінки',
			nouns: 'Іменники й займенники',
			adjectives: 'Прикметники та присвійні займенники',
			prepositions: 'Прийменники',
			sentences: 'Речення',
			numbers: 'Числа'
		},
		topicAbout: {
			'verb-cases': 'Кожне дієслово вимагає певного відмінка. Вчіть дієслово разом із питанням, наприклад «кому?».'
		},
		point: 'Урок',
		pattern: 'Схема',
		example: 'Приклад',
		explain: 'Прочитати пояснення',
		readMissed: 'Прочитати про ці правила:',
		usedIn: 'Пояснення граматики:',
		levels: { A1: 'Початковий', A2: 'Елементарний', B1: 'Середній' },
		level: 'Рівень',
		allLevels: 'Усі',
		showLevel: 'Показати уроки одного рівня',
		levelFrom: 'Рівень за Стандартом державної мови 2024 року',
		levelEstimated: 'Рівень оцінено: Стандарт 2024 року його не називає',
		allPoints: 'Усі пояснення граматики',
		sevenCases: 'Сім відмінків',
		sevenCasesAbout: 'Навіщо потрібен кожен відмінок, які в нього закінчення та які слова його вимагають.',
		caseTitle: (name: string) => name,
		caseUses: 'Коли вживати',
		caseWords: 'Слова, що вимагають цього відмінка',
		caseVerbs: 'Дієслова:',
		caseMixUps: 'Що легко сплутати'
	},
	path: {
		title: 'Ваш шлях',
		allStages: 'Усі етапи',
		hideStages: 'Сховати етапи',
		stage: {
			letters: 'Літери',
			'first-words': 'Перші слова',
			everyday: 'Повсякдення',
			'getting-around': 'Даю раду',
			conversations: 'Розмови',
			reading: 'Читання'
		},
		progress: (n, of, done, steps) => `Етап ${n} з ${of} · виконано ${done} з ${steps}`,
		words: (known, need, learning) => `засвоєно ${known} з ${need} слів${learning ? ` · вивчаєте ще ${learning}` : ''}`,
		allReached: (of) => `Пройдено всі ${of} етапів`,
		done: 'пройдено',
		now: 'зараз',
		next: 'далі',
		step: (kind, key, need) => {
			if (kind === 'letters') return `Усі ${need} літери`;
			if (kind === 'deck') {
				if (key === 'common-500') return `${need} з 500 найуживаніших слів`;
				if (key === 'common-1000') return `${need} з наступних 500 слів`;
				return `${need} з наступних 1000 слів`;
			}
			if (kind === 'lessons') {
				const [group, upTo] = key.split(':');
				if (group === 'government') return upTo === 'all' ? 'Усі уроки про дієслова' : 'Перший урок про дієслова';
				if (upTo === 'all') return 'Усі уроки про відмінки';
				return upTo === '1' ? 'Урок 1' : `Уроки 1–${upTo}`;
			}
			if (kind === 'texts') {
				const what = need === 1 ? 'Прочитати одне оповідання' : `Прочитати ${counted(need, 'оповідання', 'оповідання', 'оповідань')}`;
				return key === '1' ? what : `${what} рівня ${key} або вищого`;
			}
			return `Ваші слова охоплюють ${need}% повсякденної української`;
		},
		lesson: (n, name) => `Урок ${n}: ${name}`,
		verbLesson: (n, name) => `Урок про дієслова ${n}: ${name}`,
		again: (lesson, tomorrow) => `${lesson} · ще один раунд${tomorrow ? ' завтра' : ''}`,
		go: (what) => `Далі: ${what}`,
		goWhat: (kind, key) => {
			if (kind === 'letters') return 'літери';
			if (kind === 'deck') {
				return key === 'common-500' ? '500 найуживаніших слів' : key === 'common-1000' ? 'наступні 500 слів' : 'наступні 1000 слів';
			}
			if (kind === 'texts') return key === '1' ? 'прочитати оповідання' : `прочитати оповідання рівня ${key}`;
			return 'повторювати слова';
		},
		goLesson: (n, name) => `урок ${n} · ${name}`,
		goVerbLesson: (n, name) => `урок про дієслова ${n} · ${name}`,
		keepGoing: 'Повторювати далі',
		grammarHolds: 'Слів для цього етапу вам уже вистачає. Наступний крок: граматика.',
		takeTest: 'Пройти тест на рівень',
		retakeTest: 'Пройти тест на рівень ще раз',
		newcomerAsk: 'Уже трохи знаєте українську?',
		knownFromTest: 'Відомо з тесту',
		startingFrom: (n) => `Починаючи зі слова ${n}`,
		startingNote: 'Нові слова оминають найуживаніші, які ви, за тестом на рівень, знаєте. Слова, які ви вже почали вчити, залишаються.'
	},
	placement: {
		title: 'З’ясуйте, з чого почати',
		lead: 'Скажіть про кожне з 80 слів, чи знаєте його. Деякі вигадані, тож відповідайте чесно. Потім буде до 30 запитань із граматики.',
		note: 'Тест триває 5–7 хвилин. Результат визначає лише те, звідки починаються ваші колоди й уроки.',
		start: 'Почати',
		notNow: 'Не зараз',
		loading: 'Готуємо тест…',
		failed: 'Не вдалося завантажити тест. Перевірте з’єднання й спробуйте ще раз.',
		unavailable: 'Тест на рівень зараз недоступний.',
		retry: 'Спробувати ще раз',
		wordCount: (n, of) => `Слово ${n} з ${of}`,
		grammarCount: (n, of) => `Запитання ${n} з ${of}`,
		grammarLead: 'Тепер граматика. Виберіть форму, яка пасує.',
		know: 'Знаю',
		notSure: 'Не знаю напевно',
		stop: 'Зупинити',
		leftAtWord: (n, of) => `Ви зупинилися на слові ${n} з ${of}. Ваші відповіді збережено.`,
		leftAtQuestion: (n, of) => `У частині з граматики ви зупинилися на запитанні ${n} з ${of}. Ваші відповіді збережено.`,
		leftAtEnd: 'Ви відповіли на всі запитання. Залишилося лише порахувати результат.',
		resume: 'Продовжити',
		startOver: 'Почати новий тест',
		unscoredTitle: 'Результат ще не готовий',
		unscored: 'Не вдалося порахувати результат. Ваші відповіді збережено в цьому браузері: перевірте з’єднання й спробуйте ще раз.',
		knowNone: 'Я ще не знаю цих слів: завершити',
		scoring: 'Рахуємо результат…',
		knowRange: (from, to) => `Ви, найпевніше, знаєте ${from}–${to} слів`,
		knowUnder: (to) => `Ви, найпевніше, знаєте менше ніж ${to} слів`,
		knowOver: (from) => `Ви, найпевніше, знаєте понад ${from} слів`,
		knowFew: 'Ви починаєте з самого початку',
		startsFrom: (n) => `У нових картках не буде ${n} найуживаніших слів`,
		startsAtFirst: 'Нові картки починатимуться з найуживаніших слів',
		lessonsKnown: (n) => `${counted(n, 'урок позначено', 'уроки позначено', 'уроків позначено')} «Відомо з тесту»`,
		goLearn: 'До навчання',
		undo: 'Скасувати цей результат',
		unreliableTitle: 'Цього разу не вдалося визначити рівень',
		unreliableText: 'Ви позначили як відомі кілька вигаданих слів, тож результат був би неточним. Нічого не змінилося.',
		fromStart: 'Почати з самого початку'
	},
	answers: {
		title: (term) => `«${term[0].toUpperCase()}${term.slice(1)}» українською`,
		listTitle: 'Яке українське слово вибрати',
		listMeta: 'Як це сказати українською: яке слово вибрати',
		listLead: 'Прості англійські слова, які українською можна передати по-різному або в яких легко помилитися. На кожній сторінці — яке слово вибрати й коли.',
		listDescription: 'Як сказати українською hello, friend, love, home та інші прості слова: яке слово коли вживати, як воно звучить, і речення до кожного.',
		group: { sayings: 'Що сказати', people: 'Люди', things: 'Речі й поняття', describing: 'Який?', doing: 'Що робити?' },
		notes: 'Варто знати',
		motion: 'Дієслова руху',
		unchecked: 'Цю сторінку написав і перевірив штучний інтелект. Носій мови її ще не перевіряв.',
		all: 'Усі ці слова',
		compare: 'Яке слово вибрати:',
		which: (term) => `Яке слово відповідає «${term}» і коли?`
	},
	pageTitle: {
		resources: 'Ресурси', saved: 'Збережені слова', about: 'Про проєкт', grammar: 'Граматичні терміни',
		review: 'Картки', alphabet: 'Українська абетка', practice: 'Вправи з граматики', learn: 'Вчимо українську', read: 'Оповідання',
		privacy: 'Приватність', stats: 'Відвідуваність', suggestions: 'Пропозиції', import: 'Імпорт слів', updates: 'Оновлення',
		sources: 'Джерела й ліцензії', teachers: 'Учителям',
		extension: 'Небокрай у вашому браузері', placement: 'Тест на рівень',
		'moving-to-ukraine': 'Переїзд до України',
		dialogues: 'Діалоги на щодень', topics: 'Слова за темами', numbers: 'Числа, дати, час і ціни', stress: 'Наголос у словах',
		phrases: 'Перші фрази',
		'grammar/points': 'Пояснення граматики',
		'read/your-text': 'Читайте свій текст',
		poems: 'Вірші',
		'modern-texts': 'Сучасні тексти',
		'in-ukrainian': 'Яке слово вибрати',
		'look-alikes': 'Оманливо схожі слова', 'from-home': 'Українська з дому', spelling: 'Почуйте й напишіть',
		list: 'Список за посиланням',
		'your-name': 'Ваше ім’я українською'
	},
	yourName: {
		lead: 'Дізнайтеся, як ваше ім’я пишеться українською і як воно змінюється у звертанні.',
		label: 'Ваше ім’я',
		go: 'Показати',
		private: 'Ваше ім’я лишається в цьому браузері. Ми його не отримуємо.',
		empty: 'Введіть своє ім’я.',
		result: 'Ваше ім’я українською',
		hear: (text) => `Прослухати: ${text}`,
		greet: 'Дружнє вітання',
		greetOf: { m: 'Вітання для чоловіка з цим ім’ям', f: 'Вітання для жінки з цим ім’ям' },
		nameOf: { m: 'Чоловіче ім’я', f: 'Жіноче ім’я' },
		same: 'У звертанні це ім’я не змінюється.',
		bothForms: 'Обидві форми правильні.',
		others: 'Інші варіанти написання',
		othersNote: 'Іншомовне ім’я може мати кілька варіантів написання. Якщо у візі чи іншому документі ваше ім’я вже записано українською, дотримуйтеся саме того варіанта.',
		kin: 'Українське ім’я того самого походження',
		kinNote: 'Це інше ім’я, а не переклад вашого.',
		byRule: 'Цього імені немає в нашому списку. Ми зберегли ваше написання й утворили звертання за загальними правилами, тож краще запитайте про нього в того, хто добре знає українську.',
		unknown: 'Цього імені в нас поки що немає.',
		unknownHelp: 'Іншомовні імена передають українською за звучанням, а не літера за літерою, тому ми не вгадуватимемо. Спробуйте написати ім’я українськими літерами, і ми покажемо звертання.',
		alphabet: 'Переглянути літери та їхні звуки',
		why: 'Багато імен змінюють закінчення у звертанні: Оксана, але «Привіт, Оксано!»',
		vocative: 'Докладніше про цю форму, кличний відмінок',
		all: (n) => `Усі імена з нашого списку (${n})`,
		unchecked: 'Імена перевірив ШІ за українськими словниками та в інтернеті, але носій мови їх ще не перевіряв.'
	},
	ownText: {
		title: 'Читайте свій текст',
		lead: 'Вставте щось українською: новину, текст пісні, повідомлення від друга. Натисніть на слово, щоб побачити його значення, і збережіть слова, які варто вивчити.',
		invite: 'Вставте будь-який український текст і натискайте на слова.',
		label: 'Ваш текст',
		limit: 'До 10 000 символів, це приблизно 1700 слів.',
		go: 'Читати',
		going: 'Шукаємо слова…',
		private: 'Ваш текст лишається в цьому браузері. Щоб знайти його слова в словнику, сторінка надсилає нам їхній перелік за абеткою, а коли ви натискаєте на слово — це слово й сусідні. Ми нічого з цього не зберігаємо.',
		privacy: 'Докладніше про приватність',
		empty: 'Тут немає українських слів. Вставте текст, написаний кирилицею.',
		failed: 'Не вдалося звернутися до словника. Ваш текст нікуди не зник: спробуйте ще раз за хвилину.',
		cut: 'Текст задовгий, тому тут лише його початок, до 10 000 символів. Решту вставте окремо.',
		missing: (n) => `${counted(n, 'слова', 'різних слів', 'різних слів')} немає в словнику`,
		counted: 'Частку слів, які ви знаєте, пораховано за вашими картками, без власних назв.',
		noCards: 'Коли у вас з’являться картки, тут буде видно, яку частку тексту ви знаєте.',
		change: 'Змінити текст',
		another: 'Новий текст',
		learn: 'Слова з цього тексту, які варто вивчити',
		learnNote: 'Спершу ті, що трапляються в тексті найчастіше.',
		save: (n) => (n === 1 ? 'Зберегти це слово' : `Зберегти ${counted(n, 'слово', 'слова', 'слів')}`),
		more: 'Показати ще',
		list: 'З моїх текстів',
		allSaved: 'Усі слова цього тексту, які є в словнику, вже збережено або додано до карток.'
	},
	poems: {
		lead: 'Десять класичних віршів, від найкоротшого. Читайте українською, натискайте на слова, а коли треба, увімкніть англійський переклад.',
		invite: 'Десять класичних творів із поясненням кожного слова.',
		lines: (n) => counted(n, 'рядок', 'рядки', 'рядків'),
		about: {
			'day-and-night': 'Чотири рядки про очікування того, хто скаже правду. Шевченко написав їх приблизно за чотири місяці до смерті.',
			'i-stood-and-listened': 'Весна співає молодій жінці про все, про що вона давно мріяла.',
			'at-your-window': 'Закоханий просить жінку не зважати на плач під її вікном. Вірш зі збірки Франка про нещасливе кохання.',
			'joy-and-sorrow': 'Два почуття обіймаються й водночас борються. За цим віршем Олесь назвав свою першу книжку.',
			hope: 'Далеко від України хтось мріє побачити її ще раз. Леся Українка написала цей вірш дитиною, коли заарештували й заслали її тітку.',
			cranes: 'Журавлі летять у вирій, і в їхньому крику чути страх померти на чужині. Покладений на музику, вірш став однією з найвідоміших українських пісень прощання.',
			'cherry-orchard': 'Теплий вечір у селі: вечеря, соловейко, діти сплять. Шевченко написав цей вірш у петербурзькій в’язниці.',
			asters: 'Осінні квіти мріють про сонце й весну. Написано 1905 року, коли в Російській імперії тривала революція.',
			testament: 'Поет каже, де його поховати й що мають зробити живі. Мабуть, найвідоміший український вірш.',
			'contra-spem-spero': 'Назва латинська: «Без надії сподіваюсь». Леся Українка, тяжко хвора з дитинства, написала цей вірш у дев’ятнадцять років.'
		},
		notes: 'Слова в цьому вірші',
		notesLead: 'Давні й поетичні слова та короткі форми, які зберігають ритм.',
		save: (n) => `Зберегти ${counted(n, 'слово, якого', 'слова, яких', 'слів, яких')} немає у ваших списках`,
		saveNote: (title) => 
			`Збережене потрапить до списку «${title}». Пропущено службові та найпростіші слова, як-от «і», а також кілька слів, на картці яких було б інше значення.`,
		allListed: 'Слова цього вірша вже є у ваших списках.',
		next: 'Наступний вірш:',
		colophon: 'Про цей текст',
		from: 'Джерело:',
		fromSite: ', за текстом українських Вікіджерел.',
		publicDomain: (died) => `Автор помер ${died} року, вірш є суспільним надбанням.`,
		changes: 'Небокрай подав його сучасним правописом, додав наголоси, англійський переклад і пояснення слів. Переклад передає кожен рядок близько до тексту й не римується.',
		unchecked: 'Наголоси, переклад і пояснення створено за допомогою ШІ, і носій мови їх ще не перевіряв.'
	},
	modernTexts: {
		lead: 'Вісім коротких текстів, які сучасні українці написали для дорослих читачів, а не для учнів. Читайте українською, натискайте на слова, а коли треба, увімкніть англійський переклад.',
		invite: 'Лист, есеї та жартівливий щоденник, якщо оповідання здаються надто дитячими.',
		kind: { letter: 'Лист', essay: 'Есей', post: 'Допис', story: 'Гумор' },
		about: {
			'frozen-thames': 'Коли Темза ще замерзала, лондонці влаштовували на ній ярмарки. Один із них погано скінчився для пабу.',
			'a-letter-about-chernihiv': 'Ганна радить сестрі, куди поїхати у відпустку на тиждень і скільки це коштуватиме.',
			'life-in-a-flat': 'Перша з двох відповідей на одне запитання: де краще жити, у квартирі чи в будинку? Вирішують злодії, бур’яни й тісний транспорт.',
			'life-in-a-house': 'Друга відповідь: її автор ніколи не жив у квартирі. Дах треба латати, і це нормально.',
			'chinese-style-chicken': 'Як вічно зайнята людина полюбила страву, яку готують до двох годин.',
			'the-day-i-felt-happy': 'Після двох місяців хвороби жінка йде берегом моря й помічає, що в неї нічого не болить.',
			'a-programmers-diary': 'Місяць у компанії без плану, без технічного завдання і з менеджерами, що змінюють один одного. Багато офісного й геймерського сленгу.',
			'two-summits': 'Друзі вирушають на гору в Карпатах: не в тому взутті й запізно вранці.'
		},
		notes: 'Слова в цьому тексті',
		notesLead: 'Розмовні вислови, сленг, назви та слова, ужиті тут у менш звичному значенні.',
		next: 'Наступний текст:',
		colophon: 'Про цей текст',
		from: 'Цей текст носій мови передав до',
		fromCorpus: '(номер',
		fromEnd: '), корпусу українських текстів, які виправили коректори. Імен авторів там не вказано. Ліцензія:',
		changes: 'Де було треба, Небокрай виправив ще кілька помилок, скоротив текст, дав йому назву й поділив на абзаци. Він також додав наголоси, англійський переклад і пояснення слів. Думки в тексті належать його авторові.',
		unchecked: 'Наголоси, переклад і пояснення створено за допомогою ШІ, і носій мови їх ще не перевіряв.'
	},
	read: {
		title: 'Оповідання',
		lead: 'Короткі оповідання й казки з малюнками, більшість із них прочитано вголос. Натисніть на слово, щоб побачити його значення.',
		levels: 'Рівні',
		all: 'Усі',
		level: (n) => `Рівень ${n}`,
		levelShort: 'Рівень',
		known: (percent) => `ви знаєте ${percent}%`,
		learning: (percent) => `вивчаєте ${percent}%`,
		words: (n) => counted(n, 'слово', 'слова', 'слів'),
		pages: (n) => counted(n, 'сторінка', 'сторінки', 'сторінок'),
		none: 'Оповідань поки немає.',
		back: 'Оповідання',
		english: 'Англійською',
		play: 'Слухати',
		pause: 'Пауза',
		playPage: (n) => `Слухати сторінку ${n}`,
		stopPage: (n) => `Зупинити сторінку ${n}`,
		pageOf: (n, total) => `Сторінка ${n} з ${total}`,
		readBy: (name) => `Читає ${name}`,
		speed: 'Швидкість читання',
		key: 'Підкреслених слів ще немає серед ваших карток. Натисніть на будь-яке слово, щоб побачити його значення.',
		keyNew: 'Натисніть на будь-яке слово, щоб побачити його значення.',
		listenFirst: 'Спершу послухати',
		keyListen: 'Натисніть «Слухати»: текст кожної сторінки з’явиться, щойно ви її прослухаєте.',
		showText: 'Показати текст',
		showPage: (n) => `Показати текст сторінки ${n}`,
		addWords: (n, title) =>
			n === 1 ? `Додати нове слово до списку «${title}»` : `Додати ${counted(n, 'нове слово', 'нові слова', 'нових слів')} до списку «${title}»`,
		added: (n, title) => `${counted(n, 'слово збережено', 'слова збережено', 'слів збережено')} до списку «${title}»`,
		addFailed: 'Не вдалося зберегти слова. Спробуйте ще раз за хвилину.',
		noSound: 'Не вдалося відтворити запис. Спробуйте ще раз за хвилину.',
		allSaved: 'Усі слова цього оповідання вже збережено або додано до карток.',
		next: 'Наступне оповідання:',
		mark: 'Позначити прочитаним',
		unmark: 'Позначити непрочитаним',
		marked: 'Ви прочитали це оповідання. Його враховано у вашому шляху.',
		isRead: 'Прочитано',
		role: {
			'Written by': 'текст:',
			'Illustrated by': 'малюнки:',
			'Translated by': 'переклад:',
			'Read by': 'читає',
			'From the book': 'із книги',
			'Compiled by': 'упорядкував',
			'English by': 'англійський переклад:'
		},
		colophon: 'Про це оповідання',
		from: 'Джерело',
		origin: (title) => `Уперше опубліковано як «${title}» на сайті`,
		changes: 'Наголоси додав Небокрай, і він же поділив сторінки на речення.',
		changesTale: 'Небокрай подав текст сучасним правописом, місцями скоротив його, додав наголоси, англійський переклад і обкладинку.',
		publicDomain: 'суспільне надбання'
	},
	meta: {
		site: 'Небокрай',
		lang: 'uk',
		homeTitle: 'Небокрай: українсько-англійський словник з наголосами та відмінюванням',
		title: {
			teachers: 'Уроки й домашні завдання з української для вчителів',
			resources: 'Ресурси для вивчення української', grammar: 'Українські граматичні терміни з поясненнями',
			practice: 'Вправи з української граматики', read: 'Оповідання українською з аудіо для тих, хто вивчає мову',
			extension: 'Українсько-англійський словник у вашому браузері', placement: 'Тест на рівень української',
			phrases: 'Перші українські фрази', dialogues: 'Українські діалоги на щодень', moving: 'Українська для переїзду до України', topics: 'Українські слова за темами', numbers: 'Українські числа, дати, час і ціни',
			stress: 'Вправи на наголос в українських словах', alike: 'Міжмовні омоніми: українська, російська, польська', fromHome: 'Українська для тих, хто чув її вдома', spelling: 'Вправи з українського правопису на слух', points: 'Пояснення української граматики',
			ownText: 'Читайте свій український текст', yourName: 'Ваше ім’я українською та у звертанні', poems: 'Українські вірші з англійським перекладом', modernTexts: 'Сучасні українські тексти з англійським перекладом', words: 'Усі українські слова за літерами'
		},
		letterTitle: (letter) => `Українські слова на літеру ${letter}`,
		storyTitle: (title, english, aloud) => `${title} (${english}): оповідання українською${aloud ? ' з аудіо' : ''}`,
		pointTitle: (intro) => `${intro.titleUk} · Українська граматика`,
		searchTitle: (query: string) => `${query}: пошук · Небокрай`,
		home: 'Безкоштовний українсько-англійський словник для тих, хто вивчає мову. Пошук українською, латинкою чи англійською; наголоси, таблиці відмінювання, аудіо та приклади.',
		teachers: 'Небокрай на уроках української: граматика за рівнями, оповідання, домашні завдання за посиланням і сторінки для друку. Безкоштовно й без облікових записів.',
		about: 'Що таке Небокрай, що тут можна робити, звідки взято слова й хто його створює.',
		read: 'Короткі українські оповідання з малюнками й казки для тих, хто вивчає мову: більшість прочитано вголос, кожне слово пояснено англійською, а поруч видно, яку частку слів ви вже знаєте.',
		yourName: 'Дізнайтеся, як ваше ім’я пишеться українською і як воно змінюється у звертанні: John — це Джон, а вітання — «Привіт, Джоне!» Ім’я лишається у вашому браузері.',
		ownText: 'Вставте будь-який український текст і читайте його: натисніть на слово, щоб побачити значення, дізнайтеся, яку частку тексту ви вже знаєте, і збережіть слова, які варто вивчити.',
		poems: 'Десять класичних українських віршів: Шевченко, Леся Українка, Франко та інші. З наголосами, англійським перекладом кожного рядка й поясненням слів.',
		poemTitle: (title, author) => `${title}, ${author}: вірш з англійським перекладом`,
		poem: (title, author) =>
			`${title} (${author}): український текст із наголосами, англійський переклад кожного рядка й пояснення слів.`,
		modernTexts: 'Вісім коротких текстів сучасних українців для дорослих, які вивчають мову: лист, есеї та жартівливий щоденник, з наголосами, англійським перекладом і поясненням складних слів.',
		modernTextTitle: (title, english) => `${title} (${english}): український текст з англійським перекладом`,
		modernText: (title, english, words) =>
			`${title} (${english}): ${counted(words, 'слово', 'слова', 'слів')} живої сучасної мови з наголосами, англійським перекладом кожного абзацу й поясненням слів.`,
		readStory: (title, english, level, aloud) =>
			`${title} (${english}): українське оповідання з малюнками для тих, хто вивчає мову${level ? `, рівень ${level} з 5` : ''}; ${aloud ? 'його читають уголос, а ' : ''}кожне слово пояснено англійською.`,
		learn: 'Почніть вивчати українську: абетка з вправами на всі 33 літери, 1000 найуживаніших слів, граматичні терміни з поясненнями та вправи з граматики.',
		placement: 'Уже трохи знаєте українську? Тест на 5–7 хвилин із 80 слів і щонайбільше 30 запитань з граматики покаже, з чого почати картки й уроки граматики.',
		extension: 'Безплатне розширення для Chrome, Firefox та Edge: двічі клацніть українське слово на будь-якій сторінці, щоб побачити його значення, наголос і форму та зберегти до своїх списків.',
		sources: 'Звідки в Небокраї слова, частотність, приклади речень і записи вимови та за якою ліцензією кожне джерело.',
		privacy: 'Що Небокрай зберігає, а що ні: без реклами й сторонніх трекерів, файли cookie лише для входу й налаштувань, і що зберігають обліковий запис та повідомлення.',
		stats: 'Відвідування, пошуки й облікові записи Небокраю, пораховані без файлів cookie. Лише для власника сайту.',
		suggestions: 'Виправлення до словника, які запропонували читачі, на розгляд. Лише для власника сайту.',
		grammarPoints: 'Граматичні теми української для тих, хто вчить мову, кожна на сторінці: схема, закінчення й приклади для дієслів, прийменників, відмінків і чисел.',
		grammarPoint: (title: string) => `${title}: схема, закінчення, приклади з живих українських речень і типові помилки. А потім тренування.`,
		caseTitle: (name) => `${name}: вживання, закінчення, приклади`,
		casePage: (name, question) =>
			`${name}${question ? ` (${question})` : ''} в українській мові: коли його вживати, закінчення, короткі приклади з перекладом і що легко сплутати.`,
		grammar: 'Українські граматичні терміни простими словами: рід, сім відмінків і питання до кожного, вид дієслова, і що вони змінюють у реченні.',
		resources: 'Курси, подкасти, словники й інструменти для вивчення української, дібрані вручну, з рівнем і вартістю кожного.',
		support: 'Куди зробити внесок для України: United24 та інші фонди для оборони, медицини, допомоги, дітей, освіти, тварин, відбудови, культури й ветеранів.',
		commonWords: '1000 найуживаніших українських слів за частотою, кожне з наголосом, частиною мови та значенням англійською.',
		words: 'Увесь українсько-англійський словник за літерами: кожне слово за абеткою, з наголосом, формами та значеннями.',
		commonWordsPage: (range, words) =>
			`Найуживаніші українські слова, місця ${range}: ${words} та інші, кожне з наголосом, частиною мови та значенням англійською.`,
		letter: (letter, first, last) =>
			`Українські слова на літеру ${letter}, від «${first}» до «${last}», кожне зі значенням англійською, наголосом і формами.`,
		other: 'Статті словника, що не починаються з української літери: знаки та слова, записані іншими абетками.',
		saved: 'Слова, які ви зберегли: у цьому браузері або у вашому обліковому записі.',
		import: 'Імпортуйте колоду Anki разом із поступом або список українських слів із текстового чи CSV-файлу. Файл читається у вашому браузері.',
		review: 'Картки для збережених і найуживаніших українських слів: кожне слово повертається незадовго до того, як ви його забули б.',
		alphabet: 'Навчіться читати українську абетку: усі 33 літери зі звуками й латинським записом та вправи на літерах і справжніх словах, які пам’ятають ваші помилки.',
		topics: 'Українські слова для повсякденних ситуацій, по десять у кожній темі: їжа, покупки, подорожі, дім, родина, робота, погода тощо. Слухайте, тренуйте й зберігайте.',
		numbers: 'Українські числа, дні тижня, місяці, дати, час і ціни з наголосами й записом латинкою. Слухайте, а тоді тренуйтеся на слух.',
		sharedList: 'Список українських слів, яким із вами поділилися: послухайте їх, потренуйте й збережіть до карток.',
		topicTitle: (name) => `${name}: українські слова`,
		topic: (name, words) =>
			`${name}: десять українських слів, щоб слухати й тренувати (${words} та інші). Кожне з наголосом, значенням і записом латинкою.`,
		dialogues: 'Одинадцять коротких українських діалогів з англійським перекладом: від кав’ярні й лікаря до оренди квартири й таксі. Слухайте, читайте й кажіть свої репліки.',
		moving: 'Українська для перших тижнів в Україні: таксі, квартира, ремонт, посилка та ЦНАП. Скажіть свої репліки й навчіться розуміти відповіді.',
		phraseGroup: (phrases) =>
			`Українські фрази, щоб слухати й повторювати: ${phrases} та інші. Кожна з наголосом, значенням і записом латинкою, а тоді коротка вправа.`,
		phrases: 'Перші українські фрази, щоб слухати й повторювати: привіт, дякую, як справи, мене звати. Кожна з наголосом, значенням і записом латинкою, а тоді коротка вправа.',
		alike: 'Українські слова, схожі на російські чи польські, але з іншим значенням: неділя — це Sunday, а не week. Список і коротка вправа з реченнями.',
		fromHome: 'Ви чули українську вдома, але читаєте чи пишете нею насилу? З чого почати і які загальновживані слова відповідають домашнім: бараболя, цьоця, ровер, трак.',
		spelling: 'Послухайте українське слово й напишіть його: апостроф, м’який знак, ненаголошені е та и, подвоєні літери. Дізнайтеся, у якій літері помилка й чому.',
		stress: 'Потренуйтеся в українських наголосах: прочитайте слово без знака наголосу, знайдіть наголошену голосну й перевірте себе. Є й іменники, у яких наголос у множині переходить на інший склад.',
		practice: 'Тренуйте українську граматику на справжніх реченнях: заповніть пропуск після прийменника потрібним відмінком. Десять речень у раунді, а кожне правило повертається, перш ніж забудеться.',
		report: 'Повідомте про помилку в словнику або про проблему на сайті.',
		updates: 'Що нового в Небокраї: додані можливості та зміни за датами, від найновішого, з посиланням на те, де це можна побачити.',
		kind: 'Українсько-англійський словник',
		picture: 'Небокрай, українсько-англійський словник. Слово «небокрай» (horizon) з позначеним наголосом.',
		wordTitleShows: (has) => listOf([
			has.stress && 'наголос', has.table && (has.table === 'conjugation' ? 'дієвідмінювання' : 'відмінювання')
		], 'і'),
		vesumTitle: (word, table) =>
			`${word}: ${table === 'conjugation' ? 'дієвідмінювання' : table ? 'відмінювання' : 'українське слово'}`,
		vesumDescription: (word, pos, table) =>
			`${word} (${pos}): українське слово, значення якого в Небокраї ще немає.${table ? ` З повною таблицею ${table === 'conjugation' ? 'дієвідмінювання' : 'відмінювання'}.` : ''}`,
		wordShows: (has) => {
			const shown = listOf([
				has.stress && 'наголос', has.audio && 'аудіо',
				has.table && `повна таблиця ${has.table === 'conjugation' ? 'дієвідмінювання' : 'відмінювання'}`,
				has.examples && 'приклади речень'
			], 'та');
			return shown && `На сторінці: ${shown}.`;
		}
	},
	resources: {
		intro: 'Інші добрі місця, де можна вчити українську:',
		priceLabel: 'Ціна',
		prices: { any: 'Будь-яка', free: 'Безкоштовні', paid: 'Платні' },
		orderLabel: 'Порядок',
		orders: { easiest: 'Спершу легші', hardest: 'Спершу складніші' },
		kinds: {
			course: 'Курси', podcast: 'Подкасти', reading: 'Читання', dictionary: 'Словники',
			tool: 'Інструменти', tutor: 'Репетитори', community: 'Спільноти'
		},
		kind: {
			course: 'Курс', podcast: 'Подкаст або відео', reading: 'Читання й слухання',
			dictionary: 'Словник або довідник', tool: 'Інструмент', tutor: 'Репетитори', community: 'Спільнота'
		},
		cost: { free: 'Безкоштовно', freemium: 'Безкоштовно + платне', paid: 'Платно' },
		pill: { free: 'Безкоштовно', paid: 'Платно', plusPaid: '+ платне' },
		ukOnly: 'УКР',
		ukOnlyHint: 'Лише українською',
		levels: {
			beginner: 'Початковий рівень',
			intermediate: 'Середній рівень',
			advanced: 'Високий рівень',
			'beginner-intermediate': 'Початковий і середній рівні',
			'intermediate-advanced': 'Середній рівень і вище',
			'beginner-intermediate-advanced': 'Будь-який рівень'
		},
		count: (shown: number, total: number) =>
			shown === total ? counted(total, 'ресурс', 'ресурси', 'ресурсів') : `${shown} з ${total}`,
		reviewed: (date: string) => `Востаннє перевірено ${date}`,
		howTitle: 'Як ми добираємо',
		how: 'Кожне посилання тут ми самі відкрили й переглянули. Усе в списку корисне й без оплати або чітко позначене як платне. Тут немає російських ресурсів, і ніхто не платить за місце в списку: жодної реклами й жодних партнерських посилань.',
		suggestLead: 'Знаєте добрий ресурс, якого тут бракує?',
		suggest: 'Запропонуйте його'
	},
	keyboard: {
		toggle: 'Українська клавіатура',
		label: 'Українська клавіатура',
		shift: 'Велика літера',
		backspace: 'Видалити',
		space: 'пробіл',
		holdFor: (key: string, alt: string) => `${key} (утримуйте для ${alt})`,
		stress: 'Наголос: ставить або знімає його на голосній перед курсором',
		physical: 'Друкувати українською на своїй клавіатурі',
		phonetic: 'Фонетична розкладка: п на клавіші P'
	},
	error: {
		missingTitle: 'Такої сторінки немає',
		failedTitle: 'Щось пішло не так',
		description: 'За цією адресою в Небокраї немає сторінки.',
		missing: 'Можливо, в адресі помилка або сторінку перенесено.',
		noWord: (word: string) => `У словнику немає сторінки для «${word}». Пошук може знайти це слово в іншому написанні.`,
		failed: 'Не вдалося показати сторінку. Спробуйте ще раз за хвилину.',
		offlineTitle: 'Немає з’єднання',
		stillOffline: 'З’єднання досі немає.',
		offline: 'Для цієї сторінки потрібен інтернет. Вона відкриється сама, щойно з’єднання відновиться.',
		retry: 'Спробувати ще раз',
		toFlashcards: 'Повторити картки',
		backOnline: 'З’єднання відновлено.',
		searchFor: (word: string) => `Шукати «${word}»`,
		toDictionary: 'До словника',
		toLearn: 'До навчання',
		report: 'Якщо це повторюється, напишіть нам.'
	},
	report: {
		title: 'Повідомити про помилку',
		kindLegend: 'Що не так?',
		kinds: {
			meaning: 'Неправильне чи відсутнє значення',
			stress: 'Неправильний наголос',
			forms: 'Неправильна форма слова',
			missing: 'Бракує слова',
			example: 'Невдалий приклад речення',
			site: 'Щось на сайті не працює',
			resource: 'Запропонувати ресурс для навчання',
			other: 'Інше'
		},
		messageLabel: 'Як має бути?',
		messageLabelOther: 'Розкажіть докладніше',
		placeholders: {
			meaning: 'Яке значення неправильне чи відсутнє і яким воно має бути',
			stress: 'Правильний наголос, наприклад кни́га',
			forms: 'Яка форма неправильна і якою вона має бути',
			missing: 'Слово і, якщо знаєте, що воно означає',
			example: 'Яке речення і що з ним не так',
			site: 'Що ви робили, чого очікували і що сталося натомість',
			resource: 'Посилання і кому цей ресурс стане в пригоді',
			other: 'Ваше повідомлення'
		},
		emailLabel: 'Електронна пошта (необов’язково)',
		emailHint: 'Лише якщо хочете отримати відповідь. Ми видалимо її, коли закриємо звернення.',
		contextLabel: 'Ми додамо:',
		contextEntry: (word: string, pos: string) => `${word} (${pos})`,
		contextQuery: (q: string) => `ваш пошуковий запит «${q}»`,
		contextPage: 'сторінку, з якої ви прийшли',
		send: 'Надіслати',
		required: 'Будь ласка, опишіть проблему.',
		noKind: 'Виберіть, що не так.',
		badEmail: 'Здається, в адресі пошти є помилка. Виправте її або залиште поле порожнім.',
		sending: 'Надсилаємо…',
		failed: 'Не вдалося надіслати звернення. Спробуйте ще раз або напишіть на contact@nebokrai.app.',
		tooMany: 'Ви надіслали кілька звернень за короткий час. Зачекайте кілька хвилин і спробуйте ще раз.',
		check: 'Перевірка, що ви не бот, ще не завершилася. Зачекайте, доки у віконці вище з’явиться позначка, або поставте її, і надішліть ще раз.',
		checkNote: 'Cloudflare Turnstile перевіряє, що це надсилає людина, а не бот.',
		thanks: 'Дякуємо!',
		thanksBody: 'Ми читаємо кожне звернення.',
		fixUpstream: 'Ви також можете виправити це в джерелі, щоб виправлення отримали всі:',
		onWiktionary: (word: string) => `«${word}» у Вікісловнику`,
		addToWiktionary: (word: string) => `Додати «${word}» до Вікісловника`,
		preview: 'Що надіслано',
		another: 'Повідомити про інше',
		toWord: 'Назад до слова'
	},
	suggest: {
		toggle: 'Запропонувати виправлення',
		how: 'Натисніть на те, що хочете виправити: слово, значення, приклад або форму.',
		part: {
			headword: 'Слово',
			meaning: (n: number) => `Значення ${n}`,
			quote: 'Цитата',
			example: 'Приклад речення',
			form: (tags: string) => (tags ? `Форма: ${tags}` : 'Форма'),
			newWord: 'Нове слово'
		},
		open: (part: string) => `Запропонувати виправлення: ${part}`,
		now: 'Зараз',
		proposed: 'Ваша пропозиція',
		ukrainian: 'Українською',
		english: 'Англійською',
		note: 'Чому (необов’язково)',
		notePlaceholder: 'Джерело або як сказали б ви',
		native: 'Українська — моя рідна мова',
		name: 'Ім’я для подяки (необов’язково)',
		licence: 'Надсилаючи, ви погоджуєтеся, що вашу пропозицію можна опублікувати на умовах CC BY-SA 4.0.',
		cancel: 'Скасувати',
		send: 'Надіслати',
		sending: 'Надсилаємо…',
		gone: 'Ця частина сторінки змінилася. Оновіть сторінку і спробуйте ще раз.',
		tooLong: 'Текст задовгий. Скоротіть його і надішліть ще раз.',
		failed: 'Не вдалося надіслати пропозицію. Спробуйте ще раз.',
		tooMany: 'Ви надіслали багато пропозицій за короткий час. Зачекайте кілька хвилин і спробуйте ще раз.',
		thanks: 'Дякуємо! Вашу пропозицію надіслано.'
	},
	comments: {
		title: 'Коментарі',
		none: 'Коментарів ще немає. Поставте запитання або поділіться порадою.',
		label: 'Ваш коментар',
		placeholder: 'Поставте запитання або поділіться порадою…',
		name: 'Ім’я (необов’язково)',
		anonymous: 'Анонім',
		note: (max: string) => `Коментар одразу бачать усі. До ${max} символів.`,
		rules: 'Будьте доброзичливі й пишіть про українську мову та її граматику. Заборонено образи, мову ворожнечі, погрози, вміст сексуального чи насильницького характеру, спам і чужі особисті дані. Коментарі, що порушують ці правила, ми приховуємо.',
		agree: 'Я погоджуюся з цими правилами',
		mustAgree: 'Спершу поставте позначку, що погоджуєтеся з правилами.',
		post: 'Надіслати коментар',
		posting: 'Надсилаємо…',
		posted: 'Ваш коментар додано.',
		report: 'Поскаржитися',
		reportLabel: (who: string) => `Поскаржитися на коментар від: ${who}`,
		reported: 'Скаргу надіслано',
		reportThanks: 'Дякуємо. Скаргу на коментар надіслано.',
		hiddenForYou: 'Ви поскаржилися на цей коментар, тож для вас його приховано.',
		showReported: 'Показати',
		hide: 'Сховати',
		unhide: 'Показати знову',
		hidden: 'Сховано',
		reports: (n: number) => `${n} ${
			n % 10 === 1 && n % 100 !== 11 ? 'скарга'
			: n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'скарги'
			: 'скарг'}`,
		empty: 'Спершу напишіть коментар.',
		tooLong: 'Коментар або ім’я задовгі. Скоротіть і надішліть ще раз.',
		tooMany: 'Ви надіслали кілька коментарів за короткий час. Зачекайте кілька хвилин і спробуйте ще раз.',
		failed: 'Не вдалося надіслати коментар. Спробуйте ще раз.',
		actionFailed: 'Не вдалося. Спробуйте ще раз.'
	},
	addWord: {
		add: (word: string) => `Додати «${word}»`,
		notMeant: 'Не те, що шукали?',
		addMeaning: 'Додати значення',
		stressHint: 'Натисніть на голосну, щоб позначити наголос.',
		stressOn: (letter: string, n: number) => `Наголос на ${letter}, літера ${n}`,
		meaning: 'Що це означає англійською',
		meaningPlaceholder: 'Кількома словами',
		posLegend: 'Частина мови',
		pos: {
			noun: 'іменник',
			verb: 'дієслово',
			adjective: 'прикметник',
			adverb: 'прислівник',
			other: 'інше',
			unknown: 'не знаю'
		},
		more: '+ Приклад або ім’я для подяки',
		note: 'Приклад або де ви це бачили (необов’язково)',
		exists: 'Це слово вже є в словнику. Оновіть сторінку, щоб його побачити.',
		addEnglish: (english: string) => `Додати українське слово для «${english}»`,
		ukrainian: 'Слово українською',
		ukrainianPlaceholder: 'Наприклад: ґудзик',
		known: (word: string) => `«${word}» вже є в словнику.`,
		open: 'Відкрити його сторінку',
		thanks: (others: number) =>
			others
				? `Дякуємо! Ви не перші: це слово вже просили додати (${others}).`
				: 'Дякуємо! Ми перевіримо слово, перш ніж його додати.'
	},
	suggestReview: {
		tabs: { new: 'Нові', accepted: 'Прийняті', rejected: 'Відхилені', applied: 'Внесені' },
		none: 'Тут порожньо.',
		now: 'Зараз',
		suggested: 'Пропозиція',
		why: 'Чому',
		native: 'носій мови',
		signedIn: 'з обліковим записом',
		anonymous: 'без облікового запису',
		accept: 'Прийняти',
		reject: 'Відхилити',
		reopen: 'Відкрити знову',
		markApplied: 'Позначити внесеним',
		failed: 'Не вдалося. Спробуйте ще раз.',
		noEntry: 'Статті ще немає.',
		seen: 'Приклад або де трапилося',
		asks: (n: number) => `просили ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'раз' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'рази' : 'разів'}`,
		link: (n: number) => (n ? `Пропозиції на розгляд (${n})` : 'Пропозиції')
	}
};

const messages: Record<Lang, Messages> = { en, uk };

export function messagesFor(lang: Lang): Messages {
	return messages[lang];
}

/** A label from forms.ts in the interface language (English if untranslated). */
export function formLabel(m: Messages, label: string): string {
	return m.forms[label] ?? label;
}

/** Part-of-speech display name. */
export function posLabel(m: Messages, pos: string): string {
	return m.pos[pos] ?? pos.charAt(0).toUpperCase() + pos.slice(1);
}

/** A grammar tag as a reader sees it: "animal-not-person" is "animal", or «тварина». */
export function tagLabel(m: Messages, lang: Lang, tag: string): string {
	const term = termOf(tag);
	if (term) return m.grammar.terms[term].name.toLocaleLowerCase(lang);
	return m.grammar.tags[tag] ?? tag.replace(/-/g, ' ');
}

/** A form's name with what it does not cover after it in brackets: "also (dialectal)". */
export function formName(m: Messages, lang: Lang, name: string | null, extra: string[]): string {
	const rest = extra.map((tag) => tagLabel(m, lang, tag)).join(', ');
	if (!name) return rest;
	return rest ? `${name} (${rest})` : name;
}

/** The line about a word from home as a screen reader is told it: кобіта “woman” is heard mostly in some regions. Across Ukraine: жі́нка. */
export function homeSaid(m: Messages, note: { word: string; means: string; say: string; kind: 'region' | 'older' | 'russian' | 'english' }): string {
	return `${note.word} “${note.means}”${m.fromHome.is[note.kind]} ${m.fromHome.instead[note.kind]} ${note.say}.`;
}

/** The line about a look-alike as a screen reader is told it: In Russian, город means “city”. In Ukrainian that is місто. */
export function alikeSaid(m: Messages, note: { lang: 'ru' | 'pl'; word: string; means: string; say: string; also: boolean }): string {
	return `${m.alike.inLang[note.lang]} ${note.word} ${note.also ? m.alike.alsoMeans : m.alike.means} “${note.means}”. ${m.alike.say} ${note.say}.`;
}

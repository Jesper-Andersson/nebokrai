// An Anki deck file (.apkg) of the visitor's flashcards with their schedule,
// so that what was learnt here can be carried on in Anki. The text file
// (export.ts) cannot do it: Anki's text import has no columns for a card's
// progress. A deck file can, and it opens on a phone too, with no add-on.
//
// The file is a zip around an SQLite database, here in the oldest shape Anki
// still writes itself ("legacy", schema 11), which every version can read. Both
// sides count memory with FSRS, so a card's stability and difficulty go across
// as they are and its next review stays on its day. With FSRS switched off,
// Anki goes by the interval and the ease, which are given as well.
//
// What cannot go along: the log of answers, for the site keeps a card's last
// state and not each answer. Anki's own statistics begin at the import.
//
// Tried in Anki's own code (the `anki` package 26.11 from PyPI, 2026-12-27).
// Learnt there: a card that is already in Anki keeps the progress it has there,
// whatever the file says, so a second file can only add cards. And a note or a
// note type that is newer in the file replaces the one in Anki, with what the
// learner wrote on the card, their tags and their own design: hence MADE.
import { CSS, DECK, FIELDS, NOTE_TYPE, TEMPLATE } from './anki-connect.ts';
import { ankiFields, ankiGuid } from './export.ts';
import { writeZip } from './import/zip.ts';
import { LEARNING, REVIEW, dayNumber, easeOf, type ReviewCard } from './review/fsrs.ts';
import type { WordCard } from './search/word.ts';

/** The part of sql.js this file uses. */
export interface SqlWriter {
	Database: new () => {
		run(sql: string, params?: (string | number)[]): unknown;
		export(): Uint8Array;
		close(): void;
	};
}

/** The ids of the note type and the deck: always the same, or each file would bring a note type of its own. */
const MODEL_ID = 1798300800000;
const DECK_ID = 1798300800001;
/**
 * When the notes and the note type were last changed, in seconds: one fixed
 * time, so that no later file counts as newer. To be raised when FIELDS, CSS or
 * TEMPLATE changes and the change is worth more than what learners changed.
 */
const MADE = 1798300800;
/** Anki's "Default" deck and settings, which every collection has. */
const DEFAULT_ID = 1;

const SCHEMA = `
CREATE TABLE col (id integer PRIMARY KEY, crt integer NOT NULL, mod integer NOT NULL, scm integer NOT NULL,
	ver integer NOT NULL, dty integer NOT NULL, usn integer NOT NULL, ls integer NOT NULL, conf text NOT NULL,
	models text NOT NULL, decks text NOT NULL, dconf text NOT NULL, tags text NOT NULL);
CREATE TABLE notes (id integer PRIMARY KEY, guid text NOT NULL, mid integer NOT NULL, mod integer NOT NULL,
	usn integer NOT NULL, tags text NOT NULL, flds text NOT NULL, sfld integer NOT NULL, csum integer NOT NULL,
	flags integer NOT NULL, data text NOT NULL);
CREATE TABLE cards (id integer PRIMARY KEY, nid integer NOT NULL, did integer NOT NULL, ord integer NOT NULL,
	mod integer NOT NULL, usn integer NOT NULL, type integer NOT NULL, queue integer NOT NULL, due integer NOT NULL,
	ivl integer NOT NULL, factor integer NOT NULL, reps integer NOT NULL, lapses integer NOT NULL, left integer NOT NULL,
	odue integer NOT NULL, odid integer NOT NULL, flags integer NOT NULL, data text NOT NULL);
CREATE TABLE revlog (id integer PRIMARY KEY, cid integer NOT NULL, usn integer NOT NULL, ease integer NOT NULL,
	ivl integer NOT NULL, lastIvl integer NOT NULL, factor integer NOT NULL, time integer NOT NULL, type integer NOT NULL);
CREATE TABLE graves (usn integer NOT NULL, oid integer NOT NULL, type integer NOT NULL);
CREATE INDEX ix_notes_usn ON notes (usn);
CREATE INDEX ix_cards_usn ON cards (usn);
CREATE INDEX ix_revlog_usn ON revlog (usn);
CREATE INDEX ix_cards_nid ON cards (nid);
CREATE INDEX ix_cards_sched ON cards (did, queue, due);
CREATE INDEX ix_revlog_cid ON revlog (cid);
CREATE INDEX ix_notes_csum ON notes (csum);`;

const deckRow = (id: number, name: string, mod: number) => ({
	id, name, mod, usn: 0, conf: DEFAULT_ID, desc: '', dyn: 0, collapsed: false, browserCollapsed: false,
	extendNew: 0, extendRev: 0, newToday: [0, 0], revToday: [0, 0], lrnToday: [0, 0], timeToday: [0, 0]
});

const noteType = {
	id: MODEL_ID, name: NOTE_TYPE, type: 0, mod: MADE, usn: 0, sortf: 0, did: DECK_ID, css: CSS,
	latexPre: '', latexPost: '', latexsvg: false, req: [[0, 'any', [0]]], tags: [], vers: [],
	flds: FIELDS.map((name, ord) => ({ name, ord, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] })),
	tmpls: [{ name: TEMPLATE.Name, ord: 0, qfmt: TEMPLATE.Front, afmt: TEMPLATE.Back, bqfmt: '', bafmt: '', did: null }]
};

/** 04:00 on the visitor's clock on day `n` (dayNumber), in seconds: when Anki's day turns too. */
function dayStart(n: number): number {
	const day = new Date(n * 86_400_000);
	return new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 4).getTime() / 1000;
}

interface AnkiSchedule {
	type: number;
	queue: number;
	due: number;
	ivl: number;
	factor: number;
	reps: number;
	lapses: number;
	left: number;
	data: string;
}

/** A card's place in Anki's schedule. `first` is the day the file counts days from; `place` puts new cards in order. */
export function scheduleOf(card: ReviewCard | undefined, first: number, place: number): AnkiSchedule {
	if (!card || !card.last_review) {
		return { type: 0, queue: 0, due: place, ivl: 0, factor: 0, reps: 0, lapses: 0, left: 0, data: '{}' };
	}
	const learning = card.state !== REVIEW;
	const memory = {
		s: Number(card.stability.toFixed(4)), d: Number(card.difficulty.toFixed(3)),
		// When it was last answered: without a log Anki would guess it from the interval
		lrt: Math.floor(card.last_review / 1000)
	};
	// Anki's own steps are the site's: 1 and 10 minutes for a new word, 10 for a forgotten one
	const stepsLeft = card.state === LEARNING ? Math.max(1, 2 - card.step) : 1;
	return {
		type: card.state,
		queue: learning ? 1 : 2,
		// A card being learnt comes back at a time, any other on a day
		due: learning ? Math.floor(card.due / 1000) : dayNumber(card.due) - first,
		ivl: card.state === LEARNING ? 0 : Math.max(1, dayNumber(card.due) - dayNumber(card.last_review)),
		factor: card.state === LEARNING ? 0 : Math.round(easeOf(card) * 1000),
		reps: card.reps,
		lapses: card.lapses,
		left: learning ? stepsLeft : 0,
		data: JSON.stringify(memory)
	};
}

/**
 * The deck file for these words, in this order. A word with no card in
 * `progress` goes along as a new card.
 */
export async function ankiPackage(
	SQL: SqlWriter, words: WordCard[], progress: ReadonlyMap<string, ReviewCard>, posName: (pos: string) => string,
	now: number
): Promise<Blob> {
	const seconds = Math.floor(now / 1000);
	// Days are counted from the earliest one in the file, so that none is below nought
	const first = words.reduce((day, { word }) => {
		const card = progress.get(word);
		return card ? Math.min(day, dayNumber(card.due)) : day;
	}, dayNumber(now));
	const crt = dayStart(first);
	const conf = {
		schedVer: 2, sched2021: true, creationOffset: new Date(crt * 1000).getTimezoneOffset(), curDeck: DECK_ID,
		activeDecks: [DECK_ID], curModel: MODEL_ID, nextPos: words.length + 1, collapseTime: 1200, timeLim: 0,
		estTimes: true, dueCounts: true, newSpread: 0, sortType: 'noteFld', sortBackwards: false, addToCur: true, dayLearnFirst: false
	};
	const presets = {
		[DEFAULT_ID]: {
			id: DEFAULT_ID, name: 'Default', mod: 0, usn: 0, maxTaken: 60, autoplay: true, timer: 0, replayq: true, dyn: false,
			new: { bury: false, delays: [1, 10], initialFactor: 2500, ints: [1, 4, 0], order: 1, perDay: 20 },
			rev: { bury: false, ease4: 1.3, ivlFct: 1, maxIvl: 36500, perDay: 200, hardFactor: 1.2 },
			lapse: { delays: [10], leechAction: 1, leechFails: 8, minInt: 1, mult: 0 }
		}
	};
	const decks = { [DEFAULT_ID]: deckRow(DEFAULT_ID, 'Default', 0), [DECK_ID]: deckRow(DECK_ID, DECK, seconds) };

	const db = new SQL.Database();
	try {
		db.run(SCHEMA);
		db.run('INSERT INTO col VALUES (1, ?, ?, ?, 11, 0, 0, 0, ?, ?, ?, ?, ?)', [
			crt, now, now, JSON.stringify(conf), JSON.stringify({ [MODEL_ID]: noteType }), JSON.stringify(decks),
			JSON.stringify(presets), '{}'
		]);
		// One transaction: 10,000 words take a second that way
		db.run('BEGIN');
		for (const [i, word] of words.entries()) {
			const { word: front, meaning, details, tags } = ankiFields(word, posName);
			const id = now + i;
			db.run('INSERT INTO notes VALUES (?, ?, ?, ?, -1, ?, ?, ?, 0, 0, \'\')', [
				id, ankiGuid(word.word), MODEL_ID, MADE, ` ${tags.join(' ')} `, [front, meaning, details].join('\x1f'), front
			]);
			const s = scheduleOf(progress.get(word.word), first, i + 1);
			db.run('INSERT INTO cards VALUES (?, ?, ?, 0, ?, -1, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?)', [
				id, id, DECK_ID, seconds, s.type, s.queue, s.due, s.ivl, s.factor, s.reps, s.lapses, s.left, s.data
			]);
		}
		db.run('COMMIT');
		return await writeZip([
			{ name: 'collection.anki2', data: new Uint8Array(db.export()) },
			// The pictures and sounds in the deck: none
			{ name: 'media', data: new TextEncoder().encode('{}') }
		]);
	} finally {
		db.close();
	}
}

// Review cards outside the scheduler (src/lib/review/cards.ts, decks.ts):
// reading them defensively, joining two copies, and what to show next.
// Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
	ASK_AFTER, KIN_APART, KIN_DAYS, NEW_HOLD, ROUND, answersLeft, mergeCards, nextUp, parseCards, plan, roundResult, span, type Related
} from '../src/lib/review/cards.ts';
import {
	DEFAULT_SETTINGS, FIRST_TO_SAY, MAX_PLAN_LENGTH, cleanPlan, listDeck, listOfDeck, newWords, parseSettings, reviewEstimate, reviewWords,
	standingDecks, withStartDeck, wordsOfDeck
} from '../src/lib/review/decks.ts';
import {
	AGAIN, DAY, GOOD, MINUTE, NEW, REVIEW, answer, dayNumber, newCard, retrievability, type Rating, type ReviewCard
} from '../src/lib/review/fsrs.ts';

// Midday local time: no step here crosses 04:00.
const T0 = new Date(2026, 10, 12, 12, 0).getTime();

/** A card answered with each rating in turn, every answer at the card's due time. */
function reviewed(word: string, ratings: Rating[], start = T0): ReviewCard {
	let card = newCard(word, start);
	let now = start;
	for (const rating of ratings) {
		card = answer(card, rating, now);
		now = card.due;
	}
	return card;
}

const byWord = (cards: ReviewCard[]) => new Map(cards.map((card) => [card.word, card]));

test('parseCards keeps well-formed cards and drops the rest', () => {
	const good = reviewed('вода', [GOOD, GOOD]);
	assert.deepEqual(parseCards([good], T0 + DAY), [good]);
	assert.deepEqual(parseCards('nonsense'), []);
	const bad = [
		null, 'вода', { ...good, word: '' }, { ...good, word: 'я'.repeat(101) }, { ...good, stability: 0 },
		{ ...good, stability: Infinity }, { ...good, difficulty: 11 }, { ...good, state: NEW }, { ...good, state: 4 },
		{ ...good, reps: 0 }, { ...good, lapses: good.reps + 1 }, { ...good, due: 'tomorrow' }, { ...good, step: -1 }
	];
	assert.deepEqual(parseCards(bad, T0 + DAY), []);
	// The same word twice: the first is kept.
	assert.equal(parseCards([good, { ...good, reps: 9 }], T0 + DAY).length, 1);
	assert.equal(parseCards([good, reviewed('хліб', [GOOD])], T0 + DAY, 1).length, 1);
});

test('parseCards does not believe a clock that runs ahead', () => {
	const card = reviewed('вода', [GOOD]);
	const ahead = { ...card, last_review: T0 + 30 * DAY, due: T0 + 31 * DAY, added_at: T0 + 30 * DAY };
	const [read] = parseCards([ahead], T0);
	assert.deepEqual([read.last_review, read.added_at], [T0, T0]);
	// A due time before the review, or centuries on, is brought into range.
	assert.equal(parseCards([{ ...card, due: 1 }], T0 + DAY)[0].due, card.last_review);
});

test('mergeCards keeps the copy reviewed later', () => {
	const once = reviewed('вода', [GOOD]);
	const twice = answer(once, GOOD, once.due);
	const bread = reviewed('хліб', [AGAIN]);
	assert.deepEqual(mergeCards([once, bread], [twice]), byWord([twice, bread]));
	assert.deepEqual(mergeCards([twice], [once, bread]), byWord([twice, bread]));
	// Reviewed at the same moment: the copy with more answers.
	assert.equal(mergeCards([once], [{ ...once, reps: 2 }]).get('вода')?.reps, 2);
});

test('plan: learning steps, then what is due, then new words up to the limit', () => {
	const due = reviewed('вода', [GOOD, GOOD], T0 - 3 * DAY); // in review, due about a day ago
	const later = reviewed('хліб', [GOOD, GOOD], T0 - DAY); // in review, due tomorrow
	const learning = reviewed('сіль', [GOOD], T0 - MINUTE); // on its second step, nine minutes to go
	const unsaved = reviewed('мед', [GOOD, GOOD], T0 - 3 * DAY); // due, but its word is in no deck
	const cards = byWord([due, later, learning, unsaved]);
	const words = ['кіт', 'вода', 'хліб', 'сіль', 'пес', 'кіт', 'дім'];

	// A limit of three, and сіль was met a minute ago: two more today.
	const today = plan(cards, words, 3, T0);
	assert.deepEqual(today.learning, [learning]);
	assert.deepEqual(today.due, [due]);
	assert.deepEqual(today.fresh, ['кіт', 'пес']); // each word once, in the order given

	// Not yet time for the learning card: the review comes first.
	assert.equal(nextUp(today, T0), due);
	assert.equal(nextUp(today, learning.due), learning);
	// Nothing else left: the learning card is shown ahead of its time.
	assert.equal(nextUp({ learning: [learning], due: [], fresh: [] }, T0), learning);
	assert.deepEqual(nextUp({ learning: [], due: [], fresh: ['кіт'] }, T0), newCard('кіт', T0));
	assert.equal(nextUp({ learning: [], due: [], fresh: [] }, T0), null);
});

/** A card in review, last answered `ago` days before T0 and left with `stability`, due `due` days before it. */
const overdue = (word: string, ago: number, stability: number, due: number): ReviewCard => ({
	...reviewed(word, [GOOD, GOOD]), stability, added_at: T0 - 90 * DAY, last_review: T0 - ago * DAY, due: T0 - due * DAY
});

test('plan asks the words most likely remembered first, whatever their due date', () => {
	const faded = overdue('вода', 60, 3, 57); // longest overdue, mostly forgotten
	const firm = overdue('хліб', 60, 50, 10);
	const fresh = overdue('сіль', 5, 4, 1);
	const cards = byWord([faded, firm, fresh]);
	const { due } = plan(cards, ['вода', 'хліб', 'сіль'], 0, T0);
	const chances = due.map((card) => retrievability(card, T0));
	assert.deepEqual(chances, [...chances].sort((a, b) => b - a));
	assert.equal(due.at(-1), faded);
	// The same chance: the one due earlier
	const twins = [overdue('кіт', 10, 8, 1), overdue('пес', 10, 8, 2)];
	assert.deepEqual(plan(byWord(twins), ['кіт', 'пес'], 0, T0).due.map((card) => card.word), ['пес', 'кіт']);
	// Only the order is chosen: the cards are the very ones given
	assert.ok(due.every((card) => cards.get(card.word) === card));
});

test('new words wait while a long pile is due, unless they are asked for', () => {
	const pile = (n: number) => Array.from({ length: n }, (_, i) => overdue(`слово${i}`, 10, 8, 2));
	const planOf = (n: number, holdNew?: boolean) => {
		const cards = pile(n);
		return plan(byWord(cards), cards.map((card) => card.word), 2, T0, ['кіт', 'пес', 'дім'], holdNew);
	};
	const at = planOf(NEW_HOLD);
	assert.deepEqual([at.fresh, at.held], [['кіт', 'пес'], 0]);
	const over = planOf(NEW_HOLD + 1);
	assert.deepEqual([over.fresh, over.held], [[], 2]); // what the daily limit allows, not all three
	const asked = planOf(NEW_HOLD + 1, false);
	assert.deepEqual([asked.fresh, asked.held], [['кіт', 'пес'], 0]);
	// Asked for, they come before the pile; otherwise after it
	assert.equal(nextUp(asked, T0, { newFirst: true })?.word, 'кіт');
	assert.equal(nextUp(asked, T0), asked.due[0]);
});

test('a new word is shown first and asked three cards later', () => {
	// As the review page runs it: an unmet new word is only looked at
	const run = (words: string[], due: ReviewCard[] = []) => {
		let cards = byWord(due);
		const all = [...due.map((card) => card.word), ...words];
		const met = new Map<string, number>();
		const log: string[] = [];
		let now = T0;
		for (let turn = 1; ; turn++) {
			const card = nextUp(plan(cards, all, 10, now), now, { met, turn });
			if (!card) return log;
			assert.ok(turn < 100, 'the session does not end');
			if (card.state === NEW && !met.has(card.word)) {
				met.set(card.word, turn + ASK_AFTER);
				log.push(`see ${card.word}`);
			} else {
				cards = new Map(cards).set(card.word, answer(card, GOOD, now));
				log.push(card.word);
			}
			now += 5000;
		}
	};
	assert.deepEqual(run(['кіт', 'пес', 'дім', 'сад']).slice(0, 8),
		['see кіт', 'see пес', 'see дім', 'кіт', 'пес', 'дім', 'see сад', 'сад']);
	// With nothing to put between, it is asked at once
	assert.deepEqual(run(['кіт']).slice(0, 2), ['see кіт', 'кіт']);
	// Reviews still come before new words
	assert.deepEqual(run(['кіт'], [overdue('вода', 10, 8, 2)]).slice(0, 3), ['вода', 'see кіт', 'кіт']);
	// Looked at and left: no card was made, so it is still new
	const left = plan(new Map(), ['кіт'], 10, T0);
	assert.deepEqual(left.fresh, ['кіт']);
});

test('the answers left are known from the start, and only a miss adds to them', () => {
	const words = ['вода', 'кіт', 'пес'];
	let cards = byWord([overdue('вода', 10, 8, 2)]);
	let now = T0;
	const size = answersLeft(plan(cards, words, 10, now));
	assert.equal(size, 5); // one review, two new words
	for (let given = 1; given <= size; given++) {
		const card = nextUp(plan(cards, words, 10, now), now)!;
		cards = new Map(cards).set(card.word, answer(card, GOOD, now));
		now += 5000;
		assert.equal(given + answersLeft(plan(cards, words, 10, now)), size);
	}
	const missed = byWord([answer(newCard('кіт', T0), AGAIN, T0)]);
	assert.equal(answersLeft(plan(missed, ['кіт'], 10, T0)), 2);
});

test('a round is counted in words, and a word missed once is one to look at again', () => {
	const good = (word: string) => ({ word, good: true });
	const again = (word: string) => ({ word, good: false });
	assert.deepEqual(roundResult([good('кіт'), again('пес'), good('дім'), good('пес'), good('кіт')]),
		{ words: 3, remembered: 2, missed: ['пес'] });
	assert.deepEqual(roundResult([again('пес'), again('пес')]), { words: 1, remembered: 0, missed: ['пес'] });
	assert.deepEqual(roundResult([]), { words: 0, remembered: 0, missed: [] });
});

test('a pile of 300 is cleared in rounds, and every answer counts', () => {
	let cards = byWord(Array.from({ length: 300 }, (_, i) => overdue(`слово${i}`, 20 + (i % 30), 5 + (i % 9), 3)));
	const words = [...cards.keys()];
	let now = T0;
	let rounds = 0;
	let answers = 0;
	let missed = 0;
	for (let left = 300; left; rounds++) {
		assert.ok(rounds < 40, 'the pile does not shrink');
		for (let i = 0; i < ROUND; i++) {
			const card = nextUp(plan(cards, words, 10, now), now);
			if (!card) break;
			// One answer in ten is "Again"
			const miss = card.state === REVIEW && i % 10 === 9;
			cards = new Map(cards).set(card.word, answer(card, miss ? AGAIN : GOOD, now));
			answers += 1;
			if (miss) missed += 1;
			now += 5000;
		}
		const today = plan(cards, words, 10, now);
		const after = today.due.length + today.learning.length;
		assert.ok(after < left, `round ${rounds + 1} left ${after} of ${left}`);
		left = after;
	}
	// Each card once, and a missed one once more: no round asks for anything extra
	assert.ok(missed > 0);
	assert.equal(answers, 300 + missed);
	assert.equal(rounds, Math.ceil(answers / ROUND));
});

test('plan counts the new words already met today against the limit', () => {
	const met = reviewed('сіль', [GOOD], T0 - 60 * MINUTE);
	const yesterday = reviewed('хліб', [GOOD], T0 - DAY);
	const cards = byWord([met, yesterday]);
	assert.deepEqual(plan(cards, ['кіт', 'пес', 'дім'], 2, T0).fresh, ['кіт']);
	assert.deepEqual(plan(cards, ['кіт', 'пес', 'дім'], 1, T0).fresh, []);
	assert.deepEqual(plan(cards, ['кіт', 'пес', 'дім'], 0, T0).fresh, []);
	// A card met in another deck still counts.
	assert.deepEqual(plan(cards, ['кіт'], 1, T0).fresh, []);
});

test('a session comes to an end', () => {
	// Three new words, as the review page runs them: answer whatever is next,
	// "Again" the first time a word is seen and "Good" after that.
	let cards = new Map<string, ReviewCard>();
	let now = T0;
	const shown: string[] = [];
	for (;;) {
		const card = nextUp(plan(cards, ['кіт', 'пес', 'дім'], 10, now), now);
		if (!card) break;
		shown.push(card.word);
		assert.ok(shown.length < 50, 'the session does not end');
		cards = new Map(cards).set(card.word, answer(card, card.reps ? GOOD : AGAIN, now));
		now += 5000; // five seconds a card
	}
	// Each word: Again, then Good on both learning steps.
	assert.equal(shown.length, 9);
	assert.deepEqual(shown.slice(0, 3), ['кіт', 'пес', 'дім']);
	assert.ok([...cards.values()].every((card) => card.state === REVIEW && card.due - now > DAY / 2));
	// A word missed on first sight is due the next day, and not before.
	const tomorrow = plan(cards, ['кіт', 'пес', 'дім'], 10, now + DAY);
	assert.deepEqual([tomorrow.learning.length, tomorrow.due.length, tomorrow.fresh.length], [0, 3, 0]);
});

test('span rounds a length of time to one unit', () => {
	const spans = [MINUTE, 10 * MINUTE, 90 * MINUTE, 2 * DAY, 45 * DAY, 498 * DAY].map((ms) => span(ms));
	assert.deepEqual(spans.map(({ n, unit }) => `${n} ${unit}`), ['1 min', '10 min', '2 h', '2 d', '2 mo', '1.4 y']);
});

test('a list of saved words is a deck', () => {
	const lists = [{ id: 'list-food-01', words: ['хліб', 'сіль'] }, { id: 'list-home-01', words: ['дім'] }];
	const common = new Map([['common-500', ['не', 'я']]]);
	const saved = ['дім', 'хліб', 'сіль', 'кіт'];
	const words = (deck: string) => wordsOfDeck(deck, saved, lists, common);

	assert.equal(listDeck('list-food-01'), 'list:list-food-01');
	assert.equal(listOfDeck('list:list-food-01'), 'list-food-01');
	for (const not of ['saved', 'common-500', 'list:', 'list:short', 'list:has spaces in it']) {
		assert.equal(listOfDeck(not), null, not);
	}

	assert.deepEqual(words('saved'), saved);
	assert.deepEqual(words('list:list-food-01'), ['хліб', 'сіль']);
	assert.deepEqual(words('common-500'), ['не', 'я']);
	// A list since deleted, and a deck not yet fetched, have no words.
	assert.deepEqual(words('list:list-gone-01'), []);
	assert.deepEqual(words('common-1000'), []);

	// Only the list's words are new cards when the list alone is switched on.
	assert.deepEqual(plan(new Map(), words('list:list-food-01'), 10, T0).fresh, ['хліб', 'сіль']);
});

test('settings keep list decks, between the saved words and the common ones', () => {
	const sent = {
		new_per_day: 10, updated_at: T0,
		decks: ['common-500', 'list:list-home-01', 'saved', 'list:list-food-01', 'list:list-home-01', 'list:x', 7]
	};
	assert.deepEqual(parseSettings(sent, T0)?.decks, ['saved', 'list:list-home-01', 'list:list-food-01', 'common-500']);
	// No more list decks than there can be lists.
	const many = Array.from({ length: 80 }, (_, i) => `list:list-${String(i).padStart(4, '0')}`);
	assert.equal(parseSettings({ ...sent, decks: many }, T0)?.decks.length, 50);
});

test('reviews come from every deck not paused, new words only from the decks ticked', () => {
	const saved = ['кіт'];
	const lists = [{ id: 'list-food-01', words: ['хліб'] }];
	const common = new Map([['common-500', ['не', 'я']], ['common-1000', ['дім']]]);
	// Begun on the common words, then only the saved words ticked
	const cards = new Map([['не', { ...newCard('не', T0 - 2 * DAY), state: 2, due: T0 - DAY }]]) as Map<string, ReviewCard>;
	const settings = { decks: ['saved'], paused: [] as string[] };
	assert.deepEqual(reviewWords(settings, saved, lists, common), ['кіт', 'не', 'я', 'дім']);
	assert.deepEqual(newWords(settings, saved, lists, common), ['кіт']);
	const today = plan(cards, reviewWords(settings, saved, lists, common), 10, T0, newWords(settings, saved, lists, common));
	assert.deepEqual(today.due.map((card) => card.word), ['не']);
	assert.deepEqual(today.fresh, ['кіт']);

	// Paused, a deck gives neither; a list goes with the saved words
	const paused = { decks: ['list:list-food-01', 'common-500'], paused: ['saved', 'common-500'] };
	assert.deepEqual(reviewWords(paused, saved, lists, common), ['дім']);
	assert.deepEqual(newWords(paused, saved, lists, common), []);
});

test('the placement start skips common words before it, never saved words or reviews', () => {
	const saved = ['кіт'];
	const w = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `w${from + i}`);
	const common = new Map([['common-500', w(1, 500)], ['common-1000', w(501, 1000)], ['common-2000', w(1001, 2000)]]);
	const settings = { decks: ['saved', 'common-500', 'common-1000', 'common-2000'], paused: [] as string[] };
	const all = newWords(settings, saved, [], common);
	assert.equal(all.length, 2001);
	assert.deepEqual(newWords(settings, saved, [], common, 1), all);
	// Placed at 1,001: the first two decks give nothing new, the third starts at its first word
	const placed = newWords(settings, saved, [], common, 1001);
	assert.deepEqual(placed.slice(0, 3), ['кіт', 'w1001', 'w1002']);
	assert.equal(placed.length, 1001);
	// Half way into a deck
	assert.deepEqual(newWords({ decks: ['common-1000'], paused: [] }, saved, [], common, 751).slice(0, 2), ['w751', 'w752']);
	// Past the end of the decks: only the saved words
	assert.deepEqual(newWords(settings, saved, [], common, 2001), ['кіт']);
	// Reviews are not touched
	assert.equal(reviewWords(settings, saved, [], common).length, 2001);
});

test('parseSettings', () => {
	assert.deepEqual(parseSettings(DEFAULT_SETTINGS), DEFAULT_SETTINGS);
	assert.deepEqual(
		parseSettings({ new_per_day: 20, decks: ['common-500', 'saved', 'made-up', 'saved'], updated_at: T0 }, T0 + 1),
		{ new_per_day: 20, decks: ['saved', 'common-500'], paused: [], goal_days: 0, plan: '', updated_at: T0 });
	assert.equal(parseSettings({ new_per_day: 20, decks: [], updated_at: T0 + DAY }, T0)?.updated_at, T0);
	for (const bad of [null, 'x', { new_per_day: -1, decks: [] }, { new_per_day: 1000, decks: [] }, { new_per_day: 5 }]) {
		assert.equal(parseSettings(bad), null);
	}
});

test('settings keep a weekly goal and an if-then plan', () => {
	const sent = {
		new_per_day: 10, decks: ['saved'], paused: [], goal_days: 4, plan: 'After my morning coffee', updated_at: T0
	};
	assert.deepEqual(parseSettings(sent, T0), sent);
	// A goal that cannot be is no goal; the decks are kept all the same.
	for (const goal_days of [-1, 8, 2.5, '4', null]) {
		assert.deepEqual(parseSettings({ ...sent, goal_days }, T0)?.goal_days, 0);
		assert.deepEqual(parseSettings({ ...sent, goal_days }, T0)?.decks, ['saved']);
	}
	assert.equal(parseSettings({ ...sent, goal_days: 7 }, T0)?.goal_days, 7);
	assert.equal(parseSettings({ ...sent, plan: 42 }, T0)?.plan, '');
	// Paused decks: only ones there are, in their order; none in settings kept before pausing
	assert.deepEqual(parseSettings({ ...sent, paused: ['common-500', 'saved', 'list:x', 'made-up'] }, T0)?.paused,
		['saved', 'common-500']);
	assert.deepEqual(parseSettings({ ...sent, paused: undefined }, T0)?.paused, []);
});

test('a plan is kept on one line and cut at 80 characters', () => {
	assert.equal(cleanPlan('  Після\nранкової\tкави  '), 'Після ранкової кави');
	assert.equal(cleanPlan('a\u0000b​c d'), 'a b c d');
	assert.equal(cleanPlan('ї'.repeat(100)), 'ї'.repeat(MAX_PLAN_LENGTH));
	// Cut by code point: an emoji outside the BMP is never left half there.
	assert.equal([...cleanPlan('😀'.repeat(90))].length, MAX_PLAN_LENGTH);
	assert.equal(cleanPlan(undefined), '');
});

test('the review estimate follows the scheduler', () => {
	assert.deepEqual(reviewEstimate(10), { answers: 90, minutes: 15 });
	assert.deepEqual(reviewEstimate(20), { answers: 180, minutes: 30 });
	// Ten new cards a day for ninety days, answered as FSRS expects: "Good" on
	// a first sight, recall at the chance it predicts, then the learning steps.
	let seed = 12345;
	const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
	let cards: ReviewCard[] = [];
	const counts: number[] = [];
	for (let day = 0; day < 90; day++) {
		const now = T0 + day * DAY;
		let answers = 0;
		const work = (start: ReviewCard, first: boolean): ReviewCard => {
			let card = answer(start, first || rand() < retrievability(start, now) ? GOOD : AGAIN, now);
			let at = now;
			answers += 1;
			while (card.state !== REVIEW) {
				at = Math.max(at + 60_000, card.due);
				card = answer(card, rand() < 0.8 ? GOOD : AGAIN, at);
				answers += 1;
			}
			return card;
		};
		cards = cards.map((card) => (dayNumber(card.due) <= dayNumber(now) ? work(card, false) : card));
		for (let i = 0; i < 10; i++) cards.push(work(newCard(`w${day}-${i}`, now), true));
		counts.push(answers);
	}
	const lastTen = counts.slice(80).reduce((a, b) => a + b, 0) / 10;
	assert.ok(Math.abs(lastTen - reviewEstimate(10).answers) / reviewEstimate(10).answers < 0.2, `${lastTen} a day`);
});

test('"Learn new words" switches on the deck the start is in, so that there are new words', () => {
	const common = new Map<string, string[]>([
		['common-500', Array.from({ length: 500 }, (_, i) => `w${i + 1}`)],
		['common-1000', Array.from({ length: 500 }, (_, i) => `w${i + 501}`)],
		['common-2000', Array.from({ length: 1000 }, (_, i) => `w${i + 1001}`)]
	]);
	const none = { decks: ['saved'], paused: [] };
	for (const start of [1, 501, 1001]) {
		const on = withStartDeck(none, start)!;
		assert.equal(newWords(on, [], [], common, start)[0], `w${start}`);
		assert.equal(withStartDeck(on, start), null);
	}
	// Placed at 501 with the first deck on, as it was before the test: both, in the decks' order
	assert.deepEqual(withStartDeck({ decks: ['saved', 'common-500', 'common-2000'], paused: [] }, 501)!.decks,
		['saved', 'common-500', 'common-1000', 'common-2000']);
	// A pause of that deck ends, another's does not
	assert.deepEqual(withStartDeck({ decks: ['common-1000'], paused: ['saved', 'common-1000'] }, 501),
		{ decks: ['common-1000'], paused: ['saved'] });
	// Past the last deck there is none to switch on
	assert.deepEqual(withStartDeck(none, 2001)!.decks, ['saved', 'common-3000']);
	assert.deepEqual(withStartDeck(none, 3001)!.decks, ['saved', 'common-5000']);
	assert.equal(withStartDeck(none, 5001), null);
});

/** люди and людина, вже and уже: kin both ways, and уже the minor spelling. */
const related: Related = {
	kin: new Map([['люди', ['людина']], ['людина', ['люди']], ['вже', ['уже']], ['уже', ['вже']]]),
	minor: new Set(['уже'])
};

test('a new word waits while its kin settles, and the next word takes its place', () => {
	const deck = ['людина', 'люди', 'вода', 'уже', 'хліб'];
	// Not two of one word on one day, and never the minor spelling
	assert.deepEqual(plan(new Map(), deck, 3, T0, deck, true, related).fresh, ['людина', 'вода', 'хліб']);
	// Begun yesterday and still being learnt, or answered but begun under KIN_DAYS ago: still waits
	const learning = { ...newCard('людина', T0 - DAY), state: 1 as const };
	assert.deepEqual(plan(byWord([learning]), deck, 1, T0, deck, true, related).fresh, ['вода']);
	const young = reviewed('людина', [GOOD, GOOD], T0 - (KIN_DAYS - 1) * DAY);
	assert.equal(young.state, REVIEW);
	assert.deepEqual(plan(byWord([young]), deck, 1, T0, deck, true, related).fresh, ['вода']);
	// Once it has settled, its kin comes in its deck place
	const settled = reviewed('людина', [GOOD, GOOD], T0 - KIN_DAYS * DAY);
	assert.deepEqual(plan(byWord([settled]), deck, 1, T0, deck, true, related).fresh, ['люди']);
	// Without the links, the deck order alone
	assert.deepEqual(plan(new Map(), deck, 2, T0).fresh, ['людина', 'люди']);
	// A card already begun for a minor spelling is still reviewed
	const old = { ...reviewed('уже', [GOOD, GOOD], T0 - 30 * DAY), due: T0 - DAY };
	assert.deepEqual(plan(byWord([old]), deck, 0, T0, deck, true, related).due.map((c) => c.word), ['уже']);
});

test('a review does not follow its kin, when another is there to come between', () => {
	const due = [reviewed('люди', [GOOD, GOOD]), reviewed('вода', [GOOD, GOOD])].map((c) => ({ ...c, due: T0 - DAY }));
	const today = { learning: [], due, fresh: [] };
	assert.equal(nextUp(today, T0, { recent: ['людина'], kin: related.kin })?.word, 'вода');
	assert.equal(nextUp(today, T0, { recent: ['хліб'], kin: related.kin })?.word, 'люди');
	// The only card left comes all the same
	assert.equal(nextUp({ ...today, due: due.slice(0, 1) }, T0, { recent: ['людина'], kin: related.kin })?.word, 'люди');
});

test('kin stay half a round apart, not one card', () => {
	const due = [reviewed('люди', [GOOD, GOOD]), reviewed('вода', [GOOD, GOOD])].map((c) => ({ ...c, due: T0 - DAY }));
	const today = { learning: [], due, fresh: [] };
	const since = (n: number) => ['людина', ...Array.from({ length: n }, (_, i) => `слово${i}`)];
	// One card between them was a pair still: вирішувати, another word, вирішити
	assert.equal(nextUp(today, T0, { recent: since(1), kin: related.kin })?.word, 'вода');
	assert.equal(nextUp(today, T0, { recent: since(KIN_APART - 1), kin: related.kin })?.word, 'вода');
	assert.equal(nextUp(today, T0, { recent: since(KIN_APART), kin: related.kin })?.word, 'люди');
	// A new word waits for its kin's review to pass as well, while another new word is there
	const fresh = { learning: [], due: [], fresh: ['люди', 'вода'] };
	assert.equal(nextUp(fresh, T0, { recent: ['людина'], kin: related.kin })?.word, 'вода');
	assert.equal(nextUp({ ...fresh, fresh: ['люди'] }, T0, { recent: ['людина'], kin: related.kin })?.word, 'люди');
	// A new word looked at and waiting to be asked: its kin's review waits too,
	// and it is not asked straight after its kin
	const met = new Map([['люди', 3]]);
	const held = { learning: [], due: [...due].reverse().map((c) => ({ ...c, word: c.word === 'люди' ? 'людина' : c.word })), fresh: ['люди'] };
	assert.deepEqual(held.due.map((c) => c.word), ['вода', 'людина']);
	assert.equal(nextUp({ ...held, due: held.due.slice(1) }, T0, { met, turn: 1, kin: related.kin })?.word, 'людина'); // nothing else to show
	assert.equal(nextUp({ ...held, due: [...held.due].reverse() }, T0, { met, turn: 1, kin: related.kin })?.word, 'вода');
	assert.equal(nextUp(held, T0, { met, turn: 3, recent: ['людина'], kin: related.kin })?.word, 'вода');
	assert.equal(nextUp(held, T0, { met, turn: 4, recent: ['людина', 'вода'], kin: related.kin })?.word, 'люди');
	assert.equal(nextUp({ ...held, due: [] }, T0, { met, turn: 3, recent: ['людина'], kin: related.kin })?.word, 'люди');
	// A learning step keeps its minute: it lets one card between, and no more
	const step = { ...reviewed('люди', [GOOD]), due: T0 - 1 };
	const learning = { learning: [step], due: due.slice(1), fresh: [] };
	assert.equal(nextUp(learning, T0, { recent: ['людина'], kin: related.kin })?.word, 'вода');
	assert.equal(nextUp(learning, T0, { recent: ['людина', 'вода'], kin: related.kin })?.word, 'люди');
	assert.equal(nextUp({ ...learning, due: [] }, T0, { recent: ['людина'], kin: related.kin })?.word, 'люди');
});

test('a beginner’s first deck opens with words to say, and holds the same words', () => {
	const deck = ['я', 'не', 'ти', 'в', 'так', 'ні', 'дякую', 'привіт', 'що'];
	const common = new Map([['common-500', deck]]);
	const on = { decks: ['common-500'], paused: [] };
	const met = newWords(on, [], [], common);
	assert.deepEqual(met, ['привіт', 'дякую', 'так', 'ні', 'я', 'ти', 'що', 'не', 'в']);
	assert.deepEqual([...met].sort(), [...deck].sort());
	// Placed past the start by the test: the count's own order, from that word on
	assert.deepEqual(newWords(on, [], [], common, 3), ['ти', 'в', 'так', 'ні', 'дякую', 'привіт', 'що']);
	// Every word of the list is one spelling, written once
	assert.equal(new Set(FIRST_TO_SAY).size, FIRST_TO_SAY.length);
	assert.ok(FIRST_TO_SAY.every((word) => /^[а-яіїєґ']+$/.test(word)));
});

test('a deleted list leaves the saved words to practise, not an empty choice', () => {
	const lists = [{ id: 'wordlist-a' }];
	const gone = listDeck('wordlist-gone');
	assert.deepEqual(standingDecks([gone], lists), ['saved']);
	assert.deepEqual(standingDecks([gone, 'saved'], lists), ['saved']);
	assert.deepEqual(standingDecks([gone, listDeck('wordlist-a')], lists), [listDeck('wordlist-a')]);
	assert.deepEqual(standingDecks([], lists), [], 'nothing ticked stays nothing');
});

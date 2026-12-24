// What the picture of each page says (draw.ts draws it): the page's name, and a
// taste of what is on it where there is one, in the page's own language. Only
// what the site already says somewhere is said here, so there is nothing more
// to translate.
//
// The words and the stories are in the dictionary and are looked up by the route
// (routes/picture), which gives them to `wordPicture` and `storyPicture`.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.
import { ALPHABET, COMMON_PER_PAGE, COMMON_WORDS, OTHER, listGloss } from '../browse.ts';
import { isCheck } from '../check/ids.ts';
import { DIALOGUES, isDialogue } from '../dialogues.ts';
import { CASES, HINTS } from '../grammar.ts';
import { posLabel, tagLabel, type Messages } from '../i18n.ts';
import { ANSWERS } from '../in-ukrainian/answers.ts';
import { isAnswer, termOf } from '../in-ukrainian/list.ts';
import { headwordLatin } from '../latin.ts';
import { TEXTS, isTextId } from '../modern-texts.ts';
import { REPLIES, isMoving } from '../moving.ts';
import { NUMBER_SETS, isNumberSet } from '../numbers/sets.ts';
import { PHRASES, isGroup } from '../phrases.ts';
import { AUTHORS, POEMS, isPoem } from '../poems.ts';
import { introOf, introTitle, parts } from '../practice/intros.ts';
import type { VesumWord } from '../search/vesum-word.ts';
import type { WordEntry } from '../search/word.ts';
import { WORD_TOPICS, isWordTopic } from '../word-topics.ts';
import type { SharePicture } from './draw.ts';

const GENDERS = ['masculine', 'feminine', 'neuter'];

/** For a reader of the English pages; one who reads the Ukrainian ones needs no Latin letters. */
const latinFor = (m: Messages, headword: string): string | undefined =>
	(m.meta.lang === 'en' && headwordLatin(headword)) || undefined;

/** ка́ва, a noun, feminine: coffee. Null for a slur, which nobody should be sent in letters this size. */
export function wordPicture(m: Messages, entry: WordEntry): SharePicture | null {
	if (entry.offensive) return null;
	const kind = [posLabel(m, entry.pos).toLowerCase(), ...entry.tags.filter((tag) => GENDERS.includes(tag)).map((tag) => tagLabel(m, m.meta.lang, tag))];
	return {
		kicker: kind.join(', '),
		title: entry.headword,
		latin: latinFor(m, entry.headword),
		sub: entry.senses.map((sense) => listGloss(sense.gloss)).find(Boolean)
	};
}

/** A word only VESUM knows has forms and no meaning. */
export const vesumPicture = (m: Messages, word: VesumWord): SharePicture =>
	({ kicker: posLabel(m, word.pos).toLowerCase(), title: word.word, latin: latinFor(m, word.word) });

export const storyPicture = (m: Messages, story: { title: string; title_en: string }): SharePicture =>
	({ kicker: m.pageTitle.read, title: story.title, sub: story.title_en });

/** The first of a page's phrases or words, as many as a line or two holds. */
const taste = (items: readonly { text: string }[], count: number, between = ', '): string =>
	items.slice(0, count).map(({ text }) => text).join(between);

/** The pages that are one of a kind, and the words that stand for each. */
function singlePage(m: Messages, path: string): SharePicture | undefined {
	const t = m.pageTitle;
	const pages: Record<string, SharePicture> = {
		// The entry the site is named after, whose meaning is the same in either language
		'/': { kicker: m.meta.kind, title: 'небокра́й', latin: latinFor(m, 'небокра́й'), sub: 'horizon' },
		'/learn': { title: t.learn },
		'/alphabet': { kicker: t.alphabet, title: 'Аа Бб Вв Гг' },
		'/grammar': { title: t.grammar },
		'/grammar/points': { title: t['grammar/points'] },
		'/practice': { title: t.practice },
		'/placement': { title: t.placement },
		'/stress': { kicker: t.stress, title: 'за́мок, замо́к' },
		'/look-alikes': { title: t['look-alikes'] },
		'/spelling': { title: t.spelling },
		'/typing': { kicker: t.typing, title: 'і ї є ґ ’' },
		'/listening': { title: t.listening },
		'/build': { title: t.build },
		'/check': { title: t.check },
		'/from-home': { kicker: t['from-home'], title: 'барабо́ля, цьо́ця, ро́вер' },
		'/your-name': { kicker: t['your-name'], title: 'Приві́т, Джо́не!' },
		'/read': { title: t.read },
		'/read/your-text': { title: t['read/your-text'] },
		'/poems': { title: t.poems, sub: [...new Set(Object.values(POEMS).map((poem) => AUTHORS[poem.author][m.meta.lang]))].slice(0, 3).join(', ') },
		'/modern-texts': { title: t['modern-texts'] },
		'/dialogues': { title: t.dialogues },
		'/moving-to-ukraine': { title: t['moving-to-ukraine'] },
		'/topics': { title: t.topics },
		'/vocabulary': { title: t.vocabulary },
		'/sound-and-spelling': { title: t['sound-and-spelling'] },
		'/reading': { title: t.reading },
		'/look-up': { title: t['look-up'] },
		'/numbers': { title: t.numbers },
		'/in-ukrainian': { title: m.answers.listTitle },
		'/words': { title: m.browse.wordsTitle },
		'/resources': { title: t.resources },
		'/support': { title: m.support.label },
		'/about': { title: t.about },
		'/is-ukrainian-hard': { title: t['is-ukrainian-hard'] },
		'/russian-or-ukrainian': { title: t['russian-or-ukrainian'] },
		'/teachers': { title: t.teachers },
		'/extension': { title: t.extension },
		'/sources': { title: t.sources },
		'/privacy': { title: t.privacy },
		'/updates': { title: t.updates },
		'/review': { title: t.review },
		'/review/hard': { title: t['review/hard'] },
		'/saved': { title: t.saved },
		'/list': { title: t.list },
		'/import': { title: t.import },
		'/report': { title: m.report.title }
	};
	return Object.hasOwn(pages, path) ? pages[path] : undefined;
}

/** The picture of a page, by its path without the language; null for a path that has none here. */
export function pagePicture(m: Messages, path: string): SharePicture | null {
	const single = singlePage(m, path);
	if (single) return single;
	const lang = m.meta.lang;
	const [, section, id = '', more, ...rest] = path.split('/');
	if (rest.length) return null;

	if (section === 'grammar' && id === 'cases') {
		if (more === undefined) return { kicker: m.pageTitle['grammar/points'], title: m.cases.title, sub: 'брат, бра́та, бра́тові, бра́том' };
		const kase = CASES.find((each) => each === more);
		return kase ? { kicker: m.pageTitle['grammar/points'], title: m.intro.caseTitle(m.grammar.terms[kase].name), sub: HINTS[kase] } : null;
	}
	if (section === 'words' && (id === OTHER || ALPHABET.includes(id)) && (more === undefined || /^[1-9]\d?$/.test(more))) {
		return id === OTHER ? { title: m.browse.otherTitle } : { kicker: m.browse.letterTitle(id.toUpperCase()), title: `${id.toUpperCase()} ${id}` };
	}
	if (more !== undefined) return null;

	switch (section) {
		case 'phrases': {
			const group = id || 'hello';
			return isGroup(group) ? { kicker: m.pageTitle.phrases, title: m.phrases.group[group], sub: taste(PHRASES[group], 3, ' · ') } : null;
		}
		case 'dialogues':
			return isDialogue(id) ? { kicker: m.pageTitle.dialogues, title: m.dialogues.name[id], sub: DIALOGUES[id][0].text } : null;
		case 'moving-to-ukraine':
			return isMoving(id)
				? { kicker: m.pageTitle['moving-to-ukraine'], title: m.moving.repliesOf(m.dialogues.name[id]), sub: REPLIES[id][0].question.text } : null;
		case 'topics':
			return isWordTopic(id) ? { kicker: m.pageTitle.topics, title: m.topics.name[id], sub: taste(WORD_TOPICS[id], 4) } : null;
		case 'check':
			return isCheck(id) ? { kicker: m.pageTitle.check, title: m.path.stage[id], sub: m.check.can[id][0] } : null;
		case 'numbers':
			return isNumberSet(id) ? { kicker: m.pageTitle.numbers, title: m.numbers.name[id], sub: taste(NUMBER_SETS[id].parts[0].items, 3) } : null;
		case 'poems':
			return isPoem(id) ? { kicker: AUTHORS[POEMS[id].author][lang], title: POEMS[id].title, sub: POEMS[id].titleEn } : null;
		case 'modern-texts':
			return isTextId(id) ? { kicker: m.pageTitle['modern-texts'], title: TEXTS[id].title, sub: TEXTS[id].titleEn } : null;
		case 'in-ukrainian': {
			if (!isAnswer(id)) return null;
			const [first] = ANSWERS[id].words;
			return { kicker: m.answers.title(termOf(id)), title: first.text, latin: latinFor(m, first.text), sub: first.use[lang] };
		}
		case 'grammar': {
			const intro = introOf(id);
			return intro
				? { kicker: m.pageTitle['grammar/points'], title: introTitle(intro, lang), sub: parts(intro.example).map(({ text }) => text).join('') } : null;
		}
		case 'common-words': {
			if (!id) return { title: m.browse.commonTitle };
			const page = Number(id);
			if (!/^\d+$/.test(id) || page < 2 || page > COMMON_WORDS / COMMON_PER_PAGE) return null;
			return { title: m.browse.commonTitle, sub: `${(page - 1) * COMMON_PER_PAGE + 1}–${page * COMMON_PER_PAGE}` };
		}
	}
	return null;
}

// Ukrainian in Latin letters, as every page shows it. One spelling for the
// whole site (the owner's pick, 2026-12-22): дякую was "diákuiu" among the
// first phrases, "djákuju" on its flashcard, and the alphabet page had just
// taught that я is "ya".
//
// Each letter is always written the way the alphabet page teaches it
// (alphabet/letters.ts), wherever in the word it stands. The Peace Corps'
// lessons spell the same way but for the vowels (dobryy den’), and so nearly
// does the older British and American standard for place names. The national
// transliteration is for passports and road signs: it writes я two ways and
// ий as "yi", and has nothing for the soft sign.
//
// Only for showing. Addresses (search/slug.ts) and the search's keys keep the
// national transliteration, and a search takes any of these spellings.
//
// data/import_wiktionary.py has the same function, `beginner_latin`, for the
// words quoted inside meanings; tests/latin.test.ts holds the two together.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.

const LATIN: Readonly<Record<string, string>> = {
	а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ye', ж: 'zh', з: 'z', и: 'y',
	і: 'i', ї: 'yi', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's',
	т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ю: 'yu', я: 'ya',
	// Softens the consonant before it: den’, s’ohódni
	ь: '’'
};

/** Between two letters it is a letter's sign, not a quotation mark: п'ять is pyat’. */
const APOSTROPHE = /(?<=\p{Script=Cyrillic}\u0301?)['‘’ʼ`´](?=\p{Script=Cyrillic})/gu;

const isUpper = (ch: string | undefined): boolean => ch !== undefined && /\p{Lu}/u.test(ch);

/**
 * A word or a sentence in Latin letters, the stress kept where it is marked:
 * дя́кую is "dyákuyu". Capitals stay (Ки́їв is "Kýyiv"), and so does anything
 * that is not a Ukrainian letter.
 */
export function latin(text: string): string {
	const letters = [...text.normalize('NFC').replace(APOSTROPHE, '')];
	let out = '';
	letters.forEach((ch, i) => {
		const lower = ch.toLowerCase();
		const before = letters[i - 1];
		// зг is "zgh": згода as "zhoda" would be read with a ж
		const spelt = lower === 'г' && before?.toLowerCase() === 'з' ? 'gh' : LATIN[lower];
		if (spelt === undefined) out += ch;
		else if (!isUpper(ch)) out += spelt;
		// ЩО is SHCHO, Що is Shcho
		else if (isUpper(before) || isUpper(letters[i + 1])) out += spelt.toUpperCase();
		else out += spelt[0].toUpperCase() + spelt.slice(1);
	});
	// a letter and its stress mark become one character: á
	return out.normalize('NFC');
}

/** A headword in Latin letters, or null where that says nothing new: №, or a name already in Latin. */
export function headwordLatin(headword: string): string | null {
	const spelt = latin(headword);
	return spelt === headword.normalize('NFC') ? null : spelt;
}

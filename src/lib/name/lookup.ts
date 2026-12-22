// What /your-name answers for the name typed. It all happens here, in the
// visitor's browser: a name is personal, and nothing about it is sent.
import { call, type Gender } from './calling.ts';
import { findNames, type Name } from './names.ts';

export interface Called {
	/** Whose name it is in this form; null where a man and a woman are called alike. */
	of: Gender | null;
	forms: readonly string[];
	/** The name stays as it is. */
	same: boolean;
}

export interface Spelt {
	uk: string;
	calls: readonly Called[];
}

export interface Found {
	of: Name['of'];
	/** The usual spelling, then others in use. */
	spellings: readonly Spelt[];
	/** The Ukrainian name of the same origin. */
	kin?: Spelt;
}

export type Answer =
	/** Typed so in our list; two for a spelling that is two names (Jean). */
	| { kind: 'listed'; found: readonly Found[] }
	/** Typed in Ukrainian letters and not in the list: the spelling is the visitor's, the call goes by the rules. */
	| { kind: 'rule'; name: Spelt }
	| { kind: 'unknown' }
	| { kind: 'empty' };

function called(uk: string, of: Name['of']): Spelt {
	const one = (gender: Gender | null, forms: readonly string[]): Called => ({ of: gender, forms, same: forms[0] === uk });
	if (of !== 'mf') return { uk, calls: [one(null, call(uk, of))] };
	const [man, woman] = [call(uk, 'm'), call(uk, 'f')];
	return { uk, calls: man.join() === woman.join() ? [one(null, man)] : [one('m', man), one('f', woman)] };
}

export const answerFor = (name: Name): Found => ({
	of: name.of,
	spellings: name.uk.map((uk) => called(uk, name.of)),
	...(name.kin ? { kin: called(name.kin, name.of) } : {})
});

/** Ukrainian letters, with an apostrophe or a hyphen inside: Дар'я, Анна-Марія. */
const UKRAINIAN = /^[абвгґдеєжзиіїйклмнопрстуфхцчшщьюя]+(?:['-][абвгґдеєжзиіїйклмнопрстуфхцчшщьюя]+)*$/i;

const capital = (name: string) => name.toLowerCase().replace(/(?:^|-)./g, (first) => first.toUpperCase());

export function lookUp(typed: string): Answer {
	const text = typed.normalize('NFC').replaceAll('\u0301', '').replace(/[‘’ʼ`´]/g, "'").trim().replace(/\s+/g, ' ');
	if (!/\p{L}/u.test(text)) return { kind: 'empty' };
	// "Mary Ann" as one name first, then the first word: many type the surname too
	for (const name of [text, text.split(' ')[0]]) {
		const names = findNames(name);
		if (names.length) return { kind: 'listed', found: names.map(answerFor) };
	}
	const first = text.split(' ')[0];
	return UKRAINIAN.test(first) ? { kind: 'rule', name: called(capital(first).replaceAll("'", '’'), 'mf') } : { kind: 'unknown' };
}

// What a key of the on-screen Ukrainian keyboard does to a one-word answer
// field (PracticeGap.svelte, SpellingQuestion.svelte). The same keyboard reads
// a real keyboard's keys by their place, so this is all typing on a laptop.
//
// Until 2026-12-23 a letter went at the end of the field whatever was selected.
// A wrong try stays in the field, selected, to be typed over: рок typed over
// Пога made "Погарок", and the right answer was marked wrong again.
import { tick } from 'svelte';

/** The text with `added` in place of what is selected, and where the caret then stands. */
export function typedOver(text: string, start: number, end: number, added: string): [text: string, caret: number] {
	return [text.slice(0, start) + added + text.slice(end), start + added.length];
}

/** The text without what is selected, or without the letter before the caret. */
export function erased(text: string, start: number, end: number): [text: string, caret: number] {
	if (start !== end) return [text.slice(0, start) + text.slice(end), start];
	const before = [...text.slice(0, start)].slice(0, -1).join('');
	return [before + text.slice(end), before.length];
}

/** Do one of the two to a field whose text is kept in a variable: `set` changes the variable. */
export async function changeAtCaret(
	field: HTMLInputElement | undefined,
	text: string,
	change: (text: string, start: number, end: number) => [string, number],
	set: (text: string) => void
): Promise<void> {
	const [next, caret] = change(text, field?.selectionStart ?? text.length, field?.selectionEnd ?? text.length);
	set(next);
	await tick();
	// Not in a field without the focus: in Safari this would give it the focus, and open a phone's own keyboard
	if (field && document.activeElement === field) field.setSelectionRange(caret, caret);
}

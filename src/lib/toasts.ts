// Short messages in the corner of the page ("Saved", with Undo), built on
// Melt's Toaster. One toaster per page, shared through Svelte context like the
// settings: a module variable would be shared between visitors on the server.
import { getContext, setContext } from 'svelte';
import { Toaster } from 'melt/builders';

export interface ToastData {
	title: string;
	/** The word the message is about, with its stress mark. Absent when it is about no one word. */
	headword?: string;
	/** Lists named after the title, each a link that opens it: "Saved to Їжа, Урок 3". */
	lists?: { name: string; href: string }[];
	undo?: () => void;
	/** The account refused because the login has run out: links to log in stand under the title. */
	login?: boolean;
}

/**
 * How long a message with Undo on it stays. The four seconds of the others
 * were gone before a slow reader, or a hand that is not steady, reached the
 * button, and for a word taken out of the saved list by a slip of the finger
 * Undo is the only way back. WCAG 2.2.1 asks that a time limit can be
 * stretched to ten times its length; a pointer resting on the message already
 * holds it open.
 */
export const UNDO_DELAY = 15_000;

/** How long the other messages stay. */
export const CLOSE_DELAY = 4000;

const KEY = Symbol('toasts');

export function provideToasts(): Toaster<ToastData> {
	return setContext(KEY, new Toaster<ToastData>({ closeDelay: CLOSE_DELAY }));
}

export function useToasts(): Toaster<ToastData> {
	return getContext<Toaster<ToastData>>(KEY);
}

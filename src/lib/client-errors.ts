// Counts the errors of the site's own script in visitors' browsers, so that a
// page that breaks for them does not wait for someone to report it (until
// 2026-12-22 nobody heard). hooks.client.ts listens; the count goes the way of
// the visit counts (hit.ts, POST /api/hit) and is on /stats.
//
// An error's message can hold what a visitor typed, and an address the word
// they read, so neither is sent. What is sent is the kind of error, where in
// the site's own files it happened, and the part of the site: `TypeError`,
// `chunks/BJuSivRJ.js:2:1782`, `/read`. Building the commit that was live gives
// the file its name again. Nothing says whose browser it was.

import { barePath } from './address.ts';

/** The kinds counted by name: JavaScript's own. Any other is counted as Error. */
export const ERROR_NAMES = [
	'Error', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'DOMException'
] as const;
export type ErrorName = (typeof ERROR_NAMES)[number];

export interface CountedError {
	name: ErrorName;
	/** File, line and column in the build's own folder */
	place: string;
	/** The first part of the page's address: `/word`, never the word */
	section: string;
}

/** A place as countedError() writes it; the server takes nothing else. */
export const PLACE = /^(?:entry|nodes|chunks)\/[\w.-]{1,60}\.js:\d{1,7}:\d{1,7}$/;

/**
 * What is counted of an error, or null when the site's own files are nowhere in
 * its stack: a browser extension's script runs in the page too, and its
 * mistakes are not ours to count.
 */
export function countedError(error: unknown, pathname: string): CountedError | null {
	if (typeof error !== 'object' || error === null) return null;
	const { name, stack } = error as { name?: unknown; stack?: unknown };
	if (typeof stack !== 'string') return null;
	const place = /\/_app\/immutable\/([\w./-]+\.js:\d+:\d+)/.exec(stack)?.[1];
	if (!place || !PLACE.test(place)) return null;
	// A failed request is a DOMException or carries a name of its own (AbortError)
	const known = ERROR_NAMES.find((n) => n === name) ?? (error instanceof DOMException ? 'DOMException' : 'Error');
	return { name: known, place, section: `/${barePath(pathname).split('/')[1] ?? ''}` };
}

/** Most errors sent from one document: a fault in a loop is one fault. */
export const MAX_SENT = 5;

/** Sends each error once per document, and no more than MAX_SENT. */
export function errorCounter(send: (error: CountedError) => void): (error: unknown, pathname: string) => void {
	const sent = new Set<string>();
	return (error, pathname) => {
		const counted = countedError(error, pathname);
		if (!counted || sent.size >= MAX_SENT) return;
		const key = `${counted.name} ${counted.place}`;
		if (sent.has(key)) return;
		sent.add(key);
		send(counted);
	};
}

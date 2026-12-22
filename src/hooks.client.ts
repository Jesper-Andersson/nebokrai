// Hears the errors no code here expected and counts them, without what they
// say or who had them (src/lib/client-errors.ts): those SvelteKit catches while
// it opens a page, and those of a click or a timer, which only the window hears.
import type { HandleClientError } from '@sveltejs/kit/hooks';
import { errorCounter } from '#lib/client-errors.ts';
import { sendHit } from '#lib/hit.ts';

const count = errorCounter((error) => sendHit({ kind: 'error', ...error }));

window.pageRuns = true;

export const handleError: HandleClientError = ({ kind, error, event }) => {
	if (kind !== 'unknown') return;
	// The page being opened lacks its script, as in the seconds of a release
	// (src/app.html). SvelteKit would put its error page in place of what the
	// server drew; without an answer from here it leaves that to be read until
	// the page loads again. When a link is followed the address is still the old
	// one, and SvelteKit itself looks for a newer release then.
	if (event.url.href === location.href && window.isMissingFile?.(error) && window.loadAgain?.()) return new Promise(() => {});
	// SvelteKit prints an error itself only when there is no hook
	console.error(error);
	count(error, location.pathname);
};

addEventListener('error', (event) => count(event.error, location.pathname));
addEventListener('unhandledrejection', (event) => count(event.reason, location.pathname));

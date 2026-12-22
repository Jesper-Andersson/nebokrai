// Hears the errors no code here expected and counts them, without what they
// say or who had them (src/lib/client-errors.ts): those SvelteKit catches while
// it opens a page, and those of a click or a timer, which only the window hears.
import type { HandleClientError } from '@sveltejs/kit/hooks';
import { errorCounter } from '#lib/client-errors.ts';
import { sendHit } from '#lib/hit.ts';

const count = errorCounter((error) => sendHit({ kind: 'error', ...error }));

export const handleError: HandleClientError = ({ kind, error }) => {
	if (kind !== 'unknown') return;
	// SvelteKit prints an error itself only when there is no hook
	console.error(error);
	count(error, location.pathname);
};

addEventListener('error', (event) => count(event.error, location.pathname));
addEventListener('unhandledrejection', (event) => count(event.reason, location.pathname));

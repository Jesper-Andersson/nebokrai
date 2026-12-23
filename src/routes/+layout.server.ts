import { configuredProviders } from '#lib/server/oauth.ts';
import { hasUserDb } from '#lib/server/user-db.ts';
import { UPDATES } from '#lib/updates-list.ts';
import { latestId } from '#lib/updates.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	settings: locals.settings,
	user: locals.user,
	/** No user because the lookup failed: the browser must not take it for a sign-out and empty its cards (review.svelte.ts). */
	unsure: locals.unsure ?? false,
	/** The sign-in buttons to offer. Empty where accounts are not set up. */
	providers: hasUserDb() ? configuredProviders() : [],
	/** The newest entry on /updates, for the footer's marker. Only its id: with the
	    whole list in the footer, every page carried 30 KB of it (2026-12-23). */
	newest: latestId(UPDATES)
});

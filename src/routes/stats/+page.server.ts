// /stats: how many people use the site, for its owner only. Anyone whose
// account id is not in the secret STATS_USER_IDS gets the same 404 as an
// address that does not exist, so the page does not say it is there.
//
// ?days=7, 30 (the default) or 90 picks the period for everything but the
// calendar, which is always the last 13 weeks.
import { error } from '@sveltejs/kit';
import { STATS_USER_IDS } from '$app/env/private';
import { ownerIds, statsReport } from '#lib/server/stats.ts';
import { getStatsDb } from '#lib/server/stats-db.ts';
import { getSuggestionDb } from '#lib/server/suggestion-db.ts';
import { countSuggestions } from '#lib/server/suggestions.ts';
import { getUserDb } from '#lib/server/user-db.ts';
import { accountStats, learnerActivity } from '#lib/server/users.ts';
import type { PageServerLoad } from './$types';

const RANGES = [7, 30, 90];
// Each list shows its first rows and opens to the rest: up to this many
const LISTED = 100;

export const load: PageServerLoad = async ({ locals, url, setHeaders, depends }) => {
	// The page asks for the counts again every minute while it is open (+page.svelte)
	depends('stats:counts');
	if (!locals.user || !ownerIds(STATS_USER_IDS).includes(locals.user.id)) error(404);
	setHeaders({ 'cache-control': 'private, no-store' });

	const asked = Number(url.searchParams.get('days'));
	const days = RANGES.includes(asked) ? asked : 30;
	const now = Date.now();
	const [stats, users] = await Promise.all([getStatsDb(), getUserDb()]);
	// How many suggested corrections wait at /suggestions, for the button that
	// opens it. The counts on this page must not fail with that database.
	const waiting = await getSuggestionDb().then(countSuggestions).then((counts) => counts.new, () => 0);
	return {
		days,
		ranges: RANGES,
		waiting,
		report: stats ? await statsReport(stats, now, days, LISTED) : null,
		accounts: users ? await accountStats(users, now) : null,
		// Signed-in learners active in the last 1, 7 and 30 days, the owner's
		// accounts left out. Not shown yet: the page's look for it comes first.
		learners: users ? await learnerActivity(users, now, ownerIds(STATS_USER_IDS)) : null
	};
};

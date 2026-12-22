// /grammar/<lesson>: a grammar point's page (practice/intros.ts). The text is
// fixed; the examples are real sentences of the lesson's practice, the easiest
// of those drawn with a seed of the lesson's id, so the page shows the same
// ones each time (gaps.ts, drawExamples). Being the same for everyone, they
// are kept in Cloudflare's cache: picking them reads some 1,700 rows.
//
// The comments at the foot come from the accounts database (users.ts), the
// hidden ones too for the site's keeper. `turnstile` is the site key of the
// comment form's bot check, or null when the server has no secret to check a
// token with, as on the word page.
import { error } from '@sveltejs/kit';
import { STATS_USER_IDS, TURNSTILE_SECRET, TURNSTILE_SITE_KEY as OTHER_SITE_KEY } from '$app/env/private';
import type { Comment } from '#lib/comments.ts';
import { TURNSTILE_SITE_KEY } from '#lib/report.ts';
import { drawExamples } from '#lib/practice/gaps.ts';
import { agreementExamples } from '#lib/practice/agreement.ts';
import { agreementRule, isAgreementPoint } from '#lib/practice/agreement-rules.ts';
import { choiceExamples } from '#lib/practice/choice.ts';
import { PRESENT_TENSE, introOf, seededRandom, type Example } from '#lib/practice/intros.ts';
import { LESSONS, isChosen } from '#lib/practice/lessons.ts';
import { cachedJson } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { ownerIds } from '#lib/server/stats.ts';
import { getUserDb } from '#lib/server/user-db.ts';
import { listComments } from '#lib/server/users.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals, url }) => {
	const intro = introOf(params.lesson);
	if (!intro) error(404, 'No such grammar point.');
	const lesson = LESSONS.find((each) => each.id === intro.id);
	let examples: Example[] = [];
	// The present tense has its examples written on the page (PRESENT_EXAMPLES)
	if (lesson && isChosen(lesson.group)) {
		// Written by hand: one for each side of its rules, and no dictionary to ask
		examples = choiceExamples(lesson.points);
	} else if (lesson?.points.every(isAgreementPoint)) {
		// Written by hand too: two of each rule
		examples = agreementExamples(lesson.points.map((id) => [id, agreementRule(id)!]));
	} else if (lesson && lesson.id !== PRESENT_TENSE) {
		examples = await cachedJson(`${url.origin}/cache/grammar/${intro.id}`, __ANSWER_CODE__, async () => {
			const { db } = await getDatabases();
			return drawExamples(db, lesson.points, seededRandom(intro.id));
		});
	}
	const keeper = Boolean(locals.user && ownerIds(STATS_USER_IDS).includes(locals.user.id));
	const users = await getUserDb();
	// null: no accounts database here, so no comments either
	const comments: Comment[] | null = users ? await listComments(users, intro.id, keeper) : null;
	const turnstile = TURNSTILE_SECRET ? (OTHER_SITE_KEY ?? TURNSTILE_SITE_KEY) : null;
	return { id: intro.id, examples, comments, keeper, turnstile };
};

// POST /logout: end the session. A form post, so SvelteKit's origin check
// stops another site from signing a visitor out.
import { redirect } from '@sveltejs/kit';
import { localPath } from '#lib/address.ts';
import { clearSessionCookie } from '#lib/server/oauth.ts';
import { getUserDb } from '#lib/server/user-db.ts';
import { SESSION_COOKIE, deleteSession } from '#lib/server/users.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies, locals }) => {
	const token = cookies.get(SESSION_COOKIE);
	// The cookie goes first: if the database then fails, this browser is still
	// signed out, and the session row simply runs out.
	clearSessionCookie(cookies);
	if (token) {
		try {
			const users = await getUserDb();
			if (users) await deleteSession(users, token);
		} catch (err) {
			console.error('sign-out could not delete the session', err);
		}
	}
	redirect(303, localPath('/', locals.settings.lang));
};

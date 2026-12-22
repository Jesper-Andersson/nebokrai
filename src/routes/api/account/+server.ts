// DELETE /api/account — see docs/api.md. Removes the account and everything
// kept for it: saved words, sessions and the link to Google or GitHub. The
// corrections it sent stay, without the account's id or the name given.
import { signedIn } from '#lib/server/account.ts';
import { clearSessionCookie } from '#lib/server/oauth.ts';
import { getSuggestionDb } from '#lib/server/suggestion-db.ts';
import { forgetSender } from '#lib/server/suggestions.ts';
import { deleteUser } from '#lib/server/users.ts';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ locals, cookies }) => {
	const who = await signedIn(locals);
	if (who instanceof Response) return who;
	// First, while the account is still there to try again with: the suggestions
	// are in another database, and once the account is gone nobody can ask.
	await forgetSender(await getSuggestionDb(), who.user.id);
	await deleteUser(who.users, who.user.id);
	clearSessionCookie(cookies);
	return Response.json({ ok: true });
};

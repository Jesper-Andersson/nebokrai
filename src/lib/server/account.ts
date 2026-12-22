// What every account endpoint starts with: who is asking, and their database.
import { getUserDb } from './user-db.ts';
import type { User, UserDb } from './users.ts';

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** The signed-in visitor and the user database, or the 401 or 503 to answer with. */
export async function signedIn(locals: App.Locals): Promise<{ user: User; users: UserDb } | Response> {
	// The lookup failed, so whether they are signed in is not known: "signed
	// out" would send someone who is to log in again, to no purpose
	if (locals.unsure) return fail(503, 'unavailable');
	const users = locals.user ? await getUserDb() : undefined;
	return locals.user && users ? { user: locals.user, users } : fail(401, 'signed_out');
}

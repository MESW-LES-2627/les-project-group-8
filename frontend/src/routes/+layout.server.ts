import { ApiError, getCurrentUser } from '#lib/server/api.ts';
import { clearLocalSession } from '#lib/server/viewer.ts';
import type { CurrentUser } from '#lib/types.ts';

export async function load({ locals, cookies }) {
	let user: CurrentUser | null = null;

	if (locals.session) {
		try {
			user = await getCurrentUser(locals.session.access_token);
		} catch (error) {
			if (error instanceof ApiError && error.status === 401) {
				// Flask refused the token (the hook already checked its signature, so this is rare):
				// the visitor is logged out.
				clearLocalSession(locals, cookies);
			}
			// Otherwise Flask is unreachable or the Account has no User (403): keep the session.
			// The pool list reports outages; /pools/new explains a missing User.
		}
	}

	// Separate from `user`: with a session but no User, /login and /signup redirect home,
	// so the header must still offer Log out.
	return { user, loggedIn: locals.session !== null };
}

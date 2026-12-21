import type { Cookies } from '@sveltejs/kit';
import { ApiError } from './api.ts';
import { clearSessionCookies } from './session.ts';

/** Logs this request and browser out after Flask refused the token. */
export function clearLocalSession(locals: App.Locals, cookies: Cookies): void {
	clearSessionCookies(cookies);
	locals.session = null;
	locals.userId = null;
}

/**
 * Reads as the viewer, so what only they may see counts (US37). A token Flask refuses ends the
 * session and reads logged out instead, so public data still loads.
 */
export async function asViewer<T>(
	read: (accessToken?: string) => Promise<T>,
	locals: App.Locals,
	cookies: Cookies
): Promise<T> {
	if (locals.session) {
		try {
			return await read(locals.session.access_token);
		} catch (err) {
			if (!(err instanceof ApiError && err.status === 401)) throw err;
			clearLocalSession(locals, cookies);
		}
	}
	return read();
}

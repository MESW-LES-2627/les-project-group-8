import { fail, redirect, type Cookies } from '@sveltejs/kit';
import { loginPath } from '#lib/redirect.ts';
import { ApiError } from './api.ts';
import { endSession } from './session.ts';

type ActionEvent = { locals: App.Locals; cookies: Cookies; url: URL };

export function requireActionSession(event: ActionEvent, returnTo = new URL(event.url.pathname, event.url)) {
	if (!event.locals.session) {
		redirect(303, loginPath(returnTo));
	}
	return event.locals.session;
}

/** Call the API as the signed-in User and return form data when the API refuses the action. */
export async function submitFormAction<Fields extends { action: string }>(
	event: ActionEvent,
	call: (accessToken: string) => Promise<unknown>,
	fields: Fields,
	fallbackError: string,
	{
		returnTo = new URL(event.url.pathname, event.url),
		failureStatus = (status) => ([400, 403, 404, 409].includes(status) ? status : 502)
	}: { returnTo?: URL; failureStatus?: (status: number) => number } = {}
) {
	const session = requireActionSession(event, returnTo);
	try {
		await call(session.access_token);
	} catch (err) {
		if (err instanceof ApiError) {
			if (err.status === 401) {
				await endSession(event.locals, event.cookies);
				redirect(303, loginPath(returnTo));
			}
			if (err.noUser) {
				redirect(303, '/no-user');
			}
		}
		return fail(err instanceof ApiError ? failureStatus(err.status) : 502, {
			...fields,
			error: err instanceof Error ? err.message : fallbackError
		});
	}
}

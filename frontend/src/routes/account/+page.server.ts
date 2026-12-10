import { fail, redirect } from '@sveltejs/kit';
import { NAME_MAX } from '#lib/account.ts';
import { readField } from '#lib/form.ts';
import { loginPath } from '#lib/redirect.ts';
import { ApiError, updateCurrentUser } from '#lib/server/api.ts';
import { endSession } from '#lib/server/session.ts';

export function load({ locals, url }) {
	if (!locals.session) {
		redirect(303, loginPath(url));
	}
}

const accountUrl = (url: URL) => new URL('/account', url);

export const actions = {
	rename: async ({ request, locals, cookies, url }) => {
		if (!locals.session) {
			redirect(303, loginPath(accountUrl(url)));
		}

		const form = await request.formData();
		const name = readField(form, 'name').trim();
		const values = { name };
		if (!name) {
			return fail(400, { action: 'rename' as const, error: 'Name cannot be empty.', values });
		}
		if (name.length > NAME_MAX) {
			return fail(400, {
				action: 'rename' as const,
				error: `Name must be at most ${NAME_MAX} characters.`,
				values
			});
		}

		try {
			await updateCurrentUser({ name }, locals.session.access_token);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				await endSession(locals, cookies);
				redirect(303, loginPath(accountUrl(url)));
			}
			if (err instanceof ApiError && err.status === 403) {
				redirect(303, '/no-user');
			}
			if (err instanceof ApiError && err.status === 400) {
				return fail(400, { action: 'rename' as const, error: err.message, values });
			}
			return fail(502, {
				action: 'rename' as const,
				error: err instanceof Error ? err.message : 'Could not save your name.',
				values
			});
		}

		redirect(303, '/account');
	},

	confirmBeforeResolution: async ({ request, locals, cookies, url }) => {
		if (!locals.session) {
			redirect(303, loginPath(accountUrl(url)));
		}

		const form = await request.formData();
		const confirm_before_resolution = form.has('confirm_before_resolution');
		const values = { confirm_before_resolution };

		try {
			await updateCurrentUser({ confirm_before_resolution }, locals.session.access_token);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				await endSession(locals, cookies);
				redirect(303, loginPath(accountUrl(url)));
			}
			if (err instanceof ApiError && err.status === 403) {
				redirect(303, '/no-user');
			}
			if (err instanceof ApiError && err.status === 400) {
				return fail(400, { action: 'confirmBeforeResolution' as const, error: err.message, values });
			}
			return fail(502, {
				action: 'confirmBeforeResolution' as const,
				error: err instanceof Error ? err.message : 'Could not save your setting.',
				values
			});
		}

		return { action: 'confirmBeforeResolution' as const, saved: true, values };
	}
};

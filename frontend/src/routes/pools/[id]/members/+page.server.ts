import { error, redirect } from '@sveltejs/kit';
import { loginPath } from '#lib/redirect.ts';
import { ApiError, approveJoinRequest, getPool, listJoinRequests, rejectJoinRequest } from '#lib/server/api.ts';
import { membershipAction } from '#lib/server/membership.ts';
import { endSession } from '#lib/server/session.ts';
import { readField } from '#lib/form.ts';
import type { JoinRequest, PoolView } from '#lib/types.ts';

/** The Creator's Manage members page (US35): only the Creator gets past the 403. */
export async function load({ params, locals, cookies, url }) {
	if (!locals.session) {
		redirect(303, loginPath(url));
	}
	const token = locals.session.access_token;
	let pool: PoolView;
	let joinRequests: JoinRequest[];
	try {
		[pool, joinRequests] = await Promise.all([getPool(params.id, token), listJoinRequests(params.id, token)]);
	} catch (err) {
		if (err instanceof ApiError && err.status === 401) {
			await endSession(locals, cookies);
			redirect(303, loginPath(url));
		}
		if (err instanceof ApiError && err.status === 404) {
			error(404, 'Pool not found');
		}
		// Not the Creator (or no User): the Pool page explains what this viewer can do.
		if (err instanceof ApiError && err.status === 403) {
			redirect(303, `/pools/${params.id}`);
		}
		return {
			pool: null,
			joinRequests: [] as JoinRequest[],
			loadError: err instanceof Error ? err.message : 'Could not load the members.'
		};
	}
	return { pool, joinRequests, loadError: null };
}

/** The User a Creator approves or rejects, from the form's hidden field. */
async function requester(request: Request): Promise<string> {
	return readField(await request.formData(), 'user_id').trim();
}

const membersPath = ({ params }: { params: { id: string } }) => `/pools/${params.id}/members`;

export const actions = {
	approve: async (event) => {
		const userId = await requester(event.request);
		return membershipAction('approve', event, membersPath(event), (token) =>
			approveJoinRequest(event.params.id, userId, token)
		);
	},

	reject: async (event) => {
		const userId = await requester(event.request);
		return membershipAction('reject', event, membersPath(event), (token) =>
			rejectJoinRequest(event.params.id, userId, token)
		);
	}
};

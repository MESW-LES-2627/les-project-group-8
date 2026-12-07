import type { Cookies } from '@sveltejs/kit';
import { ApiError, getUserRecord, listPools } from '#lib/server/api.ts';
import { clearSessionCookies } from '#lib/server/session.ts';
import type { PoolSummary, UserRecord } from '#lib/types.ts';

/** A token Flask refuses reads the Record logged out, so public listed Pools still load. */
async function readUserRecord(
	userId: string,
	poolIds: string[],
	locals: App.Locals,
	cookies: Cookies
): Promise<UserRecord> {
	if (locals.session) {
		try {
			return await getUserRecord(userId, poolIds, locals.session.access_token);
		} catch (err) {
			if (!(err instanceof ApiError && err.status === 401)) throw err;
			clearSessionCookies(cookies);
			locals.session = null;
		}
	}
	return getUserRecord(userId, poolIds);
}

export async function load({ params, url, locals, cookies }) {
	let pools: PoolSummary[] = [];
	let loadError: string | null = null;

	try {
		pools = await listPools();
	} catch (err) {
		loadError = err instanceof Error ? err.message : 'Could not load pools.';
	}

	const selectedPoolIds = url.searchParams.getAll('pool');
	let record: UserRecord | null = null;
	let recordError: string | null = null;

	if (selectedPoolIds.length > 0) {
		try {
			record = await readUserRecord(params.userId, selectedPoolIds, locals, cookies);
		} catch (err) {
			recordError = err instanceof Error ? err.message : 'Could not load the record.';
		}
	}

	return { pools, selectedPoolIds, record, recordError, loadError };
}

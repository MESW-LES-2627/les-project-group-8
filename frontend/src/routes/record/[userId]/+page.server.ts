import { error } from '@sveltejs/kit';
import { filterPools, recordFilter } from '#lib/record.ts';
import { ApiError, getUserRecord, listPlayedPools } from '#lib/server/api.ts';
import { asViewer } from '#lib/server/viewer.ts';
import type { PlayedPools, UserRecord } from '#lib/types.ts';

const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export async function load({ params, url, locals, cookies }) {
	let played: PlayedPools | null = null;
	let loadError: string | null = null;

	try {
		played = await asViewer((token) => listPlayedPools(params.userId, token), locals, cookies);
	} catch (err) {
		if (err instanceof ApiError && err.status === 404) error(404, err.message);
		loadError = messageOf(err, 'Could not load the record.');
	}

	// Null when logged out, when Flask refused the token, and when the Account has no User.
	const viewerId = played?.viewer_id ?? null;
	const isOwn = viewerId === params.userId;
	// The filters compare with the viewer's own Pools, so only another User's Record, read logged in, has them.
	const filter = viewerId !== null && !isOwn ? recordFilter(url.searchParams) : null;
	const pools = filterPools(played?.pools ?? [], filter ?? 'all');
	// With no Pool in the URL, the Record covers every Pool on offer (34.8).
	const chosen = url.searchParams.getAll('pool');
	const selectedPoolIds = chosen.length > 0 ? chosen : pools.map((pool) => pool.id);

	let record: UserRecord | null = null;
	let recordError: string | null = null;
	if (played && selectedPoolIds.length > 0) {
		try {
			record = await asViewer((token) => getUserRecord(params.userId, selectedPoolIds, token), locals, cookies);
		} catch (err) {
			recordError = messageOf(err, 'Could not load the record.');
		}
	}

	return {
		subject: played?.user ?? null,
		isOwn,
		filter,
		pools,
		selectedPoolIds,
		narrowed: chosen.length > 0,
		record,
		recordError,
		loadError
	};
}

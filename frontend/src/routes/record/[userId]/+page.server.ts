import { getUserRecord, listPools } from '#lib/server/api.ts';
import type { Pool, UserRecord } from '#lib/types.ts';

export async function load({ params, url, locals }) {
	let pools: Pool[] = [];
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
			record = await getUserRecord(params.userId, selectedPoolIds, locals.session?.access_token);
		} catch (err) {
			recordError = err instanceof Error ? err.message : 'Could not load the record.';
		}
	}

	return { pools, selectedPoolIds, record, recordError, loadError };
}

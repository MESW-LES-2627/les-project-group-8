import { listPools } from '#lib/server/api.ts';
import { homeQuery } from '#lib/poolQuery.ts';
import type { PoolSummary } from '#lib/types.ts';

export async function load({ url, locals, parent }) {
	const { user } = await parent();
	// My Pools needs a User; a session without one sees Explore, like a logged-out visitor.
	const loggedIn = user !== null;
	const query = homeQuery(url.searchParams, loggedIn);
	let pools: PoolSummary[] = [];
	let loadError: string | null = null;

	try {
		pools = await listPools(query, loggedIn ? locals.session?.access_token : undefined);
	} catch (error) {
		loadError = error instanceof Error ? error.message : 'Could not load pools.';
	}

	return { pools, query, loggedIn, loadError };
}

import { listPools } from '#lib/server/api.ts';
import { homeQuery } from '#lib/poolQuery.ts';
import type { PoolSummary } from '#lib/types.ts';

function pickFeatured(pools: PoolSummary[]): PoolSummary | null {
	const open = pools
		.filter((pool) => pool.status === 'OPEN')
		.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
	return open[0] ?? pools[0] ?? null;
}

export async function load({ url, locals, parent }) {
	const { user } = await parent();
	// My Pools needs a User; a session without one sees Explore, like a logged-out visitor.
	const hasUser = user !== null;
	const query = homeQuery(url.searchParams, hasUser);
	const token = hasUser ? locals.session?.access_token : undefined;

	let pools: PoolSummary[] = [];
	let allForScope: PoolSummary[] = [];
	let loadError: string | null = null;

	try {
		if (query.status === 'all') {
			pools = await listPools(query, token);
			allForScope = pools;
		} else {
			const [filtered, all] = await Promise.all([
				listPools(query, token),
				listPools({ ...query, status: 'all' }, token).catch(() => null)
			]);
			pools = filtered;
			allForScope = all ?? filtered;
		}
	} catch (error) {
		loadError = error instanceof Error ? error.message : 'Could not load pools.';
	}

	const openCount = allForScope.filter((pool) => pool.status === 'OPEN').length;
	const closedCount = allForScope.length - openCount;
	const counts = loadError
		? null
		: { open: openCount, closed: closedCount, all: allForScope.length };
	const featuredPool = loadError ? null : pickFeatured(allForScope);

	return { pools, query, hasUser, loadError, counts, featuredPool };
}

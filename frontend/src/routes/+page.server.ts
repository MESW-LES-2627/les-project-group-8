import { ApiError, listPools } from '#lib/server/api.ts';
import { asViewer } from '#lib/server/viewer.ts';
import { homeQuery, pickFeaturedPool } from '#lib/poolQuery.ts';
import type { PoolSummary } from '#lib/types.ts';

export async function load({ url, locals, cookies }) {
	// A session is taken to have a User until My Pools is refused for lack of one. On Explore it is
	// never refused, and nothing there depends on it.
	let hasUser = false;
	function readPools(asUser: boolean, token?: string): Promise<PoolSummary[]> {
		hasUser = asUser;
		const { scope, name, regex, creator, member } = homeQuery(url.searchParams, hasUser);
		return listPools({ scope, name, regex, creator, member }, token);
	}

	let pools: PoolSummary[] = [];
	let loadError: string | null = null;
	let searchError: string | null = null;

	try {
		pools = await asViewer(
			(token) =>
				readPools(token !== undefined, token).catch((error) => {
					// An Account with no User sees Explore, like a logged-out visitor.
					if (error instanceof ApiError && error.noUser) return readPools(false, token);
					throw error;
				}),
			locals,
			cookies
		);
	} catch (error) {
		// A refused search (bad pattern or too long) belongs under the search box, not as a page error.
		if (error instanceof ApiError && error.status === 400) {
			searchError = error.message;
		} else {
			loadError = error instanceof Error ? error.message : 'Could not load pools.';
		}
	}

	const featuredPool = loadError || searchError ? null : pickFeaturedPool(pools);

	return { pools, hasUser, loadError, searchError, featuredPool };
}

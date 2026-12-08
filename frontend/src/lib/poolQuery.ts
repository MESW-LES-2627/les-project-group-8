import type { PoolQuery, PoolRoleFilter, PoolScope, PoolStatusFilter } from './types.ts';

// Home's tabs and filters live in the URL, so the view survives a reload (US39).

const SCOPES: PoolScope[] = ['mine', 'explore'];
const STATUSES: PoolStatusFilter[] = ['all', 'open', 'closed'];
const ROLES: PoolRoleFilter[] = ['all', 'created', 'joined'];

const pick = <T extends string>(raw: string | null, allowed: T[], fallback: T): T =>
	allowed.includes(raw as T) ? (raw as T) : fallback;

/** The query home's URL asks for: My Pools by default when logged in, only Explore when logged out. */
export function homeQuery(params: Pick<URLSearchParams, 'get'>, loggedIn: boolean): PoolQuery {
	const scope = loggedIn ? pick(params.get('tab'), SCOPES, 'mine') : 'explore';
	return {
		scope,
		status: pick(params.get('status'), STATUSES, 'all'),
		role: scope === 'mine' ? pick(params.get('role'), ROLES, 'all') : 'all'
	};
}

/** Home's URL for `query` with `change` applied, leaving defaults out. A new tab starts with every role. */
export function homeHref(query: PoolQuery, change: Partial<PoolQuery>): string {
	const next = { ...query, ...change };
	if (change.scope && change.scope !== query.scope) next.role = 'all';
	const params = new URLSearchParams();
	if (next.scope === 'explore') params.set('tab', 'explore');
	if (next.status !== 'all') params.set('status', next.status);
	if (next.scope === 'mine' && next.role !== 'all') params.set('role', next.role);
	return params.size ? `/?${params}` : '/';
}

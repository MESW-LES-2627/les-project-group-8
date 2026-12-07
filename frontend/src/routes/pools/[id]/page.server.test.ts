import type { Cookies } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, getLeaderboard, getPool, listJoinRequests, listPicks } from '#lib/server/api.ts';
import type { Pool, PoolPreview } from '#lib/types.ts';
import { load } from './+page.server.ts';

vi.mock(import('#lib/server/api.ts'), async (importOriginal) => ({
	...(await importOriginal()),
	getLeaderboard: vi.fn(),
	getPool: vi.fn(),
	listJoinRequests: vi.fn(),
	listPicks: vi.fn()
}));

const creator = { id: 'user-1', name: 'Ana' };
const session = { access_token: 'test-token' };
const preview: PoolPreview = {
	view: 'preview',
	id: 'pool-1',
	name: 'Unlisted Pool',
	description: '',
	deadline: '2030-06-15T12:30:00Z',
	status: 'OPEN',
	creator,
	listed: false,
	membership: 'none'
};
const fullPool: Pool = {
	...preview,
	view: 'full',
	decider: creator,
	bets: [],
	created_at: '2026-01-01T00:00:00Z',
	membership: 'member',
	members: [creator]
};

function poolPage() {
	const locals = { session } as unknown as App.Locals;
	const deleteCookie = vi.fn();
	const cookies = {
		getAll: () => [{ name: 'sb-test-auth-token' }, { name: 'preferences' }],
		delete: deleteCookie
	} as unknown as Cookies;
	const event = {
		params: { id: preview.id },
		locals,
		cookies,
		url: new URL('https://bets.example/pools/pool-1?created'),
		parent: async () => ({ user: creator })
	} as unknown as Parameters<typeof load>[0];
	return { locals, deleteCookie, run: () => load(event) };
}

describe('Pool page load', () => {
	beforeEach(() => {
		vi.resetAllMocks();
	});

	it.each([
		{ sessionState: 'valid', expired: false },
		{ sessionState: 'expired', expired: true }
	])('loads only the preview with a $sessionState session', async ({ expired }) => {
		const read = vi.mocked(getPool);
		if (expired) read.mockRejectedValueOnce(new ApiError('Expired session.', 401));
		read.mockResolvedValueOnce(preview);
		const { locals, deleteCookie, run } = poolPage();

		expect(await run()).toEqual({
			pool: preview,
			picks: [],
			pickLoadError: null,
			leaderboard: [],
			leaderboardLoadError: null,
			pendingRequests: 0,
			created: false,
			loadError: null
		});
		expect(getPool).toHaveBeenNthCalledWith(1, preview.id, session.access_token);
		if (expired) {
			expect(getPool).toHaveBeenNthCalledWith(2, preview.id);
			expect(locals.session).toBeNull();
			expect(deleteCookie).toHaveBeenCalledExactlyOnceWith('sb-test-auth-token', { path: '/' });
		} else {
			expect(getPool).toHaveBeenCalledTimes(1);
			expect(locals.session).toBe(session);
			expect(deleteCookie).not.toHaveBeenCalled();
		}
		expect(listPicks).not.toHaveBeenCalled();
		expect(getLeaderboard).not.toHaveBeenCalled();
		expect(listJoinRequests).not.toHaveBeenCalled();
	});

	it.each([
		{ status: 401, clearsSession: true, pickLoadError: null },
		{ status: 403, clearsSession: false, pickLoadError: null },
		{ status: 502, clearsSession: false, pickLoadError: 'Picks request failed.' }
	])('handles a $status Picks response on the full page', async ({ status, clearsSession, pickLoadError }) => {
		vi.mocked(getPool).mockResolvedValueOnce(fullPool);
		const leaderboard = [{ user: creator, wins: 1, losses: 0, rank: 1, former_member: false }];
		vi.mocked(getLeaderboard).mockResolvedValueOnce(leaderboard);
		vi.mocked(listJoinRequests).mockResolvedValueOnce([{ user: creator, created_at: preview.deadline }]);
		vi.mocked(listPicks).mockRejectedValueOnce(new ApiError('Picks request failed.', status));
		const { locals, deleteCookie, run } = poolPage();

		expect(await run()).toEqual({
			pool: fullPool,
			picks: [],
			pickLoadError,
			leaderboard,
			leaderboardLoadError: null,
			pendingRequests: 1,
			created: true,
			loadError: null
		});
		expect(getLeaderboard).toHaveBeenCalledWith(fullPool.id, session.access_token);
		expect(listJoinRequests).toHaveBeenCalledWith(fullPool.id, session.access_token);
		expect(locals.session).toBe(clearsSession ? null : session);
		expect(deleteCookie).toHaveBeenCalledTimes(clearsSession ? 1 : 0);
	});
});

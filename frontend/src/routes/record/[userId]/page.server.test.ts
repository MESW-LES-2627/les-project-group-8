import type { Cookies } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRecord } from '#lib/types.ts';

const { listPools, getUserRecord, clearSessionCookies, MockApiError } = vi.hoisted(() => {
	class MockApiError extends Error {
		status: number;

		constructor(message: string, status: number) {
			super(message);
			this.name = 'ApiError';
			this.status = status;
		}
	}

	return {
		listPools: vi.fn(),
		getUserRecord: vi.fn(),
		clearSessionCookies: vi.fn(),
		MockApiError
	};
});

vi.mock('#lib/server/api.ts', () => ({
	ApiError: MockApiError,
	listPools,
	getUserRecord
}));

vi.mock('#lib/server/session.ts', () => ({
	clearSessionCookies
}));

import { load } from './+page.server.ts';

const sampleRecord: UserRecord = {
	user: { id: 'user-1', name: 'Bruno' },
	pools: [{ id: 'pool-1', name: 'Champions League Final' }],
	wins: 2,
	losses: 1,
	pools_resolved: 1,
	pools_won: 1
};

function loadRecord(
	search: string,
	session: { access_token: string } | null
): { locals: App.Locals; cookies: Cookies; run: () => ReturnType<typeof load> } {
	const locals = { session } as unknown as App.Locals;
	const cookies = { getAll: vi.fn(), delete: vi.fn() } as unknown as Cookies;
	const event = {
		params: { userId: 'user-1' },
		url: new URL(`https://bets.example/record/user-1${search}`),
		locals,
		cookies
	} as unknown as Parameters<typeof load>[0];
	return { locals, cookies, run: () => load(event) };
}

describe('record/[userId] load', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		listPools.mockResolvedValue([]);
	});

	it('clears session cookies, nulls locals.session, and retries without a token on 401', async () => {
		getUserRecord
			.mockRejectedValueOnce(new MockApiError('Your session expired.', 401))
			.mockResolvedValueOnce(sampleRecord);
		const { locals, cookies, run } = loadRecord('?pool=pool-1&pool=pool-2', {
			access_token: 'expired-token'
		});

		const result = await run();

		expect(getUserRecord).toHaveBeenNthCalledWith(1, 'user-1', ['pool-1', 'pool-2'], 'expired-token');
		expect(clearSessionCookies).toHaveBeenCalledTimes(1);
		expect(clearSessionCookies).toHaveBeenCalledWith(cookies);
		expect(locals.session).toBeNull();
		expect(getUserRecord).toHaveBeenNthCalledWith(2, 'user-1', ['pool-1', 'pool-2']);
		expect(result.record).toEqual(sampleRecord);
		expect(result.recordError).toBeNull();
	});

	it('preserves the session and surfaces non-401 errors without retrying', async () => {
		const session = { access_token: 'valid-token' };
		getUserRecord.mockRejectedValueOnce(new MockApiError('Pool not found.', 404));
		const { locals, run } = loadRecord('?pool=pool-1', session);

		const result = await run();

		expect(getUserRecord).toHaveBeenCalledTimes(1);
		expect(clearSessionCookies).not.toHaveBeenCalled();
		expect(locals.session).toEqual(session);
		expect(result.record).toBeNull();
		expect(result.recordError).toBe('Pool not found.');
	});

	it('reads the record without a token when logged out', async () => {
		getUserRecord.mockResolvedValueOnce(sampleRecord);
		const { run } = loadRecord('?pool=pool-1', null);

		const result = await run();

		expect(getUserRecord).toHaveBeenCalledTimes(1);
		expect(getUserRecord).toHaveBeenCalledWith('user-1', ['pool-1']);
		expect(clearSessionCookies).not.toHaveBeenCalled();
		expect(result.record).toEqual(sampleRecord);
		expect(result.recordError).toBeNull();
	});

	it('skips getUserRecord when no pools are selected', async () => {
		const { run } = loadRecord('', { access_token: 'valid-token' });

		const result = await run();

		expect(getUserRecord).not.toHaveBeenCalled();
		expect(result.selectedPoolIds).toEqual([]);
		expect(result.record).toBeNull();
		expect(result.recordError).toBeNull();
	});
});

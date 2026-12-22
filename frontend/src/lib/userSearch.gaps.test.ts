import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchUsers } from './userSearch.ts';

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('searchUsers', () => {
	it.each([
		['is not JSON', '<h1>Bad gateway</h1>'],
		['has no error field', '{}']
	])('names the status when a failed response %s', async (_, body) => {
		vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status: 502 })));
		await expect(searchUsers('an')).rejects.toThrow('User search failed (502).');
	});
});

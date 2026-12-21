import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pickVisibilitySummary, validatePool } from './pool.ts';

describe('pickVisibilitySummary', () => {
	it.each([
		['always', 'always'],
		['at_bet_deadline', "at the bet's deadline"],
		['at_pool_deadline', "at the pool's deadline"],
		['at_reveal_time', 'at the reveal time']
	] as const)('words %s for the Pool page', (visibility, summary) => {
		expect(pickVisibilitySummary(visibility)).toBe(summary);
	});
});

describe('validatePool with a Pick lock', () => {
	const valid = { name: 'World Cup', description: '', deadline: '2026-12-01T18:00:00.000Z' };

	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-11-19T12:00:00Z'));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('normalizes the lock time to UTC ISO', () => {
		expect(validatePool({ ...valid, lock_at: '2026-12-01T18:00:00+01:00' })).toEqual({
			errors: {},
			input: { ...valid, lock_at: '2026-12-01T17:00:00.000Z' }
		});
	});

	it('refuses a lock time later than the deadline (46.2)', () => {
		expect(validatePool({ ...valid, lock_at: '2026-12-01T18:01:00Z' })).toEqual({
			errors: { lock_at: 'Pick lock must be no later than the deadline.' }
		});
	});
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Bet } from '#lib/types.ts';
import BetPicks from './BetPicks.svelte';

// The component reads the route's data from `page`; each test sets it here.
const page = vi.hoisted(() => ({ data: {} as Record<string, unknown> }));
vi.mock('$app/state', () => ({ page }));

const creator = { id: 'c', name: 'Cleo' };
const bet: Bet = {
	id: 'b1',
	pool_id: 'p1',
	statement: 'Who wins?',
	answer_type: 'choice',
	presentation: 'radio',
	resolution: null,
	revealed: true,
	options: [
		{ id: 'o1', label: 'Porto' },
		{ id: 'o2', label: 'Benfica' }
	],
	created_at: ''
};

describe('BetPicks', () => {
	beforeEach(() => {
		page.data = { pool: { status: 'CLOSED', creator, decider: creator }, user: creator };
	});

	it('says there are no Picks when the page has none loaded', async () => {
		const screen = await render(BetPicks, { bet });
		await expect.element(screen.getByText('No picks for this bet.')).toBeVisible();
	});

	it.each([
		['OPEN', 0],
		['LOCKED', 0],
		['CLOSED', 1],
		['RESOLVED', 1]
	])('shows the Creator unrevealed Picks only once the Pool is past its deadline: %s', async (status, headings) => {
		page.data.pool = { status, creator, decider: creator };
		page.data.picks = [];
		const screen = await render(BetPicks, { bet: { ...bet, revealed: false } });
		expect(screen.getByRole('heading', { name: "Everyone's picks" }).elements()).toHaveLength(headings);
	});
});

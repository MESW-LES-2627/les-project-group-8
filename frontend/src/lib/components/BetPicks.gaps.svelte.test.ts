import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BetPicks from './BetPicks.svelte';
import { choiceBet } from './fixtures.mock.ts';
import { page } from './page.mock.ts';

vi.mock('$app/state', () => import('./page.mock.ts'));

const creator = { id: 'c', name: 'Cleo' };
const bet = { ...choiceBet, revealed: true };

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

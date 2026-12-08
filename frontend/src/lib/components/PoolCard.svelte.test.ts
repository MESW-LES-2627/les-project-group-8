import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { PoolSummary } from '#lib/types.ts';
import PoolCard from './PoolCard.svelte';

const pool: PoolSummary = {
	id: 'p1',
	name: 'Derby',
	description: 'Weekend games',
	deadline: '2030-01-01T12:00:00Z',
	status: 'OPEN',
	creator: { id: 'u1', name: 'Ana' },
	listed: true,
	membership: 'none',
	bet_count: 1
};

describe('PoolCard', () => {
	it('shows an open Pool with its description and one bet', async () => {
		const screen = await render(PoolCard, { pool });
		await expect.element(screen.getByText('Weekend games')).toBeVisible();
		await expect.element(screen.getByText('1 bet', { exact: true })).toBeVisible();
		await expect.element(screen.getByText('Open', { exact: true })).toBeVisible();
	});

	it('shows a closed Pool with no description and several bets', async () => {
		const screen = await render(PoolCard, {
			pool: { ...pool, description: '', status: 'CLOSED', bet_count: 2 }
		});
		await expect.element(screen.getByText('Weekend games')).not.toBeInTheDocument();
		await expect.element(screen.getByText('2 bets')).toBeVisible();
		await expect.element(screen.getByText('Closed', { exact: true })).toBeVisible();
	});
});

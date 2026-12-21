import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { PoolSummary } from '#lib/types.ts';
import PoolCard from './PoolCard.svelte';

const pool: PoolSummary = {
	id: 'p1',
	name: 'Derby',
	description: 'Weekend games',
	deadline: '2100-01-01T12:00:00Z',
	status: 'OPEN',
	creator: { id: 'u1', name: 'Ana' },
	listed: true,
	membership: 'none',
	bet_count: 1
};

describe('PoolCard, featured', () => {
	// The featured card is hidden below the `lg` breakpoint, so these check the document, not visibility.
	it('shows an open Pool with one Bet, its time left without an icon, and no resolution tag', async () => {
		const screen = await render(PoolCard, { pool, featured: true });
		await expect.element(screen.getByText('1 bet · by Ana')).toBeInTheDocument();
		await expect.element(screen.getByText(/^\d+d \d\dh \d\dm left$/)).toBeInTheDocument();
		await expect.element(screen.getByText('Needs resolution')).not.toBeInTheDocument();
		expect(screen.container.querySelector('svg')).toBeNull();
		expect(screen.container.querySelector('.border-dashed')).toBeNull();
	});
});

describe('PoolCard tags', () => {
	it('tags an unlisted Pool', async () => {
		const screen = await render(PoolCard, { pool: { ...pool, listed: false } });
		await expect.element(screen.getByText('Unlisted', { exact: true })).toBeVisible();
		await expect.element(screen.getByText('Pending', { exact: true })).not.toBeInTheDocument();
	});

	it('tags a Pool whose Join request is pending', async () => {
		const screen = await render(PoolCard, { pool: { ...pool, membership: 'requested' } });
		await expect.element(screen.getByText('Pending', { exact: true })).toBeVisible();
		await expect.element(screen.getByText('Unlisted', { exact: true })).not.toBeInTheDocument();
	});
});

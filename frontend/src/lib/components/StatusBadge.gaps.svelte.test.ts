import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import StatusBadge from './StatusBadge.svelte';

describe('StatusBadge', () => {
	it('says an open Pool is closing soon', async () => {
		const screen = await render(StatusBadge, { status: 'OPEN', closingSoon: true });
		await expect.element(screen.getByText('Closing soon', { exact: true })).toBeVisible();
	});

	it('keeps a locked Pool locked, however soon it closes', async () => {
		const screen = await render(StatusBadge, { status: 'LOCKED', closingSoon: true });
		await expect.element(screen.getByText('Locked', { exact: true })).toBeVisible();
	});
});

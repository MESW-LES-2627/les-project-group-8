import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PoolCreated from './PoolCreated.svelte';

describe('PoolCreated', () => {
	afterEach(() => vi.restoreAllMocks());

	it('copies the link once when a second click lands before the button is disabled', async () => {
		const copy = Promise.withResolvers<void>();
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockReturnValue(copy.promise);
		const screen = await render(PoolCreated, { inviteUrl: 'https://pools.example/pools/derby' });
		const button = screen.getByRole('button', { name: 'Copy invite link' }).element() as HTMLButtonElement;

		// Both in one task: Svelte has not disabled the button yet.
		button.click();
		button.click();

		expect(writeText).toHaveBeenCalledOnce();
		copy.resolve();
		await expect.element(screen.getByText('Link copied.')).toBeVisible();
	});
});

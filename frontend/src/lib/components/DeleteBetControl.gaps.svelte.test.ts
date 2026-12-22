import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import DeleteBetControl from './DeleteBetControl.svelte';
import { ana as creator, choiceBet } from './fixtures.mock.ts';
import { finishSubmit, invalidateAll } from './form-actions.mock.ts';
import { page } from './page.mock.ts';

vi.mock('$app/state', () => import('./page.mock.ts'));
vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));


describe('DeleteBetControl gaps', () => {
	beforeEach(() => {
		page.data = { user: creator, pool: { creator, status: 'OPEN' } };
		invalidateAll.mockClear();
	});

	it('updates the page once, with no extra reload, after a successful deletion', async () => {
		const update = vi.fn(async () => {});
		const screen = await render(DeleteBetControl, { bet: { ...choiceBet, pick_count: 2 } });
		await screen.getByRole('button', { name: 'Delete bet' }).click();
		await screen.getByRole('button', { name: 'Confirm deletion' }).click();
		await expect.element(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
		await finishSubmit('success', update);
		await expect.element(screen.getByRole('button', { name: 'Confirm deletion' })).toBeEnabled();
		expect(update).toHaveBeenCalledOnce();
		expect(invalidateAll).not.toHaveBeenCalled();
	});
});

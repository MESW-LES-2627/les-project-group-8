import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Bet } from '#lib/types.ts';
import DeleteBetControl from './DeleteBetControl.svelte';
import { finishSubmit, invalidateAll } from './form-actions.mock.ts';

const page = vi.hoisted(() => ({ data: {} as Record<string, unknown>, form: null }));
vi.mock('$app/state', () => ({ page }));
vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const creator = { id: 'u1', name: 'Ana' };
const bet: Bet = {
	id: 'b1',
	pool_id: 'p1',
	statement: 'Who wins?',
	answer_type: 'choice',
	presentation: 'radio',
	resolution: null,
	revealed: false,
	options: [{ id: 'o1', label: 'Porto' }, { id: 'o2', label: 'Benfica' }],
	created_at: '',
	pick_count: 2
};

describe('DeleteBetControl gaps', () => {
	beforeEach(() => {
		page.data = { user: creator, pool: { creator, status: 'OPEN' } };
		invalidateAll.mockClear();
	});

	it('updates the page once, with no extra reload, after a successful deletion', async () => {
		const update = vi.fn(async () => {});
		const screen = await render(DeleteBetControl, { bet });
		await screen.getByRole('button', { name: 'Delete bet' }).click();
		await screen.getByRole('button', { name: 'Confirm deletion' }).click();
		await expect.element(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
		await finishSubmit('success', update);
		await expect.element(screen.getByRole('button', { name: 'Confirm deletion' })).toBeEnabled();
		expect(update).toHaveBeenCalledOnce();
		expect(invalidateAll).not.toHaveBeenCalled();
	});
});

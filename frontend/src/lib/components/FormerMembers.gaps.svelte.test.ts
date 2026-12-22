import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import FormerMembers from './FormerMembers.svelte';
import { finishSubmit, submittedAction, submittedFormData } from './form-actions.mock.ts';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

const formerMembers = [{ user: { id: 'u2', name: 'Bruno' }, picks: 1 }];

describe('FormerMembers deletion', () => {
	it('posts the former Member, disabled while deleting, then closes the confirmation (38.5)', async () => {
		const screen = await render(FormerMembers, { formerMembers });
		await screen.getByRole('button', { name: "Delete Bruno's picks" }).click();
		const confirm = screen.getByRole('button', { name: 'Yes, delete' });
		await confirm.click();
		expect(submittedAction).toHaveBeenLastCalledWith('?/deletePicks');
		expect(Object.fromEntries(submittedFormData.mock.lastCall?.[0])).toEqual({ user_id: 'u2' });
		await expect.element(confirm).toBeDisabled();

		await finishSubmit('success');
		await expect.element(confirm).not.toBeInTheDocument();

		await screen.getByRole('button', { name: "Delete Bruno's picks" }).click();
		await expect.element(confirm).toBeEnabled();
	});

	it('counts one Pick in the singular, and Cancel closes the confirmation without posting', async () => {
		submittedAction.mockClear();
		const screen = await render(FormerMembers, { formerMembers });
		await expect.element(screen.getByText('1 pick', { exact: true })).toBeVisible();
		await screen.getByRole('button', { name: "Delete Bruno's picks" }).click();
		await expect.element(screen.getByText("Delete 1 pick? This can't be undone.")).toBeVisible();

		await screen.getByRole('button', { name: 'Cancel' }).click();
		await expect.element(screen.getByRole('button', { name: "Delete Bruno's picks" })).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Yes, delete' })).not.toBeInTheDocument();
		expect(submittedAction).not.toHaveBeenCalled();
	});
});

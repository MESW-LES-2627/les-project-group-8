import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MembersPanel from './MembersPanel.svelte';
import { finishSubmit, submittedAction, submittedFormData } from './form-actions.mock.ts';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

const members = [
	{ id: 'u1', name: 'Ana' },
	{ id: 'u2', name: 'Bruno' }
];

it.each([
	['keep', 'Keep their picks'],
	['delete', 'Delete their picks']
])('MembersPanel posts a removal with picks=%s, disabled while removing, then closes it (38.2, 38.3)', async (picks, label) => {
	const screen = await render(MembersPanel, { members, creatorId: 'u1', canManage: true });
	await screen.getByRole('button', { name: 'Remove Bruno' }).click();
	await screen.getByLabelText(label).click();
	const confirm = screen.getByRole('button', { name: 'Confirm remove' });
	await confirm.click();
	expect(submittedAction).toHaveBeenLastCalledWith('?/remove');
	expect(Object.fromEntries(submittedFormData.mock.lastCall?.[0])).toEqual({ user_id: 'u2', picks });
	await expect.element(confirm).toBeDisabled();

	await finishSubmit('success');
	await expect.element(confirm).not.toBeInTheDocument();

	await screen.getByRole('button', { name: 'Remove Bruno' }).click();
	await expect.element(confirm).toBeEnabled();
});

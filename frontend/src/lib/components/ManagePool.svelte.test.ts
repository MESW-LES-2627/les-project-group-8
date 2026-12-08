import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { formatDeadline, toLocalInput } from '#lib/format.ts';
import ManagePool from './ManagePool.svelte';
import { finishSubmit, invalidateAll } from './form-actions.mock.ts';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const deadline = '2030-06-15T12:30:00.000Z';
const openPool = { deadline, status: 'OPEN' as const };

describe('ManagePool', () => {
	it('keeps Edit pool folded until asked, then offers the current deadline', async () => {
		const screen = await render(ManagePool, openPool);
		await expect.element(screen.getByLabelText('Deadline')).not.toBeInTheDocument();
		await screen.getByRole('button', { name: 'Edit pool' }).click();
		await expect.element(screen.getByLabelText('Deadline')).toHaveValue(toLocalInput(deadline));
	});

	it('disables Save while saving, then folds Edit pool and says it saved (45.1)', async () => {
		const screen = await render(ManagePool, openPool);
		await screen.getByRole('button', { name: 'Edit pool' }).click();
		await screen.getByRole('button', { name: 'Save changes' }).click();
		await expect.element(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
		await finishSubmit('success', () => screen.rerender({ form: { action: 'updatePool', saved: true } }));
		await expect.element(screen.getByLabelText('Deadline')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('status')).toHaveTextContent('Changes saved.');
	});

	it('keeps a refused deadline open with its error, and reloads the Pool (45.2)', async () => {
		const past = '2020-01-01T12:00:00.000Z';
		const screen = await render(ManagePool, openPool);
		await screen.getByRole('button', { name: 'Edit pool' }).click();
		await screen.getByRole('button', { name: 'Save changes' }).click();
		await finishSubmit('failure', () =>
			screen.rerender({
				form: { action: 'updatePool', fields: { deadline: 'Deadline must be in the future.' }, values: { deadline: past } }
			})
		);
		await expect.element(screen.getByLabelText('Deadline')).toHaveValue(toLocalInput(past));
		await expect.element(screen.getByText('Deadline must be in the future.')).toBeVisible();
		expect(invalidateAll).toHaveBeenCalled();
	});

	it('closes picking only through the confirm step, which Cancel leaves (45.3, 45.4)', async () => {
		const screen = await render(ManagePool, openPool);
		await screen.getByRole('button', { name: 'Close picking now' }).click();
		const confirm = screen.getByRole('form', { name: 'Close picking now?' });
		await confirm.getByRole('button', { name: 'Cancel' }).click();
		await expect.element(confirm).not.toBeInTheDocument();

		await screen.getByRole('button', { name: 'Close picking now' }).click();
		await confirm.getByRole('button', { name: 'Confirm close' }).click();
		await expect.element(confirm.getByRole('button', { name: 'Confirm close' })).toBeDisabled();
		await finishSubmit('success');
		await expect.element(confirm).not.toBeInTheDocument();
	});

	it('shows a Closed Pool’s deadline read-only, with no way to reopen it (45.5)', async () => {
		const screen = await render(ManagePool, { deadline, status: 'CLOSED' });
		await expect.element(screen.getByRole('button', { name: 'Close picking now' })).not.toBeInTheDocument();
		await screen.getByRole('button', { name: 'Edit pool' }).click();
		await expect.element(screen.getByText(formatDeadline(deadline))).toBeVisible();
		await expect.element(screen.getByText('A closed pool never reopens.')).toBeVisible();
		await expect.element(screen.getByLabelText('Deadline')).not.toBeInTheDocument();
	});

	it('shows why the API refused a change', async () => {
		const error = 'This pool is closed, and a closed pool never reopens.';
		const screen = await render(ManagePool, { ...openPool, form: { action: 'closePicking', error } });
		await expect.element(screen.getByRole('alert')).toHaveTextContent(error);
	});
});

import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MembersPanel from './MembersPanel.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

const members = [
	{ id: 'u1', name: 'Ana' },
	{ id: 'u2', name: 'Bruno' }
];

describe('MembersPanel', () => {
	it('offers Remove on every Member but the Creator (38.4)', async () => {
		const screen = await render(MembersPanel, { members, creatorId: 'u1' });
		await expect.element(screen.getByRole('button', { name: 'Remove Bruno' })).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Remove Ana' })).not.toBeInTheDocument();
	});

	it('asks to keep or delete the Picks, keeping them by default (38.2, 38.3)', async () => {
		const screen = await render(MembersPanel, { members, creatorId: 'u1' });
		await screen.getByRole('button', { name: 'Remove Bruno' }).click();
		const confirm = screen.getByRole('form', { name: 'Remove Bruno?' });
		await expect.element(confirm.getByLabelText('Keep their picks')).toBeChecked();
		await expect.element(confirm.getByLabelText('Delete their picks')).not.toBeChecked();
		await confirm.getByRole('button', { name: 'Cancel' }).click();
		await expect.element(screen.getByRole('button', { name: 'Remove Bruno' })).toBeVisible();
	});

	it('shows the error of a failed removal', async () => {
		const form = { action: 'remove', error: 'Member not found.' };
		const screen = await render(MembersPanel, { members, creatorId: 'u1', form });
		await expect.element(screen.getByRole('alert')).toHaveTextContent('Member not found.');
	});
});

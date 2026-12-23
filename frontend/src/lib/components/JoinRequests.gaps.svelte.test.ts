import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import JoinRequests from './JoinRequests.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

it('JoinRequests shows no error from a form result that names no action', async () => {
	const form = { error: 'Member not found.' };
	const screen = await render(JoinRequests, { requests: [], poolStatus: 'OPEN', form });
	await expect.element(screen.getByText('No pending requests.')).toBeVisible();
	await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
});

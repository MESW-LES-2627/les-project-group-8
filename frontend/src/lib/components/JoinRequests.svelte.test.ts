import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { JoinRequest } from '#lib/types.ts';
import JoinRequests from './JoinRequests.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

const requests: JoinRequest[] = [
	{ user: { id: 'u2', name: 'Bruno' }, created_at: '2026-12-05T10:00:00Z' },
	{ user: { id: 'u3', name: 'Carla' }, created_at: '2026-12-05T11:00:00Z' }
];

describe('JoinRequests', () => {
	it('lists pending requests with Approve and Reject (35.10)', async () => {
		const screen = await render(JoinRequests, { requests, poolStatus: 'OPEN' });
		await expect.element(screen.getByRole('heading', { name: 'Join requests' })).toBeVisible();
		expect(screen.getByRole('listitem').all()).toHaveLength(2);
		await expect.element(screen.getByRole('button', { name: 'Approve Bruno' })).toBeEnabled();
		await expect.element(screen.getByRole('button', { name: 'Reject Carla' })).toBeEnabled();
	});

	it('says when there is nothing to decide', async () => {
		const screen = await render(JoinRequests, { requests: [], poolStatus: 'OPEN' });
		await expect.element(screen.getByText('No pending requests.')).toBeVisible();
	});

	it('keeps requests listed after the deadline, with Approve disabled (35.9)', async () => {
		const screen = await render(JoinRequests, { requests, poolStatus: 'LOCKED' });
		await expect.element(screen.getByRole('button', { name: 'Approve Bruno' })).toBeDisabled();
		await expect.element(screen.getByRole('button', { name: 'Reject Bruno' })).toBeEnabled();
		await expect
			.element(screen.getByText('The deadline has passed, so requests can no longer be approved.'))
			.toBeVisible();
	});

	it('reports a load error instead of an empty list', async () => {
		const screen = await render(JoinRequests, { requests: [], poolStatus: 'OPEN', loadError: 'down' });
		await expect.element(screen.getByRole('alert')).toHaveTextContent('Could not load join requests: down');
		await expect.element(screen.getByText('No pending requests.')).not.toBeInTheDocument();
	});

	it('shows the error of a failed approval', async () => {
		const form = { action: 'approve', error: 'Join request not found.' };
		const screen = await render(JoinRequests, { requests, poolStatus: 'OPEN', form });
		await expect.element(screen.getByRole('alert')).toHaveTextContent('Join request not found.');
	});
});

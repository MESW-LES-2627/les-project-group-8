import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { MembershipStatus, Pool, PoolStatus } from '#lib/types.ts';
import MembershipPanel from './MembershipPanel.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

const ana = { id: 'u1', name: 'Ana' };
const bruno = { id: 'u2', name: 'Bruno' };
const poolWith = (membership: MembershipStatus, status: PoolStatus = 'OPEN'): Pool => ({
	view: 'full',
	id: 'p1',
	name: 'Derby',
	description: '',
	deadline: '2030-01-01T12:00:00Z',
	status,
	creator: ana,
	decider: ana,
	bets: [],
	created_at: '',
	listed: false,
	membership
});
const loginHref = '/login?redirectTo=%2Fpools%2Fp1';

describe('MembershipPanel', () => {
	it('offers Request to join to a logged-in non-Member of an open Pool (35.1)', async () => {
		const screen = await render(MembershipPanel, { pool: poolWith('none'), user: bruno, loginHref });
		await expect.element(screen.getByRole('button', { name: 'Request to join' })).toBeEnabled();
		await expect.element(screen.getByText('Ana approves or rejects each request.')).toBeVisible();
	});

	it('shows a pending request with Cancel (35.1, 35.4)', async () => {
		const screen = await render(MembershipPanel, { pool: poolWith('requested'), user: bruno, loginHref });
		await expect.element(screen.getByRole('status')).toHaveTextContent('Your request to join is pending.');
		await expect.element(screen.getByRole('button', { name: 'Cancel request' })).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Request to join' })).not.toBeInTheDocument();
	});

	it('lets a Member leave, keeping their picks (35.7)', async () => {
		const screen = await render(MembershipPanel, { pool: poolWith('member'), user: bruno, loginHref });
		await expect.element(screen.getByRole('button', { name: 'Leave pool' })).toBeVisible();
		await expect.element(screen.getByText('If you leave, your picks stay and still count.')).toBeVisible();
	});

	it('shows the Creator nothing, so there is no Leave (35.6)', async () => {
		const screen = await render(MembershipPanel, { pool: poolWith('member'), user: ana, loginHref });
		await expect.element(screen.getByRole('region', { name: 'Membership' })).not.toBeInTheDocument();
	});

	it('sends a logged-out visitor to log in and back (35.8)', async () => {
		const screen = await render(MembershipPanel, { pool: poolWith('none'), user: null, loginHref });
		await expect.element(screen.getByRole('link', { name: 'Request to join' })).toHaveAttribute('href', loginHref);
	});

	it('offers no Request to join after the deadline (35.9)', async () => {
		const screen = await render(MembershipPanel, { pool: poolWith('none', 'LOCKED'), user: bruno, loginHref });
		await expect.element(screen.getByRole('button', { name: 'Request to join' })).not.toBeInTheDocument();
		await expect.element(screen.getByText('The deadline has passed, so this pool takes no new members.')).toBeVisible();
	});

	it('keeps Cancel for a request left pending at the deadline (35.9)', async () => {
		const screen = await render(MembershipPanel, { pool: poolWith('requested', 'LOCKED'), user: bruno, loginHref });
		await expect.element(screen.getByRole('button', { name: 'Cancel request' })).toBeVisible();
	});

	it('shows the error of a failed membership action', async () => {
		const form = { action: 'join', error: 'Join requests are closed for this pool.' };
		const screen = await render(MembershipPanel, { pool: poolWith('none'), user: bruno, loginHref, form });
		await expect.element(screen.getByRole('alert')).toHaveTextContent('Join requests are closed for this pool.');
	});
});

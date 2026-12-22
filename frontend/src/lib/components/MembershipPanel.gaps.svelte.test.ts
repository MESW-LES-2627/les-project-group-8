import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Pool } from '#lib/types.ts';
import { ana } from './fixtures.mock.ts';
import MembershipPanel from './MembershipPanel.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const pool: Pool = {
	view: 'full',
	id: 'p1',
	name: 'Derby',
	description: '',
	deadline: '2030-01-01T12:00:00Z',
	lock_at: null,
	pick_visibility: 'at_bet_deadline',
	reveal_at: null,
	status: 'OPEN',
	creator: ana,
	decider: ana,
	bets: [],
	created_at: '',
	listed: false,
	membership: 'none',
	members: [ana]
};

it('MembershipPanel shows no error from a form result that names no action', async () => {
	const screen = await render(MembershipPanel, {
		pool,
		loggedIn: true,
		user: { id: 'u2', name: 'Bruno' },
		loginHref: '/login',
		form: { error: 'Bet not found.' }
	});
	await expect.element(screen.getByRole('button', { name: 'Request to join' })).toBeVisible();
	await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
});

import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PoolMembers from './PoolMembers.svelte';

const members = [
	{ id: 'u1', name: 'Ana' },
	{ id: 'u2', name: 'Bruno' }
];

describe('PoolMembers', () => {
	it('counts the Members and lists them, marking the Creator (38.1)', async () => {
		const screen = await render(PoolMembers, { members, creatorId: 'u1' });
		await screen.getByText('2 members').click();
		const items = screen.getByRole('list', { name: 'Members' }).getByRole('listitem');
		await expect.element(items.nth(0)).toHaveTextContent('Ana (creator)');
		await expect.element(items.nth(1)).toHaveTextContent('Bruno');
	});

	it('says one member in the singular', async () => {
		const screen = await render(PoolMembers, { members: [members[0]], creatorId: 'u1' });
		await expect.element(screen.getByText('1 member', { exact: true })).toBeVisible();
	});
});

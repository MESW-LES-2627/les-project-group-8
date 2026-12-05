import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MembersLink from './MembersLink.svelte';

describe('MembersLink', () => {
	it('links to the Members page', async () => {
		const screen = await render(MembersLink, { poolId: 'p1' });
		const link = screen.getByRole('link', { name: 'Members' });
		await expect.element(link).toHaveAttribute('href', '/pools/p1/members');
		expect(link.element().textContent?.trim()).toBe('');
	});

	it('counts pending Join requests on a badge', async () => {
		const screen = await render(MembersLink, { poolId: 'p1', pending: 2 });
		const link = screen.getByRole('link', { name: 'Members, 2 pending join requests' });
		await expect.element(link).toHaveTextContent('2');
	});

	it('says one request in the singular', async () => {
		const screen = await render(MembersLink, { poolId: 'p1', pending: 1 });
		await expect.element(screen.getByRole('link', { name: 'Members, 1 pending join request' })).toBeVisible();
	});
});

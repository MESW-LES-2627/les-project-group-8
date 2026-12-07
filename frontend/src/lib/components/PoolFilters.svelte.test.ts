import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PoolFilters from './PoolFilters.svelte';

const mine = { scope: 'mine', status: 'all', role: 'all' } as const;

describe('PoolFilters', () => {
	it('shows both tabs when logged in, My Pools first and current', async () => {
		const screen = await render(PoolFilters, { query: mine, loggedIn: true });
		const tabs = screen.getByRole('navigation', { name: 'Pool tabs' }).getByRole('link');
		await expect.element(tabs.nth(0)).toHaveTextContent('My Pools');
		await expect.element(tabs.nth(0)).toHaveAttribute('aria-current', 'page');
		await expect.element(tabs.nth(1)).toHaveAttribute('href', '/?tab=explore');
	});

	it('shows only Explore when logged out: no tabs and no role filter', async () => {
		const screen = await render(PoolFilters, { query: { ...mine, scope: 'explore' }, loggedIn: false });
		await expect.element(screen.getByRole('navigation', { name: 'Pool tabs' })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('navigation', { name: 'Role' })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('link', { name: 'Closed' })).toHaveAttribute('href', '/?tab=explore&status=closed');
	});

	it('links each filter to the list it shows, marking the current one', async () => {
		const screen = await render(PoolFilters, { query: { ...mine, status: 'open' }, loggedIn: true });
		await expect.element(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('aria-current', 'true');
		await expect.element(screen.getByRole('link', { name: 'All' }).first()).toHaveAttribute('href', '/');
		await expect.element(screen.getByRole('link', { name: 'Created by me' })).toHaveAttribute('href', '/?status=open&role=created');
		await expect.element(screen.getByRole('link', { name: 'Joined' })).toHaveAttribute('href', '/?status=open&role=joined');
	});
});

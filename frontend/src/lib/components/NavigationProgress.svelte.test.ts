import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NavigationProgress from './NavigationProgress.svelte';

const { page, navigating } = vi.hoisted(() => ({
	page: { url: new URL('https://bets.example/') },
	navigating: { to: null as { url: URL } | null, type: null as string | null }
}));
vi.mock('$app/state', () => ({ page, navigating }));

function navigate(type: string, path: string): void {
	navigating.type = type;
	navigating.to = { url: new URL(path, page.url) };
}

describe('NavigationProgress', () => {
	beforeEach(() => {
		navigating.to = null;
		navigating.type = null;
	});

	it('shows nothing while no page is loading', async () => {
		const screen = await render(NavigationProgress);

		await expect.element(screen.getByRole('progressbar')).not.toBeInTheDocument();
	});

	it.each([
		['a link to another page', 'link', '/pools/p1'],
		['a link to another tab of the same page', 'link', '/?tab=explore'],
		['the back button', 'popstate', '/?tab=explore'],
		['a redirect after a form', 'goto', '/pools/p1']
	])('shows while %s loads', async (_, type, path) => {
		navigate(type, path);
		const screen = await render(NavigationProgress);

		await expect.element(screen.getByRole('progressbar', { name: 'Loading page' })).toBeInTheDocument();
	});

	it('stays hidden while a search or filter updates the page it is on', async () => {
		navigate('goto', '/?name=derby');
		const screen = await render(NavigationProgress);

		await expect.element(screen.getByRole('progressbar')).not.toBeInTheDocument();
	});
});

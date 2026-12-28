import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NavigationProgress from './NavigationProgress.svelte';

type Started = { type: string; shallow: boolean };

const { navigating, started } = vi.hoisted(() => ({
	// No `shallow` here: SvelteKit's `navigating` leaves it out, though its type has it.
	navigating: { to: null as { url: URL } | null, type: null as string | null },
	started: { current: null as Started | null }
}));
vi.mock('$app/state', () => ({ navigating }));
vi.mock('$app/navigation', () => ({
	beforeNavigate: (callback: (navigation: Started) => void) => {
		if (started.current) callback(started.current);
	}
}));

function navigate(type: string, path: string, shallow = false): void {
	navigating.type = type;
	navigating.to = { url: new URL(path, 'https://bets.example/') };
	started.current = { type, shallow };
}

describe('NavigationProgress', () => {
	beforeEach(() => {
		navigating.to = null;
		navigating.type = null;
		started.current = null;
	});

	it('shows nothing while no page is loading', async () => {
		const screen = await render(NavigationProgress);

		await expect.element(screen.getByRole('progressbar')).not.toBeInTheDocument();
	});

	it.each([
		['a link to another page', 'link', '/pools/p1'],
		['a link to another tab of the same page', 'link', '/?tab=explore'],
		['the back button', 'popstate', '/?tab=explore'],
		['a redirect after a form', 'goto', '/pools/p1'],
		['a search on Home', 'goto', '/?name=derby'],
		['Home after its search is cleared', 'goto', '/']
	])('shows while %s loads', async (_, type, path) => {
		navigate(type, path);
		const screen = await render(NavigationProgress);

		await expect.element(screen.getByRole('progressbar', { name: 'Loading page' })).toBeInTheDocument();
	});

	it('shows while the back button loads Home with a filter on', async () => {
		navigate('popstate', '/?status=open', true);
		const screen = await render(NavigationProgress);

		await expect.element(screen.getByRole('progressbar', { name: 'Loading page' })).toBeInTheDocument();
	});

	it('stays hidden while a filter changes, which loads nothing', async () => {
		navigate('goto', '/?status=open', true);
		const screen = await render(NavigationProgress);

		await expect.element(screen.getByRole('progressbar')).not.toBeInTheDocument();
	});

	it('keeps the bar invisible for its first 100 ms, so a fast page or search does not flash it', async () => {
		navigate('goto', '/?name=derby');
		const screen = await render(NavigationProgress);
		const bar = screen.getByRole('progressbar').element().firstElementChild!;
		const opacityAt = (ms: number) => {
			for (const animation of bar.getAnimations()) {
				animation.pause();
				animation.currentTime = ms;
			}
			return getComputedStyle(bar).opacity;
		};

		expect(opacityAt(99)).toBe('0');
		expect(opacityAt(200)).toBe('1');
	});
});

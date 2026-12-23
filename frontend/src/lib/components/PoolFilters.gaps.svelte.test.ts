import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PoolFilters, { type PoolSort } from './PoolFilters.svelte';

const mine = {
	scope: 'mine',
	status: 'all',
	role: 'all',
	name: '',
	regex: false,
	creator: '',
	creatorName: '',
	member: '',
	memberName: ''
} as const;

describe('PoolFilters', () => {
	it('leaves a filter click to the link when there is no onFilter', async () => {
		const screen = await render(PoolFilters, { query: mine, loggedIn: true });
		let intercepted: boolean | undefined;
		// The window hears the click after the component does; it then stops the test page from navigating.
		window.addEventListener(
			'click',
			(event) => {
				intercepted = event.defaultPrevented;
				event.preventDefault();
			},
			{ once: true }
		);

		await screen.getByRole('link', { name: 'Closed' }).click();

		expect(intercepted).toBe(false);
	});

	it('shows the count of Pools on each status, outside the link name', async () => {
		const screen = await render(PoolFilters, {
			query: mine,
			loggedIn: true,
			counts: { open: 3, closed: 4, all: 7 }
		});
		const status = screen.getByRole('navigation', { name: 'Status' });
		await expect.element(status.getByRole('link', { name: 'Open', exact: true })).toHaveTextContent('Open 3');
		await expect.element(status.getByRole('link', { name: 'Closed', exact: true })).toHaveTextContent('Closed 4');
		await expect.element(status.getByRole('link', { name: 'All', exact: true })).toHaveTextContent('All 7');
	});

	it('shows the id of a Creator and a Member whose names are unknown', async () => {
		const screen = await render(PoolFilters, {
			query: { ...mine, creator: 'u-ana', member: 'u-ben' },
			loggedIn: true,
			showControls: true
		});
		await expect.element(screen.getByRole('combobox', { name: 'Created by' })).toHaveTextContent('u-ana');
		await expect.element(screen.getByRole('combobox', { name: 'Member' })).toHaveTextContent('u-ben');
	});

	it('hands the chosen sort order to its parent', async () => {
		let sort: PoolSort = 'default';
		const screen = await render(PoolFilters, {
			query: mine,
			loggedIn: true,
			showControls: true,
			get sort() {
				return sort;
			},
			set sort(value) {
				sort = value;
			}
		});

		await screen.getByRole('combobox', { name: 'Sort pools' }).selectOptions('Most bets');

		expect(sort).toBe('bets-desc');
	});
});

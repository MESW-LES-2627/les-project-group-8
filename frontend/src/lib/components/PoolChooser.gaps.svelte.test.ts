import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PoolChooser from './PoolChooser.svelte';

const pools = [
	{ id: 'a', name: 'Pool A', listed: true, viewer_played: false },
	{ id: 'b', name: 'Pool B', listed: true, viewer_played: true }
];

const submitted = (container: HTMLElement) => [...new FormData(container.querySelector('form')!).entries()];

describe('PoolChooser', () => {
	it('submits the current filter with the chosen Pools', async () => {
		const screen = await render(PoolChooser, { pools, selected: ['b'], filter: 'listed' });
		expect(submitted(screen.container)).toEqual([
			['show', 'listed'],
			['pool', 'b']
		]);
	});

	it('follows the Pools and the selection of the next page', async () => {
		const screen = await render(PoolChooser, { pools, selected: ['b'], filter: 'all' });
		await screen.getByText('Choose Pools').click();

		await screen.rerender({ pools: [{ ...pools[0], name: 'Renamed' }, pools[1]], selected: ['a'] });

		await expect.element(screen.getByRole('checkbox', { name: 'Renamed' })).toBeChecked();
		await expect.element(screen.getByRole('checkbox', { name: 'Pool B' })).not.toBeChecked();
		expect(submitted(screen.container)).toEqual([['pool', 'a']]);
	});
});

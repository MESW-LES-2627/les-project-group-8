import { expect } from '@playwright/test';
import { createPool } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, test } from './story.ts';

test('US40 Search Pools by name', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	await createPool(page, 'World Cup', 'The big one.', { listed: true });
	await createPool(page, 'Euro', 'The other one.', { listed: true });
	await open(page, '/');
	const heading = (name: string) => page.getByRole('heading', { name, exact: true, level: 2 });
	const search = page.getByRole('searchbox', { name: 'Search pools by name' });

	await search.fill('cup');
	await expect(heading('World Cup')).toBeVisible();
	await expect(heading('Euro')).toHaveCount(0);

	await search.fill('/^world/');
	await expect(heading('World Cup')).toBeVisible();

	await search.fill('/(/');
	await expect(page.getByRole('alert')).toHaveText('Invalid search pattern');

	await search.fill('/^world/');
	await expect(heading('World Cup')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
});

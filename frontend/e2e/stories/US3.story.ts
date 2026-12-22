import { expect } from '@playwright/test';
import { closePool, createPool } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, test } from './story.ts';

test('US3 See the pools', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	await closePool(await createPool(page, 'Spring league', 'The older one, already closed.'));
	await createPool(page, 'Autumn cup', 'The newest one, still open.');
	await open(page, '/');
	const card = (name: string) => page.getByRole('article').filter({ has: page.getByRole('heading', { name }) });
	await expect(card('Spring league').getByText('Closed', { exact: true })).toBeVisible();
	await expect(card('Autumn cup').getByText('Open', { exact: true })).toBeVisible();
	// The hero repeats one of the Pools, so only the order of the first mentions is checked.
	const names = await page.getByRole('article').getByRole('heading').allTextContents();
	expect(names.indexOf('Autumn cup')).toBeLessThan(names.indexOf('Spring league'));
});

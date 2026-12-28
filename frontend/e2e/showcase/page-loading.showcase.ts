import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { ANA, open, seedOpenPool, test } from './showcase.ts';

test('Page loading', async ({ page }) => {
	await logInAsNewUser(page, ANA);
	await open(page, '/pools/new');
	// Never answered, so the next page stays loading.
	await page.route('**/*__data.json*', () => {});
	await page.getByRole('link', { name: 'Pooling With Friends' }).click();
	await expect(page.getByRole('progressbar', { name: 'Loading page' })).toBeVisible();
	await expect.soft(page).toHaveScreenshot('page-loading.png');
});

test('Home search loading', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await seedOpenPool(ana.id);
	await open(page, '/');
	// Never answered, so the old list stays while the search loads.
	await page.route('**/*__data.json*', () => {});
	await page.getByRole('searchbox', { name: 'Search pools by name' }).fill('cup');
	await expect(page.getByRole('progressbar', { name: 'Loading page' })).toBeVisible();
	await expect.soft(page).toHaveScreenshot('home-search-loading.png');
});

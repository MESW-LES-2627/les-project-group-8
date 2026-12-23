import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { ANA, open, test } from './showcase.ts';

test('Page loading', async ({ page }) => {
	await logInAsNewUser(page, ANA);
	await open(page, '/pools/new');
	// Never answered, so the next page stays loading.
	await page.route('**/*__data.json*', () => {});
	await page.getByRole('link', { name: 'Pooling With Friends' }).click();
	await expect(page.getByRole('progressbar', { name: 'Loading page' })).toBeVisible();
	await expect.soft(page).toHaveScreenshot('page-loading.png');
});

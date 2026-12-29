import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { ANA, open, seedClosedPool, test } from './showcase.ts';

test('Record', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await open(page, await seedClosedPool(ana.id));
	await page.getByRole('region', { name: 'Leaderboard' }).getByRole('link', { name: ANA, exact: true }).click();
	await page.waitForURL(/\/record\//);
	await expect.soft(page).toHaveScreenshot('record.png', { fullPage: true });
});

import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { open, seedClosedPool, test } from './showcase.ts';

// Desktop has no menu, and its Leaderboard fits any ordinary name.
test.skip(({ isMobile }) => !isMobile, 'phone viewport only');

test('a long name on a phone', async ({ page }) => {
	const user = await logInAsNewUser(page, 'Wolfeschlegelsteinhausenbergerdorff-Featherstonehaugh');
	await open(page, await seedClosedPool(user.id));
	await expect.soft(page.getByRole('region', { name: 'Leaderboard' })).toHaveScreenshot('leaderboard-long-name.png');
	await page.getByRole('button', { name: 'Toggle menu' }).click();
	await expect.soft(page.getByRole('banner')).toHaveScreenshot('menu-long-name.png');
});

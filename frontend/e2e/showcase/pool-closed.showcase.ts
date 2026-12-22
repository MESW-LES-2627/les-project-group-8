import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { ANA, screen, seedClosedPool, test } from './showcase.ts';

test('closed Pool', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await screen(page, await seedClosedPool(ana.id), 'pool-closed.png');
	await expect.soft(page.getByRole('region', { name: 'Leaderboard' })).toHaveScreenshot('leaderboard.png');
});

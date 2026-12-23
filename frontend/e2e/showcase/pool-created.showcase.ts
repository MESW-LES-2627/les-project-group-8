import { expect } from '@playwright/test';
import { logInAsNewUser, seedPool } from '../seed.ts';
import { ANA, open, test } from './showcase.ts';

test('invite link of a new unlisted Pool', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	const poolId = await seedPool(ana.id, {
		name: 'Friends’ derby',
		description: 'A pool shared by link.',
		deadline: '2030-06-15T12:30:00Z',
		listed: false
	});
	await open(page, `/pools/${poolId}?created=1`);
	await expect.soft(page.getByRole('region', { name: 'Pool created' })).toHaveScreenshot('unlisted-pool-invite.png');
});

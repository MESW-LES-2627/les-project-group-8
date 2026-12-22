import { logInAsNewUser } from '../seed.ts';
import { ANA, screen, seedClosedPool, seedOpenPool, test } from './showcase.ts';

test('Pools list', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await seedOpenPool(ana.id);
	await seedClosedPool(ana.id);
	await screen(page, '/', 'pools.png'); // My Pools, so only the two above
});

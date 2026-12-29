import { logInAsNewUser } from '../seed.ts';
import { ANA, screen, seedOpenPool, test } from './showcase.ts';

test('Members', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await screen(page, `${await seedOpenPool(ana.id)}/members`, 'members.png');
});

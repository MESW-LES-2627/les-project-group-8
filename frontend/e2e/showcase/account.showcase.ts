import { logInAsNewUser } from '../seed.ts';
import { ANA, screen, test } from './showcase.ts';

test('account', async ({ page }) => {
	// The screen shows the email, so it is fixed: no other file may use it.
	await logInAsNewUser(page, { email: 'ana@example.test', name: ANA });
	await screen(page, '/account', 'account.png');
});

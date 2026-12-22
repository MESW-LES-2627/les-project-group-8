import { screen, test } from './showcase.ts';

test('reset password', async ({ page }) => {
	await screen(page, '/reset-password', 'reset-password.png');
});

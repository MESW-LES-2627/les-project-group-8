import { screen, test } from './showcase.ts';

test('expired email link', async ({ page }) => {
	await screen(page, '/auth/confirm?type=recovery', 'auth-confirm-expired.png');
});

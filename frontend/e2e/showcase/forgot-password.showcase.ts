import { screen, test } from './showcase.ts';

test('forgot password', async ({ page }) => {
	await screen(page, '/forgot-password', 'forgot-password.png');
});

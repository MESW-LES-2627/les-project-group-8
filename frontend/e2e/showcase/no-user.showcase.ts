import { screen, test } from './showcase.ts';

test('no User', async ({ page }) => {
	await screen(page, '/no-user', 'no-user.png');
});

import { screen, test } from './showcase.ts';

test('log in', async ({ page }) => {
	await screen(page, '/login', 'login.png');
});

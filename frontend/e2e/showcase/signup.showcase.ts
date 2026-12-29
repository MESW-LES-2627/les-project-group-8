import { screen, test } from './showcase.ts';

test('sign up', async ({ page }) => {
	await screen(page, '/signup', 'signup.png');
});

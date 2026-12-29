import { screen, test } from './showcase.ts';

test('error page', async ({ page }) => {
	await screen(page, '/this-page-does-not-exist', 'error-404.png');
});

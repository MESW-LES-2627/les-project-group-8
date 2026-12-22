import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { ANA, screen, test } from './showcase.ts';

test('new Pool', async ({ page }) => {
	await logInAsNewUser(page, ANA);
	await screen(page, '/pools/new', 'new-pool.png');

	await page.getByLabel('Deadline').fill('2030-06-15T12:30');
	await page.getByLabel('Pick visibility').selectOption('at_reveal_time');
	await page.getByLabel('Reveal time').fill('2030-06-15T12:00');
	await expect(page.getByText('Choose Always to show picks while a Bet is open.', { exact: false })).toBeVisible();
	await expect.soft(page).toHaveScreenshot('reveal-before-deadline.png', { fullPage: true });
});

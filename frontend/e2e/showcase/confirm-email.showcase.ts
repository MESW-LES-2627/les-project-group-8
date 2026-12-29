import { expect } from '@playwright/test';
import { logIn, signUp } from '../account.ts';
import { test } from './showcase.ts';

test('email confirmation states', async ({ page }) => {
	// Both screens show the email, so it is fixed: no other file may use it.
	const account = await signUp(page, { email: 'unconfirmed@example.test', name: 'Rita Silva' });
	const resend = page.getByRole('button', { name: 'Resend email' });
	await expect(resend).toBeVisible();
	await expect.soft(page).toHaveScreenshot('signup-check-inbox.png', { fullPage: true });

	await page.goto('/login');
	await logIn(page, account.email);
	await expect(page.getByText('Confirm your email first.')).toBeVisible();
	await expect(resend).toBeVisible();
	await expect.soft(page).toHaveScreenshot('login-confirm-email-first.png', { fullPage: true });
});

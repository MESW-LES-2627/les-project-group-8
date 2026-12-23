import { expect } from '@playwright/test';
import { waitForHydration } from '../account.ts';
import { emailCount, linkInEmail } from '../mail.ts';
import { seedUser } from '../seed.ts';
import { open, people, test } from './story.ts';

test('US57 Reset my password', async ({ record }) => {
	const { ana } = people();
	await seedUser(ana);
	const page = await record();
	await open(page, '/login');
	await page.getByRole('link', { name: 'Forgot password?' }).click();
	await waitForHydration(page);
	const before = await emailCount(ana.email);
	await page.getByLabel('Email').fill(ana.email);
	await page.getByRole('button', { name: 'Send reset link' }).click();
	await expect(page.getByText('If an Account exists for that address, we sent a link.')).toBeVisible();
	await open(page, await linkInEmail(ana.email, before)); // the link in the email
	await page.getByRole('button', { name: 'Continue to reset your password' }).click();
	await page.waitForURL('/reset-password');
	await waitForHydration(page);
	await page.getByLabel('New password').fill('a-new-password');
	await page.getByRole('button', { name: 'Save new password' }).click();
	await page.waitForURL('/');
	await expect(page.getByRole('banner').getByText(ana.name, { exact: true })).toBeVisible();
});

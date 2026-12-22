import { expect } from '@playwright/test';
import { PASSWORD } from '../account.ts';
import { linkInEmail } from '../mail.ts';
import { open, people, test } from './story.ts';

test('US58 Confirm my email', async ({ record }) => {
	const { ana } = people();
	const page = await record();
	await open(page, '/signup');
	await page.getByLabel('Email').fill(ana.email);
	await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
	await page.getByLabel('Name').fill(ana.name);
	await page.getByRole('button', { name: 'Sign up' }).click();
	await expect(page.getByText('Check your inbox')).toBeVisible();
	await open(page, await linkInEmail(ana.email)); // the link in the email
	await page.getByRole('button', { name: 'Confirm my email' }).click();
	await page.waitForURL('/');
	await expect(page.getByRole('banner').getByText(ana.name, { exact: true })).toBeVisible();
});

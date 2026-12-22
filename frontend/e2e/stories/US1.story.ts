import { expect } from '@playwright/test';
import { PASSWORD } from '../account.ts';
import { open, people, test } from './story.ts';

test('US1 Create an account', async ({ record }) => {
	const page = await record();
	await open(page, '/signup');
	await page.getByLabel('Email').fill(people().ana.email);
	await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
	await page.getByLabel('Name').fill(' Ana ');
	await page.getByRole('button', { name: 'Sign up' }).click();
	await expect(page.getByText('Check your inbox')).toBeVisible(); // confirmed by email since US58
});

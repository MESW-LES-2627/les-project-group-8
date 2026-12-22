import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { people, test } from './story.ts';

test('US5 See who I am', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	await expect(page.getByRole('banner').getByText('Ana Silva')).toBeVisible();
	await page.reload();
	await expect(page.getByRole('banner').getByText('Ana Silva')).toBeVisible();
});

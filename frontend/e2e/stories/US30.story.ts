import { expect } from '@playwright/test';
import { createPool } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, test } from './story.ts';

test('US30 Rename my User', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await createPool(page, 'Weekend derby', 'Saturday’s derby, before kick-off.');
	const header = page.getByRole('banner');
	await header.getByRole('link', { name: 'Ana Silva', exact: true }).click();
	await page.getByRole('link', { name: 'Edit account' }).click();
	await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();
	await page.getByLabel('Name').fill('Ana Pereira');
	await page.getByRole('button', { name: 'Save name' }).click();
	await expect(header.getByText('Ana Pereira', { exact: true })).toBeVisible();
	await open(page, path);
	await expect(page.getByText('By Ana Pereira', { exact: true })).toBeVisible();
});

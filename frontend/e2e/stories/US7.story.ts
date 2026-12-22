import { expect } from '@playwright/test';
import { offCamera, open, people, poolWith, test } from './story.ts';

test('US7 Share a pool link', async ({ record, browser }) => {
	let link = '';
	await offCamera(browser, people().ana, async (page) => {
		link = await poolWith(page, 'Weekend derby');
	});
	const page = await record(); // a friend who never signed up
	const response = await page.goto('/pools/00000000-0000-0000-0000-000000000000');
	expect(response?.status()).toBe(404);
	await open(page, link);
	await expect(page.getByRole('heading', { name: 'Weekend derby' })).toBeVisible();
	await expect(page.getByText('Log in to save your pick.').first()).toBeVisible();
});

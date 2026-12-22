import { expect } from '@playwright/test';
import { betCard, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US8 Open a single pool', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	await poolWith(page, 'Derby day');
	await open(page, '/');
	const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Derby day' }) });
	await card.getByRole('link', { name: 'Open pool' }).click();
	await expect(page.getByRole('heading', { name: 'Derby day' })).toBeVisible();
	await expect(page.getByText('By Ana Silva')).toBeVisible();
	await expect(betCard(page, WINNER.statement).getByRole('radio')).toHaveCount(3);
});

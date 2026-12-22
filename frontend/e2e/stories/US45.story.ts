import { expect } from '@playwright/test';
import { backToPool, betCard, join, openManagePool, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test } from './story.ts';

test('US45 Change the deadline and close picking early', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await offCamera(browser, ben, async (other) => {
		await join(other, path);
		await pickOutcome(other, WINNER.statement, 'Away');
	});
	await open(page, path);
	const manage = await openManagePool(page);
	await manage.getByRole('button', { name: 'Edit pool' }).click();
	await manage.getByLabel('Deadline').fill('2030-06-20T20:00');
	await manage.getByRole('button', { name: 'Save changes' }).click();
	await expect(page.getByText('Deadline 20 Jun 2030, 20:00')).toBeVisible();
	await manage.getByRole('button', { name: 'Close picking now' }).click();
	await page.getByRole('form', { name: 'Close picking now?' }).getByRole('button', { name: 'Confirm close' }).click();
	await expect(page.getByText('Closed', { exact: true })).toBeVisible();
	await backToPool(page, path);
	const picks = betCard(page, WINNER.statement).getByRole('region', { name: "Everyone's picks" });
	await picks.scrollIntoViewIfNeeded();
	await expect(picks).toContainText(ben.name);
});

import { expect } from '@playwright/test';
import { backToPool, betCard, join, openManagePool, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test } from './story.ts';

test('US46 Lock picks', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Kickoff lock', [WINNER]);
	await offCamera(browser, ben, async (member) => {
		await join(member, path);
		await pickOutcome(member, WINNER.statement, 'Away');
	});
	await open(page, path);
	const manage = await openManagePool(page);
	await manage.getByRole('button', { name: 'Lock picks now' }).click();
	await page.getByRole('form', { name: 'Lock picks now?' }).getByRole('button', { name: 'Confirm lock' }).click();
	await expect(page.getByText('Locked', { exact: true })).toBeVisible();
	await backToPool(page, path);
	await expect(betCard(page, WINNER.statement).getByText('Picks are locked.')).toBeVisible();
	await expect(betCard(page, WINNER.statement).getByRole('region', { name: "Everyone's picks" })).toHaveCount(0);

	// Unlock by clearing the lock time before the deadline
	await openManagePool(page);
	await manage.getByRole('button', { name: 'Edit pool' }).click();
	await manage.getByRole('button', { name: 'Clear lock' }).click();
	await manage.getByRole('button', { name: 'Save changes' }).click();
	await expect(page.getByText('Open', { exact: true })).toBeVisible();
});

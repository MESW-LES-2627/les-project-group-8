import { expect } from '@playwright/test';
import { join, openManagePool, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test } from './story.ts';

test('US52 Delete a Pool', async ({ record, browser }) => {
	const page = await record();
	const { ana, ben } = people();
	await logInAsNewUser(page, ana);
	const poolName = 'Thursday derby';
	const path = await poolWith(page, poolName);
	await offCamera(browser, ben, async (member) => {
		await join(member, path);
		await pickOutcome(member, WINNER.statement, 'Home');
	});
	await open(page, path);
	const manage = await openManagePool(page);
	const deleteButton = manage.getByRole('button', { name: 'Delete pool', exact: true });
	const confirmation = manage.getByRole('form', { name: 'Confirm pool deletion' });
	await deleteButton.click();
	await expect(confirmation).toBeVisible();
	await confirmation.getByRole('button', { name: 'Cancel' }).click();
	await expect(deleteButton).toBeEnabled();
	await deleteButton.click();
	await confirmation.getByRole('button', { name: 'Confirm deletion' }).click();
	await expect(page).toHaveURL('/');
	await expect(page.getByText('No pools here yet.')).toBeVisible();
});

import { expect } from '@playwright/test';
import { addBet, backToPool, createPool, openManagePool, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, test } from './story.ts';

test('US49 Edit a Pool', async ({ record, browser }) => {
	const { ana, ben, cleo } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await createPool(page, 'Weekend derby', 'First half only.', { listed: false });
	await addBet(page, WINNER);

	for (const guest of [ben, cleo]) {
		await offCamera(browser, guest, async (other) => {
			await open(other, path);
			await other.getByRole('region', { name: 'Membership' }).getByRole('button', { name: 'Request to join' }).click();
			await expect(other.getByText('Your request to join is pending.')).toBeVisible();
		});
	}

	await open(page, path);
	const manage = await openManagePool(page);
	await manage.getByRole('button', { name: 'Edit pool' }).click();
	await manage.getByLabel('Name').fill('Unsaved name');
	await manage.getByRole('form', { name: 'Edit pool details' }).getByRole('button', { name: 'Cancel' }).click();
	await manage.getByRole('button', { name: 'Edit pool' }).click();
	await expect(manage.getByLabel('Name')).toHaveValue('Weekend derby');
	await manage.getByLabel('Name').fill('City derby');
	await manage.getByLabel('Description (optional)').fill('Full ninety minutes, open to all.');
	await manage.getByLabel('Listed').check();
	await manage.getByRole('button', { name: 'Save changes' }).click();
	await expect(manage.getByRole('status')).toHaveText('Changes saved.');
	await backToPool(page, path);
	await expect(page.getByRole('heading', { name: 'City derby', level: 1 })).toBeVisible();

	await page.getByRole('link', { name: 'Members, 2 pending join requests' }).click();
	await page.waitForURL(`${path}/members`);
	await page.getByRole('region', { name: 'Join requests' }).getByRole('button', { name: 'Approve all' }).click();
	await expect(page.getByRole('region', { name: 'Join requests' }).getByText('No pending requests.')).toBeVisible();
	await expect(page.getByRole('region', { name: 'Current members' }).getByRole('listitem')).toHaveCount(3);
});

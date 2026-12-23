import { expect } from '@playwright/test';
import { betCard, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US35 Request to join and leave a Pool', async ({ record, browser }) => {
	const { ana, ben } = people();
	// Ana, the Creator, stays logged in off camera to approve Ben's request.
	const anaContext = await browser.newContext();
	const anaPage = await anaContext.newPage();
	await logInAsNewUser(anaPage, ana);
	const path = await poolWith(anaPage, 'Weekend derby', [WINNER]);
	const page = await record();
	await logInAsNewUser(page, ben);
	await open(page, path);
	const membership = page.getByRole('region', { name: 'Membership' });
	await membership.getByRole('button', { name: 'Request to join' }).click();
	await expect(membership.getByText('Your request to join is pending.')).toBeVisible();
	await open(anaPage, path);
	await anaPage.getByRole('link', { name: 'Members, 1 pending join request' }).click();
	await anaPage.waitForURL(`${path}/members`);
	await anaPage.getByRole('button', { name: `Approve ${ben.name}` }).click();
	await expect(anaPage.getByText('No pending requests.')).toBeVisible();
	await anaContext.close();
	await open(page, path);
	await pickOutcome(page, WINNER.statement, 'Away');
	await membership.getByRole('button', { name: 'Leave pool' }).click();
	await expect(membership.getByRole('button', { name: 'Request to join' })).toBeVisible();
	await expect(betCard(page, WINNER.statement).getByText('Your pick: Away')).toBeVisible();
});

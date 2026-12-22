import { expect } from '@playwright/test';
import { addBet, createPool, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, test } from './story.ts';

test('US37 Unlisted Pools', async ({ record, browser }) => {
	const { ana, ben } = people();
	let path = '';
	await offCamera(browser, ana, async (anaPage) => {
		path = await createPool(anaPage, 'Friends-only derby', 'Saturday’s derby, before kick-off.', { listed: false });
		await addBet(anaPage, WINNER);
	});
	const page = await record();
	await logInAsNewUser(page, ben);
	await expect(page.getByRole('link', { name: 'Friends-only derby', exact: true })).toHaveCount(0);
	await open(page, path);
	await expect(page.getByText('This pool is unlisted. Only its members can see its bets and leaderboard.')).toBeVisible();
	const membership = page.getByRole('region', { name: 'Membership' });
	await membership.getByRole('button', { name: 'Request to join' }).click();
	await expect(membership.getByText('Your request to join is pending.')).toBeVisible();
});

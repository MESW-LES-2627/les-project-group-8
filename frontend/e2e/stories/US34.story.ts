import { expect } from '@playwright/test';
import { closePool, join, pickOutcome, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { leaderboard, offCamera, open, people, poolWith, test } from './story.ts';

test('US34 See a User’s Record over the Pools they played', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const cupFinal = await poolWith(page, 'Cup final', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	// Ben plays the Cup final with Ana, and wins a league of his own that she never played.
	await offCamera(browser, ben, async (benPage) => {
		await join(benPage, cupFinal);
		await pickOutcome(benPage, WINNER.statement, 'Away');
		const league = await poolWith(benPage, 'Spring league', [WINNER]);
		await pickOutcome(benPage, WINNER.statement, 'Home');
		await closePool(league);
		await open(benPage, league);
		await resolve(benPage, WINNER.statement, 'Home');
	});
	await closePool(cupFinal);
	await open(page, cupFinal);
	await resolve(page, WINNER.statement, 'Home');

	await (await leaderboard(page)).getByRole('link', { name: ben.name, exact: true }).click();
	await expect(page.getByRole('definition')).toHaveText(['1 of 2', '50%', '1', '1']);
	await page.getByRole('navigation', { name: 'Pools to count' }).getByRole('link', { name: 'Played together' }).click();
	await expect(page.getByRole('definition')).toHaveText(['0 of 1', '0%', '0', '1']);

	await page.getByRole('banner').getByRole('link', { name: ana.name, exact: true }).click();
	await expect(page.getByText('Your record')).toBeVisible();
	await expect(page.getByRole('definition')).toHaveText(['1 of 1', '100%', '1', '0']);
	await expect(page.getByRole('link', { name: 'Edit account' })).toBeVisible();
});

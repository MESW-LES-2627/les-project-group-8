import { expect } from '@playwright/test';
import { closePool, join, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { leaderboard, offCamera, open, people, poolWith, test } from './story.ts';

test('US38 Manage Members', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await offCamera(browser, ben, async (benPage) => {
		await join(benPage, path);
		await pickOutcome(benPage, WINNER.statement, 'Away');
	});
	await open(page, path);
	await page.getByRole('link', { name: /^Members/ }).click();
	await page.waitForURL(`${path}/members`);
	await page.getByRole('button', { name: `Remove ${ben.name}` }).click();
	await page.getByRole('button', { name: 'Confirm remove' }).click();
	await expect(page.getByRole('button', { name: `Remove ${ben.name}` })).toHaveCount(0);
	await closePool(path);
	await open(page, path);
	await expect((await leaderboard(page)).getByText('former member')).toBeVisible();
});

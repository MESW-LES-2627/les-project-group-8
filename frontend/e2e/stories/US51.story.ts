import { expect } from '@playwright/test';
import { betCard, GOALS, join, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test } from './story.ts';

test('US51 Delete a Bet', async ({ record, browser }) => {
	const page = await record();
	const { ana, ben } = people();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER, GOALS]);
	await offCamera(browser, ben, async (member) => {
		await join(member, path);
		await pickOutcome(member, WINNER.statement, 'Home');
	});
	await open(page, path);
	const card = betCard(page, WINNER.statement);
	await card.getByRole('button', { name: 'Delete bet' }).click();
	await expect(card.getByRole('form', { name: 'Confirm bet deletion' })).toContainText('This will delete the bet and 1 pick.');
	await card.getByRole('button', { name: 'Cancel' }).click();
	await expect(card).toBeVisible();
	await card.getByRole('button', { name: 'Delete bet' }).click();
	await card.getByRole('button', { name: 'Confirm deletion' }).click();
	await expect(card).toHaveCount(0);
	await expect(betCard(page, GOALS.statement)).toBeVisible();
});

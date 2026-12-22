import { expect } from '@playwright/test';
import { betCard, closePool, join, pickOutcome, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test, winningBar } from './story.ts';

test('US15 See everyone’s picks after the deadline', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	await offCamera(browser, ben, async (other) => {
		await join(other, path);
		await pickOutcome(other, WINNER.statement, 'Away');
	});
	await closePool(path);
	await open(page, path);
	const card = betCard(page, WINNER.statement);
	await expect(card.getByRole('region', { name: "Everyone's picks" }).getByRole('link')).toHaveCount(2);
	await resolve(page, WINNER.statement, 'Home');
	await expect(winningBar(card).getByRole('link', { name: ana.name })).toBeVisible();
});

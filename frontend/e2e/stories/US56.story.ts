import { expect } from '@playwright/test';
import { betCard, join, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, people, poolWith, test } from './story.ts';

test('US56 Withdraw a Pick', async ({ record, browser }) => {
	const { ana, ben } = people();
	let path = '';
	await offCamera(browser, ana, async (creator) => {
		path = await poolWith(creator, 'Weekend derby', [WINNER]);
	});

	const page = await record();
	await logInAsNewUser(page, ben);
	await join(page, path);
	await pickOutcome(page, WINNER.statement, 'Home');
	const card = betCard(page, WINNER.statement);
	await card.getByRole('button', { name: 'Withdraw', exact: true }).click();
	await expect(card.getByRole('status')).toHaveText('Pick withdrawn.');
	await pickOutcome(page, WINNER.statement, 'Away');
});

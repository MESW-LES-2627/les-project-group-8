import { expect } from '@playwright/test';
import { betCard, closePool, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { people, poolWith, test } from './story.ts';

test('US13 Be refused a pick after the deadline', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	await closePool(path); // while the page still offers the pick
	const card = betCard(page, WINNER.statement);
	await card.getByRole('radio', { name: 'Away' }).check();
	await expect(card.getByRole('alert')).toHaveText('Picks are closed for this pool.');
	await expect(card.getByText('Your pick: Home')).toBeVisible();
});

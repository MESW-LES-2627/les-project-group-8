import { expect } from '@playwright/test';
import { betCard, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US11 Change my pick before the deadline', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	await pickOutcome(page, WINNER.statement, 'Away');
	await open(page, path);
	await expect(betCard(page, WINNER.statement).getByText('Saved: Away')).toBeVisible();
});

import { expect } from '@playwright/test';
import { betCard, closePool, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US12 See my own pick', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await expect(betCard(page, WINNER.statement).getByRole('radio',{ name: 'Home', exact: true })).toBeVisible();
	await pickOutcome(page, WINNER.statement, 'Home');
	await closePool(path);
	await open(page, path);
	await expect(betCard(page, WINNER.statement).getByText('Your pick: Home')).toBeVisible();
});

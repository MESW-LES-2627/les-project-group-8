import { expect } from '@playwright/test';
import { betCard, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US10 Pick an outcome', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	await open(page, path);
	await expect(betCard(page, WINNER.statement).getByText('Saved: Home')).toBeVisible();
});

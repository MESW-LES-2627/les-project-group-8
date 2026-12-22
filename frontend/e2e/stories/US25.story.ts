import { expect } from '@playwright/test';
import { betCard, GOALS, pick, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US25 Create a pool as a group of Bets', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby');
	await pick(page, 'Home', '2–3');
	await open(page, path);
	await expect(betCard(page, WINNER.statement).getByText('Saved: Home')).toBeVisible();
	await expect(betCard(page, GOALS.statement).getByText('Saved: 2–3')).toBeVisible();
});

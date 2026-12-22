import { expect } from '@playwright/test';
import { addBet, createPool, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, test } from './story.ts';

test('US55 Warn about a Pool with no Bets', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await createPool(page, 'Weekend derby', 'Saturday’s derby, before kick-off.');
	await open(page, path);
	const warning = page.getByText('This pool has no bets yet. Add a bet before sharing it.');
	await expect(warning).toBeVisible();
	await addBet(page, WINNER);
	await expect(warning).toHaveCount(0);
});

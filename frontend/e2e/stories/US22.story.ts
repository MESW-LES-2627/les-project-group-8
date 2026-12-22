import { expect } from '@playwright/test';
import { closePool, GOALS, pick, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { leaderboard, open, people, poolWith, row, test } from './story.ts';

test('US22 See my wins and losses', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby');
	await pick(page, 'Home', '2–3');
	await closePool(path);
	await open(page, path);
	await resolve(page, WINNER.statement, 'Home');
	await resolve(page, GOALS.statement, '0–1');
	await expect(row(await leaderboard(page), 'Ana Silva (you)').getByRole('cell')).toHaveText(['1', '1', '1']);
});

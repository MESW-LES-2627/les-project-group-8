import { expect } from '@playwright/test';
import { closePool, GOALS, join, pick, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { leaderboard, open, people, poolWith, row, test } from './story.ts';

test('US24 See another user’s record in a pool', async ({ record, browser }) => {
	const { ana, ben } = people();
	// Ana, the decider, stays logged in off camera to resolve after Ben has picked.
	const anaContext = await browser.newContext();
	const anaPage = await anaContext.newPage();
	await logInAsNewUser(anaPage, ana);
	const path = await poolWith(anaPage, 'Weekend derby');
	await pick(anaPage, 'Home', '2–3');
	const page = await record();
	await logInAsNewUser(page, ben);
	await join(page, path);
	await pick(page, 'Away', '2–3');
	await closePool(path);
	await open(anaPage, path);
	await resolve(anaPage, WINNER.statement, 'Home');
	await resolve(anaPage, GOALS.statement, '2–3');
	await anaContext.close();
	await open(page, path);
	await expect(row(await leaderboard(page), 'Ana Silva').getByRole('cell')).toHaveText(['1', '2', '0']);
	await expect(row(await leaderboard(page), 'Ben Costa (you)').getByRole('cell')).toHaveText(['2', '1', '1']);
});

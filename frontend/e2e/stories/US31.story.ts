import { expect } from '@playwright/test';
import { closePool, GOALS, join, pick, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { leaderboard, offCamera, open, people, poolWith, test } from './story.ts';

test('US31 See a pool’s leaderboard', async ({ record, browser }) => {
	const { ana, ben, cleo } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Cup final');
	await pick(page, 'Home', '2–3');
	// After resolving: Ana 2–0, Ben 1–1, Cleo 0–2, so no tie leaves the order to chance.
	await offCamera(browser, ben, async (other) => {
		await join(other, path);
		await pick(other, 'Home', '0–1');
	});
	await offCamera(browser, cleo, async (other) => {
		await join(other, path);
		await pick(other, 'Away', '4 or more');
	});
	await closePool(path);
	await open(page, path);
	await resolve(page, WINNER.statement, 'Home');
	await resolve(page, GOALS.statement, '2–3');
	await expect((await leaderboard(page)).getByRole('rowheader')).toHaveText([
		'Ana Silva (you)',
		'Ben Costa',
		'Cleo Dias'
	]);
});

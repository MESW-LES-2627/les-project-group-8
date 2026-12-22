import { expect } from '@playwright/test';
import { closePool, join, pickOutcome, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test, winningBar } from './story.ts';

test('US23 See the correct pickers on a resolved Bet', async ({ record, browser }) => {
	const { ana, ben, cleo } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	await offCamera(browser, ben, async (other) => {
		await join(other, path);
		await pickOutcome(other, WINNER.statement, 'Home');
	});
	await offCamera(browser, cleo, async (other) => {
		await join(other, path);
		await pickOutcome(other, WINNER.statement, 'Away');
	});
	await closePool(path);
	await open(page, path);
	await resolve(page, WINNER.statement, 'Home');
	await expect(winningBar(page).getByRole('link')).toHaveText([
		'Ana Silva',
		'Ben Costa'
	]);
});

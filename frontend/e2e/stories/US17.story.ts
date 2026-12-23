import { expect } from '@playwright/test';
import { closePool, pickOutcome, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test, winningBar } from './story.ts';

test('US17 Resolve a Bet by choosing the winner', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	await closePool(path);
	await open(page, path);
	await resolve(page, WINNER.statement, 'Home');
	await expect(winningBar(page)).toContainText('Ana Silva');
});

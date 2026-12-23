import { expect } from '@playwright/test';
import { closePool, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US19 Resolve only after the deadline', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await expect(page.getByRole('button', { name: 'Resolve bet' })).toHaveCount(0);
	await closePool(path);
	await open(page, path);
	await resolve(page, WINNER.statement, 'Home');
});

import { expect } from '@playwright/test';
import { closePool, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US9 See a pool’s status on its page', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER]);
	await expect(page.getByText('Open', { exact: true })).toBeVisible();
	await closePool(path);
	await open(page, path);
	await expect(page.getByText('Closed', { exact: true })).toBeVisible();
	await resolve(page, WINNER.statement, 'Home');
});

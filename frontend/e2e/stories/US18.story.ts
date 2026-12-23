import { expect } from '@playwright/test';
import { closePool, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test } from './story.ts';

test('US18 Resolve only as the decider', async ({ record, browser }) => {
	const { ana, ben } = people();
	let path = '';
	await offCamera(browser, ana, async (other) => {
		path = await poolWith(other, 'Weekend derby', [WINNER]);
	});
	await closePool(path);
	const page = await record();
	await logInAsNewUser(page, ben);
	await open(page, path);
	await expect(page.getByText('Closed', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Resolve bet' })).toHaveCount(0);
});

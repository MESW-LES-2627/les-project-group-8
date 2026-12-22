import { expect } from '@playwright/test';
import { join, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, people, poolWith, test } from './story.ts';

test('US16 Not see others’ picks before the deadline', async ({ record, browser }) => {
	const { ana, ben } = people();
	let path = '';
	await offCamera(browser, ana, async (other) => {
		path = await poolWith(other, 'Weekend derby', [WINNER]);
		await pickOutcome(other, WINNER.statement, 'Home');
	});
	const page = await record();
	await logInAsNewUser(page, ben);
	await join(page, path);
	await pickOutcome(page, WINNER.statement, 'Away');
	await expect(page.getByRole('heading', { name: "Everyone's picks" })).toHaveCount(0);
});

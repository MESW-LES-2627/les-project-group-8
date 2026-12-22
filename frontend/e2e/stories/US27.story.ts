import { expect } from '@playwright/test';
import { betCard, GOALS, pickOutcome } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US27 Display multiple choice as a dropdown', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const path = await poolWith(page, 'Weekend derby', [GOALS]);
	await open(page, path);
	const dropdown = betCard(page, GOALS.statement).getByRole('combobox', { name: 'Your pick' });
	await expect(dropdown).toHaveValue('');
	await pickOutcome(page, GOALS.statement, '4 or more');
});

import { expect } from '@playwright/test';
import { addBet, betCard, createPool, join, pickOutcome, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, test } from './story.ts';

test('US50 Edit a Bet', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await createPool(page, 'Weekend derby', 'Before kick-off.');
	await addBet(page, WINNER);

	// First edit with no Picks: every field changes
	const card = betCard(page, WINNER.statement);
	await card.getByRole('button', { name: 'Edit' }).click();
	await card.getByLabel('Bet statement').fill('Who wins in 90 minutes?');
	await card.getByLabel('Option 3', { exact: true }).fill('Tie');
	await card.getByRole('button', { name: 'Save changes' }).click();
	await expect(betCard(page, 'Who wins in 90 minutes?').getByRole('status').filter({ hasText: 'Changes saved.' })).toHaveText('Changes saved.');

	// Ben joins and makes a Pick off camera
	await offCamera(browser, ben, async (other) => {
		await join(other, path);
		await pickOutcome(other, 'Who wins in 90 minutes?', 'Home');
	});

	// Reload and edit with Picks: Pick count shows and only statement and presentation can change
	await open(page, path);
	const pickedCard = betCard(page, 'Who wins in 90 minutes?');
	await pickedCard.getByRole('button', { name: 'Edit' }).click();
	await expect(pickedCard.getByText('1 pick so far. Only the statement and presentation can change.')).toBeVisible();
	await expect(pickedCard.getByRole('radio', { name: 'Multiple choice' })).toHaveCount(0);
	await expect(pickedCard.getByLabel('Option 1', { exact: true })).toHaveCount(0);
	await pickedCard.getByLabel('Bet statement').fill('Who wins the derby?');
	await pickedCard.getByRole('radio', { name: 'Dropdown' }).check();
	await pickedCard.getByRole('button', { name: 'Save changes' }).click();
	await expect(betCard(page, 'Who wins the derby?').getByRole('status').filter({ hasText: 'Changes saved.' })).toHaveText('Changes saved.');
	await expect(betCard(page, 'Who wins the derby?').getByRole('combobox', { name: 'Your pick' })).toBeVisible();
});

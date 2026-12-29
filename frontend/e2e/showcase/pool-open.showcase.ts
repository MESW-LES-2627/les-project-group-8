import { expect } from '@playwright/test';
import { betCard, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { ANA, open, screen, seedOpenPool, test } from './showcase.ts';

test('open Pool', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await screen(page, await seedOpenPool(ana.id), 'pool-open.png');

	const card = betCard(page, WINNER.statement);
	const edit = card.getByRole('button', { name: 'Edit' });
	await edit.click();
	await expect.soft(card).toHaveScreenshot('edit-bet-open.png');
	await edit.click();

	await card.getByRole('button', { name: 'Delete bet' }).click();
	await expect.soft(card.getByRole('form', { name: 'Confirm bet deletion' })).toHaveScreenshot('delete-bet-confirmation.png');
});

test('withdraw a Pick', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await open(page, await seedOpenPool(ana.id));
	const card = betCard(page, WINNER.statement);
	await expect.soft(card).toHaveScreenshot('pick-withdraw-available.png');
	await card.getByRole('button', { name: 'Withdraw', exact: true }).click();
	await expect(card.getByRole('status')).toHaveText('Pick withdrawn.');
	await expect.soft(card).toHaveScreenshot('pick-withdrawn.png');
});

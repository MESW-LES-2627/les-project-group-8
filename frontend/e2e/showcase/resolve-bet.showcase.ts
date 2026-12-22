import { expect } from '@playwright/test';
import { betCard, GOALS, resolve, SCORER, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { ANA, open, seedClosedPool, test } from './showcase.ts';

test('resolve a Bet', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await open(page, await seedClosedPool(ana.id, { resolved: false }));
	const card = betCard(page, WINNER.statement);
	await card.getByLabel('Winning outcome').selectOption({ label: 'Home' });
	await card.getByRole('button', { name: 'Resolve bet' }).click();
	const confirm = card.getByRole('region', { name: 'Confirm resolution' });
	await expect(confirm).toBeVisible();
	await expect.soft(card).toHaveScreenshot('resolve-confirm.png');
	await confirm.getByRole('button', { name: 'Yes' }).click();
	await expect(card.getByText('Resolved — winning outcome: Home')).toBeVisible();
	await card.evaluate((element) => element.scrollIntoView({ block: 'center' }));
	await expect.soft(card).toHaveScreenshot('resolved-bet.png');

	await resolve(page, GOALS.statement, '2–3');
	await expect.soft(betCard(page, SCORER)).toHaveScreenshot('resolve-text.png');
});

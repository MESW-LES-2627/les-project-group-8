import { expect } from '@playwright/test';
import { betCard, closePool, GOALS, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US53 Confirm before Resolution', async ({ record }) => {
	const { ana } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Cup final', [WINNER, GOALS]);
	await closePool(path);
	await open(page, path);

	const winnerCard = betCard(page, WINNER.statement);
	await winnerCard.getByLabel('Winning outcome').selectOption({ label: 'Home' });
	await winnerCard.getByRole('button', { name: 'Resolve bet' }).click();
	const winnerConfirm = winnerCard.getByRole('region', { name: 'Confirm resolution' });
	await expect(winnerConfirm.getByText('Home wins. Resolve?')).toBeVisible();
	await winnerConfirm.getByRole('button', { name: 'Cancel' }).click();
	await expect(winnerConfirm).toHaveCount(0);

	await winnerCard.getByRole('button', { name: 'Resolve bet' }).click();
	await winnerConfirm.getByRole('button', { name: 'Yes' }).click();
	await expect(winnerCard.getByText('Resolved — winning outcome: Home')).toBeVisible();

	const goalsCard = betCard(page, GOALS.statement);
	await goalsCard.getByLabel('Winning outcome').selectOption({ label: '2–3' });
	await goalsCard.getByRole('button', { name: 'Resolve bet' }).click();
	const goalsConfirm = goalsCard.getByRole('region', { name: 'Confirm resolution' });
	await expect(goalsConfirm.getByText('2–3 wins. Resolve?')).toBeVisible();
	await goalsConfirm.getByRole('button', { name: "Don't ask again" }).click();
	await expect(goalsConfirm).toHaveCount(0);

	await goalsCard.getByRole('button', { name: 'Resolve bet' }).click();
	await expect(goalsCard.getByText('Resolved — winning outcome: 2–3')).toBeVisible();

	await open(page, '/account');
	const setting = page.getByLabel('Ask before resolving a Bet');
	await expect(setting).not.toBeChecked();
	await setting.check();
	await expect(page.getByRole('status')).toHaveText('Saved.');
});

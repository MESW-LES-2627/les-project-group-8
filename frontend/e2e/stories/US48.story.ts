import { expect } from '@playwright/test';
import { addBet, backToPool, betCard, closePool, createPool, GOALS, join, openManagePool, pickOutcome, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { leaderboard, offCamera, open, people, test } from './story.ts';

test('US48 Pick visibility and reveal', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await createPool(page, 'Cup final', 'Saturday’s derby, before kick-off.', {
		pickVisibility: 'at_reveal_time',
		revealAt: '2030-06-15T13:30'
	});
	await addBet(page, WINNER);
	await addBet(page, GOALS);
	await offCamera(browser, ben, async (member) => {
		await join(member, path);
		await pickOutcome(member, WINNER.statement, 'Away');
		await pickOutcome(member, GOALS.statement, '0–1');
	});
	await closePool(path);
	await open(page, path);
	await expect(page.getByText('Picks show at the reveal time', { exact: false })).toBeVisible();
	const card = betCard(page, WINNER.statement);
	await expect(card.getByRole('region', { name: "Everyone's picks" })).toBeVisible();
	await resolve(page, WINNER.statement, 'Away');

	const manage = await openManagePool(page);
	await manage.getByRole('button', { name: 'Reveal now' }).click();
	await manage.getByRole('form', { name: 'Reveal now?' }).getByRole('button', { name: 'Confirm reveal' }).click();
	await expect(manage.getByRole('button', { name: 'Reveal now' })).toHaveCount(0);
	await backToPool(page, path);
	await expect(card.getByRole('region', { name: "Everyone's picks" })).toBeVisible();
	await leaderboard(page);
});

import { expect } from '@playwright/test';
import { waitForHydration } from '../account.ts';
import { backToPool, betCard, closePool, GOALS, openManagePool, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { open, people, poolWith, test } from './story.ts';

test('US54 Bets awaiting Resolution and Resolved Pools', async ({ record }) => {
	const { ana } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Weekend derby', [WINNER, GOALS]);
	await closePool(path);

	await open(page, '/');
	const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Weekend derby', level: 2 }) });
	await expect(card.getByText('Needs resolution', { exact: true })).toBeVisible();

	await card.getByRole('link', { name: 'Weekend derby' }).click();
	await page.waitForURL(path);
	await waitForHydration(page);
	await expect(betCard(page, WINNER.statement).getByText('Awaiting resolution', { exact: true })).toBeVisible();
	await expect(
		(await openManagePool(page)).getByText('2 bets await resolution', { exact: true })
	).toBeVisible();

	await backToPool(page, path);
	await resolve(page, WINNER.statement, 'Home');
	await expect(
		(await openManagePool(page)).getByText('1 bet awaits resolution', { exact: true })
	).toBeVisible();
	await backToPool(page, path);
	await resolve(page, GOALS.statement, '2–3');
	await expect(page.getByText('Resolved', { exact: true })).toBeVisible();

	await open(page, '/');
	const statusNav = page.getByRole('navigation', { name: 'Status' });
	await statusNav.getByRole('link', { name: 'Closed', exact: true }).click();
	await expect(card.getByText('Resolved', { exact: true })).toBeVisible();
	await expect(card.getByText('Needs resolution')).toHaveCount(0);
});

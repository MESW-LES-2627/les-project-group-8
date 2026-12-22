import { expect } from '@playwright/test';
import { closePool, pickOutcome, resolve, WINNER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { leaderboard, open, people, poolWith, test } from './story.ts';

test('US32 See a record over several pools', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);

	const winterCup = await poolWith(page, 'Winter cup', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Home');
	await closePool(winterCup);
	await open(page, winterCup);
	await resolve(page, WINNER.statement, 'Home');

	const summerDerby = await poolWith(page, 'Summer derby', [WINNER]);
	await pickOutcome(page, WINNER.statement, 'Away');
	await closePool(summerDerby);
	await open(page, summerDerby);
	await resolve(page, WINNER.statement, 'Home');

	// US34 opens the Record on every played Pool; choosing one narrows it.
	await (await leaderboard(page)).getByRole('link', { name: 'Ana Silva', exact: true }).click();
	await expect(page.getByRole('definition')).toHaveText(['2 of 2', '50%', '1', '1']);
	await page.getByText('Choose Pools').click();
	await page.getByRole('checkbox', { name: 'Summer derby' }).uncheck();
	await page.getByRole('button', { name: 'Show record' }).click();
	await expect(page.getByRole('definition')).toHaveText(['1 of 1', '100%', '1', '0']);
	await page.getByRole('region', { name: 'Over 1 Pool' }).scrollIntoViewIfNeeded();
});

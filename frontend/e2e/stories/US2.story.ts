import { expect } from '@playwright/test';
import { betCard, type NewBet } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { people, poolWith, test } from './story.ts';

test('US2 Create a two-option pool', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const penalties: NewBet = { statement: 'Will it go to penalties?', options: ['Yes', 'No'], presentation: 'Radio buttons' };
	await poolWith(page, 'Weekend derby', [penalties]);
	await expect(page.getByText('Open', { exact: true })).toBeVisible();
	await expect(page.getByText('By Ana Silva')).toBeVisible();
	await expect(betCard(page, penalties.statement).getByRole('radio')).toHaveCount(2);
});

import { expect } from '@playwright/test';
import { betCard, pickOutcome, type NewBet } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { people, poolWith, test } from './story.ts';

test('US26 Create a multiple-choice Bet with n options', async ({ record }) => {
	const page = await record();
	await logInAsNewUser(page, people().ana);
	const scorer: NewBet = {
		statement: 'Who scores first?',
		options: ['Silva', 'Costa', 'Dias', 'Nobody'],
		presentation: 'Radio buttons'
	};
	await poolWith(page, 'Weekend derby', [scorer]);
	await expect(betCard(page, scorer.statement).getByRole('radio')).toHaveCount(4);
	await pickOutcome(page, scorer.statement, 'Dias');
});

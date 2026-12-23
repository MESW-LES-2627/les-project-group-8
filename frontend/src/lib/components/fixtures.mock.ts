import type { Bet, UserSummary } from '#lib/types.ts';

// Test data for component tests: spread one to change a field.
export const ana: UserSummary = { id: 'u1', name: 'Ana' };

export const choiceBet: Bet = {
	id: 'b1',
	pool_id: 'p1',
	statement: 'Who wins?',
	answer_type: 'choice',
	presentation: 'radio',
	resolution: null,
	revealed: false,
	options: [
		{ id: 'o1', label: 'Porto' },
		{ id: 'o2', label: 'Benfica' }
	],
	created_at: ''
};

export const textBet: Bet = { ...choiceBet, answer_type: 'text', options: [] };

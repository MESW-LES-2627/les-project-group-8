import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Bet } from '#lib/types.ts';
import EditBetControl from './EditBetControl.svelte';
import { submittedFormData } from './form-actions.mock.ts';

const page = vi.hoisted(() => ({
	data: {} as Record<string, unknown>,
	form: null as Record<string, unknown> | null
}));
vi.mock('$app/state', () => ({ page }));
vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const creator = { id: 'u1', name: 'Ana' };
const choiceBet: Bet = {
	id: 'b1',
	pool_id: 'p1',
	statement: 'Who wins?',
	answer_type: 'choice',
	presentation: 'dropdown',
	resolution: null,
	revealed: false,
	options: [
		{ id: 'o1', label: 'Porto' },
		{ id: 'o2', label: 'Benfica' }
	],
	created_at: '',
	pick_count: 0
};
const textBet: Bet = { ...choiceBet, answer_type: 'text', presentation: 'radio', options: [] };

function failedEdit(fields: Record<string, string>, values: Record<string, unknown>) {
	return { action: 'updateBet', betId: 'b1', error: 'Please fix the errors below.', fields, values };
}

async function openEditor(bet: Bet) {
	const screen = await render(EditBetControl, { bet, poolStatus: 'OPEN' });
	await screen.getByRole('button', { name: 'Edit' }).click();
	return screen;
}

describe('EditBetControl gaps', () => {
	beforeEach(() => {
		page.data = { user: creator, pool: { creator } };
		page.form = null;
		submittedFormData.mockClear();
	});

	it('restores a failed multiple-choice submission over the saved Bet, with its error', async () => {
		page.form = failedEdit(
			{ options: 'Options must be different.' },
			{ statement: 'Who scores?', answer_type: 'choice', options: ['A', 'A', 'B'], presentation: 'dropdown' }
		);
		const screen = await openEditor(textBet);

		await expect.element(screen.getByRole('alert')).toHaveTextContent('Please fix the errors below.');
		await expect.element(screen.getByText('Options must be different.')).toBeVisible();
		await expect.element(screen.getByLabelText('Bet statement')).toHaveValue('Who scores?');
		await expect.element(screen.getByRole('radio', { name: 'Multiple choice' })).toBeChecked();
		await expect.element(screen.getByLabelText('Option 1')).toHaveValue('A');
		await expect.element(screen.getByLabelText('Option 2')).toHaveValue('A');
		await expect.element(screen.getByLabelText('Option 3')).toHaveValue('B');
		await expect.element(screen.getByRole('radio', { name: 'Dropdown' })).toBeChecked();
	});

	it('restores radio buttons over a saved dropdown', async () => {
		page.form = failedEdit(
			{ statement: 'Statement cannot be empty.' },
			{ statement: '', answer_type: 'choice', options: ['Porto', 'Benfica'], presentation: 'radio' }
		);
		const screen = await openEditor(choiceBet);
		await expect.element(screen.getByRole('radio', { name: 'Radio buttons' })).toBeChecked();
	});

	it('restores a failed free-text submission as free text, with two empty options behind it', async () => {
		page.form = failedEdit(
			{ statement: 'Statement cannot be empty.' },
			{ statement: '', answer_type: 'text', options: [], presentation: 'radio' }
		);
		const screen = await openEditor(choiceBet);

		await expect.element(screen.getByRole('radio', { name: 'Free text' })).toBeChecked();
		await expect.element(screen.getByLabelText('Option 1')).not.toBeInTheDocument();
		await screen.getByRole('radio', { name: 'Multiple choice' }).click();
		await expect.element(screen.getByLabelText('Option 1')).toHaveValue('');
		await expect.element(screen.getByLabelText('Option 2')).toHaveValue('');
		await expect.element(screen.getByLabelText('Option 3')).not.toBeInTheDocument();
	});

	it('hides the presentation for free text and keeps the changed one on the way back', async () => {
		const screen = await openEditor(choiceBet);
		await screen.getByRole('radio', { name: 'Radio buttons' }).click();
		await screen.getByRole('radio', { name: 'Free text' }).click();
		await expect.element(screen.getByLabelText('Option 1')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('radio', { name: 'Dropdown' })).not.toBeInTheDocument();
		await screen.getByRole('radio', { name: 'Multiple choice' }).click();
		await expect.element(screen.getByRole('radio', { name: 'Radio buttons' })).toBeChecked();
	});

	it('posts the options left after one is removed and another added', async () => {
		const options = [...choiceBet.options, { id: 'o3', label: 'Draw' }];
		const screen = await openEditor({ ...choiceBet, options });
		await screen.getByRole('button', { name: 'Remove' }).first().click();
		await expect.element(screen.getByLabelText('Option 3')).not.toBeInTheDocument();
		await screen.getByRole('button', { name: '+ Add option' }).click();
		await screen.getByLabelText('Option 3').fill('Sporting');
		await screen.getByRole('button', { name: 'Save changes' }).click();

		await vi.waitFor(() => expect(submittedFormData).toHaveBeenCalledOnce());
		expect(submittedFormData.mock.lastCall?.[0].getAll('options')).toEqual(['Benfica', 'Draw', 'Sporting']);
	});

	it('posts an added option and a changed presentation', async () => {
		const screen = await openEditor(choiceBet);
		await screen.getByRole('button', { name: '+ Add option' }).click();
		await screen.getByLabelText('Option 3').fill('Draw');
		await screen.getByRole('radio', { name: 'Radio buttons' }).click();
		await screen.getByRole('button', { name: 'Save changes' }).click();

		await vi.waitFor(() => expect(submittedFormData).toHaveBeenCalledOnce());
		const posted: FormData = submittedFormData.mock.lastCall?.[0];
		expect(posted.getAll('options')).toEqual(['Porto', 'Benfica', 'Draw']);
		expect(posted.get('presentation')).toBe('radio');
	});
});

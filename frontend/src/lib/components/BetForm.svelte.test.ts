import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Bet } from '#lib/types.ts';
import BetForm from './BetForm.svelte';
import { finishSubmit, invalidateAll } from './form-actions.mock.ts';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const editableBet: Bet = {
	id: 'b1',
	pool_id: 'p1',
	statement: 'Who wins?',
	answer_type: 'choice',
	presentation: 'dropdown',
	resolution: null,
	options: [
		{ id: 'o1', label: 'Porto' },
		{ id: 'o2', label: 'Benfica' },
		{ id: 'o3', label: 'Draw' }
	],
	created_at: '',
	pick_count: 0
};

describe('BetForm', () => {
	it('starts with two empty options, radio buttons and no errors', async () => {
		const screen = await render(BetForm);
		await expect.element(screen.getByLabelText('Option 1')).toHaveValue('');
		await expect.element(screen.getByLabelText('Option 2')).toHaveValue('');
		await expect.element(screen.getByLabelText('Option 3')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('radio', { name: 'Radio buttons' })).toBeChecked();
		await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: 'Add bet' })).toBeEnabled();
	});

	it('hides the options and presentation for a free-text Bet', async () => {
		const screen = await render(BetForm);
		await expect.element(screen.getByRole('radio', { name: 'Multiple choice' })).toBeChecked();
		await screen.getByRole('radio', { name: 'Free text' }).click();
		await expect.element(screen.getByLabelText('Option 1')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('radio', { name: 'Radio buttons' })).not.toBeInTheDocument();
		await screen.getByRole('radio', { name: 'Multiple choice' }).click();
		await expect.element(screen.getByLabelText('Option 1')).toBeVisible();
	});

	it('restores a failed free-text submission as free text, with two option rows behind it', async () => {
		const screen = await render(BetForm, {
			form: { error: 'Statement cannot be empty.', values: { statement: '', answer_type: 'text', options: [], presentation: '' } }
		});
		await expect.element(screen.getByRole('radio', { name: 'Free text' })).toBeChecked();
		await expect.element(screen.getByLabelText('Option 1')).not.toBeInTheDocument();
		await screen.getByRole('radio', { name: 'Multiple choice' }).click();
		await expect.element(screen.getByLabelText('Option 1')).toHaveValue('');
		await expect.element(screen.getByLabelText('Option 2')).toHaveValue('');
	});

	it('adds options up to ten', async () => {
		const screen = await render(BetForm);
		const add = screen.getByRole('button', { name: '+ Add option' });
		for (let count = 3; count <= 10; count++) {
			await add.click();
			await expect.element(screen.getByLabelText(`Option ${count}`)).toBeVisible();
		}
		await expect.element(add).not.toBeInTheDocument();
	});

	it('removes the chosen option and keeps at least two', async () => {
		const screen = await render(BetForm);
		await screen.getByRole('button', { name: '+ Add option' }).click();
		await screen.getByLabelText('Option 1').fill('Porto');
		await screen.getByLabelText('Option 2').fill('Benfica');
		await screen.getByLabelText('Option 3').fill('Sporting');
		await screen.getByRole('button', { name: 'Remove' }).nth(1).click();
		await expect.element(screen.getByLabelText('Option 1')).toHaveValue('Porto');
		await expect.element(screen.getByLabelText('Option 2')).toHaveValue('Sporting');
		await expect.element(screen.getByLabelText('Option 3')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
	});

	it('disables the button while adding', async () => {
		const screen = await render(BetForm);
		await screen.getByLabelText('Bet statement').fill('Who wins?');
		await screen.getByLabelText('Option 1').fill('Porto');
		await screen.getByLabelText('Option 2').fill('Benfica');
		await screen.getByRole('button', { name: 'Add bet' }).click();
		await expect.element(screen.getByRole('button', { name: 'Adding…' })).toBeDisabled();
		await finishSubmit('success');
		await expect.element(screen.getByRole('button', { name: 'Add bet' })).toBeEnabled();
	});

	it('restores a failed submission with its errors', async () => {
		const screen = await render(BetForm, {
			form: {
				error: 'Fix the highlighted fields.',
				fields: {
					statement: 'Statement is required.',
					options: 'Options must be different.',
					presentation: 'Pick a presentation.'
				},
				values: { statement: 'Who wins?', options: ['A', 'A', 'B'], presentation: 'dropdown' }
			}
		});
		await expect.element(screen.getByRole('alert')).toHaveTextContent('Fix the highlighted fields.');
		const statement = screen.getByLabelText('Bet statement');
		await expect.element(statement).toHaveValue('Who wins?');
		await expect.element(statement).toHaveAttribute('aria-invalid', 'true');
		await expect.element(screen.getByText('Statement is required.')).toBeVisible();
		await expect.element(screen.getByLabelText('Option 3')).toHaveValue('B');
		await expect.element(screen.getByLabelText('Option 1')).toHaveAttribute('aria-invalid', 'true');
		await expect.element(screen.getByText('Options must be different.')).toBeVisible();
		await expect.element(screen.getByRole('radio', { name: 'Dropdown' })).toBeChecked();
		await expect.element(screen.getByText('Pick a presentation.')).toBeVisible();
	});

	it('starts a fresh Bet after one is added', async () => {
		const screen = await render(BetForm, {
			form: { values: { statement: 'Who wins?', options: ['A', 'B', 'C'], presentation: 'dropdown' } }
		});
		await screen.rerender({ form: { added: true } });
		await expect.element(screen.getByLabelText('Bet statement')).toHaveValue('');
		await expect.element(screen.getByLabelText('Option 1')).toHaveValue('');
		await expect.element(screen.getByLabelText('Option 3')).not.toBeInTheDocument();
		await expect.element(screen.getByRole('radio', { name: 'Radio buttons' })).toBeChecked();
	});

	describe('editing an existing Bet (US50)', () => {
		beforeEach(() => {
			invalidateAll.mockClear();
		});

		it('pre-populates every field and leaves all editable when pick_count is 0 (50.1)', async () => {
			const onSaved = vi.fn();
			const onCancel = vi.fn();
			const screen = await render(BetForm, { bet: editableBet, onSaved, onCancel });

			await expect.element(screen.getByLabelText('Bet statement')).toHaveValue('Who wins?');
			await expect.element(screen.getByRole('radio', { name: 'Multiple choice' })).toBeChecked();
			await expect.element(screen.getByRole('radio', { name: 'Multiple choice' })).toBeEnabled();
			await expect.element(screen.getByRole('radio', { name: 'Free text' })).toBeEnabled();
			await expect.element(screen.getByLabelText('Option 1')).toHaveValue('Porto');
			await expect.element(screen.getByLabelText('Option 1')).toBeEnabled();
			await expect.element(screen.getByLabelText('Option 3')).toHaveValue('Draw');
			await expect.element(screen.getByRole('button', { name: '+ Add option' })).toBeVisible();
			await expect.element(screen.getByRole('button', { name: 'Remove' }).first()).toBeVisible();
			await expect.element(screen.getByRole('radio', { name: 'Dropdown' })).toBeChecked();
			await expect.element(screen.getByText(/so far\./)).not.toBeInTheDocument();

			await screen.getByRole('button', { name: 'Save changes' }).click();
			await expect.element(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
			await finishSubmit('success');
			expect(onSaved).toHaveBeenCalledOnce();
			expect(invalidateAll).not.toHaveBeenCalled();

			await screen.getByRole('button', { name: 'Cancel' }).click();
			expect(onCancel).toHaveBeenCalledOnce();
		});

		it('reloads route data when an edit submission fails', async () => {
			const onSaved = vi.fn();
			const screen = await render(BetForm, { bet: editableBet, onSaved });
			await screen.getByRole('button', { name: 'Save changes' }).click();
			await finishSubmit('failure');
			expect(onSaved).not.toHaveBeenCalled();
			expect(invalidateAll).toHaveBeenCalledOnce();
		});

		it('shows Pick count and disables answer type and options when the Bet has Picks (50.2)', async () => {
			const screen = await render(BetForm, { bet: { ...editableBet, pick_count: 3 } });

			await expect
				.element(screen.getByText('3 picks so far. Only the statement and presentation can change.'))
				.toBeVisible();
			await expect.element(screen.getByLabelText('Bet statement')).toBeEnabled();
			await expect.element(screen.getByRole('radio', { name: 'Radio buttons' })).toBeEnabled();
			await expect.element(screen.getByRole('radio', { name: 'Dropdown' })).toBeEnabled();
			await expect.element(screen.getByRole('radio', { name: 'Multiple choice' })).toBeDisabled();
			await expect.element(screen.getByRole('radio', { name: 'Free text' })).toBeDisabled();
			await expect.element(screen.getByLabelText('Option 1')).toBeDisabled();
			await expect.element(screen.getByLabelText('Option 2')).toBeDisabled();
			await expect.element(screen.getByRole('button', { name: '+ Add option' })).not.toBeInTheDocument();
			await expect.element(screen.getByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
		});

		it('uses singular Pick count for 1 pick and statement-only copy for a text Bet', async () => {
			const screen = await render(BetForm, {
				bet: { ...editableBet, answer_type: 'text', options: [], pick_count: 1 }
			});

			await expect
				.element(screen.getByText('1 pick so far. Only the statement can change.'))
				.toBeVisible();
			await expect.element(screen.getByLabelText('Bet statement')).toBeEnabled();
			await expect.element(screen.getByRole('radio', { name: 'Free text' })).toBeDisabled();
		});
	});
});

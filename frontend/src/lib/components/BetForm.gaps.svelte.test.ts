import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BetForm from './BetForm.svelte';
import { submittedFormData } from './form-actions.mock.ts';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

describe('BetForm gaps', () => {
	beforeEach(() => submittedFormData.mockClear());

	it('shows the answer type error of a failed submission', async () => {
		const screen = await render(BetForm, {
			form: {
				error: 'Please fix the errors below.',
				fields: { answer_type: 'Choose multiple choice or free text.' },
				values: { statement: 'Who wins?', answer_type: '', options: ['Porto', 'Benfica'], presentation: 'radio' }
			}
		});
		await expect
			.element(screen.getByRole('group', { name: 'Answer type' }).getByText('Choose multiple choice or free text.'))
			.toBeVisible();
	});

	it('keeps the chosen presentation through a switch to free text and back, and posts it', async () => {
		const screen = await render(BetForm);
		const dropdown = screen.getByRole('radio', { name: 'Dropdown' });
		const radioButtons = screen.getByRole('radio', { name: 'Radio buttons' });
		await screen.getByLabelText('Bet statement').fill('Who wins?');
		await screen.getByLabelText('Option 1').fill('Porto');
		await screen.getByLabelText('Option 2').fill('Benfica');

		await dropdown.click();
		await radioButtons.click();
		await expect.element(dropdown).not.toBeChecked();
		await dropdown.click();
		await screen.getByRole('radio', { name: 'Free text' }).click();
		await expect.element(dropdown).not.toBeInTheDocument();
		await screen.getByRole('radio', { name: 'Multiple choice' }).click();
		await expect.element(dropdown).toBeChecked();
		await screen.getByRole('button', { name: 'Add bet' }).click();

		await vi.waitFor(() => expect(submittedFormData).toHaveBeenCalledOnce());
		expect(submittedFormData.mock.lastCall?.[0].get('presentation')).toBe('dropdown');
	});
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BetForm from './BetForm.svelte';
import { submittedFormData } from './form-actions.mock.ts';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

describe('BetForm gaps', () => {
	beforeEach(() => submittedFormData.mockClear());

	it('shows the answer type error of a failed submission', async () => {
		const screen = await render(BetForm, {
			form: { fields: { answer_type: 'Choose an answer type.' } }
		});
		await expect
			.element(screen.getByRole('group', { name: 'Answer type' }).getByText('Choose an answer type.'))
			.toBeVisible();
	});

	it('posts the presentation the User last chose', async () => {
		const screen = await render(BetForm);
		await screen.getByLabelText('Bet statement').fill('Who wins?');
		await screen.getByLabelText('Option 1').fill('Porto');
		await screen.getByLabelText('Option 2').fill('Benfica');
		const submit = screen.getByRole('button', { name: 'Add bet' });

		await screen.getByRole('radio', { name: 'Dropdown' }).click();
		await expect.element(screen.getByRole('radio', { name: 'Radio buttons' })).not.toBeChecked();
		await screen.getByRole('radio', { name: 'Radio buttons' }).click();
		await expect.element(screen.getByRole('radio', { name: 'Dropdown' })).not.toBeChecked();
		await screen.getByRole('radio', { name: 'Dropdown' }).click();
		await submit.click();

		await vi.waitFor(() => expect(submittedFormData).toHaveBeenCalledOnce());
		expect(submittedFormData.mock.lastCall?.[0].get('presentation')).toBe('dropdown');
	});
});

import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PickVisibilityInput from './PickVisibilityInput.svelte';
import PoolForm from './PoolForm.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

const atRevealTime = { values: { pick_visibility: 'at_reveal_time', reveal_at: '2030-06-15T12:30:00.000Z' } };

describe('PickVisibilityInput', () => {
	it('adds no reveal time to form data that has none', async () => {
		const screen = await render(PoolForm, { form: atRevealTime });
		const input = screen.getByLabelText('Reveal time').element() as HTMLInputElement;
		// A disabled input keeps its form but is left out of the form data.
		input.disabled = true;

		expect(new FormData(input.form!).has('reveal_at')).toBe(false);
	});

	it.each([
		['an empty reveal time', ''],
		['a year JavaScript cannot parse', '12026-01-01T10:00']
	])('leaves %s out of the form data', async (_case, typed) => {
		const screen = await render(PoolForm, { form: atRevealTime });
		const reveal = screen.getByLabelText('Reveal time');
		await reveal.fill(typed);
		await expect.element(reveal).toHaveValue(typed);

		const formData = new FormData((reveal.element() as HTMLInputElement).form!);
		expect(formData.get('pick_visibility')).toBe('at_reveal_time');
		expect(formData.has('reveal_at')).toBe(false);
	});

	it('shows why Pick visibility was refused', async () => {
		const screen = await render(PickVisibilityInput, { error: 'Choose a pick visibility.' });
		await expect.element(screen.getByText('Choose a pick visibility.')).toBeVisible();
	});

	it('marks a refused reveal time and shows why', async () => {
		const screen = await render(PickVisibilityInput, { value: 'at_reveal_time', revealError: 'Choose a reveal time.' });
		await expect.element(screen.getByText('Choose a reveal time.')).toBeVisible();
		await expect.element(screen.getByLabelText('Reveal time')).toHaveAttribute('aria-invalid', 'true');
	});
});

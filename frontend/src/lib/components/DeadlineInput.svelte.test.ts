import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { toLocalInput } from '#lib/format.ts';
import DeadlineInput from './DeadlineInput.svelte';
import PoolForm from './PoolForm.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

describe('DeadlineInput', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('still offers its presets outside a form', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-03-10T09:30:00Z'));
		const screen = await render(DeadlineInput, { value: '2030-06-15T12:30:00.000Z' });
		const deadline = screen.getByLabelText('Deadline');
		expect((deadline.element() as HTMLInputElement).form).toBeNull();
		await expect.element(deadline).toHaveValue(toLocalInput('2030-06-15T12:30:00.000Z'));

		await screen.getByRole('button', { name: '+1 week' }).click();

		await expect.element(deadline).toHaveValue(toLocalInput('2026-03-17T09:30:00.000Z'));
	});

	it.each([
		['an empty deadline', ''],
		['a year JavaScript cannot parse', '12026-01-01T10:00']
	])('posts %s as empty, so the server asks for a deadline', async (_case, typed) => {
		const screen = await render(PoolForm);
		const deadline = screen.getByLabelText('Deadline');
		await deadline.fill(typed);
		await expect.element(deadline).toHaveValue(typed);

		expect(new FormData((deadline.element() as HTMLInputElement).form!).get('deadline')).toBe('');
	});
});

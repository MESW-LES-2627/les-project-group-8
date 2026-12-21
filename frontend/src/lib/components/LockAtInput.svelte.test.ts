import { mount, unmount } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { toLocalInput } from '#lib/format.ts';
import LockAtInput from './LockAtInput.svelte';
import PoolForm from './PoolForm.svelte';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));

describe('LockAtInput', () => {
	it('shows and clears the lock time outside a form', async () => {
		const value = '2030-06-15T12:30:00.000Z';
		const screen = await render(LockAtInput, { value });
		const lock = screen.getByLabelText('Pick lock (optional)');
		expect((lock.element() as HTMLInputElement).form).toBeNull();
		await expect.element(lock).toHaveValue(toLocalInput(value));

		await screen.getByRole('button', { name: 'Clear lock' }).click();

		await expect.element(lock).toHaveValue('');
	});

	it('ignores a click on Clear lock before the input is bound', () => {
		const value = '2030-06-15T12:30:00.000Z';
		const onError = vi.fn((event: ErrorEvent) => event.preventDefault());
		window.addEventListener('error', onError);
		const target = document.body.appendChild(document.createElement('div'));
		// Same task as the mount: Svelte binds the input in a later microtask.
		const component = mount(LockAtInput, { target, props: { value } });
		onTestFinished(async () => {
			await unmount(component);
			target.remove();
		});
		target.querySelector('button')!.click();
		window.removeEventListener('error', onError);

		expect(onError).not.toHaveBeenCalled();
		expect(target.querySelector('input')!.value).toBe(toLocalInput(value));
	});

	it('posts an empty lock time when the form data has none', async () => {
		const screen = await render(PoolForm);
		const input = screen.getByLabelText('Pick lock (optional)').element() as HTMLInputElement;
		// A disabled input keeps its form but is left out of the form data.
		input.disabled = true;

		expect(new FormData(input.form!).get('lock_at')).toBe('');
	});

	it('posts a lock time it cannot convert as typed, so the server refuses it', async () => {
		const screen = await render(PoolForm);
		const lock = screen.getByLabelText('Pick lock (optional)');
		// The input takes a five-digit year; Date cannot parse it.
		await lock.fill('12026-01-01T10:00');

		expect(new FormData((lock.element() as HTMLInputElement).form!).get('lock_at')).toBe('12026-01-01T10:00');
	});
});

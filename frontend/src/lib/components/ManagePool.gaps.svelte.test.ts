import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ManagePool from './ManagePool.svelte';
import { finishSubmit } from './form-actions.mock.ts';

vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const openPool = {
	name: 'Weekend derby',
	description: 'Match picks',
	listed: true,
	deadline: '2030-06-15T12:30:00.000Z',
	status: 'OPEN' as const,
	hasUnrevealedClosedBets: true
};

describe('ManagePool confirm steps', () => {
	it.each([
		['Lock picks now', 'Lock picks now?'],
		['Close picking now', 'Close picking now?'],
		['Reveal now', 'Reveal now?']
	])('closes the step on a second click on %s', async (name, step) => {
		const screen = await render(ManagePool, openPool);
		const trigger = screen.getByRole('button', { name });
		const confirmStep = screen.getByRole('form', { name: step });

		await trigger.click();
		await expect.element(confirmStep).toBeVisible();
		await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');

		await trigger.click();
		await expect.element(confirmStep).not.toBeInTheDocument();
		await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
	});

	it('keeps the confirm step open on a key other than Escape', async () => {
		const screen = await render(ManagePool, openPool);
		await screen.getByRole('button', { name: 'Lock picks now' }).click();
		await userEvent.keyboard('a');
		await expect.element(screen.getByRole('form', { name: 'Lock picks now?' })).toBeVisible();
	});

	it('leaves Escape to the browser when no step is open', async () => {
		await render(ManagePool, openPool);
		const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		document.body.dispatchEvent(escape);
		expect(escape.defaultPrevented).toBe(false);
	});

	it('keeps the confirm step open on Escape while the change is being submitted', async () => {
		const screen = await render(ManagePool, openPool);
		const confirmStep = screen.getByRole('form', { name: 'Lock picks now?' });
		await screen.getByRole('button', { name: 'Lock picks now' }).click();
		await screen.getByRole('button', { name: 'Confirm lock' }).click();
		await expect.element(screen.getByRole('button', { name: 'Confirm lock' })).toBeDisabled();

		await userEvent.keyboard('{Escape}');
		await expect.element(confirmStep).toBeVisible();

		await finishSubmit('success');
		await expect.element(confirmStep).not.toBeInTheDocument();
	});
});

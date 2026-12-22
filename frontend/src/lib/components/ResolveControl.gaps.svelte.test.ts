import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ResolveControl from './ResolveControl.svelte';
import { choiceBet as bet, textBet } from './fixtures.mock.ts';
import { finishSubmit, submittedAction } from './form-actions.mock.ts';
import { page } from './page.mock.ts';

vi.mock('$app/state', () => import('./page.mock.ts'));
vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const decider = { id: 'u1', name: 'Ana', confirm_before_resolution: true };

describe('ResolveControl', () => {
	beforeEach(() => {
		page.data = { user: decider, pool: { status: 'CLOSED', decider } };
		page.form = null;
		submittedAction.mockClear();
	});

	it('keeps the confirm step open when turning it off fails', async () => {
		const screen = await render(ResolveControl, { bet });
		await screen.getByRole('combobox', { name: 'Winning outcome' }).selectOptions('Porto');
		await screen.getByRole('button', { name: 'Resolve bet' }).click();
		await screen.getByRole('button', { name: "Don't ask again" }).click();
		await expect.element(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
		await finishSubmit('failure');
		await expect.element(screen.getByText('Porto wins. Resolve?')).toBeVisible();
		await expect.element(screen.getByRole('button', { name: "Don't ask again" })).toBeEnabled();
		await expect.element(screen.getByRole('button', { name: 'Yes' })).toBeEnabled();
	});

	it.each([
		['shows', 'b1', 1],
		["leaves out another Bet's", 'b2', 0]
	])('%s error from turning the confirm step off', async (_, betId, alerts) => {
		page.form = { action: 'disableResolveConfirm', betId, error: 'Could not save your setting.' };
		const screen = await render(ResolveControl, { bet });
		await expect.element(screen.getByRole('button', { name: 'Resolve bet' })).toBeVisible();
		expect(screen.getByRole('alert').getByText('Could not save your setting.').elements()).toHaveLength(alerts);
	});

	it('asks for confirmation when the User has no saved preference', async () => {
		page.data.user = { id: 'u1', name: 'Ana' };
		const screen = await render(ResolveControl, { bet });
		await screen.getByRole('combobox', { name: 'Winning outcome' }).selectOptions('Porto');
		await screen.getByRole('button', { name: 'Resolve bet' }).click();
		await expect.element(screen.getByText('Porto wins. Resolve?')).toBeVisible();
		expect(submittedAction).not.toHaveBeenCalled();
	});

	it('does not open the confirm step until a winner is selected', async () => {
		const screen = await render(ResolveControl, { bet });
		await screen.getByRole('button', { name: 'Resolve bet' }).click();
		await expect.element(screen.getByRole('combobox', { name: 'Winning outcome' })).toBeInvalid();
		await expect.element(screen.getByRole('region', { name: 'Confirm resolution' })).not.toBeInTheDocument();
		expect(submittedAction).not.toHaveBeenCalled();
	});

	it('counts only correct and incorrect judgements in the confirm step', async () => {
		page.data.picks = [
			{ id: 'a', bet_id: 'b1', user: { id: 'u1', name: 'Ana' }, answer_text: 'Ronaldo' },
			{ id: 'b', bet_id: 'b1', user: { id: 'u2', name: 'Bruno' }, answer_text: 'Messi' }
		];
		const screen = await render(ResolveControl, { bet: textBet });
		await screen.getByRole('combobox', { name: /Ana/ }).selectOptions('correct');
		// `required` stops an unjudged answer in a browser, so remove it by hand.
		(screen.getByRole('combobox', { name: /Bruno/ }).element() as HTMLSelectElement).required = false;
		await screen.getByRole('button', { name: 'Confirm resolution' }).click();
		await expect.element(screen.getByText('1 correct, 0 incorrect. Resolve?')).toBeVisible();
	});

	it('names no Outcome and saves nothing when the form has no winner', async () => {
		const screen = await render(ResolveControl, { bet });
		// `required` stops this in a browser; a disabled select skips validation and sends no value.
		(screen.getByRole('combobox', { name: 'Winning outcome' }).element() as HTMLSelectElement).disabled = true;
		await screen.getByRole('button', { name: 'Resolve bet' }).click();
		const confirm = screen.getByRole('region', { name: 'Confirm resolution' });
		await expect.element(confirm).toBeVisible();
		expect(confirm.element().textContent).not.toMatch(/Porto|Benfica|undefined|null/);
		expect(submittedAction).not.toHaveBeenCalled();
	});

	it('resolves a free-text Bet at once when the User turned the confirm step off', async () => {
		page.data.user = { ...decider, confirm_before_resolution: false };
		const screen = await render(ResolveControl, { bet: textBet });
		await screen.getByRole('button', { name: 'Confirm resolution' }).click();
		expect(submittedAction).toHaveBeenCalledExactlyOnceWith('?/resolve');
		await expect.element(screen.getByRole('button', { name: 'Resolving…' })).toBeDisabled();
		await finishSubmit('success');
		await expect.element(screen.getByRole('button', { name: 'Confirm resolution' })).toBeEnabled();
	});
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Bet, Pick } from '#lib/types.ts';
import BetCard from './BetCard.svelte';
import { finishSubmit, invalidateAll, submittedAction, submittedFormData } from './form-actions.mock.ts';

// BetCard's children read `page`; an empty page hides them, so these tests see BetCard alone.
vi.mock('$app/state', () => ({ page: { data: {}, form: null } }));
vi.mock('$app/forms', () => import('./form-actions.mock.ts'));
vi.mock('$app/navigation', () => import('./form-actions.mock.ts'));

const bet: Bet = {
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
const user = { id: 'u1', name: 'Ana' };
const pick: Pick = { id: 'k1', bet_id: 'b1', user_id: 'u1', user, outcome_id: 'o2', answer_text: null, created_at: '', former_member: false, results_at_reveal: false };
const textBet: Bet = { ...bet, answer_type: 'text', options: [] };
const answer: Pick = { ...pick, outcome_id: null, answer_text: 'Ronaldo' };
const base = { bet, poolStatus: 'OPEN' as const, loggedIn: true, user, loginHref: '/login?next=/pools/p1' };

// The shared mock types only 'success' and 'failure'; SvelteKit also reports a crashed or unreachable action as 'error'.
const finishWithError = (update?: () => Promise<void>) => finishSubmit('error' as 'failure', update);
const submittedOutcomes = () => submittedFormData.mock.calls.map(([data]) => data.get('outcome_id'));

describe('BetCard', () => {
	beforeEach(() => {
		invalidateAll.mockClear();
		submittedAction.mockClear();
		submittedFormData.mockClear();
	});

	describe('saving a choice', () => {
		it('offers Retry and reloads, without applying the result, when the save ends in an error', async () => {
			const screen = await render(BetCard, base);
			await screen.getByRole('radio', { name: 'Benfica' }).click();
			const update = vi.fn(async () => {});
			await finishWithError(update);
			// Applying an error result would replace the page with the error page.
			expect(update).not.toHaveBeenCalled();
			expect(invalidateAll).toHaveBeenCalledOnce();
			await expect.element(screen.getByRole('alert')).toHaveTextContent('Could not save your pick. Try again.');
			await expect.element(screen.getByRole('radio', { name: 'Benfica' })).toBeChecked();
			await expect.element(screen.getByRole('button', { name: 'Retry pick' })).toBeVisible();
		});

		it('shows a default message when a failed save has none', async () => {
			const screen = await render(BetCard, base);
			await screen.getByRole('radio', { name: 'Benfica' }).click();
			await finishSubmit('failure');
			await expect.element(screen.getByRole('alert')).toHaveTextContent('Could not save your pick. Try again.');
		});

		it('offers no Retry when the submitted form had no option', async () => {
			const screen = await render(BetCard, base);
			// `required` stops this in a browser, so disable the options by hand: they skip validation and send no value.
			screen.getByRole('radio').elements().forEach((radio) => ((radio as HTMLInputElement).disabled = true));
			(screen.getByRole('radio', { name: 'Porto' }).element() as HTMLInputElement).form?.requestSubmit();
			expect(submittedOutcomes()).toEqual([null]);
			await finishSubmit('failure', undefined, { error: 'Choose an option.' });
			await expect.element(screen.getByRole('alert')).toHaveTextContent('Choose an option.');
			await expect.element(screen.getByRole('button', { name: 'Retry pick' })).not.toBeInTheDocument();
		});

		it('drops a queued pick when picks lock before the current save finishes', async () => {
			const screen = await render(BetCard, base);
			await screen.getByRole('radio', { name: 'Porto' }).click();
			await screen.getByRole('radio', { name: 'Benfica' }).click();
			await finishSubmit('success', () => screen.rerender({ poolStatus: 'LOCKED' }));
			await expect.element(screen.getByText('Picks are locked.')).toBeVisible();
			expect(submittedOutcomes()).toEqual(['o1']);
		});

		it('drops a queued pick when the form leaves the page just after the current save', async () => {
			const screen = await render(BetCard, base);
			await screen.getByRole('radio', { name: 'Porto' }).click();
			await screen.getByRole('radio', { name: 'Benfica' }).click();
			// The status text changes in the flush between the end of the save and the queued submit.
			const status = screen.getByRole('status').element();
			const form = status.closest('form');
			const observer = new MutationObserver(() => form?.remove());
			observer.observe(status, { childList: true, characterData: true, subtree: true });
			await finishSubmit('success');
			observer.disconnect();
			expect(form?.isConnected).toBe(false);
			expect(submittedOutcomes()).toEqual(['o1']);
		});
	});

	it('withdraws once when Withdraw is clicked twice before it is disabled', async () => {
		const screen = await render(BetCard, { ...base, pick });
		const withdraw = screen.getByRole('button', { name: 'Withdraw', exact: true }).element() as HTMLButtonElement;
		withdraw.click();
		withdraw.click();
		expect(submittedAction).toHaveBeenCalledExactlyOnceWith('?/withdrawPick');
	});

	describe('a free-text Bet', () => {
		it('saves the typed answer and disables the button meanwhile', async () => {
			const screen = await render(BetCard, { ...base, bet: textBet });
			await screen.getByRole('textbox', { name: 'Your answer' }).fill('Ronaldo');
			await screen.getByRole('button', { name: 'Save answer' }).click();
			expect(submittedAction).toHaveBeenCalledExactlyOnceWith('?/pick');
			expect(submittedFormData.mock.calls[0][0].get('answer_text')).toBe('Ronaldo');
			await expect.element(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();

			await finishSubmit('success', () => screen.rerender({ pick: answer, form: { saved: true } }));
			await expect.element(screen.getByRole('button', { name: 'Change answer' })).toBeEnabled();
			await expect.element(screen.getByText('Saved: Ronaldo')).toBeVisible();
			expect(invalidateAll).not.toHaveBeenCalled();
		});

		it('saves once when Save answer is clicked twice before it is disabled', async () => {
			const screen = await render(BetCard, { ...base, bet: textBet });
			await screen.getByRole('textbox', { name: 'Your answer' }).fill('Ronaldo');
			const save = screen.getByRole('button', { name: 'Save answer' }).element() as HTMLButtonElement;
			save.click();
			save.click();
			expect(submittedAction).toHaveBeenCalledExactlyOnceWith('?/pick');
		});

		it('ignores Change answer while a withdrawal is running', async () => {
			const screen = await render(BetCard, { ...base, bet: textBet, pick: answer });
			await screen.getByRole('button', { name: 'Withdraw', exact: true }).click();
			await screen.getByRole('button', { name: 'Change answer' }).click();
			expect(submittedAction).toHaveBeenCalledExactlyOnceWith('?/withdrawPick');
			// Once the withdrawal ends the button works again, so the running withdrawal was what stopped it.
			await finishSubmit('failure');
			await screen.getByRole('button', { name: 'Change answer' }).click();
			expect(submittedAction).toHaveBeenLastCalledWith('?/pick');
		});

		it('reloads after a failed save and keeps the typed answer', async () => {
			const screen = await render(BetCard, { ...base, bet: textBet });
			await screen.getByRole('textbox', { name: 'Your answer' }).fill('Messi');
			await screen.getByRole('button', { name: 'Save answer' }).click();
			await finishSubmit('failure', () => screen.rerender({ form: { error: 'Picks are closed.', answerText: 'Messi' } }));
			expect(invalidateAll).toHaveBeenCalledOnce();
			await expect.element(screen.getByRole('alert')).toHaveTextContent('Picks are closed.');
			await expect.element(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('Messi');
			await expect.element(screen.getByRole('button', { name: 'Save answer' })).toBeEnabled();
		});

		it('leaves the text box empty when a failure returns no typed answer and none is saved', async () => {
			const screen = await render(BetCard, { ...base, bet: textBet, form: { error: 'Try again.' } });
			await expect.element(screen.getByRole('alert')).toHaveTextContent('Try again.');
			await expect.element(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('');
		});
	});

	it.each([
		['shows', 'OPEN', true],
		['shows', 'LOCKED', true],
		['leaves out', 'CLOSED', false],
		['leaves out', 'RESOLVED', false]
	] as const)("%s the User's own answer line on a resolved Bet in a Pool that is %s", async (_, poolStatus, shown) => {
		const screen = await render(BetCard, {
			...base,
			poolStatus,
			bet: { ...textBet, resolution: { type: 'text' } },
			pick: answer
		});
		await expect.element(screen.getByText('Resolved', { exact: true })).toBeVisible();
		await expect.element(screen.getByText('You did not answer.')).not.toBeInTheDocument();
		expect(screen.getByText('Your answer: Ronaldo').elements()).toHaveLength(shown ? 1 : 0);
	});
});

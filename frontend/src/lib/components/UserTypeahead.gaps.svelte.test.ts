import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { UserSummary } from '#lib/types.ts';
import UserTypeahead from './UserTypeahead.svelte';

const ana = { id: '9b8c7d6e-0000-4000-8000-000000000003', name: 'Ana' };
const ben = { id: '1a2b3c4d-0000-4000-8000-000000000004', name: 'Ben' };

async function setup(search: (name: string) => Promise<UserSummary[]> = async () => [ana]) {
	const screen = await render(UserTypeahead, { label: 'Created by', search, onSelect: vi.fn() });
	return {
		screen,
		trigger: screen.getByRole('combobox', { name: 'Created by' }),
		filter: screen.getByRole('searchbox', { name: 'Filter Users' }),
		panel: screen.getByRole('dialog', { name: 'Created by options' })
	};
}

/** An element after the component, for clicks and focus that leave it. */
function outside<K extends 'p' | 'button'>(tag: K): HTMLElementTagNameMap[K] {
	const element = document.createElement(tag);
	element.textContent = 'Outside';
	element.dataset.outside = '';
	document.body.append(element);
	return element;
}

/** A search whose answers the test sends by hand, in any order. */
function manualSearch() {
	const calls = new Map<string, PromiseWithResolvers<UserSummary[]>>();
	const search = (name: string) => {
		const call = Promise.withResolvers<UserSummary[]>();
		calls.set(name, call);
		return call.promise;
	};
	return { search, call: (name: string) => calls.get(name)! };
}

afterEach(() => {
	document.querySelectorAll('[data-outside]').forEach((element) => element.remove());
});

describe('UserTypeahead: closing', () => {
	it('closes on a click outside, but not on one inside', async () => {
		const { trigger, filter, panel } = await setup();
		// A paragraph takes no focus, so only the click can close the panel.
		const paragraph = outside('p');
		await trigger.click();
		await filter.click();
		await expect.element(panel).toBeVisible();

		await userEvent.click(paragraph);

		await expect.element(panel).not.toBeInTheDocument();
	});

	it('closes when focus moves outside', async () => {
		const { trigger, filter, panel } = await setup();
		const button = outside('button');
		await trigger.click();
		await expect.element(filter).toHaveFocus();

		button.focus();

		await expect.element(panel).not.toBeInTheDocument();
		await expect.element(button).toHaveFocus();
	});

	it('closes on a second click on the field', async () => {
		const { trigger, panel } = await setup();
		await trigger.click();
		await expect.element(panel).toBeVisible();

		await trigger.click();

		await expect.element(panel).not.toBeInTheDocument();
		await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
	});
});

describe('UserTypeahead: keys on the field', () => {
	it.each(['ArrowDown', 'ArrowUp'])('opens with %s and moves focus to the filter', async (key) => {
		const { trigger, filter, panel } = await setup();
		(trigger.element() as HTMLElement).focus();

		await userEvent.keyboard(`{${key}}`);

		await expect.element(panel).toBeVisible();
		await expect.element(filter).toHaveFocus();
	});

	it('ignores other keys, whether open or closed', async () => {
		const { trigger, filter, panel } = await setup();
		(trigger.element() as HTMLElement).focus();
		await userEvent.keyboard('{Escape}{Home}');
		await expect.element(panel).not.toBeInTheDocument();

		await trigger.click();
		await expect.element(filter).toHaveFocus();
		(trigger.element() as HTMLElement).focus();
		await userEvent.keyboard('{Home}');
		await expect.element(panel).toBeVisible();
	});

	it('keeps the typed filter when an arrow key asks to open it again', async () => {
		const { screen, trigger, filter } = await setup();
		await trigger.click();
		await filter.fill('an');
		await expect.element(screen.getByRole('checkbox', { name: 'Ana' })).toBeVisible();
		(trigger.element() as HTMLElement).focus();

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(filter).toHaveValue('an');
		await expect.element(screen.getByRole('checkbox', { name: 'Ana' })).toBeVisible();
	});

	it('closes with Escape and keeps focus on the field', async () => {
		const { trigger, filter, panel } = await setup();
		await trigger.click();
		await expect.element(filter).toHaveFocus();
		(trigger.element() as HTMLElement).focus();

		await userEvent.keyboard('{Escape}');

		await expect.element(panel).not.toBeInTheDocument();
		await expect.element(trigger).toHaveFocus();
	});

	it('stays open when Tab goes into the panel, and closes when Shift+Tab leaves the field', async () => {
		const { trigger, filter, panel } = await setup();
		await trigger.click();
		await expect.element(filter).toHaveFocus();
		(trigger.element() as HTMLElement).focus();

		await userEvent.keyboard('{Tab}');
		await expect.element(filter).toHaveFocus();
		await expect.element(panel).toBeVisible();

		(trigger.element() as HTMLElement).focus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(panel).not.toBeInTheDocument();
	});
});

describe('UserTypeahead: search answers', () => {
	it('ignores an older search that answers after a newer one', async () => {
		const { search, call } = manualSearch();
		const { screen, trigger, filter } = await setup(search);
		await trigger.click();
		await filter.fill('an');
		await filter.fill('be');

		call('be').resolve([ben]);
		await expect.element(screen.getByRole('checkbox', { name: 'Ben' })).toBeVisible();
		call('an').resolve([ana]);
		await call('an').promise;

		await expect.element(screen.getByRole('checkbox', { name: 'Ben' })).toBeVisible();
		await expect.element(screen.getByRole('checkbox', { name: 'Ana' })).not.toBeInTheDocument();
	});

	it('ignores an older search that fails while a newer one runs', async () => {
		const { search, call } = manualSearch();
		const { screen, trigger, filter } = await setup(search);
		await trigger.click();
		await filter.fill('an');
		await filter.fill('be');

		call('an').reject(new Error('Too late'));
		await call('an').promise.catch(() => {});

		await expect.element(screen.getByText('Searching…')).toBeVisible();
		await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
		call('be').resolve([ben]);
		await expect.element(screen.getByRole('checkbox', { name: 'Ben' })).toBeVisible();
	});

	it('shows a general message when the failure carries none', async () => {
		const { screen, trigger, filter } = await setup(() => Promise.reject('offline'));
		await trigger.click();
		await filter.fill('an');
		await expect.element(screen.getByRole('alert')).toHaveTextContent('Could not search users.');
	});
});

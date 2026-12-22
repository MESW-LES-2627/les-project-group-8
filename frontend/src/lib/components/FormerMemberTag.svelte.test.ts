import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import FormerMemberTag from './FormerMemberTag.svelte';

describe('FormerMemberTag', () => {
	it('says "former member", with a space before it so it does not run into the name (38.6)', async () => {
		const screen = await render(FormerMemberTag);
		await expect.element(screen.getByText('former member')).toBeVisible();
		expect(screen.container.textContent).toBe(' former member');
	});
});

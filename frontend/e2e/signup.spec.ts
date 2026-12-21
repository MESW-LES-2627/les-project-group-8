import { expect, test } from './ac-tags.ts';
import type { Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { newAccount, PASSWORD, signUp, waitForHydration } from './account.ts';

// playwright.config.ts refuses a non-local SUPABASE_URL, so this secret key is always the throwaway
// stack's (ADR 0005).
declare const process: { env: Record<string, string | undefined> }; // no @types/node here
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
	auth: { persistSession: false }
});

/** The id of the Account with this email, or undefined. Supabase lists the newest Accounts first. */
async function accountId(email: string): Promise<string | undefined> {
	const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
	if (error) throw error;
	return data.users.find((account) => account.email === email)?.id;
}

/** Submits the sign-up form past the fields' own checks, so the server answers. */
async function submit(page: Page, account: { email: string; password: string; name: string }): Promise<void> {
	await page.goto('/signup');
	await waitForHydration(page);
	const password = page.getByLabel('Password', { exact: true });
	const name = page.getByLabel('Name');
	await password.evaluate((input) => input.removeAttribute('minlength'));
	await name.evaluate((input) => input.removeAttribute('maxlength'));
	await page.getByLabel('Email').fill(account.email);
	await password.fill(account.password);
	await name.fill(account.name);
	await page.getByRole('button', { name: 'Sign up' }).click();
}

async function expectNothingCreated({ email, name }: { email: string; name: string }): Promise<void> {
	expect(await accountId(email)).toBeUndefined();
	// The sign-up trigger names a User after the email when the name is blank (migration 003a).
	const { data, error } = await db.from('users').select('id').in('name', [name, email.split('@')[0]]);
	if (error) throw error;
	expect(data).toEqual([]);
}

test("1.2 signing up creates a User with the Account's id and the trimmed name", { tag: '@ac:1.2' }, async ({ page }) => {
	const { email, name } = newAccount();
	await signUp(page, { email, name: `  ${name}  ` });

	const id = await accountId(email);
	expect(id).toBeDefined();
	const { data, error } = await db.from('users').select('id, name').eq('id', id!);
	if (error) throw error;
	expect(data).toEqual([{ id, name }]);
});

test('1.3 a blank name is refused and nothing is created', { tag: '@ac:1.3' }, async ({ page }) => {
	const account = { ...newAccount(), name: '   ' };
	await submit(page, { ...account, password: PASSWORD });

	await expect(page.getByText('Name cannot be empty.')).toBeVisible();
	await expectNothingCreated(account);
});

test('1.4 a name of 81 characters is refused and nothing is created', { tag: '@ac:1.4' }, async ({ page }) => {
	const { email, name } = newAccount();
	const account = { email, name: name.padEnd(81, 'x') };
	await submit(page, { ...account, password: PASSWORD });

	await expect(page.getByText('Name must be at most 80 characters.')).toBeVisible();
	await expectNothingCreated(account);
});

test('1.5 a password of 5 characters is refused and nothing is created', { tag: '@ac:1.5' }, async ({ page }) => {
	const account = newAccount();
	await submit(page, { ...account, password: '12345' });

	await expect(page.getByText('Password must be at least 6 characters.')).toBeVisible();
	await expectNothingCreated(account);
});

import { expect, test } from './ac-tags.ts';
import { waitForHydration } from './account.ts';
import { logInAsNewUser } from './seed.ts';

const annotation = { type: 'no-ac', description: 'no story has an AC for tying an error to its field' };

test('sign-up describes a field by its error', { annotation }, async ({ page }) => {
	await page.goto('/signup');
	await waitForHydration(page);
	const name = page.getByLabel('Name');
	const email = page.getByLabel('Email');
	await expect(name).not.toHaveAttribute('aria-describedby');

	await email.fill('someone@example.test');
	await page.getByLabel('Password', { exact: true }).fill('password123');
	await name.fill('   ');
	await page.getByRole('button', { name: 'Sign up' }).click();

	await expect(name).toHaveAccessibleDescription('Name cannot be empty.');
	await expect(email).not.toHaveAttribute('aria-describedby');
});

test('log-in describes both fields by the error', { annotation }, async ({ page }) => {
	await page.goto('/login');
	await waitForHydration(page);
	const email = page.getByLabel('Email');
	const password = page.getByLabel('Password', { exact: true });
	await expect(email).not.toHaveAttribute('aria-describedby');
	await expect(password).not.toHaveAttribute('aria-describedby');

	await email.fill(`e2e-${crypto.randomUUID()}@example.test`);
	await password.fill('wrong-password');
	await page.getByRole('button', { name: 'Log in' }).click();

	await expect(email).toHaveAccessibleDescription('Incorrect email or password.');
	await expect(password).toHaveAccessibleDescription('Incorrect email or password.');
});

test('the account page describes the name by its error', { annotation }, async ({ page }) => {
	await logInAsNewUser(page);
	await page.goto('/account');
	await waitForHydration(page);
	const name = page.getByLabel('Name');
	await expect(name).not.toHaveAttribute('aria-describedby');

	await name.fill('   ');
	await page.getByRole('button', { name: 'Save name' }).click();

	await expect(name).toHaveAccessibleDescription('Name cannot be empty.');
});

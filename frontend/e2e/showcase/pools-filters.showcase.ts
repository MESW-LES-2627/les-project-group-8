import { expect } from '@playwright/test';
import { logInAsNewUser } from '../seed.ts';
import { open, seedClosedPool, seedOpenPool, test } from './showcase.ts';

test('Pools list filters', async ({ page }) => {
	// The type-aheads search every file's Users, so this name, and what is typed, match no other User.
	const name = 'Ana Souza';
	const typed = 'Ana So';
	const ana = await logInAsNewUser(page, name);
	await seedOpenPool(ana.id);
	await seedClosedPool(ana.id);
	await open(page, '/');

	const list = page.getByRole('region', { name: 'Pools list' });
	const option = page.getByRole('checkbox', { name, exact: true });

	const createdBy = page.getByRole('combobox', { name: 'Created by' });
	await createdBy.click();
	await page.getByRole('searchbox', { name: 'Filter Users' }).fill(typed);
	await expect(option).toBeVisible();
	await expect.soft(list).toHaveScreenshot('created-by-suggestions.png');
	await option.click();
	await expect(page).toHaveURL(/creator=/);
	await expect(createdBy).toHaveText(name);
	await createdBy.click();
	await expect(option).toBeChecked();
	await expect.soft(list).toHaveScreenshot('created-by-selected.png');
	await page.getByRole('button', { name: 'Clear Created by filter' }).click();
	await expect(page).not.toHaveURL(/creator=/);

	const member = page.getByRole('combobox', { name: 'Member' });
	await member.click();
	await page.getByRole('dialog', { name: 'Member options' }).getByRole('searchbox').fill(typed);
	await expect(option).toBeVisible();
	await expect.soft(list).toHaveScreenshot('member-suggestions.png');
	await option.click();
	await expect(page).toHaveURL(/member=/);
	await expect(member).toHaveText(name);
	await member.click();
	await expect(option).toBeChecked();
	await expect.soft(list).toHaveScreenshot('member-selected.png');
});

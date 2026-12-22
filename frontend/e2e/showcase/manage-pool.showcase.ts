import { expect, type Page } from '@playwright/test';
import { WINNER } from '../pool.ts';
import { logInAsNewUser, seedBet, seedPool } from '../seed.ts';
import { ANA, open, screen, seedClosedPool, seedOpenPool, test } from './showcase.ts';

const manage = (page: Page) => page.getByRole('region', { name: 'Manage pool' });

async function captureEdit(page: Page, name: string): Promise<void> {
	await manage(page).getByRole('button', { name: 'Edit pool' }).click();
	const form = manage(page).getByRole('form', { name: 'Edit pool details' });
	await expect(form).toBeVisible();
	await expect.soft(manage(page)).toHaveScreenshot(name);
	await form.getByRole('button', { name: 'Cancel' }).click();
}

test('manage an open Pool', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await screen(page, `${await seedOpenPool(ana.id)}/manage`, 'manage-pool-open.png');
	await captureEdit(page, 'edit-pool-open.png');

	await manage(page).getByRole('button', { name: 'Lock picks now' }).click();
	const lock = manage(page).getByRole('form', { name: 'Lock picks now?' });
	await expect(lock).toBeVisible();
	await expect.soft(page).toHaveScreenshot('lock-picks-confirmation.png', { fullPage: true });
	await lock.getByRole('button', { name: 'Cancel' }).click();

	await manage(page).getByRole('button', { name: 'Close picking now' }).click();
	const close = manage(page).getByRole('form', { name: 'Close picking now?' });
	await expect(close).toBeVisible();
	await expect.soft(page).toHaveScreenshot('close-picking-confirmation.png', { fullPage: true });
	await close.getByRole('button', { name: 'Cancel' }).click();

	await manage(page).getByRole('button', { name: 'Delete pool', exact: true }).click();
	await expect
		.soft(manage(page).getByRole('form', { name: 'Confirm pool deletion' }))
		.toHaveScreenshot('delete-pool-confirmation.png');
});

test('manage a closed Pool', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	await screen(page, `${await seedClosedPool(ana.id)}/manage`, 'manage-pool-closed.png');
	await captureEdit(page, 'edit-pool-closed.png');
});

test('reveal a closed Pool early', async ({ page }) => {
	const ana = await logInAsNewUser(page, ANA);
	const poolId = await seedPool(ana.id, {
		name: 'Hidden results',
		description: 'Revealed early by the Creator.',
		deadline: '2026-05-31T12:00:00Z',
		revealAt: '2030-06-15T13:30:00Z'
	});
	await seedBet(poolId, WINNER.options, WINNER.statement);
	await open(page, `/pools/${poolId}/manage`);
	await manage(page).getByRole('button', { name: 'Reveal now' }).click();
	await expect(manage(page).getByRole('form', { name: 'Reveal now?' })).toBeVisible();
	await expect.soft(page).toHaveScreenshot('reveal-now-confirmation.png', { fullPage: true });
});

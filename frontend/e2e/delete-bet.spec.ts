import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { logIn, PASSWORD, waitForHydration } from './account.ts';
import { betCard } from './pool.ts';
import { resolve, seedBet, seedPick, seedPool, seedUser } from './seed.ts';

// Playwright only accepts a local Supabase URL. The secret client checks the cascade in the test database.
declare const process: { env: Record<string, string | undefined> };
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
	auth: { persistSession: false }
});
const statement = 'Who wins?';
const confirmLabel = 'Confirm bet deletion';

async function setupBet({ closed = false } = {}) {
	const creator = await seedUser();
	const member = await seedUser();
	const poolId = await seedPool(creator.id, { deadlineInMs: closed ? -60_000 : 3_600_000 });
	const bet = await seedBet(poolId, ['Home', 'Away']);
	await seedPick(bet, member.id, 'Home');
	return { creator, member, bet, path: `/pools/${poolId}` };
}

async function openAs(page: Page, path: string, email: string) {
	await page.goto('/login');
	await logIn(page, email);
	await page.waitForURL('/');
	await page.goto(path);
	await waitForHydration(page);
}

async function deleteViaApi(page: Page, betId: string, email: string) {
	const auth = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
		auth: { persistSession: false }
	});
	const { data, error } = await auth.auth.signInWithPassword({ email, password: PASSWORD });
	if (error) throw error;
	return page.request.delete(`http://127.0.0.1:5002/api/bets/${betId}`, {
		headers: { Authorization: `Bearer ${data.session!.access_token}` }
	});
}

for (const closed of [false, true]) {
	const state = closed ? 'closed' : 'open';

	test(`51.1 the confirm step shows the Pick count while the Pool is ${state}`, async ({ page }) => {
		const { creator, path } = await setupBet({ closed });
		await openAs(page, path, creator.email);
		const card = betCard(page, statement);
		await card.getByRole('button', { name: 'Delete bet' }).click();
		await expect(card.getByRole('form', { name: confirmLabel })).toContainText('This will delete the bet and 1 pick.');
	});

	test(`51.2 confirming removes the Bet, Outcomes and Picks while the Pool is ${state}`, async ({ page }) => {
		const { creator, bet, path } = await setupBet({ closed });
		await openAs(page, path, creator.email);
		const card = betCard(page, statement);
		await card.getByRole('button', { name: 'Delete bet' }).click();
		await card.getByRole('button', { name: 'Confirm deletion' }).click();
		await expect(page.getByRole('status').filter({ hasText: 'Bet deleted.' })).toBeVisible();
		await expect(card).toHaveCount(0);

		for (const table of ['bets', 'outcomes', 'picks']) {
			const rows = await db.from(table).select('id').eq(table === 'bets' ? 'id' : 'bet_id', bet.id);
			expect(rows.error).toBeNull();
			expect(rows.data).toEqual([]);
		}
	});
}

test('51.3 cancelling leaves the Bet and its Picks in place', async ({ page }) => {
	const { creator, path } = await setupBet();
	await openAs(page, path, creator.email);
	const card = betCard(page, statement);
	await card.getByRole('button', { name: 'Delete bet' }).click();
	await card.getByRole('button', { name: 'Cancel' }).click();
	await expect(card.getByRole('form', { name: confirmLabel })).toHaveCount(0);
	await page.reload();
	await waitForHydration(page);
	await card.getByRole('button', { name: 'Delete bet' }).click();
	await expect(card.getByRole('form', { name: confirmLabel })).toContainText('This will delete the bet and 1 pick.');
});

test('51.4 a resolved Bet has no Delete button and the API returns 409', async ({ page }) => {
	const { creator, bet, path } = await setupBet({ closed: true });
	await resolve(bet, 'Home');
	await openAs(page, path, creator.email);
	const card = betCard(page, statement);
	await expect(card).toBeVisible();
	await expect(card.getByRole('button', { name: 'Delete bet' })).toHaveCount(0);
	const response = await deleteViaApi(page, bet.id, creator.email);
	expect(response.status()).toBe(409);
	expect(await response.json()).toEqual({ error: 'This bet is already resolved.' });
});

test('51.5 the API returns 403 when a non-Creator tries to delete a Bet', async ({ page }) => {
	const { member, bet, path } = await setupBet();
	await openAs(page, path, member.email);
	const card = betCard(page, statement);
	await expect(card).toBeVisible();
	await expect(card.getByRole('button', { name: 'Delete bet' })).toHaveCount(0);
	const response = await deleteViaApi(page, bet.id, member.email);
	expect(response.status()).toBe(403);
	expect(await response.json()).toEqual({ error: "Only the pool's creator can delete its bets." });
});

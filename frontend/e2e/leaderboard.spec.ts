import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { PASSWORD, logIn, newAccount } from './account.ts';

// Until Resolution has a UI (#73), setup writes the passed deadline, Picks and winning Outcomes
// straight to the database; the browser only reads. playwright.config.ts refuses a non-local
// SUPABASE_URL, so this secret key is always the throwaway stack's (ADR 0005).
declare const process: { env: Record<string, string | undefined> }; // no @types/node here
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
	auth: { persistSession: false }
});

/** Throws on a failed write, so a broken setup fails here rather than as a wrong Leaderboard. */
async function write<T>(query: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
	const { data, error } = await query;
	if (error) throw error;
	return data!;
}

/** Creates a User through Supabase Auth; the sign-up trigger adds the User row. */
async function seedUser(): Promise<{ id: string; email: string; name: string }> {
	const { email, name } = newAccount();
	const { user } = await write<{ user: { id: string } | null }>(
		db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { name } })
	);
	return { id: user!.id, email, name };
}

/** A Pool whose deadline passed yesterday, or is `deadlineInMs` from now. */
async function seedPool(creatorId: string, deadlineInMs = -86_400_000): Promise<string> {
	const [pool] = await write(
		db
			.from('pools')
			.insert({
				name: `Pool ${crypto.randomUUID().slice(0, 8)}`,
				description: '',
				deadline: new Date(Date.now() + deadlineInMs).toISOString(),
				creator_id: creatorId,
				decider_id: creatorId,
				listed: true // readable by anyone, as these ACs were written before US37
			})
			.select('id')
	);
	return pool.id;
}

/** A radio Bet with the given Outcomes; returns each Outcome's id by label. */
async function seedBet(
	poolId: string,
	labels: string[]
): Promise<{ id: string; poolId: string; outcomes: Record<string, string> }> {
	const [bet] = await write(
		db.from('bets').insert({ pool_id: poolId, statement: 'Who wins?', presentation: 'radio' }).select('id')
	);
	const outcomes = await write(
		db
			.from('outcomes')
			.insert(labels.map((label, position) => ({ bet_id: bet.id, label, position })))
			.select('id, label')
	);
	return { id: bet.id, poolId, outcomes: Object.fromEntries(outcomes.map((o) => [o.label, o.id])) };
}

type SeededBet = Awaited<ReturnType<typeof seedBet>>;

/** Only Members pick (US35), so the picker becomes one first; otherwise they'd show as a former Member (US38). */
async function seedPick(bet: SeededBet, userId: string, label: string): Promise<void> {
	await write(
		db
			.from('memberships')
			.upsert({ pool_id: bet.poolId, user_id: userId, status: 'member' }, { onConflict: 'pool_id,user_id', ignoreDuplicates: true })
	);
	await write(db.from('picks').insert({ bet_id: bet.id, user_id: userId, outcome_id: bet.outcomes[label] }));
}

async function resolve(bet: SeededBet, label: string): Promise<void> {
	await write(db.from('bets').update({ winning_outcome_id: bet.outcomes[label] }).eq('id', bet.id));
}

/** Gives a User `wins` winning and `losses` losing resolved Picks on new Bets in the Pool. */
async function seedRecord(poolId: string, userId: string, wins: number, losses: number): Promise<void> {
	for (const label of [...Array(wins).fill('Right'), ...Array(losses).fill('Wrong')]) {
		const bet = await seedBet(poolId, ['Right', 'Wrong']);
		await seedPick(bet, userId, label);
		await resolve(bet, 'Right');
	}
}

async function poolName(poolId: string): Promise<string> {
	const [pool] = await write<{ name: string }[]>(db.from('pools').select('name').eq('id', poolId));
	return pool.name;
}

/** The Wins and Losses cells of the Combined record table. */
function recordValues(page: Page): Promise<string[]> {
	return page
		.getByRole('table', { name: 'Combined record' })
		.locator('tbody td')
		.evaluateAll((cells) => cells.map((cell) => cell.textContent!.trim()));
}

/** Submits the Pool selection and waits for the document with the expected Pools. */
async function showRecord(
	page: Page,
	selectedPools: number | ((count: number) => boolean)
): Promise<void> {
	await page.getByRole('button', { name: 'Show record' }).click();
	await page.waitForURL((url) => {
		const count = url.searchParams.getAll('pool').length;
		return typeof selectedPools === 'number' ? count === selectedPools : selectedPools(count);
	});
	await page.waitForLoadState('networkidle');
}

async function openPoolAs(page: Page, email: string, poolId: string): Promise<void> {
	await page.goto('/login');
	await logIn(page, email);
	await page.waitForURL('/');
	await page.goto(`/pools/${poolId}`);
}

/** Opens a User's combined Record from their row in the closed Pool's Leaderboard. */
async function openRecordFromLeaderboard(page: Page, name: string): Promise<void> {
	await page
		.getByRole('region', { name: 'Leaderboard' })
		.getByRole('link', { name, exact: true })
		.click();
}

/** Each Leaderboard row as [rank, participant, wins, losses]. */
function leaderboardRows(page: Page): Promise<string[][]> {
	return page
		.getByRole('region', { name: 'Leaderboard' })
		.locator('tbody tr')
		.evaluateAll((rows) => rows.map((row) => [...row.children].map((cell) => cell.textContent!.trim())));
}

test('after the deadline, a User sees every Record, ranked by wins then fewer losses, with ties sharing a rank (24.1, 31.1–31.3)', async ({
	page
}) => {
	const [top, tiedA, tiedB, viewer] = await Promise.all([seedUser(), seedUser(), seedUser(), seedUser()]);
	const poolId = await seedPool(top.id);
	const derby = await seedBet(poolId, ['Home', 'Away']);
	const goals = await seedBet(poolId, ['Yes', 'No']);
	await Promise.all([
		seedPick(derby, top.id, 'Home'),
		seedPick(goals, top.id, 'Yes'),
		seedPick(derby, tiedA.id, 'Home'),
		seedPick(derby, tiedB.id, 'Home'),
		seedPick(derby, viewer.id, 'Home'),
		seedPick(goals, viewer.id, 'No')
	]);
	await Promise.all([resolve(derby, 'Home'), resolve(goals, 'Yes')]);

	await openPoolAs(page, viewer.email, poolId);

	const rows = await leaderboardRows(page);
	expect(rows[0]).toEqual(['1', top.name, '2', '0']);
	// Equal Records share rank 2 in either order; the next rank is 4, not 3.
	expect(rows.slice(1, 3)).toEqual(
		expect.arrayContaining([
			['2', tiedA.name, '1', '0'],
			['2', tiedB.name, '1', '0']
		])
	);
	expect(rows[3]).toEqual(['4', `${viewer.name} (you)`, '1', '1']);
	expect(rows).toHaveLength(4);
});

test('after the deadline, a Pool with no Picks shows an empty Leaderboard (31.4)', async ({ page }) => {
	const viewer = await seedUser();
	const poolId = await seedPool(viewer.id);
	await resolve(await seedBet(poolId, ['Home', 'Away']), 'Home');

	await openPoolAs(page, viewer.email, poolId);

	const leaderboard = page.getByRole('region', { name: 'Leaderboard' });
	await expect(leaderboard.getByText('No picks in this pool yet.')).toBeVisible();
	await expect(leaderboard.getByRole('table')).toBeHidden();
});

test('before the deadline, a Pool with Picks shows no Leaderboard (31.6)', async ({ page }) => {
	const viewer = await seedUser();
	const poolId = await seedPool(viewer.id, 86_400_000);
	await seedPick(await seedBet(poolId, ['Home', 'Away']), viewer.id, 'Home');

	await openPoolAs(page, viewer.email, poolId);

	await expect(page.getByRole('heading', { name: 'Bets' })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Leaderboard' })).toHaveCount(0);
});

test('a User combines a Record over selected Pools, removes one and sees no aggregate without Pools (32.1, 32.5, 32.6)', async ({
	page
}) => {
	const viewer = await seedUser();
	const [poolA, poolB, poolC, openPool] = await Promise.all([
		seedPool(viewer.id),
		seedPool(viewer.id),
		seedPool(viewer.id),
		seedPool(viewer.id, 86_400_000)
	]);
	const [nameA, nameB, nameC, openName] = await Promise.all([
		poolName(poolA),
		poolName(poolB),
		poolName(poolC),
		poolName(openPool)
	]);
	await seedRecord(poolA, viewer.id, 2, 1);
	await seedRecord(poolB, viewer.id, 1, 2);
	await seedRecord(poolC, viewer.id, 7, 0);

	// The combined-record view starts from the User's row in a closed Pool's Leaderboard.
	await openPoolAs(page, viewer.email, poolA);
	await openRecordFromLeaderboard(page, viewer.name);
	const record = page.getByRole('region', { name: `${viewer.name}'s record` });
	const poolPicker = page.getByRole('button', { name: /Pools? selected|Select Pools/ });
	await expect(record).toBeVisible();
	expect(await recordValues(page)).toEqual(['2', '1']);
	await expect(record.getByText(`Selected pools: ${nameA}`)).toBeVisible();

	await poolPicker.click();
	await expect(page.getByRole('checkbox', { name: openName })).toHaveCount(0);
	await page.getByRole('checkbox', { name: nameB }).check();
	await showRecord(page, 2);
	const selectedPools = record.getByText(/^Selected pools: /);
	await expect(selectedPools).toContainText(nameA);
	await expect(selectedPools).toContainText(nameB);
	expect(await recordValues(page)).toEqual(['3', '3']);

	await page.getByRole('checkbox', { name: nameB }).uncheck();
	await showRecord(page, 1);
	await expect(selectedPools).toContainText(nameA);
	await expect(selectedPools).not.toContainText(nameB);
	expect(await recordValues(page)).toEqual(['2', '1']);

	await page.getByRole('checkbox', { name: nameA }).uncheck();
	await showRecord(page, 0);
	await expect(page.getByText('Select at least one Pool to see a combined Record.')).toBeVisible();
	await expect(page.getByRole('table', { name: 'Combined record' })).toHaveCount(0);

	// Select all covers every closed Pool in the shared database, and only those.
	await page.getByRole('button', { name: 'Select all' }).click();
	await expect(page.getByRole('checkbox', { name: nameA })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: nameB })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: nameC })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: openName })).toHaveCount(0);
	await showRecord(page, (count) => count >= 3);
	await expect(selectedPools).toContainText(nameA);
	await expect(selectedPools).toContainText(nameB);
	await expect(selectedPools).toContainText(nameC);
	expect(await recordValues(page)).toEqual(['10', '3']);
});

test('a User with no resolved Picks sees 0 wins and 0 losses (32.3)', async ({ page }) => {
	const viewer = await seedUser();
	const poolId = await seedPool(viewer.id);
	await seedPick(await seedBet(poolId, ['Home', 'Away']), viewer.id, 'Home'); // unresolved

	await openPoolAs(page, viewer.email, poolId);
	await openRecordFromLeaderboard(page, viewer.name);

	await expect(page.getByRole('region', { name: `${viewer.name}'s record` })).toBeVisible();
	expect(await recordValues(page)).toEqual(['0', '0']);
});

test('a Pool still before its deadline is rejected with an explanation and no Record (32.7)', async ({ page }) => {
	const viewer = await seedUser();
	const poolId = await seedPool(viewer.id, 86_400_000);
	const name = await poolName(poolId);
	await seedPick(await seedBet(poolId, ['Home', 'Away']), viewer.id, 'Home');

	// An open Pool has no Leaderboard row to start from, so request it directly.
	await page.goto(`/record/${viewer.id}?pool=${poolId}`);

	await expect(page.getByRole('alert')).toHaveText(
		`Pool '${name}' is still open; its Record is not available before its deadline.`
	);
	await expect(page.getByRole('table', { name: 'Combined record' })).toHaveCount(0);
});

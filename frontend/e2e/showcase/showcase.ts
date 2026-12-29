import { expect, test as base, type Page } from '@playwright/test';
import { waitForHydration } from '../account.ts';
import { GOALS, SCORER, WINNER } from '../pool.ts';
import { resolve, resolveText, seedBet, seedJoinRequest, seedPick, seedPool, seedTextBet, seedTextPick, seedUser } from '../seed.ts';

// One file per screen, `<screen>.showcase.ts`: screenshots.yml pairs the base's and the PR's images by
// snapshot name, so a name belongs to one file only. The files run in parallel against one database: a
// test seeds its own Users and Pools, and shows only rows it seeded (ADR 0019).
// Fixed names, fixed deadlines, a frozen browser clock and one zone: two runs of the same code give
// identical images. `page.clock` does not freeze Postgres `now()`, so a time the server stamps and the
// UI shows is seeded too.
export const test = base.extend({
	// Set here, not with test.use() or test.beforeEach(): a helper module's calls to those reach only one importing file.
	timezoneId: 'UTC',
	locale: 'en-US',
	page: async ({ page }, use) => {
		await page.clock.setFixedTime(new Date('2026-06-01T12:00:00Z'));
		// Google Fonts answers about 1 request in 30 with other font files (/l/font?kit=…), whose text is up to
		// a pixel off. Every test asks again, in a browser context of its own, so ask until it is the usual ones.
		await page.route('https://fonts.googleapis.com/**', async (route) => {
			let response = await route.fetch();
			for (let tries = 1; tries < 5 && (await response.text()).includes('/l/font?'); tries++) response = await route.fetch();
			await route.fulfill({ response });
		});
		await use(page);
	}
});

// Names only: seedUser gives each its own email.
export const ANA = 'Ana Silva';
const BEN = 'Ben Costa';
const CLEO = 'Cleo Dias';

export async function open(page: Page, path: string): Promise<void> {
	await page.goto(path);
	await waitForHydration(page);
}

/** Opens `path` and captures the whole page. */
export async function screen(page: Page, path: string, name: string): Promise<void> {
	await open(page, path);
	await expect.soft(page).toHaveScreenshot(name, { fullPage: true });
}

async function seedBets(poolId: string) {
	return {
		winner: await seedBet(poolId, WINNER.options, WINNER.statement),
		goals: await seedBet(poolId, GOALS.options, GOALS.statement, 'dropdown'),
		scorer: await seedTextBet(poolId, SCORER)
	};
}

type Bets = Awaited<ReturnType<typeof seedBets>>;

async function seedPicks(bets: Bets, userId: string, winner: string, goals: string, scorer: string): Promise<void> {
	await seedPick(bets.winner, userId, winner);
	await seedPick(bets.goals, userId, goals);
	await seedTextPick(bets.scorer, userId, scorer);
}

/** The Creator's open Pool, with their Picks and Ben's pending Join request; returns its path. */
export async function seedOpenPool(creatorId: string): Promise<string> {
	const poolId = await seedPool(creatorId, {
		name: 'Weekend derby',
		description: 'Saturday’s derby, before kick-off.',
		// shortcut: the server judges deadlines by its real clock, so the open Pool closes in 2030; move it on before then.
		deadline: '2030-06-15T12:30:00Z'
	});
	await seedPicks(await seedBets(poolId), creatorId, 'Home', '2–3', 'Silva');
	await seedJoinRequest(poolId, (await seedUser(BEN)).id, '2026-06-01T11:30:00Z');
	return `/pools/${poolId}`;
}

/** The Creator's closed Pool, with their, Ben's and Cleo's Picks, resolved unless asked; returns its path. */
export async function seedClosedPool(creatorId: string, { resolved = true } = {}): Promise<string> {
	const poolId = await seedPool(creatorId, {
		name: 'Cup final',
		description: 'Last season’s final.',
		deadline: '2026-05-31T12:00:00Z'
	});
	const bets = await seedBets(poolId);
	// Once resolved: the Creator 3–0, Ben 1–2, Cleo 0–3, so no tie leaves the order to chance.
	await seedPicks(bets, creatorId, 'Home', '2–3', 'Silva');
	await seedPicks(bets, (await seedUser(BEN)).id, 'Home', '0–1', 'Costa');
	await seedPicks(bets, (await seedUser(CLEO)).id, 'Away', '4 or more', 'Dias');
	if (resolved) {
		await resolve(bets.winner, 'Home');
		await resolve(bets.goals, '2–3');
		await resolveText(bets.scorer, [creatorId]);
	}
	return `/pools/${poolId}`;
}

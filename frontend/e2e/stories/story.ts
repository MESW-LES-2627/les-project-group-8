import { test as base, type Browser, type BrowserContextOptions, type Locator, type Page } from '@playwright/test';
import { waitForHydration } from '../account.ts';
import { addBet, createPool, GOALS, WINNER, type NewBet } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';

// One file per Done user story with a UI, `USn.story.ts`, with one test titled `USn …`: stories.yml turns
// each recording into stories/USn.gif. Obsolete and Later stories get none. Only the page from `record()`
// is filmed; setup by other Users happens off camera, in contexts of their own.
// The files run in parallel against one database: a story creates its own Users and Pools, and where
// Home's Explore list is on camera, it opens it searching for a word only its own Pools' names have.
export const test = base.extend<{ record: (options?: BrowserContextOptions) => Promise<Page> }>({
	// Set here, not with test.use() or test.describe.configure(): a helper module's calls to those reach only one importing file.
	launchOptions: [{ slowMo: 150 }, { scope: 'worker' }], // slow enough for a viewer to follow
	record: async ({ browser }, use, testInfo) => {
		testInfo.setTimeout(120_000);
		let page: Page | undefined;
		await use(async (options) => {
			const context = await browser.newContext({ ...options, recordVideo: { dir: testInfo.outputPath('video') } });
			page = await context.newPage();
			return page;
		});
		if (!page) return;
		if (testInfo.status !== 'passed') return await page.context().close(); // a failed story stays out of the gallery
		await page.waitForTimeout(1500); // the GIF lingers on the end state before it loops
		await page.context().close();
		await page.video()!.saveAs(`stories/${testInfo.title}.webm`);
	}
});

/** Fixed names, and emails unique to the story, since the story files run in parallel against one database. */
export function people() {
	const id = test.info().title.split(' ')[0].toLowerCase();
	const person = (first: string, name: string) => ({ email: `${first}.${id}@example.test`, name });
	return { ana: person('ana', 'Ana Silva'), ben: person('ben', 'Ben Costa'), cleo: person('cleo', 'Cleo Dias') };
}

/** Runs `act` as a signed-up `account` in a browser of its own, off camera. */
export async function offCamera(browser: Browser, account: { email: string; name: string }, act: (page: Page) => Promise<void>) {
	const context = await browser.newContext();
	const page = await context.newPage();
	await logInAsNewUser(page, account);
	await act(page);
	await context.close();
}

/** Creates a Pool with `bets` and returns its path. */
export async function poolWith(page: Page, name: string, bets: NewBet[] = [WINNER, GOALS]): Promise<string> {
	const path = await createPool(page, name, 'Saturday’s derby, before kick-off.');
	for (const bet of bets) await addBet(page, bet);
	return path;
}

/** Scrolls the Leaderboard into view, so the recording ends on it, and returns it. */
export async function leaderboard(page: Page) {
	const region = page.getByRole('region', { name: 'Leaderboard' });
	await region.scrollIntoViewIfNeeded();
	return region;
}

export const row = (region: Locator, name: string) =>
	region.getByRole('row').filter({ has: region.page().getByRole('rowheader', { name, exact: true }) });

// The bar of the winning Outcome in "Everyone's picks", which lists who picked it.
export const winningBar = (scope: Page | Locator) =>
	scope.getByRole('region', { name: "Everyone's picks" }).getByRole('listitem').filter({ hasText: 'Winner' });

export async function open(page: Page, path: string): Promise<void> {
	await page.goto(path);
	await waitForHydration(page);
}

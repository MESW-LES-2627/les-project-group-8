import { expect, test } from './ac-tags.ts';
import type { Locator, Page } from '@playwright/test';
import { NAME_MAX } from '../src/lib/account.ts';
import { PRODUCT_NAME } from '../src/lib/site.ts';
import { waitForHydration } from './account.ts';
import { logInAsNewUser, resolve, seedBet, seedPick, seedPool, seedUser } from './seed.ts';

const PHONE_WIDTH = 375;

test.use({ viewport: { width: PHONE_WIDTH, height: 667 } });

// The longest name a User may have, with nowhere to break: the widest a row can get.
const LONG_NAME = 'W'.repeat(NAME_MAX);

const noAc = { annotation: { type: 'no-ac', description: '#297: no story has an AC for phone-width layout' } };

async function expectNoPageScroll(page: Page): Promise<void> {
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE_WIDTH);
}

/** Opens the header's menu and checks each control is wholly on screen and takes a click. */
async function expectHeaderUsable(page: Page, controls: (header: Locator) => Locator[]): Promise<void> {
	const header = page.getByRole('banner');
	await waitForHydration(page);
	await header.getByRole('button', { name: 'Toggle menu' }).click();
	for (const control of [
		header.getByRole('link', { name: PRODUCT_NAME }),
		header.getByRole('link', { name: 'New pool' }),
		...controls(header)
	]) {
		await expect(control).toBeInViewport({ ratio: 1 });
		await control.click({ trial: true });
	}
	await expectNoPageScroll(page);
}

test(`at ${PHONE_WIDTH} px, every header link is usable when logged out`, noAc, async ({ page }) => {
	await page.goto('/');
	await expectHeaderUsable(page, (header) =>
		['Explore', 'My pools', 'Log in', 'Sign up'].map((name) => header.getByRole('link', { name }))
	);
});

test(`at ${PHONE_WIDTH} px, every header link is usable when logged in`, noAc, async ({ page }) => {
	await logInAsNewUser(page, LONG_NAME);
	await expectHeaderUsable(page, (header) => [
		...['Explore', 'My Pools', LONG_NAME].map((name) => header.getByRole('link', { name })),
		header.getByRole('button', { name: 'Log out' })
	]);
});

test(`at ${PHONE_WIDTH} px, a wide Leaderboard scrolls inside its container, not the page`, noAc, async ({ page }) => {
	const [creator, long] = await Promise.all([seedUser(), seedUser(LONG_NAME)]);
	const poolId = await seedPool(creator.id);
	const bet = await seedBet(poolId, ['Home', 'Away']);
	await seedPick(bet, long.id, 'Home');
	await resolve(bet, 'Home');

	await page.goto(`/pools/${poolId}`);

	const losses = page.getByRole('region', { name: 'Leaderboard' }).getByRole('columnheader', { name: 'Losses' });
	await expect(losses).not.toBeInViewport();
	// A real wheel gesture: unlike scrollIntoView, it cannot move an `overflow: hidden` container.
	await page.getByRole('rowheader', { name: LONG_NAME }).hover({ position: { x: 5, y: 5 } });
	await page.mouse.wheel(2000, 0);
	await expect(losses).toBeInViewport({ ratio: 1 });
	await expectNoPageScroll(page);
});

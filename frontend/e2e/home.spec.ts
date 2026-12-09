import { expect, test, type Browser, type Page } from '@playwright/test';
import { signUp, waitForHydration } from './account.ts';
import { closePool, createPool, join } from './pool.ts';

// US39: See My Pools and Explore on home. Every test shares one database, so each checks only its own Pools.

async function person(browser: Browser): Promise<Page> {
	const page = await (await browser.newContext()).newPage();
	await signUp(page);
	return page;
}

const unique = (prefix: string) => `${prefix} ${crypto.randomUUID().slice(0, 8)}`;

/** Ana created an open listed Pool and a closed unlisted one, and joined Ben's unlisted Pool; Ben also has a listed one. */
async function pools(browser: Browser) {
	const names = {
		anaOpen: unique('Ana open'),
		anaClosed: unique('Ana closed'),
		benSecret: unique('Ben secret'),
		benListed: unique('Ben listed')
	};
	const ben = await person(browser);
	const benSecret = await createPool(ben, names.benSecret, '', { listed: false });
	await createPool(ben, names.benListed, '', { listed: true });
	const ana = await person(browser);
	await join(ana, benSecret);
	await closePool(await createPool(ana, names.anaClosed, '', { listed: false }));
	await createPool(ana, names.anaOpen, '', { listed: true });
	return { ana, names };
}

async function open(page: Page, path: string): Promise<void> {
	await page.goto(path);
	await waitForHydration(page);
}

async function pick(page: Page, group: string, choice: string): Promise<void> {
	const link = page.getByRole('navigation', { name: group }).getByRole('link', { name: choice, exact: true });
	await link.click();
	// The choice is marked current once the new list renders; `shown` counts without retrying.
	await expect(link).toHaveAttribute('aria-current', /^(page|true)$/);
}

/** Which of `names` the list shows, in their given order. */
async function shown(page: Page, names: string[]): Promise<string[]> {
	const visible: string[] = [];
	for (const name of names) {
		if (await page.getByRole('heading', { name, exact: true, level: 2 }).count()) visible.push(name);
	}
	return visible;
}

test('39.1, 39.5 My Pools opens first, with the Pools I created or joined, filtered by role', async ({ browser }) => {
	const { ana, names } = await pools(browser);
	const all = Object.values(names);
	await open(ana, '/');
	await expect(ana.getByRole('link', { name: 'My Pools' })).toHaveAttribute('aria-current', 'page');
	await expect(ana.getByRole('heading', { name: names.anaOpen, level: 2 })).toBeVisible();
	expect(await shown(ana, all)).toEqual([names.anaOpen, names.anaClosed, names.benSecret]);

	await pick(ana, 'Role', 'Created by me');
	await expect(ana.getByRole('heading', { name: names.benSecret, level: 2 })).toHaveCount(0);
	expect(await shown(ana, all)).toEqual([names.anaOpen, names.anaClosed]);

	await pick(ana, 'Role', 'Joined');
	await expect(ana.getByRole('heading', { name: names.benSecret, level: 2 })).toBeVisible();
	expect(await shown(ana, all)).toEqual([names.benSecret]);
});

test('39.2, 39.3 Explore holds listed Pools only, and is all a logged-out visitor sees', async ({ browser, page }) => {
	const { ana, names } = await pools(browser);
	const all = Object.values(names);
	await open(ana, '/');
	await pick(ana, 'Pool tabs', 'Explore');
	await expect(ana.getByRole('heading', { name: names.benListed, level: 2 })).toBeVisible();
	expect(await shown(ana, all)).toEqual([names.anaOpen, names.benListed]);

	await open(page, '/');
	await expect(page.getByRole('heading', { name: names.benListed, level: 2 })).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Pool tabs' })).toHaveCount(0);
	expect(await shown(page, all)).toEqual([names.anaOpen, names.benListed]);
});

test('39.4 Open, Closed and All filter either tab, and survive a reload', async ({ browser }) => {
	const { ana, names } = await pools(browser);
	const all = Object.values(names);
	await open(ana, '/');
	await pick(ana, 'Status', 'Closed');
	await expect(ana.getByRole('heading', { name: names.anaOpen, level: 2 })).toHaveCount(0);
	expect(await shown(ana, all)).toEqual([names.anaClosed]);
	await ana.reload();
	await waitForHydration(ana);
	await expect(ana.getByRole('link', { name: 'Closed', exact: true })).toHaveAttribute('aria-current', 'true');
	expect(await shown(ana, all)).toEqual([names.anaClosed]);

	await pick(ana, 'Status', 'Open');
	await expect(ana.getByRole('heading', { name: names.anaClosed, level: 2 })).toHaveCount(0);
	expect(await shown(ana, all)).toEqual([names.anaOpen, names.benSecret]);

	await pick(ana, 'Pool tabs', 'Explore');
	await expect(ana.getByRole('heading', { name: names.benListed, level: 2 })).toBeVisible();
	await expect(ana.getByRole('link', { name: 'Open', exact: true })).toHaveAttribute('aria-current', 'true');
	expect(await shown(ana, all)).toEqual([names.anaOpen, names.benListed]);
});

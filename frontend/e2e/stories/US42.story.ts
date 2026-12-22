import { expect } from '@playwright/test';
import { createPool, join } from '../pool.ts';
import { offCamera, open, test } from './story.ts';

test('US42 Filter Pools by Member', async ({ record, browser }) => {
	// Not US41's names: the filter lists every User in the shared database.
	const marta = { email: 'marta.us42@example.test', name: 'Marta Nunes' };
	const rui = { email: 'rui.us42@example.test', name: 'Rui Almeida' };
	const cleo = { email: 'cleo.us42@example.test', name: 'Cleo Ramos' };
	const martaPoolName = 'Marta’s regatta';
	let martaPool = '';
	await offCamera(browser, marta, async (other) => {
		martaPool = await createPool(other, martaPoolName, 'The pool Rui plays in.', { listed: true });
	});
	await offCamera(browser, rui, async (other) => {
		await join(other, martaPool);
		await createPool(other, 'Rui’s regatta', 'The pool Rui runs.', { listed: true });
	});
	await offCamera(browser, cleo, async (other) => {
		await createPool(other, 'Cleo’s regatta', 'The pool Rui does not play in.', { listed: true });
	});
	const page = await record();
	await open(page, '/?name=regatta');
	const member = page.getByRole('combobox', { name: 'Member' });
	const memberOptions = page.getByRole('dialog', { name: 'Member options' });
	await member.click();
	await memberOptions.getByRole('searchbox').fill('rui');
	await memberOptions.getByRole('checkbox', { name: rui.name, exact: true }).click();
	await page.waitForURL((url) => url.searchParams.get('memberName') === rui.name);
	await expect(page.getByRole('heading', { name: martaPoolName, exact: true, level: 2 })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Rui’s regatta', exact: true, level: 2 })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Cleo’s regatta', exact: true, level: 2 })).toHaveCount(0);
	await expect(member).toHaveText(rui.name);
});

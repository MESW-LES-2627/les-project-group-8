import { expect } from '@playwright/test';
import { createPool } from '../pool.ts';
import { offCamera, open, test } from './story.ts';

test('US41 Filter Pools by Creator', async ({ record, browser }) => {
	const marta = { email: 'marta.us41@example.test', name: 'Marta Rocha' };
	const rui = { email: 'rui.us41@example.test', name: 'Rui Pires' };
	await offCamera(browser, marta, async (other) => {
		await createPool(other, 'Marta’s championship', 'The pool I run.', { listed: true });
	});
	await offCamera(browser, rui, async (other) => {
		await createPool(other, 'Rui’s championship', 'The pool my friend runs.', { listed: true });
	});
	const page = await record();
	await open(page, '/?name=championship');
	const createdBy = page.getByRole('combobox', { name: 'Created by' });
	await createdBy.click();
	await page.getByRole('searchbox', { name: 'Filter Users' }).fill('mar');
	await page.getByRole('checkbox', { name: 'Marta Rocha', exact: true }).click();
	await page.waitForURL((url) => url.searchParams.get('creatorName') === 'Marta Rocha');
	await expect(page.getByRole('heading', { name: 'Marta’s championship', exact: true, level: 2 })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Rui’s championship', exact: true, level: 2 })).toHaveCount(0);
	await expect(createdBy).toHaveText('Marta Rocha');
});

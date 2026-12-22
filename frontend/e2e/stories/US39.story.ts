import { expect } from '@playwright/test';
import { closePool, createPool } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, test } from './story.ts';

test('US39 See My Pools and Explore on home', async ({ record, browser }) => {
	const { ana, ben } = people();
	await offCamera(browser, ben, async (benPage) => {
		await createPool(benPage, 'Quiz night for all', 'Anyone can ask to join.', { listed: true });
	});
	const page = await record();
	await logInAsNewUser(page, ana);
	await closePool(await createPool(page, 'Quiz night, last season', 'Our closed one.', { listed: false }));
	await createPool(page, 'Quiz night, this season', 'Our open one.', { listed: false });
	await open(page, '/?name=quiz');
	const heading = (name: string) => page.getByRole('heading', { name, exact: true, level: 2 });
	await expect(heading('Quiz night, this season')).toBeVisible();
	await expect(heading('Quiz night, last season')).toBeVisible();
	await page.getByRole('navigation', { name: 'Status' }).getByRole('link', { name: 'Open', exact: true }).click();
	await expect(heading('Quiz night, last season')).toHaveCount(0);
	await page.getByRole('navigation', { name: 'Pool tabs' }).getByRole('link', { name: 'Explore' }).click();
	await expect(heading('Quiz night for all')).toBeVisible();
	await expect(heading('Quiz night, this season')).toHaveCount(0);
});

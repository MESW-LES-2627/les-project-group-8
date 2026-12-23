import { expect } from '@playwright/test';
import { createPool } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { people, test } from './story.ts';

test('US6 Set a deadline in my local time', async ({ record }) => {
	const page = await record({ timezoneId: 'America/New_York' });
	await logInAsNewUser(page, people().ana);
	await createPool(page, 'Weekend derby', 'Closes at 12:30 in New York.'); // 2030-06-15T12:30 local
	await expect(page.getByText('Deadline 15 Jun 2030, 12:30')).toBeVisible();
});

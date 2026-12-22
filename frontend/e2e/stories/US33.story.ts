import { expect } from '@playwright/test';
import { addTextBet, answerText, betCard, closePool, join, resolveText, SCORER } from '../pool.ts';
import { logInAsNewUser } from '../seed.ts';
import { offCamera, open, people, poolWith, test } from './story.ts';

test('US33 Resolve an open-ended Bet', async ({ record, browser }) => {
	const { ana, ben } = people();
	const page = await record();
	await logInAsNewUser(page, ana);
	const path = await poolWith(page, 'Weekend derby', []);
	await addTextBet(page, SCORER);
	await answerText(page, SCORER, 'The number 9');
	await offCamera(browser, ben, async (other) => {
		await join(other, path);
		await answerText(other, SCORER, 'Nobody before half-time');
	});
	await closePool(path);
	await open(page, path);
	await resolveText(page, SCORER, {
		[ana.name]: 'correct',
		[ben.name]: 'incorrect'
	});
	const answers = betCard(page, SCORER).getByRole('region', { name: "Everyone's answers" });
	await answers.scrollIntoViewIfNeeded();
	await expect(answers.getByRole('listitem')).toHaveText([
		/Ana Silva \(you\)\s+The number 9\s+Correct/,
		/Ben Costa\s+Nobody before half-time\s+Incorrect/
	]);
});

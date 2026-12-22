import { expect, test } from './ac-tags.ts';
import { waitForHydration } from './account.ts';

test('unknown URL shows 404 error page inside header and footer with a link home', { annotation: { type: 'no-ac', description: 'guards the page for an unknown URL, which no story has an AC for' } }, async ({ page }) => {
	const response = await page.goto('/this-page-does-not-exist');
	expect(response?.status()).toBe(404);
	await waitForHydration(page);

	await expect(page.getByRole('banner')).toBeVisible();
	await expect(page.getByRole('contentinfo')).toBeVisible();
	await expect(page.getByText('Error 404 · Not found')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'This page doesn’t exist.' })).toBeVisible();

	await page.getByRole('link', { name: 'Back to home' }).click();
	await page.waitForURL('/');
});

test('7.3 unknown pool id shows load error status and message inside header and footer', { tag: '@ac:7.3' }, async ({ page }) => {
	const response = await page.goto('/pools/00000000-0000-0000-0000-000000000000');
	expect(response?.status()).toBe(404);
	await waitForHydration(page);

	await expect(page.getByRole('banner')).toBeVisible();
	await expect(page.getByRole('contentinfo')).toBeVisible();
	await expect(page.getByText('Error 404 · Not found')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Pool not found' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
});

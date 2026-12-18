import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ErrorPage from './+error.svelte';

const page = vi.hoisted(() => ({
	status: 404,
	error: { message: 'Not Found' } as { message: string } | null
}));
vi.mock('$app/state', () => ({ page }));

describe('Error page', () => {
	beforeEach(() => {
		page.status = 404;
		page.error = { message: 'Not Found' };
	});

	it('renders the 404 status, friendly heading, and links home and to create a pool', async () => {
		const screen = await render(ErrorPage);

		await expect.element(screen.getByText('Error 404 · Not found')).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'This page doesn’t exist.' })).toBeVisible();
		await expect.element(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
		await expect.element(screen.getByRole('link', { name: 'Create a pool' })).toHaveAttribute('href', '/pools/new');
	});

	it('renders a load error status and custom message', async () => {
		page.status = 404;
		page.error = { message: 'Pool not found' };

		const screen = await render(ErrorPage);

		await expect.element(screen.getByText('Error 404 · Not found')).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Pool not found' })).toBeVisible();
	});

	it('renders non-404 errors and falls back when error message is missing', async () => {
		page.status = 500;
		page.error = null;

		const screen = await render(ErrorPage);

		await expect.element(screen.getByText('Error 500 · Server error')).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Something went wrong.' })).toBeVisible();
		await expect
			.element(screen.getByText('Something unexpected happened on our side. Try again in a moment, or head back home.'))
			.toBeVisible();
	});
});

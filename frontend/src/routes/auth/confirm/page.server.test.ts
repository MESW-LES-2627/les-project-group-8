import { isRedirect } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { load } from './+page.server.ts';

function confirm(query: string, error: { message: string } | null = null) {
	const verifyOtp = vi.fn().mockResolvedValue({ error });
	const event = {
		url: new URL(`https://bets.example/auth/confirm${query}`),
		locals: { supabase: { auth: { verifyOtp } } }
	} as unknown as Parameters<typeof load>[0];
	return { event, verifyOtp };
}

async function redirectOf(promise: Promise<unknown>): Promise<string> {
	try {
		await promise;
	} catch (err) {
		if (isRedirect(err)) return err.location;
		throw err;
	}
	throw new Error('Expected a redirect');
}

describe('/auth/confirm', () => {
	it('sends a valid reset link to "Choose a new password", logged in', async () => {
		const { event, verifyOtp } = confirm('?token_hash=abc&type=recovery');
		expect(await redirectOf(load(event))).toBe('/reset-password');
		expect(verifyOtp).toHaveBeenCalledExactlyOnceWith({ type: 'recovery', token_hash: 'abc' });
	});

	it('sends a valid confirmation link home, logged in', async () => {
		const { event, verifyOtp } = confirm('?token_hash=abc&type=email');
		expect(await redirectOf(load(event))).toBe('/');
		expect(verifyOtp).toHaveBeenCalledExactlyOnceWith({ type: 'email', token_hash: 'abc' });
	});

	it('offers a fresh reset when a reset link has expired or was used', async () => {
		const { event } = confirm('?token_hash=abc&type=recovery', { message: 'Token has expired or is invalid' });
		expect(await load(event)).toEqual({ retry: '/forgot-password' });
	});

	it('offers the login page when a confirmation link has expired or was used', async () => {
		const { event } = confirm('?token_hash=abc&type=email', { message: 'Token has expired or is invalid' });
		expect(await load(event)).toEqual({ retry: '/login' });
	});

	it('checks nothing when the link has no token or an unknown type', async () => {
		for (const query of ['?type=recovery', '?token_hash=abc&type=invite', '']) {
			const { event, verifyOtp } = confirm(query);
			expect(await load(event)).toHaveProperty('retry');
			expect(verifyOtp).not.toHaveBeenCalled();
		}
	});
});

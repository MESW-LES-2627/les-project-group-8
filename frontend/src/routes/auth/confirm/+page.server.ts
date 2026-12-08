import { redirect } from '@sveltejs/kit';
import type { EmailOtpType } from '@supabase/supabase-js';

// Where each kind of emailed link lands once checked (US57, US58; ADR 0010).
const LANDING: Partial<Record<EmailOtpType, string>> = {
	recovery: '/reset-password',
	email: '/'
};

/**
 * Checks the `token_hash` an emailed link carries with `verifyOtp`, which logs the browser in, so
 * the link works on any device, unlike a PKCE code. A failed check shows the expired message.
 */
export async function load({ url, locals }) {
	const tokenHash = url.searchParams.get('token_hash');
	const type = url.searchParams.get('type') as EmailOtpType | null;
	const landing = type && LANDING[type];

	if (tokenHash && landing) {
		const { error } = await locals.supabase.auth.verifyOtp({ type: type!, token_hash: tokenHash });
		if (!error) redirect(303, landing);
	}

	// A fresh reset is asked for on the forgot-password page; a confirmation is resent from login.
	return { retry: type === 'recovery' ? '/forgot-password' : '/login' };
}

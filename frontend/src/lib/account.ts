// Account rules shared by server actions, hooks and forms.

/** Same as the `users_name_valid` CHECK in migration 003a, which is only a backstop. */
export const NAME_MAX = 80;
/** Supabase Auth's default minimum. */
export const PASSWORD_MIN = 6;
/** Neutral confirmation shown on forgot-password for any address (US57, Q5). */
export const RESET_SENT_MESSAGE = 'If an Account exists for that address, we sent a link.';

/** Checks a password against the shared minimum length; returns an error message or null. */
export function validatePassword(password: string): string | null {
	if (password.length < PASSWORD_MIN) {
		return `Password must be at least ${PASSWORD_MIN} characters.`;
	}
	return null;
}

/**
 * True when verified JWT claims came from a Supabase password-recovery link (`verifyOtp` with
 * `type: 'recovery'`). Supabase's `amr` claim may be either `string[]` or `{ method: string }[]`.
 */
export function isRecoveryClaims(claims: { amr?: unknown } | null | undefined): boolean {
	if (!Array.isArray(claims?.amr)) return false;
	return claims.amr.some((entry) =>
		typeof entry === 'string'
			? entry === 'recovery'
			: typeof entry === 'object' && entry !== null && 'method' in entry && entry.method === 'recovery'
	);
}

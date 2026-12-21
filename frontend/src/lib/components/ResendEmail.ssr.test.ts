import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import ResendEmail from './ResendEmail.svelte';

it('ResendEmail (SSR) works as a plain form before hydration, and says nothing was sent yet (58.5)', () => {
	const { body } = render(ResendEmail, { props: { email: 'ana@example.com' } });
	expect(body).toContain('action="?/resend"');
	expect(body).toMatch(/<input[^>]*name="email"[^>]*value="ana@example.com"/);
	expect(body).toMatch(/<button type="submit"[^>]*>\s*Resend email\s*<\/button>/);
	expect(body).not.toContain('role="status"');
});

import { expect, it } from 'vitest';
import { sameSitePath } from './redirect.ts';

it.each(['//', '//[', '//evil.com:port'])('sameSitePath sends %j home: it is not a valid URL', (target) => {
	const base = new URL('https://bets.example/pools/1');
	expect(() => new URL(target, base)).toThrow();
	expect(sameSitePath(target, base)).toBe('/');
});

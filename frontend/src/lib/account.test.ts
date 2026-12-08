import { describe, expect, it } from 'vitest';
import { isRecoveryClaims, PASSWORD_MIN, validatePassword } from './account.ts';

describe('validatePassword', () => {
	it('refuses passwords shorter than PASSWORD_MIN', () => {
		expect(validatePassword('')).toBe(`Password must be at least ${PASSWORD_MIN} characters.`);
		expect(validatePassword('12345')).toBe(`Password must be at least ${PASSWORD_MIN} characters.`);
	});

	it('accepts passwords of at least PASSWORD_MIN characters', () => {
		expect(validatePassword('123456')).toBeNull();
		expect(validatePassword('correct-horse-battery')).toBeNull();
	});
});

describe('isRecoveryClaims', () => {
	it('returns true when amr includes an object recovery entry', () => {
		expect(isRecoveryClaims({ amr: [{ method: 'recovery', timestamp: 1700000000 }] })).toBe(true);
	});

	it('returns true when amr includes a string recovery entry', () => {
		expect(isRecoveryClaims({ amr: ['recovery'] })).toBe(true);
	});

	it('returns false for non-recovery or missing amr claims', () => {
		expect(isRecoveryClaims({ amr: [{ method: 'password', timestamp: 1700000000 }] })).toBe(false);
		expect(isRecoveryClaims({ amr: ['password'] })).toBe(false);
		expect(isRecoveryClaims({ amr: [null] })).toBe(false);
		expect(isRecoveryClaims({ amr: 'recovery' })).toBe(false);
		expect(isRecoveryClaims({})).toBe(false);
		expect(isRecoveryClaims(null)).toBe(false);
		expect(isRecoveryClaims(undefined)).toBe(false);
	});
});

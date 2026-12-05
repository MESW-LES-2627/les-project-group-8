import { describe, expect, it } from 'vitest';
import { homeHref, homeQuery } from './poolQuery.ts';

const params = (search: string) => new URLSearchParams(search);

describe('homeQuery', () => {
	it('opens My Pools with every status and role when logged in', () => {
		expect(homeQuery(params(''), true)).toEqual({ scope: 'mine', status: 'all', role: 'all' });
	});

	it('shows only Explore when logged out, whatever the URL asks', () => {
		expect(homeQuery(params('tab=mine&role=created'), false)).toEqual({ scope: 'explore', status: 'all', role: 'all' });
	});

	it('reads the tab, status and role from the URL', () => {
		expect(homeQuery(params('status=closed&role=joined'), true)).toEqual({ scope: 'mine', status: 'closed', role: 'joined' });
		expect(homeQuery(params('tab=explore&status=open&role=joined'), true)).toEqual({ scope: 'explore', status: 'open', role: 'all' });
	});

	it('falls back to the defaults for values it does not know', () => {
		expect(homeQuery(params('tab=everyone&status=done&role=owner'), true)).toEqual({ scope: 'mine', status: 'all', role: 'all' });
	});
});

describe('homeHref', () => {
	const mine = { scope: 'mine', status: 'open', role: 'created' } as const;

	it('keeps the other choices and leaves defaults out', () => {
		expect(homeHref(mine, { status: 'closed' })).toBe('/?status=closed&role=created');
		expect(homeHref(mine, { status: 'all', role: 'all' })).toBe('/');
	});

	it('drops the role when the tab changes', () => {
		expect(homeHref(mine, { scope: 'explore' })).toBe('/?tab=explore&status=open');
		expect(homeHref({ scope: 'explore', status: 'all', role: 'all' }, { scope: 'mine' })).toBe('/');
	});
});

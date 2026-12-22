import { describe, expect, it } from 'vitest';
import { homeQuery } from './poolQuery.ts';

describe('homeQuery', () => {
	it('keeps a Creator and a Member id that come without a name', () => {
		const creator = '3f9a1c2d-0000-4000-8000-000000000001';
		const member = '9b8c7d6e-0000-4000-8000-000000000003';
		expect(homeQuery(new URLSearchParams({ creator, member }), true)).toMatchObject({
			creator,
			creatorName: '',
			member,
			memberName: ''
		});
	});
});

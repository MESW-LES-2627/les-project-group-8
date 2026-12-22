import { fail, redirect, type Cookies } from '@sveltejs/kit';
import { poolFormError, readPoolForm, validatePoolUpdate, type PoolFormValues } from '#lib/pool.ts';
import { closePicking, deletePool, lockPicks, revealNow, updatePool } from './api.ts';
import { requireActionSession, submitFormAction } from './form-action.ts';

export const poolPath = ({ params }: { params: { id: string } }) => `/pools/${params.id}`;

type PoolEvent = { params: { id: string }; locals: App.Locals; cookies: Cookies; url: URL; request: Request };

async function changePool(
	action: 'updatePool' | 'closePicking' | 'lockPicks' | 'revealNow',
	event: PoolEvent,
	call: (accessToken: string) => Promise<unknown>,
	values?: PoolFormValues
) {
	const failure = await submitFormAction(
		event,
		call,
		{ action, ...(values ? { values } : {}) },
		'Could not change the pool.'
	);
	return failure ?? { action, saved: true };
}

export const managePoolActions = {
	updatePool: async (event: PoolEvent) => {
		requireActionSession(event);
		const values = readPoolForm(await event.request.formData());
		const { errors, input } = validatePoolUpdate(values);
		if (!input) {
			return fail(400, { action: 'updatePool' as const, ...poolFormError(errors, values) });
		}
		return changePool('updatePool', event, (token) => updatePool(event.params.id, input, token), values);
	},

	closePicking: (event: PoolEvent) => changePool('closePicking', event, (token) => closePicking(event.params.id, token)),

	lockPicks: (event: PoolEvent) => changePool('lockPicks', event, (token) => lockPicks(event.params.id, token)),

	revealNow: (event: PoolEvent) => changePool('revealNow', event, (token) => revealNow(event.params.id, token)),

	deletePool: async (event: PoolEvent) => {
		const failure = await submitFormAction(
			event,
			(token) => deletePool(event.params.id, token),
			{ action: 'deletePool' as const },
			'Could not delete the pool.'
		);
		if (failure) return failure;
		redirect(303, '/');
	}
};

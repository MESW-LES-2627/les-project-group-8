import type { Cookies } from '@sveltejs/kit';
import { submitFormAction } from './form-action.ts';

export type MembershipAction =
	| 'join'
	| 'cancelRequest'
	| 'leave'
	| 'approve'
	| 'approveAll'
	| 'reject'
	| 'remove'
	| 'deletePicks';
type ActionEvent = { locals: App.Locals; cookies: Cookies; url: URL };

/**
 * Runs one membership call as the logged-in User and reports its outcome to the page (US35).
 * A logged-out visitor logs in first and comes back to `returnTo`, not to the action's URL.
 */
export async function membershipAction(
	action: MembershipAction,
	event: ActionEvent,
	returnTo: string,
	call: (accessToken: string) => Promise<unknown>
) {
	const failure = await submitFormAction(event, call, { action }, 'Something went wrong.', {
		returnTo: new URL(returnTo, event.url)
	});
	return failure ?? { action, done: true };
}

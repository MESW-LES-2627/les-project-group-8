import { error, fail, redirect, type Cookies } from '@sveltejs/kit';
import { readField } from '#lib/form.ts';
import { loginPath } from '#lib/redirect.ts';
import {
	ApiError,
	approveJoinRequest,
	cancelJoinRequest,
	createBet,
	getLeaderboard,
	getPool,
	leavePool,
	listJoinRequests,
	listPicks,
	rejectJoinRequest,
	requestToJoin,
	resolveBet,
	savePick
} from '#lib/server/api.ts';
import { clearSessionCookies, endSession } from '#lib/server/session.ts';
import type { BetPresentation, CreateBetInput, JoinRequest, LeaderboardEntry, Judgements, Pick, PickAnswer, Pool } from '#lib/types.ts';

/** Flask's 403 for a token whose Account has no User; other 403s are business rules. */
const NO_USER = 'No user exists for this account.';

type BetValues = {
	statement: string;
	answer_type: string;
	options: string[];
	presentation: string;
};

type BetErrors = {
	statement?: string;
	answer_type?: string;
	options?: string;
	presentation?: string;
};

/** Mirrors the API's limit, which counts code points rather than UTF-16 units. */
const MAX_ANSWER_LENGTH = 500;

function validateBet(values: BetValues): { fields: BetErrors; input?: CreateBetInput } {
	const fields: BetErrors = {};

	if (!values.statement) {
		fields.statement = 'Statement cannot be empty.';
	} else if (values.statement.length > 500) {
		fields.statement = 'Statement must be at most 500 characters.';
	}

	if (values.answer_type !== 'choice' && values.answer_type !== 'text') {
		fields.answer_type = 'Choose multiple choice or free text.';
		return { fields };
	}

	if (values.answer_type === 'text') {
		if (Object.keys(fields).length > 0) {
			return { fields };
		}
		return { fields, input: { answer_type: 'text', statement: values.statement } };
	}

	if (values.options.length < 2 || values.options.length > 10) {
		fields.options = 'Add between 2 and 10 options.';
	} else if (values.options.some((option) => !option)) {
		fields.options = 'Every option needs a label.';
	} else if (values.options.some((option) => option.length > 100)) {
		fields.options = 'Options must be at most 100 characters.';
	} else if (
		new Set(values.options.map((option) => option.toLowerCase())).size !== values.options.length
	) {
		fields.options = 'Options must be different.';
	}

	if (values.presentation !== 'radio' && values.presentation !== 'dropdown') {
		fields.presentation = 'Choose radio buttons or a dropdown.';
	}

	const presentation: BetPresentation = values.presentation === 'dropdown' ? 'dropdown' : 'radio';
	if (Object.keys(fields).length > 0) {
		return { fields };
	}
	return {
		fields,
		input: { answer_type: 'choice', statement: values.statement, options: values.options, presentation }
	};
}

/** A choice form sends `outcome_id`; a text form sends `answer_text`. */
function readAnswer(form: FormData): { answer?: PickAnswer; outcomeId: string; answerText: string; error?: string } {
	if (form.has('answer_text')) {
		const answerText = readField(form, 'answer_text').trim();
		if (!answerText) {
			return { outcomeId: '', answerText, error: 'Write an answer before saving.' };
		}
		if (Array.from(answerText).length > MAX_ANSWER_LENGTH) {
			return { outcomeId: '', answerText, error: `Answers must be at most ${MAX_ANSWER_LENGTH} characters.` };
		}
		return { answer: { answer_text: answerText }, outcomeId: '', answerText };
	}
	const outcomeId = readField(form, 'outcome_id').trim();
	if (!outcomeId) {
		return { outcomeId, answerText: '', error: 'Choose an option before saving.' };
	}
	return { answer: { outcome_id: outcomeId }, outcomeId, answerText: '' };
}

/** The Pool with the viewer's membership; a token Flask refuses reads it logged out. */
async function readPool(poolId: string, locals: App.Locals, cookies: Cookies): Promise<Pool> {
	if (locals.session) {
		try {
			return await getPool(poolId, locals.session.access_token);
		} catch (err) {
			if (!(err instanceof ApiError && err.status === 401)) throw err;
			clearSessionCookies(cookies);
			locals.session = null;
		}
	}
	return getPool(poolId);
}

export async function load({
	params,
	locals,
	cookies,
	url
}) {
	let pool: Pool;
	try {
		pool = await readPool(params.id, locals, cookies);
	} catch (err) {
		if (err instanceof ApiError && err.status === 404) {
			throw error(404, 'Pool not found');
		}
		return {
			pool: null,
			picks: [] as Pick[],
			pickLoadError: null,
			leaderboard: [] as LeaderboardEntry[],
			leaderboardLoadError: null,
			joinRequests: [] as JoinRequest[],
			joinRequestsLoadError: null as string | null,
			created: false,
			loadError: err instanceof Error ? err.message : 'Could not load the pool.'
		};
	}

	// Not awaited yet, so it loads in parallel with the Picks below.
	const leaderboardRequest = getLeaderboard(pool.id).then(
		(leaderboard) => ({ leaderboard, leaderboardLoadError: null as string | null }),
		(err) => ({
			leaderboard: [] as LeaderboardEntry[],
			leaderboardLoadError: err instanceof Error ? err.message : 'Could not load leaderboard.'
		})
	);

	let picks: Pick[] = [];
	let pickLoadError: string | null = null;
	if (locals.session) {
		try {
			picks = await listPicks(pool.id, locals.session.access_token);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				clearSessionCookies(cookies);
				locals.session = null;
			} else if (!(err instanceof ApiError && err.status === 403)) {
				pickLoadError = err instanceof Error ? err.message : 'Could not load picks.';
			}
		}
	}

	// Only the Creator manages Join requests (US35).
	let joinRequests: JoinRequest[] = [];
	let joinRequestsLoadError: string | null = null;
	if (locals.session && pool.membership === 'member') {
		try {
			joinRequests = await listJoinRequests(pool.id, locals.session.access_token);
		} catch (err) {
			// 403: the viewer is a Member but not the Creator, so there is nothing to show.
			if (!(err instanceof ApiError && err.status === 403)) {
				joinRequestsLoadError = err instanceof Error ? err.message : 'Could not load join requests.';
			}
		}
	}

	return {
		pool,
		picks,
		pickLoadError,
		joinRequests,
		joinRequestsLoadError,
		...(await leaderboardRequest),
		loadError: null,
		created: url.searchParams.has('created')
	};
}

type ActionEvent = { params: { id: string }; locals: App.Locals; cookies: Cookies; url: URL };
type MembershipAction = 'join' | 'cancelRequest' | 'leave' | 'approve' | 'reject';

/** Runs one membership call as the logged-in User and reports its outcome to the page (US35). */
async function membershipAction(
	action: MembershipAction,
	{ params, locals, cookies, url }: ActionEvent,
	call: (accessToken: string) => Promise<unknown>
) {
	// After logging in, come back to the Pool itself, not to the action's URL.
	const poolUrl = new URL(`/pools/${params.id}`, url);
	if (!locals.session) {
		redirect(303, loginPath(poolUrl));
	}
	try {
		await call(locals.session.access_token);
	} catch (err) {
		if (err instanceof ApiError && err.status === 401) {
			await endSession(locals, cookies);
			redirect(303, loginPath(poolUrl));
		}
		if (err instanceof ApiError && err.status === 403 && err.message === NO_USER) {
			redirect(303, '/no-user');
		}
		const status = err instanceof ApiError && [400, 403, 404, 409].includes(err.status) ? err.status : 502;
		return fail(status, { action, error: err instanceof Error ? err.message : 'Something went wrong.' });
	}
	return { action, done: true };
}

/** The User a Creator approves or rejects, from the form's hidden field. */
async function requester(request: Request): Promise<string> {
	return readField(await request.formData(), 'user_id').trim();
}

export const actions = {
	join: (event) => membershipAction('join', event, (token) => requestToJoin(event.params.id, token)),

	cancelRequest: (event) =>
		membershipAction('cancelRequest', event, (token) => cancelJoinRequest(event.params.id, token)),

	leave: (event) => membershipAction('leave', event, (token) => leavePool(event.params.id, token)),

	approve: async (event) => {
		const userId = await requester(event.request);
		return membershipAction('approve', event, (token) => approveJoinRequest(event.params.id, userId, token));
	},

	reject: async (event) => {
		const userId = await requester(event.request);
		return membershipAction('reject', event, (token) => rejectJoinRequest(event.params.id, userId, token));
	},

	resolve: async ({ params, request, locals, cookies, url }) => {
		if (!locals.session) {
			redirect(303, loginPath(url));
		}

		const form = await request.formData();
		const betId = readField(form, 'bet_id').trim();
		const winningOutcomeId = readField(form, 'winning_outcome_id').trim();
		const isText = readField(form, 'resolution_type') === 'text';
		const judgementFields = [...form.entries()].filter(([name]) => name.startsWith('judgement:'));
		const judgements: Judgements = Object.fromEntries(
			judgementFields
				.filter(([, value]) => value === 'correct' || value === 'incorrect')
				.map(([name, value]) => [name.slice('judgement:'.length), value === 'correct'])
		);
		const fields = { action: 'resolve' as const, betId, winningOutcomeId, judgements };
		if (!betId) {
			return fail(400, { ...fields, error: 'Reload the page and try again.' });
		}
		if (isText && judgementFields.length !== Object.keys(judgements).length) {
			return fail(400, { ...fields, error: 'Classify every answer to this bet.' });
		}
		if (!isText && !winningOutcomeId) {
			return fail(400, {
				...fields,
				error: 'Choose a winning outcome before resolving.'
			});
		}

		try {
			const resolution = isText ? { judgements } : { winning_outcome_id: winningOutcomeId };
			await resolveBet(params.id, betId, resolution, locals.session.access_token);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				await endSession(locals, cookies);
				redirect(303, loginPath(url));
			}
			const status = err instanceof ApiError && [400, 403, 404, 409].includes(err.status)
				? err.status : 502;
			return fail(status, {
				...fields,
				error: err instanceof Error ? err.message : 'Could not resolve the bet.'
			});
		}

		return { action: 'resolve' as const, betId, resolved: true };
	},

	addBet: async ({
		params,
		request,
		locals,
		cookies,
		url
	}) => {
		if (!locals.session) {
			redirect(303, loginPath(url));
		}

		const form = await request.formData();
		const values: BetValues = {
			statement: readField(form, 'statement').trim(),
			answer_type: readField(form, 'answer_type') || 'choice',
			options: form.getAll('options').map((value) =>
				typeof value === 'string' ? value.trim() : ''
			),
			presentation: readField(form, 'presentation') || 'radio'
		};
		const { fields, input } = validateBet(values);
		if (!input) {
			return fail(400, {
				action: 'addBet' as const,
				error: 'Please fix the errors below.',
				fields,
				values
			});
		}

		try {
			await createBet(
				params.id,
				input,
				locals.session.access_token
			);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				await endSession(locals, cookies);
				redirect(303, loginPath(url));
			}
			// A 403 here can mean a different owner, so show the explanation instead of /no-user.
			if (err instanceof ApiError && [400, 403, 404].includes(err.status)) {
				return fail(err.status, {
					action: 'addBet' as const,
					error: err.message,
					values
				});
			}
			return fail(502, {
				action: 'addBet' as const,
				error: err instanceof Error ? err.message : 'Could not add the bet.',
				values
			});
		}

		return { action: 'addBet' as const, added: true };
	},

	pick: async ({
		params,
		request,
		locals,
		cookies,
		url
	}) => {
		if (!locals.session) {
			redirect(303, loginPath(url));
		}

		const form = await request.formData();
		const betId = readField(form, 'bet_id').trim();
		const { answer, outcomeId, answerText, error: answerError } = readAnswer(form);
		const noun = form.has('answer_text') ? 'answer' : 'pick';
		if (!betId || !answer) {
			return fail(400, {
				action: 'pick' as const,
				betId,
				outcomeId,
				answerText,
				error: answerError ?? 'This form does not say which bet it is for. Reload the page and try again.'
			});
		}

		try {
			await savePick(
				params.id,
				betId,
				answer,
				locals.session.access_token
			);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				await endSession(locals, cookies);
				redirect(303, loginPath(url));
			}
			if (err instanceof ApiError && err.status === 403 && err.message === NO_USER) {
				redirect(303, '/no-user');
			}
			// Another 403 means the User is not a Member (US35): explain it on the Bet.
			if (err instanceof ApiError && [400, 403, 404].includes(err.status)) {
				return fail(400, {
					action: 'pick' as const,
					betId,
					outcomeId,
					answerText,
					error: err.message
				});
			}
			return fail(502, {
				action: 'pick' as const,
				betId,
				outcomeId,
				answerText,
				error: err instanceof Error ? err.message : `Could not save your ${noun}.`
			});
		}

		return {
			action: 'pick' as const,
			betId,
			outcomeId,
			answerText,
			saved: true
		};
	}
};

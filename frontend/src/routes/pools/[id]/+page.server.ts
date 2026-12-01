import { error, fail, redirect } from '@sveltejs/kit';
import { readField } from '#lib/form.ts';
import { loginPath } from '#lib/redirect.ts';
import { ApiError, createBet, getLeaderboard, listPicks, listResolvedTextPicks, getPool, resolveBet, savePick } from '#lib/server/api.ts';
import { clearSessionCookies, endSession } from '#lib/server/session.ts';
import type { BetPresentation, CreateBetInput, LeaderboardEntry, Judgements, Pick, PickAnswer, Pool } from '#lib/types.ts';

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

export async function load({
	params,
	locals,
	cookies,
	url
}) {
	let pool: Pool;
	try {
		pool = await getPool(params.id);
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
	let loadedPrivatePicks = false;
	if (locals.session) {
		try {
			picks = await listPicks(pool.id, locals.session.access_token);
			loadedPrivatePicks = true;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				clearSessionCookies(cookies);
				locals.session = null;
			} else if (!(err instanceof ApiError && err.status === 403)) {
				pickLoadError = err instanceof Error ? err.message : 'Could not load picks.';
			}
		}
	}
	if (!loadedPrivatePicks && !pickLoadError && pool.bets.some((bet) => bet.resolution?.type === 'text')) {
		try {
			picks = await listResolvedTextPicks(pool.id);
		} catch (err) {
			pickLoadError = err instanceof Error ? err.message : 'Could not load answers.';
		}
	}

	return {
		pool,
		picks,
		pickLoadError,
		...(await leaderboardRequest),
		loadError: null,
		created: url.searchParams.has('created')
	};
}

export const actions = {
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
			if (err instanceof ApiError && err.status === 403) {
				redirect(303, '/no-user');
			}
			if (err instanceof ApiError && (err.status === 400 || err.status === 404)) {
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

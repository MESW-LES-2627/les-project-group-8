import type { Bet, CreatePoolInput, Outcome, UpdatePoolInput } from '#lib/types.ts';

export const POOL_NAME_MAX = 120;
export const POOL_DESCRIPTION_MAX = 500;

export type PoolFieldErrors = {
	name?: string;
	description?: string;
	deadline?: string;
};

function validatePoolDetails(name: string, description: string): PoolFieldErrors {
	const errors: PoolFieldErrors = {};

	if (!name) {
		errors.name = 'Name cannot be empty.';
	} else if (name.length > POOL_NAME_MAX) {
		errors.name = `Name must be at most ${POOL_NAME_MAX} characters.`;
	}

	if (description.length > POOL_DESCRIPTION_MAX) {
		errors.description = `Description must be at most ${POOL_DESCRIPTION_MAX} characters.`;
	}

	return errors;
}

/** Checks a new Pool; `input` (with the deadline as UTC ISO) is set only when there are no errors. */
export function validatePool(values: CreatePoolInput): { errors: PoolFieldErrors; input?: CreatePoolInput } {
	const errors = validatePoolDetails(values.name, values.description);

	const deadline = validateDeadline(values.deadline);
	if (deadline.error) {
		errors.deadline = deadline.error;
	}

	if (Object.keys(errors).length > 0 || !deadline.iso) {
		return { errors };
	}
	return { errors, input: { ...values, deadline: deadline.iso } };
}

/** Checks Edit Pool fields (US45, US49): name and description use create rules, and deadline is checked only when present. */
export function validatePoolUpdate(values: {
	name: string;
	description: string;
	listed: boolean;
	deadline?: string;
}): { errors: PoolFieldErrors; input?: UpdatePoolInput } {
	const errors = validatePoolDetails(values.name, values.description);
	let deadlineIso: string | undefined;

	if (values.deadline !== undefined) {
		const deadline = validateDeadline(values.deadline);
		if (deadline.error) {
			errors.deadline = deadline.error;
		} else {
			deadlineIso = deadline.iso;
		}
	}

	if (Object.keys(errors).length > 0) {
		return { errors };
	}
	return {
		errors,
		input: {
			name: values.name,
			description: values.description,
			listed: values.listed,
			...(deadlineIso ? { deadline: deadlineIso } : {})
		}
	};
}

/** Checks a deadline posted with its time zone, for a new Pool or a moved one (US45); `iso` is set only when it is valid. */
export function validateDeadline(value: string): { error?: string; iso?: string } {
	if (!value) {
		return { error: 'Choose a deadline.' };
	}
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return { error: 'Deadline is not a valid date.' };
	}
	// Without a zone, Date reads it in the server's zone, not the User's.
	if (!/(Z|[+-]\d\d:\d\d)$/i.test(value)) {
		return { error: 'Deadline must include a time zone.' };
	}
	if (date.getTime() <= Date.now()) {
		return { error: 'Deadline must be in the future.' };
	}
	return { iso: date.toISOString() };
}

export function getWinningOutcomeId(bet: Bet): string | null {
	return bet.resolution?.type === 'choice' ? bet.resolution.winning_outcome_id : null;
}

export function getWinningOutcome(bet: Bet): Outcome | undefined {
	const id = getWinningOutcomeId(bet);
	return id === null ? undefined : bet.options.find((option) => option.id === id);
}

import { API_URL } from '$app/env/private';
import type { Bet, BetResolution, CreateBetInput, CreatePoolInput, LeaderboardEntry, Pick, PickAnswer, Pool, UserRecord, UserSummary } from '#lib/types.ts';

const TIMEOUT_MS = 15_000;
const ERROR_PREVIEW_LIMIT = 2_048;

export class ApiError extends Error {
	status: number;

	constructor(
		message: string,
		status: number
	) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
	}
}

function apiBase(): string {
	// Read at request time (not module load) so `vite build` works without API_URL.
	if (!API_URL) {
		throw new ApiError('API_URL is not configured. Set it in frontend/.env.', 0);
	}
	return `${API_URL.replace(/\/+$/, '')}/api`;
}

type RequestOptions = {
	method?: 'GET' | 'POST' | 'PATCH';
	/** Sent as JSON. */
	body?: unknown;
	/** The logged-in Account's Supabase access token; Flask verifies it (ADR 0001). */
	accessToken?: string;
};

async function request<T>(
	path: string,
	{
		method = 'GET',
		body,
		accessToken
	}: RequestOptions = {}
): Promise<T> {
	const url = `${apiBase()}${path}`;
	const headers = new Headers({ accept: 'application/json' });
	if (body !== undefined) {
		headers.set('content-type', 'application/json');
	}
	if (accessToken) {
		headers.set('authorization', `Bearer ${accessToken}`);
	}

	const startedAt = Date.now();
	let response: Response;
	try {
		response = await fetch(url, {
			method,
			headers,
			body: body === undefined ? undefined : JSON.stringify(body),
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
	} catch (error) {
		console.error('backend_request_failed', {
			method,
			url,
			durationMs: Date.now() - startedAt,
			errorType: error instanceof Error ? error.name : 'UnknownError'
		});
		throw new ApiError('Could not reach the backend. Is Flask running?', 0);
	}

	const text = await response.text();
	let data: unknown = null;
	if (text) {
		try {
			data = JSON.parse(text);
		} catch {
			data = null;
		}
	}

	if (!response.ok) {
		// Only preview infrastructure errors from the public listing. Other responses
		// may contain account data or echo form input. Never log request headers/bodies.
		const previewBody = method === 'GET' && path === '/pools' && !accessToken &&
			(response.status === 429 || response.status >= 500) && data === null;
		console.error('backend_http_error', {
			method,
			url,
			status: response.status,
			durationMs: Date.now() - startedAt,
			headers: {
				'content-type': response.headers.get('content-type'),
				'retry-after': response.headers.get('retry-after'),
				'server': response.headers.get('server'),
				'cf-ray': response.headers.get('cf-ray'),
				'cf-cache-status': response.headers.get('cf-cache-status'),
				'x-render-request-id': response.headers.get('x-render-request-id')
			},
			bodyPreview: previewBody ? text.slice(0, ERROR_PREVIEW_LIMIT) : undefined,
			bodyTruncated: previewBody ? text.length > ERROR_PREVIEW_LIMIT : undefined
		});
		const message =
			data && typeof data === 'object' && 'error' in data
				? String((data as { error: unknown }).error)
				: `The backend returned ${response.status}.`;
		throw new ApiError(message, response.status);
	}

	return data as T;
}

export function listPools(): Promise<Pool[]> {
	return request<Pool[]>('/pools');
}

export function getPool(poolId: string): Promise<Pool> {
	return request<Pool>(`/pools/${encodeURIComponent(poolId)}`);
}

export function getLeaderboard(poolId: string): Promise<LeaderboardEntry[]> {
	return request<LeaderboardEntry[]>(`/pools/${encodeURIComponent(poolId)}/leaderboard`);
}

/** One User's wins and losses over the resolved Bets in the selected Pools; each Pool counts once. */
export function getUserRecord(userId: string, poolIds: string[]): Promise<UserRecord> {
	const query = new URLSearchParams();
	for (const poolId of poolIds) {
		query.append('pool', poolId);
	}
	return request<UserRecord>(`/users/${encodeURIComponent(userId)}/record?${query}`);
}

/** The User the access token belongs to. */
export function getCurrentUser(accessToken: string): Promise<UserSummary> {
	return request<UserSummary>('/me', { accessToken });
}

/** Renames only the token's User; Picks, Records and the Account stay as they are. */
export function renameCurrentUser(name: string, accessToken: string): Promise<UserSummary> {
	return request<UserSummary>('/me', {
		method: 'PATCH',
		body: { name },
		accessToken
	});
}

/** Flask makes the token's User the creator and decider. */
export function createPool(
	input: CreatePoolInput,
	accessToken: string
): Promise<Pool> {
	return request<Pool>('/pools', {
		method: 'POST',
		body: input,
		accessToken
	});
}

export function createBet(
	poolId: string,
	input: CreateBetInput,
	accessToken: string
): Promise<Bet> {
	return request<Bet>(`/pools/${encodeURIComponent(poolId)}/bets`, {
		method: 'POST',
		body: input,
		accessToken
	});
}

export function resolveBet(
	poolId: string,
	betId: string,
	resolution: BetResolution,
	accessToken: string
): Promise<Bet> {
	return request<Bet>(`/pools/${encodeURIComponent(poolId)}/bets/${encodeURIComponent(betId)}/resolve`, {
		method: 'POST',
		body: resolution,
		accessToken
	});
}

export async function listResolvedTextPicks(poolId: string): Promise<Pick[]> {
	const body = await request<{ picks: Pick[] }>(
		`/pools/${encodeURIComponent(poolId)}/resolved-text-picks`
	);
	return body.picks;
}

/** Own picks before the deadline; everyone's picks from the deadline on. */
export async function listPicks(
	poolId: string,
	accessToken: string
): Promise<Pick[]> {
	const body = await request<{ picks: Pick[] }>(
		`/pools/${encodeURIComponent(poolId)}/picks`,
		{ accessToken }
	);
	return body.picks;
}

/** Saves or replaces the logged-in User's pick. */
export function savePick(
	poolId: string,
	betId: string,
	answer: PickAnswer,
	accessToken: string
): Promise<Pick> {
	return request<Pick>(`/pools/${encodeURIComponent(poolId)}/bets/${encodeURIComponent(betId)}/picks`, {
		method: 'POST',
		body: answer,
		accessToken
	});
}

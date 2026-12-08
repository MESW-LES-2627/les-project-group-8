const DEADLINE_OPTIONS: Intl.DateTimeFormatOptions = {
	year: 'numeric',
	month: 'short',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23'
};

const SHORT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
	month: 'short',
	day: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23'
};

const deadlineFormatter = new Intl.DateTimeFormat('en-GB', DEADLINE_OPTIONS);
const shortDateFormatter = new Intl.DateTimeFormat('en-US', SHORT_DATE_OPTIONS);

/** Formats an ISO timestamp in the viewer's local time zone (or an explicit `timeZone`). */
export function formatDeadline(iso: string, timeZone?: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	const formatter = timeZone
		? new Intl.DateTimeFormat('en-GB', { ...DEADLINE_OPTIONS, timeZone })
		: deadlineFormatter;
	return formatter.format(date);
}

/** Short local date and time for compact card labels, e.g. "Dec 6, 21:35". */
export function formatShortDate(iso: string, timeZone?: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	const formatter = timeZone
		? new Intl.DateTimeFormat('en-US', { ...SHORT_DATE_OPTIONS, timeZone })
		: shortDateFormatter;
	return formatter.format(date);
}

/** Converts an ISO timestamp to the local-time string expected by <input type="datetime-local">. */
export function toLocalInput(iso: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '';
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
		date.getHours()
	)}:${pad(date.getMinutes())}`;
}

/** Converts a datetime-local value (local time) to UTC ISO, or null if invalid. */
export function localInputToIso(value: string): string | null {
	if (!value) return null;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

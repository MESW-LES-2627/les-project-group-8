// Stands in for `$app/state` in component tests; each test sets the route's data and action result here.
export const page = {
	data: {} as Record<string, unknown>,
	form: null as Record<string, unknown> | null
};

import type { SubmitFunction } from '$app/forms';
import { invalidateAll } from '$app/navigation';

/** Disables form actions while running and reloads route data if the action fails. */
export function enhanceReloadOnFailure(setSubmitting: (submitting: boolean) => void): SubmitFunction {
	return () => {
		setSubmitting(true);
		return async ({ update, result }) => {
			try {
				await update();
				if (result.type === 'failure') {
					await invalidateAll();
				}
			} finally {
				setSubmitting(false);
			}
		};
	};
}

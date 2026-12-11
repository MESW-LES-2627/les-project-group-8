<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { inputClass, labelClass, submitClass } from '#lib/form.ts';
	import { getWinningOutcome } from '#lib/pool.ts';
	import type { Bet, Pick } from '#lib/types.ts';

	let { bet }: { bet: Bet } = $props();
	let submitting = $state(false);
	const isDecider = $derived(Boolean(page.data.user && page.data.user.id === page.data.pool?.decider.id));
	const closed = $derived(Boolean(page.data.pool && page.data.pool.status !== 'OPEN'));
	const form = $derived(page.form?.action === 'resolve' && page.form.betId === bet.id ? page.form : null);
	const winner = $derived(getWinningOutcome(bet));
	const isText = $derived(bet.answer_type === 'text');
	const answers = $derived((page.data.picks ?? []).filter((pick: Pick) => pick.bet_id === bet.id));
</script>

{#if winner}
	<p class="mt-5 border-t border-[var(--border)] pt-4 text-sm text-[var(--text-muted)]" role="status">
		Resolved — winning outcome: <strong class="text-[var(--accent)]">{winner.label}</strong>
	</p>
{:else if bet.resolution?.type === 'text'}
	<p class="mt-5 border-t border-[var(--border)] pt-4 text-sm font-semibold text-[var(--accent)]" role="status">
		Resolved
	</p>
{:else if isDecider && closed && (!isText || !page.data.pickLoadError)}
	<form
		method="POST"
		action="?/resolve"
		class="mt-5 space-y-3 border-t border-[var(--border)] pt-4"
		use:enhance={() => {
			submitting = true;
			return async ({ update, result }) => {
				try {
					await update();
					if (result.type === 'failure') await invalidateAll();
				} finally {
					submitting = false;
				}
			};
		}}
	>
		<input type="hidden" name="bet_id" value={bet.id} />
		{#if form?.error}
			<p role="alert" class="text-sm text-[var(--danger)]">{form.error}</p>
		{/if}
		{#if isText}
			<input type="hidden" name="resolution_type" value="text" />
			{#if answers.length > 0}
				<fieldset class="space-y-3">
					<legend class={labelClass}>Classify each answer</legend>
					{#each answers as pick (pick.id)}
						<label class="block text-sm text-[var(--text)] wrap-anywhere">
							<strong>{pick.user.name}</strong> — <span class="text-[var(--text-muted)]">{pick.answer_text}</span>
							<select name={`judgement:${pick.id}`} required class={inputClass}>
								<option value="">Select a judgement</option>
								<option value="correct" selected={form?.judgements?.[pick.id] === true}>Correct</option>
								<option value="incorrect" selected={form?.judgements?.[pick.id] === false}>Incorrect</option>
							</select>
						</label>
					{/each}
				</fieldset>
			{/if}
			<p class="text-sm text-[var(--text-muted)]">
				Confirming finalizes the Resolution. Signed-in Users can see the judgements.
			</p>
		{:else}
			<label for={`winner-${bet.id}`} class={labelClass}>Winning outcome</label>
			<select id={`winner-${bet.id}`} name="winning_outcome_id" required class={inputClass}>
				<option value="">Select the winner</option>
				{#each bet.options as option (option.id)}
					<option value={option.id} selected={form?.winningOutcomeId === option.id}>{option.label}</option>
				{/each}
			</select>
		{/if}
		<button type="submit" disabled={submitting} class={submitClass}>
			{submitting ? 'Resolving…' : isText ? 'Confirm resolution' : 'Resolve bet'}
		</button>
	</form>
{:else if form?.error}
	<!-- The reload after a failed resolve can show that this User is no longer the decider. -->
	<p role="alert" class="mt-5 border-t border-[var(--border)] pt-4 text-sm text-[var(--danger)]">{form.error}</p>
{/if}

{#if bet.resolution && form?.error}
	<p role="alert" class="mt-3 text-sm text-[var(--danger)]">{form.error}</p>
{/if}

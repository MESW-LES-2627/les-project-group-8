<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDeadline } from '#lib/format.ts';
	import type { JoinRequest, PoolStatus } from '#lib/types.ts';

	// The Creator's Join requests panel (US35): Approve before the deadline, Reject at any time.
	let {
		requests,
		poolStatus,
		loadError = null,
		form = null
	}: {
		requests: JoinRequest[];
		poolStatus: PoolStatus;
		loadError?: string | null;
		form?: { action?: string; error?: string } | null;
	} = $props();

	let submitting = $state(false);
	const locked = $derived(poolStatus !== 'OPEN');
	const error = $derived(form && ['approve', 'reject'].includes(form.action ?? '') ? form.error : undefined);
	const buttonClass =
		'border border-black px-3 py-1 text-xs font-bold uppercase tracking-wide hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-black';
	const submit = () => {
		submitting = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			submitting = false;
		};
	};
</script>

<section aria-labelledby="join-requests-heading">
	<h3 id="join-requests-heading" class="text-lg font-bold">Join requests</h3>
	{#if error}
		<p role="alert" class="mt-3 border border-black bg-black px-3 py-2 text-sm text-white">{error}</p>
	{/if}
	{#if loadError}
		<p role="alert" class="mt-3 border border-black px-3 py-2 text-sm">Could not load join requests: {loadError}</p>
	{:else if requests.length === 0}
		<p class="mt-3 text-sm text-neutral-600">No pending requests.</p>
	{:else}
		{#if locked}
			<p class="mt-3 text-sm text-neutral-600">The deadline has passed, so requests can no longer be approved.</p>
		{/if}
		<ul class="mt-3 divide-y divide-black border border-black">
			{#each requests as request (request.user.id)}
				<li class="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
					<span class="text-sm">
						<strong>{request.user.name}</strong>
						<span class="ml-2 font-mono text-[10px] uppercase tracking-widest text-neutral-500">
							Asked {formatDeadline(request.created_at)}
						</span>
					</span>
					<span class="flex gap-2">
						<form method="POST" action="?/approve" use:enhance={submit}>
							<input type="hidden" name="user_id" value={request.user.id} />
							<button
								type="submit"
								disabled={submitting || locked}
								class={buttonClass}
								aria-label={`Approve ${request.user.name}`}>Approve</button
							>
						</form>
						<form method="POST" action="?/reject" use:enhance={submit}>
							<input type="hidden" name="user_id" value={request.user.id} />
							<button
								type="submit"
								disabled={submitting}
								class={buttonClass}
								aria-label={`Reject ${request.user.name}`}>Reject</button
							>
						</form>
					</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>

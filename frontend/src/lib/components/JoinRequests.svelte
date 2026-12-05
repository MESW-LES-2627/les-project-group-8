<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDeadline } from '#lib/format.ts';
	import type { JoinRequest, PoolStatus } from '#lib/types.ts';

	// The Join requests panel on the Creator's Manage members page (US35): Approve before the deadline, Reject at any time.
	let {
		requests,
		poolStatus,
		form = null
	}: {
		requests: JoinRequest[];
		poolStatus: PoolStatus;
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
	<h2 id="join-requests-heading" class="text-xl font-bold">Join requests</h2>
	{#if error}
		<p role="alert" class="mt-3 border border-black bg-black px-3 py-2 text-sm text-white">{error}</p>
	{/if}
	{#if requests.length === 0}
		<p class="mt-3 text-sm text-neutral-600">No pending requests.</p>
	{:else}
		{#if locked}
			<p class="mt-3 text-sm text-neutral-600">The deadline has passed, so requests can no longer be approved.</p>
		{/if}
		<ul class="mt-3 divide-y divide-black border border-black">
			{#each requests as request (request.user.id)}
				<li class="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
					<!-- A name with no spaces wraps anywhere, so Approve and Reject stay on screen. -->
					<span class="min-w-0 flex-1 basis-40 text-sm wrap-anywhere">
						<strong>{request.user.name}</strong>
						<span class="ml-2 font-mono text-[10px] uppercase tracking-widest text-neutral-500">
							Asked {formatDeadline(request.created_at)}
						</span>
					</span>
					<span class="flex shrink-0 gap-2">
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

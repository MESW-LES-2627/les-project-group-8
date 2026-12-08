<script lang="ts">
	import { enhance } from '$app/forms';
	import { recordHref } from '#lib/record.ts';
	import type { FormerMember } from '#lib/types.ts';

	// Former Members whose Picks still count (US38): the Creator can delete them, at any time.
	let {
		formerMembers,
		form = null
	}: {
		formerMembers: FormerMember[];
		form?: { action?: string; error?: string } | null;
	} = $props();

	let confirming: string | null = $state(null);
	let submitting = $state(false);
	const error = $derived(form?.action === 'deletePicks' ? form.error : undefined);
	const buttonClass =
		'border border-black px-3 py-1 text-xs font-bold uppercase tracking-wide hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50';
	const count = (picks: number) => `${picks} pick${picks === 1 ? '' : 's'}`;
	const submit = () => {
		submitting = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			submitting = false;
			confirming = null;
		};
	};
</script>

<section aria-labelledby="former-members-heading">
	<h2 id="former-members-heading" class="text-xl font-bold">Former Members with Picks</h2>
	{#if error}
		<p role="alert" class="mt-3 border border-black bg-black px-3 py-2 text-sm text-white">{error}</p>
	{/if}
	{#if formerMembers.length === 0}
		<p class="mt-3 text-sm text-neutral-600">No former members have picks here.</p>
	{:else}
		<ul class="mt-3 divide-y divide-black border border-black">
			{#each formerMembers as former (former.user.id)}
				<li class="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
					<span class="min-w-0 flex-1 basis-40 text-sm wrap-anywhere">
						<strong><a href={recordHref(former.user.id)} class="hover:underline">{former.user.name}</a></strong>
						<span class="ml-2 font-mono text-[10px] uppercase tracking-widest text-neutral-500">{count(former.picks)}</span>
					</span>
					{#if confirming === former.user.id}
						<form method="POST" action="?/deletePicks" use:enhance={submit} class="flex flex-wrap items-center gap-2 text-sm">
							<input type="hidden" name="user_id" value={former.user.id} />
							<span>Delete {count(former.picks)}? This can't be undone.</span>
							<button type="submit" disabled={submitting} class={buttonClass}>Yes, delete</button>
							<button type="button" class={buttonClass} onclick={() => (confirming = null)}>Cancel</button>
						</form>
					{:else}
						<button
							type="button"
							class={buttonClass}
							aria-label={`Delete ${former.user.name}'s picks`}
							onclick={() => (confirming = former.user.id)}>Delete picks</button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

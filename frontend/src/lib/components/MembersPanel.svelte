<script lang="ts">
	import { enhance } from '$app/forms';
	import { recordHref } from '#lib/record.ts';
	import type { UserSummary } from '#lib/types.ts';

	// The Pool's Members for every reader (US38); the Creator can Remove anyone but themselves,
	// keeping their Picks by default.
	let {
		members,
		creatorId,
		canManage = false,
		form = null
	}: {
		members: UserSummary[];
		creatorId: string;
		canManage?: boolean;
		form?: { action?: string; error?: string } | null;
	} = $props();

	let confirming: string | null = $state(null);
	let submitting = $state(false);
	const error = $derived(form?.action === 'remove' ? form.error : undefined);
	const buttonClass =
		'border border-black px-3 py-1 text-xs font-bold uppercase tracking-wide hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50';
	const submit = () => {
		submitting = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			submitting = false;
			confirming = null;
		};
	};
</script>

<section aria-labelledby="members-heading">
	<h2 id="members-heading" class="text-xl font-bold">Current members</h2>
	{#if error}
		<p role="alert" class="mt-3 border border-black bg-black px-3 py-2 text-sm text-white">{error}</p>
	{/if}
	<ul class="mt-3 divide-y divide-black border border-black">
		{#each members as member (member.id)}
			<li class="px-3 py-2">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<span class="min-w-0 flex-1 basis-40 text-sm font-bold wrap-anywhere">
						<a href={recordHref(member.id)} class="hover:underline">{member.name}</a>{#if member.id === creatorId}{' '}<span class="font-normal text-neutral-500">(creator)</span>{/if}
					</span>
					{#if canManage && member.id !== creatorId && confirming !== member.id}
						<button
							type="button"
							class={buttonClass}
							aria-label={`Remove ${member.name}`}
							onclick={() => (confirming = member.id)}>Remove</button
						>
					{/if}
				</div>
				{#if confirming === member.id}
					<form
						method="POST"
						action="?/remove"
						use:enhance={submit}
						class="mt-2 flex flex-wrap items-center gap-3 text-sm"
						aria-label={`Remove ${member.name}?`}
					>
						<input type="hidden" name="user_id" value={member.id} />
						<label class="flex items-center gap-1">
							<input type="radio" name="picks" value="keep" checked class="accent-black" /> Keep their picks
						</label>
						<label class="flex items-center gap-1">
							<input type="radio" name="picks" value="delete" class="accent-black" /> Delete their picks
						</label>
						<span class="flex gap-2">
							<button type="submit" disabled={submitting} class={buttonClass}>Confirm remove</button>
							<button type="button" class={buttonClass} onclick={() => (confirming = null)}>Cancel</button>
						</span>
					</form>
				{/if}
			</li>
		{/each}
	</ul>
</section>

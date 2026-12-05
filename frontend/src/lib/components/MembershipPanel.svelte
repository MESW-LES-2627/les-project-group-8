<script lang="ts">
	import { enhance } from '$app/forms';
	import { enhanceReloadOnFailure } from '#lib/components/enhance.ts';
	import type { PoolView, UserSummary } from '#lib/types.ts';

	// The viewer's place in the Pool and what they can do about it (US35, ADR 0011).
	let {
		pool,
		loggedIn = false,
		user,
		loginHref,
		form = null
	}: {
		pool: PoolView;
		loggedIn?: boolean;
		user: UserSummary | null;
		loginHref: string;
		form?: { action?: string; error?: string } | null;
	} = $props();

	let submitting = $state(false);
	const isCreator = $derived(user?.id === pool.creator.id);
	const error = $derived(
		form && ['join', 'cancelRequest', 'leave'].includes(form.action ?? '') ? form.error : undefined
	);
	const buttonClass =
		'border border-black px-3 py-1.5 text-xs font-bold uppercase tracking-wide hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50';
	const submit = enhanceReloadOnFailure((value) => {
		submitting = value;
	});
</script>

{#if !isCreator}
	<section class="mt-6 border border-black p-4" aria-label="Membership">
		{#if error}
			<p role="alert" class="mb-3 border border-black bg-black px-3 py-2 text-sm text-white">{error}</p>
		{/if}
		{#if pool.membership === 'member'}
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p class="text-sm">You are a member of this pool.</p>
				<form method="POST" action="?/leave" use:enhance={submit}>
					<button type="submit" disabled={submitting} class={buttonClass}>Leave pool</button>
				</form>
			</div>
			<p class="mt-2 text-xs text-neutral-600">If you leave, your picks stay and still count.</p>
		{:else if pool.membership === 'requested'}
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p role="status" class="text-sm font-bold">Your request to join is pending.</p>
				<form method="POST" action="?/cancelRequest" use:enhance={submit}>
					<button type="submit" disabled={submitting} class={buttonClass}>Cancel request</button>
				</form>
			</div>
			<p class="mt-2 text-xs text-neutral-600">{pool.creator.name} approves or rejects each request.</p>
		{:else if pool.status === 'OPEN'}
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p class="text-sm">Only members can make picks in this pool.</p>
				{#if user}
					<form method="POST" action="?/join" use:enhance={submit}>
						<button type="submit" disabled={submitting} class={buttonClass}>Request to join</button>
					</form>
				{:else if loggedIn}
					<a href="/no-user" class={buttonClass}>What now?</a>
				{:else}
					<a href={loginHref} class={buttonClass}>Request to join</a>
				{/if}
			</div>
			<p class="mt-2 text-xs text-neutral-600">
				{#if user}
					{pool.creator.name} approves or rejects each request.
				{:else if loggedIn}
					This account has no User profile yet.
				{:else}
					Log in first, then ask to join.
				{/if}
			</p>
		{:else}
			<p class="text-sm">The deadline has passed, so this pool takes no new members.</p>
		{/if}
	</section>
{/if}

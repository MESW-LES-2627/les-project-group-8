<script lang="ts">
	import { enhance } from '$app/forms';
	import { enhanceReloadOnFailure } from '#lib/components/enhance.ts';
	import { labelClass, secondaryButtonClass, submitClass } from '#lib/form.ts';
	import type { PoolStatus } from '#lib/types.ts';
	import DeadlineInput from './DeadlineInput.svelte';
	import LocalTime from './LocalTime.svelte';

	type ManageForm = {
		action?: string;
		error?: string;
		fields?: { deadline?: string };
		values?: { deadline?: string };
		saved?: boolean;
	};

	// The Creator's controls (US45): Edit pool, folded until wanted, and Close picking now, behind a
	// confirm step. A Closed Pool never reopens, so its deadline only shows.
	let {
		deadline,
		status,
		form = null
	}: {
		deadline: string;
		status: PoolStatus;
		form?: ManageForm | null;
	} = $props();

	let editing = $state(false);
	let confirming = $state(false);
	let submitting = $state(false);
	const outcome = $derived(form?.action === 'updatePool' || form?.action === 'closePicking' ? form : null);
	const edit = $derived(form?.action === 'updatePool' ? form : null);

	// A refusal reloads the Pool, so one closed in the meantime shows as Closed.
	const submit = (done: () => void) => enhanceReloadOnFailure((value) => (submitting = value), done);
</script>

<section class="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6" aria-labelledby="manage-heading">
	<h2 id="manage-heading" class="mb-5 text-xl font-bold tracking-tight text-[var(--text)]">Manage pool</h2>
	{#if outcome?.error}
		<p
			role="alert"
			class="mb-4 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-2.5 text-sm text-[var(--danger)]"
		>
			{outcome.error}
		</p>
	{/if}
	{#if edit?.saved && !editing}
		<p role="status" class="mb-4 text-sm font-semibold text-[var(--accent)]">Changes saved.</p>
	{/if}

	<div class="flex flex-wrap gap-3">
		<button
			type="button"
			class={secondaryButtonClass}
			aria-expanded={editing}
			aria-controls="edit-pool"
			onclick={() => (editing = !editing)}>Edit pool</button
		>
		{#if status === 'OPEN' && !confirming}
			<button type="button" class={secondaryButtonClass} onclick={() => (confirming = true)}>Close picking now</button>
		{/if}
	</div>

	{#if status === 'OPEN' && confirming}
		<form
			method="POST"
			action="?/closePicking"
			use:enhance={submit(() => (confirming = false))}
			class="mt-4 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm"
			aria-label="Close picking now?"
		>
			<p class="text-[var(--text)]">Picking closes now and everyone's picks become public. A closed pool never reopens.</p>
			<span class="flex gap-2">
				<button type="submit" disabled={submitting} class={secondaryButtonClass}>Confirm close</button>
				<button type="button" class={secondaryButtonClass} onclick={() => (confirming = false)}>Cancel</button>
			</span>
		</form>
	{/if}

	{#if editing}
		<div id="edit-pool" class="mt-5">
			{#if status === 'OPEN'}
				<form method="POST" action="?/updatePool" use:enhance={submit(() => (editing = false))} class="space-y-5">
					<!-- One field per block: US46, US48 and US49 add theirs here. -->
					<div>
						<DeadlineInput value={edit?.values?.deadline ?? deadline} error={edit?.fields?.deadline} />
					</div>

					<button type="submit" disabled={submitting} class={submitClass}>
						{submitting ? 'Saving…' : 'Save changes'}
					</button>
				</form>
			{:else}
				<p class={labelClass}>Deadline</p>
				<p class="mt-1.5 text-sm text-[var(--text)]"><LocalTime iso={deadline} /></p>
				<p class="mt-1 text-xs text-[var(--text-muted)]">A closed pool never reopens.</p>
			{/if}
		</div>
	{/if}
</section>

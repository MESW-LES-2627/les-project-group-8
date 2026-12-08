<script lang="ts">
	import { NAME_MAX } from '#lib/account.ts';
	import Form from '#lib/components/Form.svelte';
	import { inputClass, labelClass, submitClass } from '#lib/form.ts';
	import { pageTitle } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{pageTitle('Your account')}</title>
</svelte:head>

<div class="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
	<h1 class="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">Your account</h1>
	<p class="mt-1.5 text-sm text-[var(--text-muted)]">
		Your name is how other people see you in pools. Changing it keeps your pools, picks and
		record.
	</p>

	<Form error={form?.error} class="mt-7 space-y-5">
		{#snippet children(submitting)}
			<div>
				<label for="name" class={labelClass}>Name</label>
				<input
					id="name"
					name="name"
					autocomplete="nickname"
					required
					maxlength={NAME_MAX}
					value={form?.values?.name ?? data.user?.name ?? ''}
					class={inputClass}
				/>
			</div>

			<div class="flex items-center gap-4 border-t border-[var(--border)] pt-5">
				<button type="submit" disabled={submitting} class={submitClass}>
					{submitting ? 'Saving…' : 'Save name'}
				</button>
				<a href="/" class="text-sm text-[var(--text-muted)] transition hover:text-[var(--text)]">Cancel</a>
			</div>
		{/snippet}
	</Form>
</div>

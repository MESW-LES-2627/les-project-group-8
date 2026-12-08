<script lang="ts">
	import Form from '#lib/components/Form.svelte';
	import { inputClass, labelClass, submitClass } from '#lib/form.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Forgot password · LES</title>
</svelte:head>

<h1 class="text-3xl font-bold tracking-tight">Forgot password</h1>
<p class="mt-1 text-sm text-neutral-600">
	Enter your email address and we'll send you a link to choose a new password.
</p>

{#if form?.sent}
	<p role="status" class="mt-8 border border-black bg-neutral-100 px-3 py-2 text-sm font-bold">
		{form.message}
	</p>
	<p class="mt-6 text-sm">
		<a href="/login" class="underline">Back to log in</a>
	</p>
{:else}
	<Form error={form?.error} class="mt-8 space-y-5">
		{#snippet children(submitting)}
			<div>
				<label for="email" class={labelClass}>Email</label>
				<input
					id="email"
					name="email"
					type="email"
					autocomplete="email"
					required
					value={form?.values?.email ?? ''}
					class={inputClass}
				/>
			</div>

			<div class="flex items-center gap-4 border-t border-black pt-5">
				<button type="submit" disabled={submitting} class={submitClass}>
					{submitting ? 'Sending…' : 'Send reset link'}
				</button>
				<a href="/login" class="text-sm underline">Back to log in</a>
			</div>
		{/snippet}
	</Form>
{/if}

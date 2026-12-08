<script lang="ts">
	import { PASSWORD_MIN } from '#lib/account.ts';
	import Form from '#lib/components/Form.svelte';
	import { errorClass, inputClass, labelClass, submitClass } from '#lib/form.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Choose a new password · LES</title>
</svelte:head>

<h1 class="text-3xl font-bold tracking-tight">Choose a new password</h1>

{#if data.canReset}
	<p class="mt-1 text-sm text-neutral-600">
		Enter a new password for your account. Saving will sign out your other sessions.
	</p>

	<Form error={form?.error} class="mt-8 space-y-5">
		{#snippet children(submitting)}
			<div>
				<label for="password" class={labelClass}>New password</label>
				<input
					id="password"
					name="password"
					type="password"
					autocomplete="new-password"
					required
					minlength={PASSWORD_MIN}
					class={inputClass}
					aria-invalid={form?.fields?.password ? 'true' : undefined}
				/>
				{#if form?.fields?.password}
					<p class={errorClass}>{form.fields.password}</p>
				{/if}
			</div>

			<div class="flex items-center gap-4 border-t border-black pt-5">
				<button type="submit" disabled={submitting} class={submitClass}>
					{submitting ? 'Saving…' : 'Save new password'}
				</button>
				<a href="/" class="text-sm underline">Cancel</a>
			</div>
		{/snippet}
	</Form>
{:else}
	<p class="mt-4 text-sm text-neutral-600">
		You can only choose a new password by opening a reset link from your email.
	</p>
	<div class="mt-6 flex items-center gap-4 border-t border-black pt-5 text-sm">
		{#if !data.loggedIn}
			<a href="/forgot-password" class="underline">Request a reset link</a>
		{/if}
		<a href="/" class="underline">Home</a>
	</div>
{/if}

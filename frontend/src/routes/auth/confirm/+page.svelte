<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Link expired · LES</title>
</svelte:head>

<div class="mx-auto max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
	<h1 class="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
		This link has expired or was already used
	</h1>
	<p class="mt-1.5 text-sm text-[var(--text-muted)]">Links in our emails work once, for an hour.</p>
	<p class="mt-6 border-t border-[var(--border)] pt-5 text-sm">
		{#if data.retry === '/forgot-password'}
			<a href="/forgot-password" class="font-semibold text-[var(--accent)] hover:underline">Request a new reset link</a>
		{:else}
			<a href="/login" class="font-semibold text-[var(--accent)] hover:underline">Go to log in</a>
		{/if}
	</p>
</div>

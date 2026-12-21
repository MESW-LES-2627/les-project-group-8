<script lang="ts">
	import { page } from '$app/state';
	import { pageTitle } from '#lib/site.ts';

	const status = $derived(page.status);
	const rawMessage = $derived(page.error?.message?.trim() || '');
	const heading = $derived(
		status === 404 && (!rawMessage || rawMessage === 'Not Found')
			? 'This page doesn’t exist.'
			: rawMessage || 'Something went wrong.'
	);
	const badgeLabel = $derived(
		status === 404 ? 'Not found' : status >= 500 ? 'Server error' : 'Request error'
	);
	const hint = $derived(
		status === 404
			? 'The link may be broken, or the page may have moved. Double-check the address or head back home.'
			: 'Something unexpected happened on our side. Try again in a moment, or head back home.'
	);
</script>

<svelte:head>
	<title>{pageTitle(String(status), heading)}</title>
</svelte:head>

<div
	class="mx-auto my-4 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center sm:my-10 sm:px-10 sm:py-12"
>
	<p
		class="inline-flex items-center gap-1.5 rounded-full border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-1 font-mono text-xs font-semibold tracking-wider text-[var(--danger)] uppercase"
	>
		Error {status} · {badgeLabel}
	</p>

	<p
		class="mt-5 font-mono text-5xl font-bold tracking-tight text-[var(--accent)] sm:text-6xl"
		aria-hidden="true"
	>
		{status}
	</p>

	<h1 class="mt-3 text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
		{heading}
	</h1>

	<p class="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
		{hint}
	</p>

	<div class="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
		<a
			href="/"
			class="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition hover:bg-[var(--accent-hover)]"
		>
			Back to home
		</a>
		<a
			href="/pools/new"
			class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
		>
			<span aria-hidden="true">+</span>
			<span>Create a pool</span>
		</a>
	</div>
</div>

<script lang="ts">
	// The Creator's way to the Manage members page (US35), with a badge for pending Join requests.
	let { poolId, pending = 0 }: { poolId: string; pending?: number } = $props();
	const label = $derived(
		pending === 0 ? 'Manage members' : `Manage members, ${pending} pending join request${pending === 1 ? '' : 's'}`
	);
</script>

<a
	href={`/pools/${poolId}/members`}
	aria-label={label}
	title="Manage members"
	class="relative inline-flex h-8 w-8 items-center justify-center border border-black hover:bg-black hover:text-white"
>
	<svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square">
		<circle cx="9" cy="8" r="4" />
		<path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1" />
		<path d="M19 8v6M16 11h6" />
	</svg>
	{#if pending > 0}
		<span
			aria-hidden="true"
			class="absolute -right-2 -top-2 min-w-4 bg-black px-1 text-center font-mono text-[10px] font-bold leading-4 text-white"
			>{pending}</span
		>
	{/if}
</a>

<script lang="ts">
	// Another User's Record over all their Pools, only the listed ones, or the ones played
	// together (US34). Links, like home's filters: each choice is a URL, so it survives a reload.
	import { recordHref, type RecordFilter } from '#lib/record.ts';

	let { userId, filter }: { userId: string; filter: RecordFilter } = $props();

	const filters: [RecordFilter, string][] = [
		['all', 'All'],
		['listed', 'Listed'],
		['together', 'Played together']
	];
	const chip = 'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition';
	const chipOn = 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs';
	const chipOff = 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]';
</script>

<nav
	aria-label="Pools to count"
	class="mt-6 flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1"
>
	{#each filters as [value, label] (value)}
		<a
			href={recordHref(userId, value)}
			aria-current={filter === value ? 'true' : undefined}
			class={[chip, filter === value ? chipOn : chipOff]}>{label}</a
		>
	{/each}
</nav>

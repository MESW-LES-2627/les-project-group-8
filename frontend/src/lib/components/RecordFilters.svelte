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
	const chip =
		'border border-black px-3 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white';
	const chipOn = 'bg-black text-white';
</script>

<nav aria-label="Pools to count" class="mt-6 flex flex-wrap gap-2">
	{#each filters as [value, label] (value)}
		<a
			href={recordHref(userId, value)}
			aria-current={filter === value ? 'true' : undefined}
			class={[chip, filter === value && chipOn]}>{label}</a
		>
	{/each}
</nav>

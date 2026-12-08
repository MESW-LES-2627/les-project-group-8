<script lang="ts">
	import { choiceInputClass } from '#lib/form.ts';
	import type { RecordFilter } from '#lib/record.ts';
	import type { PlayedPool } from '#lib/types.ts';

	// Narrows a Record to some of the Pools on offer, folded away until wanted (US34). It never asks
	// for a Record of no Pools (34.12).
	let { pools, selected, filter }: { pools: PlayedPool[]; selected: string[]; filter: RecordFilter } = $props();

	// Seed from the URL, then let the effect below resync after each navigation.
	// svelte-ignore state_referenced_locally
	let chosen = $state([...selected]);
	$effect(() => {
		chosen = [...selected];
	});
</script>

<details class="mt-6 border border-black">
	<summary class="cursor-pointer px-3 py-2 text-[10px] font-bold uppercase tracking-widest">Choose Pools</summary>
	<form method="GET" class="border-t border-black p-4">
		{#if filter !== 'all'}
			<input type="hidden" name="show" value={filter} />
		{/if}
		<fieldset class="max-h-80 space-y-3 overflow-y-auto">
			<legend class="sr-only">Pools</legend>
			{#each pools as pool (pool.id)}
				<label class="flex items-center gap-3 text-sm">
					<input type="checkbox" name="pool" value={pool.id} bind:group={chosen} class="rounded {choiceInputClass}" />
					<span>{pool.name}</span>
				</label>
			{/each}
		</fieldset>
		<div class="mt-4 flex flex-wrap items-center gap-3">
			<button
				type="submit"
				disabled={chosen.length === 0}
				class="border border-black bg-black px-4 py-2 text-sm font-bold text-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
			>
				Show record
			</button>
			{#if chosen.length === 0}
				<p class="text-sm text-neutral-600">Choose at least one Pool.</p>
			{/if}
		</div>
	</form>
</details>

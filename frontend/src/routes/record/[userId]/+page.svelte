<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let pickerOpen = $state(false);
	let closedPools = $derived(data.pools.filter((pool) => pool.status !== 'OPEN'));
	// Seed from the URL, then let the effect below resync after each navigation.
	// svelte-ignore state_referenced_locally
	let selectedIds = $state<string[]>(
		data.selectedPoolIds.filter((id) => closedPools.some((pool) => pool.id === id))
	);

	$effect(() => {
		selectedIds = data.selectedPoolIds.filter((id) =>
			closedPools.some((pool) => pool.id === id)
		);
	});

	async function showRecord(event: SubmitEvent) {
		if (!(event.currentTarget instanceof HTMLFormElement)) return;
		event.preventDefault();
		const params = new URLSearchParams();
		for (const id of new FormData(event.currentTarget).getAll('pool')) {
			params.append('pool', String(id));
		}
		const url = new URL(window.location.href);
		url.search = params.toString();
		await goto(url, { reset: false });
	}
</script>

<svelte:head>
	<title>Combined record · LES</title>
</svelte:head>

<a href="/" class="font-mono text-[10px] uppercase tracking-widest underline">← Back to pools</a>

<h1 class="mt-4 text-3xl font-bold tracking-tight">Combined record</h1>

{#if data.loadError}
	<p role="alert" class="mt-6 border border-black px-3 py-2 text-sm">
		Could not load pools: {data.loadError}
	</p>
{:else}
	{#if closedPools.length === 0}
		<p class="mt-8 border border-dashed border-neutral-400 p-6 text-sm text-neutral-600">
			No Pools past their deadline yet. A combined record needs at least one closed Pool.
		</p>
	{:else}
		{@const selectedCount = selectedIds.length}
		<form method="GET" class="mt-6" onsubmit={showRecord}>
			<h2 class="text-xl font-bold">Pools</h2>
			<p class="mt-1 text-sm text-neutral-700">Choose one or more Pools past their deadline.</p>
			<div class="mt-4">
				<div class="flex flex-wrap items-center gap-3">
					<button
						type="button"
						class="flex w-fit cursor-pointer items-center gap-3 border border-black px-3 py-2 text-sm font-bold"
						aria-expanded={pickerOpen}
						aria-controls="pool-picker"
						onclick={() => (pickerOpen = !pickerOpen)}
					>
						<span>
							{selectedCount === 0
								? 'Select Pools'
								: `${selectedCount} ${selectedCount === 1 ? 'Pool' : 'Pools'} selected`}
						</span>
						<span aria-hidden="true" class="text-xs">▼</span>
					</button>
					{#if closedPools.length > 1}
						<button
							type="button"
							class="cursor-pointer text-[10px] font-bold uppercase tracking-widest underline"
							onclick={() => (selectedIds = closedPools.map((pool) => pool.id))}
						>
							Select all
						</button>
					{/if}
				</div>
				<div
					id="pool-picker"
					class:hidden={!pickerOpen}
					class="mt-3 max-h-80 space-y-3 overflow-y-auto border border-black p-4"
				>
					{#each closedPools as pool (pool.id)}
						<label class="flex items-center gap-3 text-sm">
							<input
								type="checkbox"
								name="pool"
								value={pool.id}
								bind:group={selectedIds}
							/>
							<span>{pool.name}</span>
						</label>
					{/each}
				</div>
			</div>
			<button
				type="submit"
				class="mt-5 border border-black bg-black px-4 py-2 text-sm font-bold text-white hover:bg-white hover:text-black"
			>
				Show record
			</button>
		</form>
	{/if}
{/if}

{#if data.recordError}
	<p role="alert" class="mt-8 border border-black px-3 py-2 text-sm">{data.recordError}</p>
{:else if closedPools.length > 0 && data.selectedPoolIds.length === 0}
	<p role="status" class="mt-8 border border-dashed border-neutral-400 p-6 text-sm text-neutral-600">
		Select at least one Pool to see a combined Record.
	</p>
{:else if data.record}
	<section class="mt-8" aria-labelledby="record-heading">
		<h2 id="record-heading" class="text-xl font-bold">{data.record.user.name}'s record</h2>
		<table aria-label="Combined record" class="mt-4 w-full border border-black text-left text-sm">
			<thead class="border-b border-black">
				<tr>
					<th scope="col" class="p-3">Wins</th>
					<th scope="col" class="p-3">Losses</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td class="p-3">{data.record.wins}</td>
					<td class="p-3">{data.record.losses}</td>
				</tr>
			</tbody>
		</table>
		<p class="mt-3 text-sm">
			Selected pools: {data.record.pools.map((pool) => pool.name).join(', ')}
		</p>
	</section>
{/if}

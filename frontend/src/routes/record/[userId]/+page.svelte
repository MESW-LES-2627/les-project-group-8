<script lang="ts">
	import PoolChooser from '#lib/components/PoolChooser.svelte';
	import RecordFigures from '#lib/components/RecordFigures.svelte';
	import RecordFilters from '#lib/components/RecordFilters.svelte';
	import { recordHref } from '#lib/record.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const poolCount = $derived(data.record?.pools.length ?? 0);
</script>

<svelte:head>
	<title>{data.subject ? `${data.subject.name}'s record · LES` : 'Record · LES'}</title>
</svelte:head>

<a href="/" class="font-mono text-[10px] uppercase tracking-widest underline">← Back to pools</a>

{#if data.loadError || !data.subject}
	<p role="alert" class="mt-6 border border-black px-3 py-2 text-sm">Could not load the record: {data.loadError}</p>
{:else}
	{@const subject = data.subject}
	<div class="mt-4 flex items-start justify-between gap-4">
		<div class="min-w-0">
			<p class="font-mono text-[10px] uppercase tracking-widest text-neutral-500">
				{data.isOwn ? 'Your record' : 'Record'}
			</p>
			<h1 class="mt-1 text-3xl font-bold tracking-tight wrap-anywhere">{subject.name}</h1>
		</div>
		{#if data.isOwn}
			<a
				href="/account"
				class="shrink-0 border border-black px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white"
			>
				Edit account
			</a>
		{/if}
	</div>

	{#if data.filter}
		<RecordFilters userId={subject.id} filter={data.filter} />
	{/if}

	{#if data.recordError}
		<p role="alert" class="mt-6 border border-black px-3 py-2 text-sm">{data.recordError}</p>
	{:else if data.record}
		<RecordFigures record={data.record} />
	{:else}
		<p role="status" class="mt-6 border border-dashed border-neutral-400 p-6 text-sm text-neutral-600">
			{#if data.filter === 'listed'}
				{subject.name} has no listed Pools to show yet.
			{:else if data.filter === 'together'}
				You have not played a Pool with {subject.name} yet.
			{:else}
				{data.isOwn ? 'You have' : `${subject.name} has`} no Pools to show yet. A Pool shows here once its
				deadline has passed, if {data.isOwn ? 'you have' : 'they have'} a pick in it.
			{/if}
		</p>
	{/if}

	{#if data.record || data.narrowed}
		<section class="mt-8" aria-labelledby="pools-heading">
			<div class="flex items-baseline justify-between gap-4">
				<h2 id="pools-heading" class="text-xl font-bold">
					{data.record ? `Over ${poolCount} ${poolCount === 1 ? 'Pool' : 'Pools'}` : 'Pools'}
				</h2>
				{#if data.narrowed}
					<a
						href={recordHref(subject.id, data.filter ?? 'all')}
						class="text-[10px] font-bold uppercase tracking-widest underline">Back to all</a
					>
				{/if}
			</div>
			{#if data.record}
				<ul class="mt-3 flex flex-wrap gap-2">
					{#each data.record.pools as pool (pool.id)}
						<li>
							<a href="/pools/{pool.id}" class="block border border-black px-3 py-1 text-sm hover:bg-black hover:text-white"
								>{pool.name}</a
							>
						</li>
					{/each}
				</ul>
			{/if}
			{#if data.pools.length > 0}
				<PoolChooser pools={data.pools} selected={data.selectedPoolIds} filter={data.filter ?? 'all'} />
			{/if}
		</section>
	{/if}
{/if}

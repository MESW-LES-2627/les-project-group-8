<script lang="ts">
	import { page } from '$app/state';
	import FormerMembers from '#lib/components/FormerMembers.svelte';
	import JoinRequests from '#lib/components/JoinRequests.svelte';
	import MembersPanel from '#lib/components/MembersPanel.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const poolId = $derived(data.pool?.id ?? page.params.id);
	const poolHref = $derived(poolId ? `/pools/${poolId}` : '/');
</script>

<svelte:head>
	<title>{data.pool ? `Members · ${data.pool.name} · LES` : 'Members · LES'}</title>
</svelte:head>

<a href={poolHref} class="font-mono text-[10px] uppercase tracking-widest underline">← Back to pool</a>

{#if data.loadError}
	<p role="alert" class="mt-6 border border-black px-3 py-2 text-sm">Could not load the members: {data.loadError}</p>
{:else if data.pool}
	{@const pool = data.pool}
	<div class="mt-4 flex items-start justify-between gap-4">
		<div>
			<p class="font-mono text-[10px] uppercase tracking-widest text-neutral-500">{pool.name}</p>
			<h1 class="text-3xl font-bold tracking-tight">Members</h1>
		</div>
		<StatusBadge status={pool.status} />
	</div>
	<div class="mt-8 space-y-10">
		{#if data.manageError}
			<p role="alert" class="border border-black px-3 py-2 text-sm">Could not load join requests and former members: {data.manageError}</p>
		{:else if data.isCreator}
			<JoinRequests requests={data.joinRequests} poolStatus={pool.status} {form} />
		{/if}
		<MembersPanel members={pool.members} creatorId={pool.creator.id} canManage={data.isCreator} {form} />
		{#if data.isCreator && !data.manageError}
			<FormerMembers formerMembers={data.formerMembers} {form} />
		{/if}
	</div>
{/if}

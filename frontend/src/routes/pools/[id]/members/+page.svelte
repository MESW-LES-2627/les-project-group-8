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
	<title>{data.pool ? `Manage members · ${data.pool.name} · LES` : 'Manage members · LES'}</title>
</svelte:head>

<a href={poolHref} class="font-mono text-[10px] uppercase tracking-widest underline">← Back to pool</a>

{#if data.loadError}
	<p role="alert" class="mt-6 border border-black px-3 py-2 text-sm">Could not load the members: {data.loadError}</p>
{:else if data.pool}
	{@const pool = data.pool}
	<div class="mt-4 flex items-start justify-between gap-4">
		<div>
			<p class="font-mono text-[10px] uppercase tracking-widest text-neutral-500">{pool.name}</p>
			<h1 class="text-3xl font-bold tracking-tight">Manage members</h1>
		</div>
		<StatusBadge status={pool.status} />
	</div>
	<div class="mt-8 space-y-10">
		<JoinRequests requests={data.joinRequests} poolStatus={pool.status} {form} />
		<MembersPanel members={pool.members} creatorId={pool.creator.id} {form} />
		<FormerMembers formerMembers={data.formerMembers} {form} />
	</div>
{/if}

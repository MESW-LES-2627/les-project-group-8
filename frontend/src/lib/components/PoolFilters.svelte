<script lang="ts">
	// Home's tabs and filters (US39), as links: each choice is a URL, so it survives a reload.
	import { homeHref } from '../poolQuery.ts';
	import type { PoolQuery, PoolRoleFilter, PoolScope, PoolStatusFilter } from '../types';

	let { query, loggedIn }: { query: PoolQuery; loggedIn: boolean } = $props();

	const tabs: [PoolScope, string][] = [
		['mine', 'My Pools'],
		['explore', 'Explore']
	];
	const statuses: [PoolStatusFilter, string][] = [
		['open', 'Open'],
		['closed', 'Closed'],
		['all', 'All']
	];
	const roles: [PoolRoleFilter, string][] = [
		['all', 'All'],
		['created', 'Created by me'],
		['joined', 'Joined']
	];

	const chip =
		'border border-black px-3 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white';
	const chipOn = 'bg-black text-white';
</script>

{#if loggedIn}
	<nav aria-label="Pool tabs" class="mt-8 flex gap-6 border-b border-black">
		{#each tabs as [scope, label] (scope)}
			<a
				href={homeHref(query, { scope })}
				aria-current={query.scope === scope ? 'page' : undefined}
				class={[
					'-mb-px border-b-4 pb-2 text-sm font-bold',
					query.scope === scope ? 'border-black' : 'border-transparent text-neutral-500 hover:text-black'
				]}>{label}</a
			>
		{/each}
	</nav>
{/if}

<div class="mt-4 flex flex-wrap gap-x-8 gap-y-3">
	<nav aria-label="Status" class="flex flex-wrap gap-2">
		{#each statuses as [status, label] (status)}
			<a
				href={homeHref(query, { status })}
				aria-current={query.status === status ? 'true' : undefined}
				class={[chip, query.status === status && chipOn]}>{label}</a
			>
		{/each}
	</nav>

	{#if query.scope === 'mine'}
		<nav aria-label="Role" class="flex flex-wrap gap-2">
			{#each roles as [role, label] (role)}
				<a
					href={homeHref(query, { role })}
					aria-current={query.role === role ? 'true' : undefined}
					class={[chip, query.role === role && chipOn]}>{label}</a
				>
			{/each}
		</nav>
	{/if}
</div>

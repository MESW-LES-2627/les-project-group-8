<script lang="ts">
	import type { UserSummary } from '#lib/types.ts';

	// The Pool's Members for everyone who reads it (US38), folded away so the page stays short.
	let { members, creatorId }: { members: UserSummary[]; creatorId: string } = $props();
</script>

<details class="mt-3">
	<summary class="cursor-pointer font-mono text-[10px] uppercase tracking-widest text-neutral-600">
		{members.length} member{members.length === 1 ? '' : 's'}
	</summary>
	<ul aria-label="Members" class="mt-2 flex flex-wrap gap-2">
		{#each members as member (member.id)}
			<li class="border border-black px-2 py-0.5 text-xs wrap-anywhere">
				{member.name}{#if member.id === creatorId}{' '}<span class="text-neutral-500">(creator)</span>{/if}
			</li>
		{/each}
	</ul>
</details>

<script lang="ts">
	import { onMount } from 'svelte';
	import { formatDeadline, formatShortDate } from '#lib/format.ts';

	let {
		iso,
		variant = 'full'
	}: {
		iso: string;
		variant?: 'full' | 'short';
	} = $props();

	let hydrated = $state(false);
	onMount(() => {
		hydrated = true;
	});

	const formatted = $derived(
		hydrated ? (variant === 'short' ? formatShortDate(iso) : formatDeadline(iso)) : ''
	);
</script>

<time datetime={iso}>{#if hydrated}{formatted}{/if}</time>

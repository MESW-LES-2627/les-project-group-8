<script lang="ts">
	import { navigating, page } from '$app/state';

	// A `goto` to the path it is already on is Home's search or filters: no new page to wait for.
	const loadingPage = $derived(
		navigating.to !== null &&
			!(navigating.type === 'goto' && navigating.to.url.pathname === page.url.pathname)
	);
</script>

{#if loadingPage}
	<!-- --text rather than --accent, whose lime is hard to see on the light theme's background. -->
	<div
		role="progressbar"
		aria-label="Loading page"
		class="pointer-events-none fixed inset-x-0 top-0 z-40 h-0.5 overflow-hidden"
	>
		<div class="bar h-full w-1/3 bg-[var(--text)] motion-reduce:w-full"></div>
	</div>
{/if}

<style>
	/* The 100ms wait is too short to notice, and keeps a preloaded page from flashing the bar. */
	.bar {
		animation:
			appear 100ms 100ms backwards,
			slide 1.2s ease-in-out infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.bar {
			animation: appear 0s 100ms backwards;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	@keyframes slide {
		from {
			transform: translateX(-100%);
		}
		to {
			transform: translateX(300%);
		}
	}
</style>

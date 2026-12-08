<script lang="ts">
	import { errorClass, inputClass, labelClass, submitClass } from '#lib/form.ts';
	import { POOL_DESCRIPTION_MAX, POOL_NAME_MAX, type PoolFieldErrors } from '#lib/pool.ts';
	import DeadlineInput from './DeadlineInput.svelte';
	import Form from './Form.svelte';

	type FormState = {
		error: string;
		fields?: PoolFieldErrors;
		values?: {
			name?: string;
			description?: string;
			deadline?: string;
			listed?: boolean;
		};
	};

	let { form = null }: { form?: FormState | null } = $props();
</script>

<Form error={form?.error} class="space-y-5">
	{#snippet children(submitting)}
		<div>
			<label for="name" class={labelClass}>Name</label>
			<input
				id="name"
				name="name"
				required
				maxlength={POOL_NAME_MAX}
				value={form?.values?.name ?? ''}
				class={inputClass}
				aria-invalid={form?.fields?.name ? 'true' : undefined}
			/>
			{#if form?.fields?.name}
				<p class={errorClass}>{form.fields.name}</p>
			{/if}
		</div>

		<div>
			<label for="description" class={labelClass}>Description (optional)</label>
			<textarea
				id="description"
				name="description"
				maxlength={POOL_DESCRIPTION_MAX}
				rows="3"
				class={inputClass}
				aria-invalid={form?.fields?.description ? 'true' : undefined}
			>{form?.values?.description ?? ''}</textarea>
			{#if form?.fields?.description}
				<p class={errorClass}>{form.fields.description}</p>
			{/if}
		</div>

		<div>
			<DeadlineInput value={form?.values?.deadline} error={form?.fields?.deadline} />
		</div>

		<!-- Unticked by default: a new Pool is unlisted (US37, ADR 0011). -->
		<div class="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4">
			<input
				id="listed"
				name="listed"
				type="checkbox"
				checked={form?.values?.listed ?? false}
				aria-describedby="listed-hint"
				class="mt-0.5 h-4 w-4 rounded border-[var(--border-strong)] bg-[var(--surface)] text-[var(--accent)] focus:ring-[var(--accent)]"
			/>
			<div>
				<label for="listed" class="text-sm font-semibold text-[var(--text)]">Listed</label>
				<p id="listed-hint" class="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
					Anyone can find and read a listed pool. An unlisted one is read only by its members; others with
					the link can ask to join.
				</p>
			</div>
		</div>

		<div class="flex items-center gap-4 border-t border-[var(--border)] pt-5">
			<button type="submit" disabled={submitting} class={submitClass}>
				{submitting ? 'Creating…' : 'Create pool'}
			</button>
			<a href="/" class="text-sm text-[var(--text-muted)] transition hover:text-[var(--text)]">Cancel</a>
		</div>
	{/snippet}
</Form>

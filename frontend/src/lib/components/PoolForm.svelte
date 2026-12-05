<script lang="ts">
	import { localInputToIso, toLocalInput } from '#lib/format.ts';
	import { errorClass, inputClass, labelClass, submitClass } from '#lib/form.ts';
	import { POOL_DESCRIPTION_MAX, POOL_NAME_MAX, type PoolFieldErrors } from '#lib/pool.ts';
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

	const HOUR = 60 * 60 * 1000;
	const DAY = 24 * HOUR;
	const WEEK = 7 * DAY;

	let deadlineInput: HTMLInputElement | undefined = $state();

	function setPreset(offsetMs: number) {
		if (!deadlineInput) {
			return;
		}
		const date = new Date(Date.now() + offsetMs);
		const pad = (value: number) => String(value).padStart(2, '0');
		deadlineInput.value = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
			date.getDate()
		)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
	}

	// Default to one day from now; leave a submitted value untouched on failure.
	$effect(() => {
		if (deadlineInput && !deadlineInput.value) {
			setPreset(DAY);
		}
	});

	// The input holds a local time; post it as UTC ISO, read in the User's zone, not the server's.
	$effect(() => {
		const formElement = deadlineInput?.form;
		if (!formElement) {
			return;
		}
		const postDeadlineAsUtc = (event: FormDataEvent) => {
			event.formData.set('deadline', localInputToIso(String(event.formData.get('deadline'))) ?? '');
		};
		formElement.addEventListener('formdata', postDeadlineAsUtc);
		return () => formElement.removeEventListener('formdata', postDeadlineAsUtc);
	});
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
			<label for="deadline" class={labelClass}>Deadline</label>
			<input
				id="deadline"
				name="deadline"
				type="datetime-local"
				required
				bind:this={deadlineInput}
				value={toLocalInput(form?.values?.deadline ?? '')}
				class={inputClass}
				aria-invalid={form?.fields?.deadline ? 'true' : undefined}
			/>
			<div class="mt-2 flex flex-wrap gap-2">
				<button
					type="button"
					onclick={() => setPreset(HOUR)}
					class="border border-black px-2 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white"
				>
					+1 hour
				</button>
				<button
					type="button"
					onclick={() => setPreset(DAY)}
					class="border border-black px-2 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white"
				>
					+1 day
				</button>
				<button
					type="button"
					onclick={() => setPreset(WEEK)}
					class="border border-black px-2 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white"
				>
					+1 week
				</button>
			</div>
			{#if form?.fields?.deadline}
				<p class={errorClass}>{form.fields.deadline}</p>
			{/if}
		</div>

		<!-- Unticked by default: a new Pool is unlisted (US37, ADR 0011). -->
		<div class="flex items-start gap-3">
			<input
				id="listed"
				name="listed"
				type="checkbox"
				checked={form?.values?.listed ?? false}
				aria-describedby="listed-hint"
				class="mt-0.5 h-4 w-4 accent-black"
			/>
			<div>
				<label for="listed" class="text-sm font-bold">Listed</label>
				<p id="listed-hint" class="text-xs text-neutral-600">
					Anyone can find and read a listed pool. An unlisted one is read only by its members; others with
					the link can ask to join.
				</p>
			</div>
		</div>

		<div class="flex items-center gap-4 border-t border-black pt-5">
			<button type="submit" disabled={submitting} class={submitClass}>
				{submitting ? 'Creating…' : 'Create pool'}
			</button>
			<a href="/" class="text-sm underline">Cancel</a>
		</div>
	{/snippet}
</Form>

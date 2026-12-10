<script lang="ts">
	import { enhance } from '$app/forms';
	import { enhanceReloadOnFailure } from '#lib/components/enhance.ts';
	import { choiceInputClass, errorClass, inputClass, labelClass, secondaryButtonClass, submitClass } from '#lib/form.ts';
	import type { AnswerType, Bet, BetPresentation } from '#lib/types.ts';

	export type BetFormState = {
		error?: string;
		added?: boolean;
		saved?: boolean;
		fields?: {
			statement?: string;
			answer_type?: string;
			options?: string;
			presentation?: string;
		};
		values?: {
			statement: string;
			answer_type?: string;
			options: string[];
			presentation: string;
		};
	};
	type OptionRow = { key: number; value: string };

	let {
		bet = null,
		form = null,
		onSaved,
		onCancel
	}: {
		bet?: Bet | null;
		form?: BetFormState | null;
		onSaved?: () => void;
		onCancel?: () => void;
	} = $props();

	let nextKey = 0;
	let submitting = $state(false);
	const isEdit = $derived(bet !== null);
	const pickCount = $derived(bet?.pick_count ?? 0);
	const locked = $derived(isEdit && pickCount > 0);
	const idPrefix = $derived(bet ? `edit-bet-${bet.id}` : 'bet');
	const statementId = $derived(bet ? `${idPrefix}-statement` : 'statement');

	// A failed free-text submission posts no options, so it also starts from two empty rows.
	function rowsFrom(labels?: string[]): OptionRow[] {
		return (labels?.length ? labels : ['', '']).map((value) => ({ key: nextKey++, value }));
	}

	function initialOptions(currentBet: Bet | null, currentForm: BetFormState | null): string[] | undefined {
		if (currentBet && (currentBet.pick_count ?? 0) > 0) {
			return currentBet.options.map((option) => option.label);
		}
		if (currentForm?.values?.options) {
			return currentForm.values.options;
		}
		return currentBet ? currentBet.options.map((option) => option.label) : undefined;
	}

	function initialAnswerType(currentBet: Bet | null, currentForm: BetFormState | null): AnswerType {
		if (currentBet && (currentBet.pick_count ?? 0) > 0) {
			return currentBet.answer_type;
		}
		if (currentForm?.values?.answer_type === 'text') return 'text';
		if (currentForm?.values?.answer_type === 'choice') return 'choice';
		return currentBet?.answer_type ?? 'choice';
	}

	function initialPresentation(currentBet: Bet | null, currentForm: BetFormState | null): BetPresentation {
		if (currentForm?.values?.presentation === 'dropdown') return 'dropdown';
		if (currentForm?.values?.presentation === 'radio') return 'radio';
		return currentBet?.presentation ?? 'radio';
	}

	// Initial values also render without JavaScript; the effect handles later submissions.
	// svelte-ignore state_referenced_locally
	let optionRows = $state<OptionRow[]>(rowsFrom(initialOptions(bet, form)));
	// svelte-ignore state_referenced_locally
	let answerType = $state<AnswerType>(initialAnswerType(bet, form));
	// svelte-ignore state_referenced_locally
	let presentation = $state<BetPresentation>(initialPresentation(bet, form));

	const statementValue = $derived(form?.values?.statement ?? bet?.statement ?? '');

	// Restore failed submissions; a successful addition starts a fresh Bet.
	$effect(() => {
		optionRows = rowsFrom(initialOptions(bet, form));
		answerType = initialAnswerType(bet, form);
		presentation = initialPresentation(bet, form);
	});

	const submitEdit = enhanceReloadOnFailure((value) => (submitting = value), () => onSaved?.());
	const submitCreate = () => {
		submitting = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			submitting = false;
		};
	};
</script>

<form
	method="POST"
	action={isEdit ? '?/updateBet' : '?/addBet'}
	class="space-y-5"
	use:enhance={isEdit ? submitEdit : submitCreate}
>
	{#if isEdit && bet}
		<input type="hidden" name="bet_id" value={bet.id} />
		{#if locked}
			<input type="hidden" name="has_picks" value="1" />
		{/if}
	{/if}

	{#if form?.error}
		<p
			role="alert"
			class="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
		>
			{form.error}
		</p>
	{/if}

	{#if locked}
		<p class="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm text-[var(--text-muted)]">
			{pickCount} {pickCount === 1 ? 'pick' : 'picks'} so far. {answerType === 'choice'
				? 'Only the statement and presentation can change.'
				: 'Only the statement can change.'}
		</p>
	{/if}

	<div>
		<label for={statementId} class={labelClass}>Bet statement</label>
		<textarea
			id={statementId}
			name="statement"
			required
			maxlength="500"
			rows="3"
			class={inputClass}
			aria-invalid={form?.fields?.statement ? 'true' : undefined}
		>{statementValue}</textarea>
		{#if form?.fields?.statement}
			<p class={errorClass}>{form.fields.statement}</p>
		{/if}
	</div>

	<fieldset class="border-t border-[var(--border)] pt-5">
		<legend class={labelClass}>Answer type</legend>
		<div class="mt-2.5 flex flex-wrap gap-5">
			<label class="flex cursor-pointer items-center gap-2 text-sm text-[var(--text)]">
				<input
					type="radio"
					name="answer_type"
					value="choice"
					bind:group={answerType}
					disabled={locked}
					class={choiceInputClass}
				/>
				Multiple choice
			</label>
			<label class="flex cursor-pointer items-center gap-2 text-sm text-[var(--text)]">
				<input
					type="radio"
					name="answer_type"
					value="text"
					bind:group={answerType}
					disabled={locked}
					class={choiceInputClass}
				/>
				Free text
			</label>
		</div>
		{#if form?.fields?.answer_type}
			<p class={errorClass}>{form.fields.answer_type}</p>
		{/if}
	</fieldset>

	{#if answerType === 'text'}
		<p class="border-t border-[var(--border)] pt-5 text-sm text-[var(--text-muted)]">
			Participants type their own answer, up to 500 characters. Free-text bets cannot be resolved yet.
		</p>
	{:else}
		<fieldset class="border-t border-[var(--border)] pt-5">
			<legend class={labelClass}>Answer options</legend>
			<p class="mt-1 text-xs text-[var(--text-muted)]">
				Add 2–10 different options in the order participants will see them.
			</p>
			<div class="mt-3 grid gap-3">
				{#each optionRows as row, index (row.key)}
					<div>
						<label for={`${idPrefix}-option-${row.key}`} class={labelClass}>Option {index + 1}</label>
						<div class="flex items-center gap-2">
							<input
								id={`${idPrefix}-option-${row.key}`}
								name="options"
								required={!locked}
								disabled={locked}
								maxlength="100"
								bind:value={row.value}
								class={inputClass}
								aria-invalid={form?.fields?.options ? 'true' : undefined}
							/>
							{#if !locked && optionRows.length > 2}
								<button
									type="button"
									onclick={() => (optionRows = optionRows.filter((item) => item.key !== row.key))}
									class="mt-1.5 shrink-0 {secondaryButtonClass}"
								>
									Remove
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
			{#if !locked && optionRows.length < 10}
				<button
					type="button"
					onclick={() => optionRows.push({ key: nextKey++, value: '' })}
					class="mt-3 {secondaryButtonClass}"
				>
					+ Add option
				</button>
			{/if}
			{#if form?.fields?.options}
				<p class={errorClass}>{form.fields.options}</p>
			{/if}
		</fieldset>

		<fieldset class="border-t border-[var(--border)] pt-5">
			<legend class={labelClass}>Presentation</legend>
			<div class="mt-2.5 flex flex-wrap gap-5">
				<label class="flex cursor-pointer items-center gap-2 text-sm text-[var(--text)]">
					<input
						type="radio"
						name="presentation"
						value="radio"
						bind:group={presentation}
						class={choiceInputClass}
					/>
					Radio buttons
				</label>
				<label class="flex cursor-pointer items-center gap-2 text-sm text-[var(--text)]">
					<input
						type="radio"
						name="presentation"
						value="dropdown"
						bind:group={presentation}
						class={choiceInputClass}
					/>
					Dropdown
				</label>
			</div>
			{#if form?.fields?.presentation}
				<p class={errorClass}>{form.fields.presentation}</p>
			{/if}
		</fieldset>
	{/if}

	<div class="flex flex-wrap items-center gap-3">
		<button type="submit" disabled={submitting} class={submitClass}>
			{#if isEdit}
				{submitting ? 'Saving…' : 'Save changes'}
			{:else}
				{submitting ? 'Adding…' : 'Add bet'}
			{/if}
		</button>
		{#if isEdit && onCancel}
			<button type="button" onclick={onCancel} class={secondaryButtonClass}>Cancel</button>
		{/if}
	</div>
</form>

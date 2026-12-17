import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Every deliverable the claim links opens with `## Summary` as its first `##` section (docs/writing.md, ADR 0017).
const root = new URL('../../../', import.meta.url);
const iteration = 4;
const prefix = `docs/iterations/${iteration}/i${String(iteration).padStart(2, '0')}`;
const claim = new URL(`docs/iterations/${iteration}/CLAIM.md`, root);

/** The iteration's deliverables before its claim exists; once it does, every Markdown file it links is added. */
const deliverables = new Set([
	`${prefix}.d001-vision.md`,
	'docs/mvp.md',
	'docs/testing.md',
	'docs/data-model.md',
	'docs/pipeline.md',
	`${prefix}.d008-iteration-backlog.md`,
	`${prefix}.d009-retrospective.md`
]);
if (existsSync(claim))
	for (const [, path] of readFileSync(claim, 'utf8').matchAll(
		new RegExp(`/blob/iter-${iteration}/([^)#?\\s]+\\.md)`, 'g')
	))
		// An earlier iteration's documents are frozen and not this iteration's deliverables.
		if (!/^docs\/iterations\/\d+\//.test(path) || path.startsWith(`docs/iterations/${iteration}/`))
			deliverables.add(path);

describe('every deliverable the claim links opens with a summary', () => {
	it.each([...deliverables])('%s', (path) => {
		// Only blank lines between the `#` title and `## Summary` (docs/writing.md).
		expect(readFileSync(new URL(path, root), 'utf8')).toMatch(/^# .*\n(\s*\n)*## Summary\n/);
	});
});

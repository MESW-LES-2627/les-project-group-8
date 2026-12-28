// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- the next line says why.
// @ts-nocheck shortcut: not type-checked, as frontend has no Node or pngjs types, add @types/node if more Node scripts land in e2e/.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pngjs from 'pngjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diffImage } from './screenshot-diff.mjs';

// One grey level per row.
function image(width: number, rows: number[]) {
	const png = new pngjs.PNG({ width, height: rows.length });
	rows.forEach((grey, y) => {
		for (let x = 0; x < width; x++) png.data.set([grey, grey, grey, 255], (y * width + x) * 4);
	});
	return png;
}

it('diffImage falls back when the widths differ', () => {
	expect(diffImage(image(2, [0, 40]), image(3, [0, 40]))).toBeNull();
});

describe('screenshot-diff.mjs run as a script', () => {
	const argv = process.argv;
	let dir: string;
	let out: string;

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), 'screenshot-diff-'));
		out = join(dir, 'diff.png');
	});
	afterEach(() => {
		process.argv = argv;
		vi.restoreAllMocks();
		rmSync(dir, { recursive: true });
	});

	// Imported with the script's argv, not spawned: coverage does not see a child process.
	async function run(before: pngjs.PNG, after: pngjs.PNG) {
		const files = [join(dir, 'before.png'), join(dir, 'after.png')];
		[before, after].forEach((png, i) => writeFileSync(files[i], pngjs.PNG.sync.write(png)));
		process.argv = ['node', fileURLToPath(new URL('./screenshot-diff.mjs', import.meta.url)), ...files, out];
		// Like the real exit, it must stop the script.
		vi.spyOn(process, 'exit').mockImplementation((code) => {
			throw new Error(`exit ${code}`);
		});
		vi.resetModules();
		await import('./screenshot-diff.mjs');
	}

	it('writes the diff image', async () => {
		await run(image(2, [0, 40]), image(2, [0, 200, 40]));
		const diff = pngjs.PNG.sync.read(readFileSync(out));
		expect([diff.width, diff.height]).toEqual([2, 3]);
		expect([...diff.data.subarray(8, 12)]).toEqual([100, 228, 100, 255]); // the inserted row, green
	});

	it.each([
		['3 when the images are the same', image(2, [0, 40]), 'exit 3'],
		['2 when the widths differ', image(3, [0, 40]), 'exit 2']
	])('writes nothing and exits with %s', async (_, after, exit) => {
		await expect(run(image(2, [0, 40]), after)).rejects.toThrow(exit);
		expect(existsSync(out)).toBe(false);
	});
});

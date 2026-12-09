// @ts-nocheck shortcut: not type-checked, as frontend has no Node or pngjs types, add @types/node if more Node scripts land in e2e/.
// Row-aligned diff of two screenshots, for the Diff column of screenshots.yml's PR comment.
// Like a text diff aligns lines, it aligns rows, vertically only: content that only moved is not red.
// Usage: node e2e/screenshot-diff.mjs before.png after.png diff.png
// It exits with 3 and writes nothing when the two images have the same pixels: the screen did not change.
// It exits with 2 and writes nothing when under half the before image's rows match, or the widths differ:
// use Playwright's diff then.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import pngjs from 'pngjs';

/** @typedef {{ width: number, height: number, data: Uint8Array }} Image */

/**
 * The row ids of an image: two rows get the same id only when they are identical.
 * @param {Image} image
 * @param {Map<string, number>} ids shared by both images
 */
function rowIds(image, ids) {
	const stride = image.width * 4;
	return Array.from({ length: image.height }, (_, y) => {
		const key = Buffer.from(image.data.buffer, image.data.byteOffset + y * stride, stride).toString('latin1');
		if (!ids.has(key)) ids.set(key, ids.size);
		return /** @type {number} */ (ids.get(key));
	});
}

/**
 * The longest common subsequence of two lists of row ids, as matched index pairs [i, j] in order.
 * @param {number[]} a
 * @param {number[]} b
 */
function matchedRows(a, b) {
	// Rows that match at the top or bottom need no table: usually most of a screen.
	let top = 0;
	while (top < a.length && top < b.length && a[top] === b[top]) top++;
	let bottom = 0;
	while (bottom < a.length - top && bottom < b.length - top && a[a.length - 1 - bottom] === b[b.length - 1 - bottom]) bottom++;
	const n = a.length - top - bottom;
	const m = b.length - top - bottom;
	// lcs[i * (m + 1) + j]: the LCS length of a[top + i..] and b[top + j..] in the middle.
	const lcs = new Uint32Array((n + 1) * (m + 1));
	for (let i = n - 1; i >= 0; i--) {
		for (let j = m - 1; j >= 0; j--) {
			lcs[i * (m + 1) + j] =
				a[top + i] === b[top + j]
					? lcs[(i + 1) * (m + 1) + j + 1] + 1
					: Math.max(lcs[(i + 1) * (m + 1) + j], lcs[i * (m + 1) + j + 1]);
		}
	}
	/** @type {[number, number][]} */
	const pairs = Array.from({ length: top }, (_, k) => [k, k]);
	for (let i = 0, j = 0; i < n && j < m; ) {
		if (a[top + i] === b[top + j]) pairs.push([top + i++, top + j++]);
		else if (lcs[(i + 1) * (m + 1) + j] >= lcs[i * (m + 1) + j + 1]) i++;
		else j++;
	}
	for (let k = bottom; k > 0; k--) pairs.push([a.length - k, b.length - k]);
	return pairs;
}

/**
 * A mark: turns a source pixel's [r, g, b] into the diff's, moved `amount` of the way toward `color`.
 * @param {number[]} color @param {number} amount
 */
const tint = (color, amount) => (/** @type {number[]} */ rgb) => rgb.map((c, k) => Math.round(c + (color[k] - c) * amount));
const same = tint([255, 255, 255], 0.75);
const added = tint([0, 255, 0], 0.5);
const removed = tint([255, 0, 0], 0.5);

/**
 * Whether two screenshots have the same size and pixels, whatever their PNG encoding.
 * @param {Image} before
 * @param {Image} after
 */
export function sameImage(before, after) {
	return before.width === after.width && before.height === after.height && Buffer.from(before.data).equals(Buffer.from(after.data));
}

/**
 * The row-aligned diff of two screenshots, or null when under half the before image's rows match or the widths differ.
 * @param {Image} before
 * @param {Image} after
 * @returns {Image | null}
 */
export function diffImage(before, after) {
	if (before.width !== after.width) return null;
	const ids = new Map();
	const pairs = matchedRows(rowIds(before, ids), rowIds(after, ids));
	if (pairs.length < before.height / 2) return null;

	const width = after.width;
	/** @type {Uint8Array[]} */
	const rows = [];
	/** @param {Image} image @param {number} y @param {(rgb: number[], x: number) => number[]} mark */
	const paint = (image, y, mark) => {
		const row = new Uint8Array(width * 4);
		for (let x = 0; x < width; x++) {
			const i = (y * width + x) * 4;
			row.set([...mark([...image.data.subarray(i, i + 3)], x), 255], x * 4);
		}
		rows.push(row);
	};
	/** Whether pixel x differs between before's row y and after's row v. @param {number} y @param {number} v @param {number} x */
	const differs = (y, v, x) => {
		const was = (y * width + x) * 4;
		const is = (v * width + x) * 4;
		return [0, 1, 2, 3].some((c) => before.data[was + c] !== after.data[is + c]);
	};

	let i = 0;
	let j = 0;
	// Between two matched rows: the before image's rows there were removed, the after image's added.
	for (const [nextI, nextJ] of [...pairs, [before.height, after.height]]) {
		if (nextI - i === nextJ - j) {
			for (; j < nextJ; i++, j++) paint(after, j, (rgb, x) => (differs(i, j, x) ? [255, 0, 0] : same(rgb)));
		}
		for (; i < nextI; i++) paint(before, i, removed);
		for (; j < nextJ; j++) paint(after, j, added);
		i++;
		if (j < after.height) paint(after, j++, same);
	}

	const data = new Uint8Array(width * rows.length * 4);
	rows.forEach((row, y) => data.set(row, y * width * 4));
	return { width, height: rows.length, data };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const [before, after, out] = process.argv.slice(2);
	const [was, is] = [before, after].map((file) => pngjs.PNG.sync.read(readFileSync(file)));
	if (sameImage(was, is)) process.exit(3);
	const diff = diffImage(was, is);
	if (!diff) process.exit(2);
	writeFileSync(out, pngjs.PNG.sync.write(diff));
}

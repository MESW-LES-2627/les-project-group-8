import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import { join } from 'node:path';
import ts from 'typescript-eslint';

export default defineConfig(
	includeIgnoreFile(join(import.meta.dirname, '.gitignore')),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: {
			parserOptions: { parser: ts.parser, projectService: true, extraFileExtensions: ['.svelte'] }
		},
		rules: {
			// `pnpm check` already finds undefined names, and knows the browser's globals.
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.mjs'],
		languageOptions: { globals: { Buffer: 'readonly', process: 'readonly' } }
	},
	{
		rules: {
			// It matters only for an app served under a subpath, and ours is not (#802).
			'svelte/no-navigation-without-resolve': 'off'
		}
	}
);

/* global __dirname */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: __dirname } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      // No `any`: neither written, nor arriving unnoticed from a library, JSON or the database.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      // Ways around the type check.
      '@typescript-eslint/ban-ts-comment': 'error',
      'no-restricted-syntax': ['error', {
        selector: 'TSAsExpression > TSAsExpression[typeAnnotation.type=/^TS(Unknown|Never)Keyword$/]',
        message: 'A conversion through unknown hides wrong names and shapes. Give the value its real type.',
      }],
      // Code built from text is how injected code runs.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'react/no-danger': 'error',
    },
  },
  {
    // Third-party generated assets and export output, never application sources.
    ignores: ['.expo/**', 'dist-*/**', 'dist/**', 'public/maplibre-gl-worker.js'],
  },
]);

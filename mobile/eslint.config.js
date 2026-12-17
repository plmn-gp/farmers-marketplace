const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
module.exports = defineConfig([
  expoConfig,
  {
    // Third-party generated assets and export output, never application sources.
    ignores: ['.expo/**', 'dist-*/**', 'dist/**', 'public/maplibre-gl-worker.js'],
  },
]);

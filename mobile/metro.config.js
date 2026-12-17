const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

// Metro bundles the map library without its adjacent ES module worker.
// Serve the matching installed version through Expo's static assets.
const worker = require.resolve('maplibre-gl/dist/maplibre-gl-worker.mjs');
const output = path.join(__dirname, 'public', 'maplibre-gl-worker.js');
fs.mkdirSync(path.dirname(output), { recursive: true });
const code = fs.readFileSync(worker);
if (!fs.existsSync(output) || !fs.readFileSync(output).equals(code)) {
  fs.writeFileSync(output, code);
}
module.exports = getDefaultConfig(__dirname);
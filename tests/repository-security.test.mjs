// The repository is public and the app's code reaches every phone, so no secret may be in either.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const text = files.filter((name) => /\.(ts|tsx|js|cjs|mjs|json|jsonc|toml|ya?ml|sql|md|env|example|py|sh)$/.test(name));
const read = (name) => readFileSync(new URL(name, root), 'utf8');

test('no secret keys are saved in the repository', () => {
  const secrets = {
    'Supabase secret key': /\bsb_secret_[A-Za-z0-9_-]{10,}/,
    'Google API key': /\bAIza[0-9A-Za-z_-]{35}\b/,
    'signed token (service_role or a session)': /\beyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
    'private key': /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
    'GitHub token': /\bgh[pousr]_[A-Za-z0-9]{30,}/,
    'database address with a password': /postgres(?:ql)?:\/\/[^\s:/]+:(?!check@)[^\s@$]+@/,
  };
  for (const name of text) for (const [what, pattern] of Object.entries(secrets)) assert.doesNotMatch(read(name), pattern, `${what} in ${name}`);
});

test('no local settings file is saved in the repository', () => {
  assert.deepEqual(files.filter((name) => /(^|\/)\.env(\.|$)/.test(name) && !name.endsWith('.example')), []);
});

test('the app never asks for a server secret', () => {
  for (const name of files.filter((f) => /^mobile\/src\/.*\.tsx?$/.test(f))) {
    const code = read(name);
    assert.doesNotMatch(code, /service_role|SERVICE_ROLE|GOOGLE_ADDRESS_KEY/, name);
    // Expo copies EXPO_PUBLIC_ values into the app. Any other name is either undefined or a leak.
    for (const [, variable] of code.matchAll(/process\.env\.([A-Z0-9_]+)/g)) assert.match(variable, /^(EXPO_PUBLIC_|NODE_ENV$)/, name);
  }
});

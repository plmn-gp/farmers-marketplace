// Builds a throwaway database from every migration and the example data, runs the access checks and removes it.
// It also fails when the app's database types no longer match the migrations.
// Run from the repository root, after npm ci, with Docker running:
//   npm run check:db    checks everything
//   npm run types:db    also rewrites mobile/src/lib/database.types.ts after a new migration
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const image = 'postgis/postgis:17-3.5'; // the major version in supabase/config.jsonc
const container = `farmers-marketplace-check-${process.pid}`;
const root = new URL('../', import.meta.url);
const typesFile = new URL('../mobile/src/lib/database.types.ts', root);
const writeTypes = process.argv.includes('--write-types');

const docker = (args, input) => spawnSync('docker', args, { input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function must(result, what) {
  if (result.error || result.status !== 0) {
    // stderr first: when psql stops early Node also reports a broken pipe, which would hide the SQL error.
    throw new Error(`${what}\n${(result.stderr || result.error?.message || result.stdout).trim()}`);
  }
  return result;
}

async function waitUntilReady() {
  // The image first starts a private server without TCP to set itself up, so only an answer over TCP counts.
  for (let i = 0; i < 60; i++) {
    if (docker(['exec', container, 'pg_isready', '-q', '-h', '127.0.0.1', '-U', 'postgres']).status === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('The database did not start within 30 seconds.');
}

function run(file) {
  // The container has no pg_cron; tests/stub-supabase.sql provides cron.schedule instead.
  const sql = readFileSync(new URL(file, root), 'utf8').replace(/^create extension if not exists pg_cron;$/m, '');
  return must(docker(['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'check', '-v', 'ON_ERROR_STOP=1', '-q'], sql), `${file} failed:`);
}

// The app's types, read by the Supabase command line tool from the throwaway database.
function generateTypes() {
  const address = must(docker(['port', container, '5432/tcp']), 'The database port was not found:').stdout.trim().split('\n')[0];
  const cli = fileURLToPath(new URL('../node_modules/supabase/dist/supabase.js', root));
  if (!existsSync(cli)) throw new Error('The Supabase command line tool is missing. Run npm ci in the repository root.');
  const { stdout } = must(spawnSync(process.execPath, [cli, 'gen', 'types', '--lang', 'typescript', '--schema', 'public',
    '--db-url', `postgresql://postgres:check@${address}/check?sslmode=disable`],
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, DO_NOT_TRACK: '1' } }), 'The types were not generated:');
  // The tool leaves its output unformatted; TypeScript's own printer makes it readable and stable.
  const printed = ts.createPrinter().printFile(ts.createSourceFile('database.types.ts', stdout, ts.ScriptTarget.Latest));
  return `// Generated from supabase/migrations by npm run types:db. Do not edit by hand.\n${printed}`;
}

function remove() {
  docker(['rm', '-f', '-v', container]);
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { remove(); process.exit(1); });

try {
  must(docker(['info']), 'Docker is not available, so the database was not checked. Install or start Docker Desktop and try again.');
  console.log('Starting a throwaway database (the first run downloads it)');
  must(docker(['run', '-d', '--name', container, '-p', '127.0.0.1::5432', '-e', 'POSTGRES_PASSWORD=check', image]), 'The database did not start:');
  await waitUntilReady();
  must(docker(['exec', container, 'createdb', '-U', 'postgres', '-T', 'template0', 'check']), 'The database was not created:');

  const migrations = readdirSync(new URL('migrations/', root)).filter((name) => name.endsWith('.sql')).sort();
  run('tests/stub-supabase.sql');
  for (const name of migrations) run(`migrations/${name}`);
  run('seed.sql');
  const types = generateTypes();
  if (writeTypes) writeFileSync(typesFile, types);
  // Git may check the file out with Windows line endings.
  else if (!existsSync(typesFile) || readFileSync(typesFile, 'utf8').replaceAll('\r\n', '\n') !== types) {
    throw new Error('mobile/src/lib/database.types.ts does not match the migrations. Run npm run types:db and commit the result.');
  }
  let passed = 0;
  for (const file of ['tests/rls-checks.sql', 'tests/security-checks.sql']) {
    const { stdout, stderr } = run(file);
    const count = stderr.match(/NOTICE: +ok: /g)?.length ?? 0;
    if (!count || !stdout.includes('all checks passed')) throw new Error(`The checks in ${file} did not run to the end.`);
    passed += count;
  }
  console.log(`Database: ${migrations.length} migrations applied, ${passed} access checks passed`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  remove();
}

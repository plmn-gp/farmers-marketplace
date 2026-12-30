// Builds a throwaway database from every migration and the example data, runs the access checks and removes it.
// Run from the repository root with Docker running: npm run check:db
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const image = 'postgis/postgis:17-3.5'; // the major version in supabase/config.jsonc
const container = `farmers-marketplace-check-${process.pid}`;
const root = new URL('../', import.meta.url);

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

function remove() {
  docker(['rm', '-f', '-v', container]);
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { remove(); process.exit(1); });

try {
  must(docker(['info']), 'Docker is not available, so the database was not checked. Install or start Docker Desktop and try again.');
  console.log('Starting a throwaway database (the first run downloads it)');
  must(docker(['run', '-d', '--name', container, '-e', 'POSTGRES_PASSWORD=check', image]), 'The database did not start:');
  await waitUntilReady();
  must(docker(['exec', container, 'createdb', '-U', 'postgres', '-T', 'template0', 'check']), 'The database was not created:');

  const migrations = readdirSync(new URL('migrations/', root)).filter((name) => name.endsWith('.sql')).sort();
  run('tests/stub-supabase.sql');
  for (const name of migrations) run(`migrations/${name}`);
  run('seed.sql');
  const { stdout, stderr } = run('tests/rls-checks.sql');
  const passed = stderr.match(/NOTICE: +ok: /g)?.length ?? 0;
  if (!passed || !stdout.includes('all checks passed')) throw new Error('The access checks did not run to the end.');
  console.log(`Database: ${migrations.length} migrations applied, ${passed} access checks passed`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  remove();
}

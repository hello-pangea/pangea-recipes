import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertSafeTestDatabaseUrl } from '../../api/src/test/test-database-url.ts';

export default function globalSetup() {
  const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
  // Check the database before migrating it, not only before seeding it.
  const testDatabase = assertSafeTestDatabaseUrl(
    process.env['PG_TEST_DATABASE_URL'],
    process.env['PG_DATABASE_URL'],
    { ci: process.env['CI'] === 'true' },
  ).toString();

  execFileSync('pnpm', ['--filter', '@repo/database', 'db:deploy'], {
    cwd: repositoryRoot,
    env: { ...process.env, PG_DATABASE_URL: testDatabase },
    stdio: 'inherit',
  });
  execFileSync('pnpm', ['--filter', 'api', 'test:e2e:seed'], {
    cwd: repositoryRoot,
    env: { ...process.env, PG_TEST_DATABASE_URL: testDatabase },
    stdio: 'inherit',
  });
}

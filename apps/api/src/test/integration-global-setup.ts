import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertSafeTestDatabaseUrl } from './test-database-url.ts';

export default function setupIntegrationDatabase() {
  const { PG_TEST_DATABASE_URL, PG_DATABASE_URL, CI } = process.env;
  const testDatabase = assertSafeTestDatabaseUrl(PG_TEST_DATABASE_URL, PG_DATABASE_URL, {
    ci: CI === 'true',
  });
  const repositoryRoot = fileURLToPath(new URL('../../../../', import.meta.url));

  execFileSync('pnpm', ['--filter', '@repo/database', 'db:deploy'], {
    cwd: repositoryRoot,
    env: { ...process.env, PG_DATABASE_URL: testDatabase.toString() } as NodeJS.ProcessEnv,
    stdio: 'inherit',
  });
}

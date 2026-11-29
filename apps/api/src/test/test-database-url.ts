// URL.hostname keeps the brackets around IPv6 literals.
const localDatabaseHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Integration and end-to-end tests truncate their database, so they refuse anything
 * that is not a separate, local `_test` database (CI runners excepted).
 */
export function assertSafeTestDatabaseUrl(
  testDatabaseUrl: string | undefined,
  developmentDatabaseUrl: string | undefined,
  options: { ci?: boolean } = {},
): URL {
  if (!testDatabaseUrl) {
    throw new Error(
      'PG_TEST_DATABASE_URL is required for integration and e2e tests. Start the test database with `docker compose --profile test up -d postgres_test` and export PG_TEST_DATABASE_URL (see apps/api/.env.example).',
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(testDatabaseUrl);
  } catch {
    throw new Error('PG_TEST_DATABASE_URL must be a valid PostgreSQL URL');
  }

  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error('PG_TEST_DATABASE_URL must use the postgres or postgresql protocol');
  }

  const databaseName = decodeURIComponent(parsed.pathname.slice(1));
  if (!databaseName.endsWith('_test')) {
    throw new Error('The test database name must end in _test');
  }

  if (developmentDatabaseUrl && testDatabaseUrl === developmentDatabaseUrl) {
    throw new Error('PG_TEST_DATABASE_URL must differ from PG_DATABASE_URL');
  }

  if (!options.ci && !localDatabaseHosts.has(parsed.hostname)) {
    throw new Error('Tests may only reset a local database outside CI');
  }

  return parsed;
}

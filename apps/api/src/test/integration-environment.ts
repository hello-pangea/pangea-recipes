import { assertSafeTestDatabaseUrl } from './test-database-url.ts';

const { PG_TEST_DATABASE_URL, PG_DATABASE_URL, CI } = process.env;
const testDatabase = assertSafeTestDatabaseUrl(PG_TEST_DATABASE_URL, PG_DATABASE_URL, {
  ci: CI === 'true',
});

// Point the API at the test database and leave every optional provider unset: the
// unconfigured stubs fail loudly instead of calling a real service from a test.
for (const key of Object.keys(process.env)) {
  if (
    /^(CLOUDFLARE_|PUBLIC_BUCKET_|PRIVATE_BUCKET_|OPENAI_|RESEND_|SENTRY_|GOOGLE_|FACEBOOK_)/.test(
      key,
    )
  ) {
    Reflect.deleteProperty(process.env, key);
  }
}

Object.assign(process.env, {
  NODE_ENV: 'development',
  PG_DATABASE_URL: testDatabase.toString(),
  BETTER_AUTH_SECRET: 'integration-test-secret-not-for-production-use',
});

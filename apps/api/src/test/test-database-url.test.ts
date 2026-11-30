import { expect, test } from 'vitest';
import { assertSafeTestDatabaseUrl } from './test-database-url.ts';

test.for([
  'postgresql://postgres:postgres@localhost:5434/pangearecipes_test',
  'postgres://postgres@127.0.0.1/pangearecipes_test',
  'postgresql://postgres@[::1]:5434/pangearecipes_test',
])('accepts a local test database %s', (url) => {
  expect(assertSafeTestDatabaseUrl(url, undefined).pathname).toBe('/pangearecipes_test');
});

test('accepts a remote test database in CI', () => {
  expect(
    assertSafeTestDatabaseUrl('postgresql://db.ci.internal/pangearecipes_test', undefined, {
      ci: true,
    }).hostname,
  ).toBe('db.ci.internal');
});

test.for([
  [undefined, undefined, 'PG_TEST_DATABASE_URL is required'],
  ['not-a-url', undefined, 'must be a valid PostgreSQL URL'],
  ['mysql://localhost/pangearecipes_test', undefined, 'must use the postgres'],
  ['postgresql://localhost/pangearecipes', undefined, 'must end in _test'],
  [
    'postgresql://localhost/pangearecipes_test',
    'postgresql://localhost/pangearecipes_test',
    'must differ from PG_DATABASE_URL',
  ],
  ['postgresql://db.example.com/pangearecipes_test', undefined, 'only reset a local database'],
] as const)('rejects %s', ([url, developmentUrl, message]) => {
  expect(() => assertSafeTestDatabaseUrl(url, developmentUrl)).toThrow(message);
});

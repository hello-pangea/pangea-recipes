import { expect, test } from 'vitest';
import { assertLocalDevelopmentDatabase } from './local-database-guard.ts';

test.for([
  'postgresql://postgres:postgres@localhost:5432/pangearecipes',
  'postgres://postgres@127.0.0.1/pangearecipes',
  'postgresql://postgres@[::1]:5432/pangearecipes',
])('accepts a local development database %s', (url) => {
  expect(assertLocalDevelopmentDatabase(url, 'development').pathname).toBe('/pangearecipes');
});

test.for([
  [undefined, 'development', 'PG_DATABASE_URL is required'],
  ['not-a-url', 'development', 'must be a valid PostgreSQL URL'],
  ['mysql://localhost/pangearecipes', 'development', 'must use the postgres'],
  [
    'postgresql://db.example.com/pangearecipes',
    'development',
    'only reset a database on localhost',
  ],
  [
    'postgresql://localhost.example.com/pangearecipes',
    undefined,
    'only reset a database on localhost',
  ],
  ['postgresql://localhost/pangearecipes', 'production', 'never runs with NODE_ENV=production'],
] as const)('rejects %s with NODE_ENV=%s', ([url, nodeEnv, message]) => {
  expect(() => assertLocalDevelopmentDatabase(url, nodeEnv)).toThrow(message);
});

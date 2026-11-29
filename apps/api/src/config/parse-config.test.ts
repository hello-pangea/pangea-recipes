import { expect, test } from 'vitest';
import { isProviderConfigured, parseConfig } from './parse-config.ts';

const minimalDevelopment = {
  PG_DATABASE_URL: 'postgresql://postgres:postgres@localhost:5433/pangearecipes',
  BETTER_AUTH_SECRET: 'secret',
};

const allProviders = {
  CLOUDFLARE_ACCOUNT_ID: 'account',
  CLOUDFLARE_R2_ACCESS_KEY_ID: 'key',
  CLOUDFLARE_R2_SECRET_ACCESS_KEY: 'secret',
  PUBLIC_BUCKET_NAME: 'public',
  PUBLIC_BUCKET_DOMAIN: 'assets.example.com',
  PRIVATE_BUCKET_NAME: 'private',
  OPENAI_API_KEY: 'sk-test',
  RESEND_SECRET_KEY: 're_test',
  SENTRY_DSN: 'https://example.ingest.sentry.io/1',
  GOOGLE_CLIENT_ID: 'google',
  GOOGLE_CLIENT_SECRET: 'google-secret',
  FACEBOOK_APP_ID: 'facebook',
  FACEBOOK_APP_SECRET: 'facebook-secret',
};

test('runs in development with only a database and an auth secret', () => {
  const config = parseConfig(minimalDevelopment);

  expect(config.NODE_ENV).toBe('development');
  expect(config.PORT).toBe(3001);
  expect(isProviderConfigured(config, 'storage')).toBe(false);
  expect(isProviderConfigured(config, 'openAi')).toBe(false);
});

test('requires every provider in production', () => {
  expect(() => parseConfig({ ...minimalDevelopment, NODE_ENV: 'production' })).toThrow(
    'OPENAI_API_KEY is required in production',
  );
});

test('accepts a fully configured production environment', () => {
  const config = parseConfig({ ...minimalDevelopment, ...allProviders, NODE_ENV: 'production' });

  expect(isProviderConfigured(config, 'storage')).toBe(true);
});

test('rejects a partially configured provider outside production', () => {
  expect(() =>
    parseConfig({ ...minimalDevelopment, GOOGLE_CLIENT_ID: 'google', GOOGLE_CLIENT_SECRET: '' }),
  ).toThrow('GOOGLE_CLIENT_SECRET is required when any google setting is configured');
});

test('treats blank values as unset', () => {
  const config = parseConfig({ ...minimalDevelopment, OPENAI_API_KEY: '  ' });

  expect(config.OPENAI_API_KEY).toBeUndefined();
});

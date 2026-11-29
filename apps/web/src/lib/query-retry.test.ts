import { ApiRequestError } from '@repo/features/client';
import { expect, test } from 'vitest';
import { createQueryRetryOptions, queryRetryDelay, shouldRetryQuery } from './query-retry.ts';

function requestError(
  kind: ConstructorParameters<typeof ApiRequestError>[0]['kind'],
  status?: number,
) {
  return new ApiRequestError({
    cause: new Error('cause'),
    kind,
    ...(status !== undefined && { status }),
  });
}

test('retries browser network failures twice and timeouts once', () => {
  const networkError = requestError('network');
  const timeoutError = requestError('timeout');

  expect(
    [0, 1, 2].map((failureCount) =>
      shouldRetryQuery({
        error: networkError,
        failureCount,
        isBrowser: true,
      }),
    ),
  ).toStrictEqual([true, true, false]);
  expect(
    [0, 1].map((failureCount) =>
      shouldRetryQuery({
        error: timeoutError,
        failureCount,
        isBrowser: true,
      }),
    ),
  ).toStrictEqual([true, false]);
});

test('retries only explicitly transient HTTP statuses', () => {
  for (const status of [408, 500, 502, 503, 504]) {
    expect(
      shouldRetryQuery({
        error: requestError('invalid-response', status),
        failureCount: 1,
        isBrowser: true,
      }),
    ).toBe(true);
  }

  for (const status of [400, 401, 402, 403, 404, 409, 413, 415, 429]) {
    expect(
      shouldRetryQuery({
        error: requestError('api', status),
        failureCount: 0,
        isBrowser: true,
      }),
    ).toBe(false);
  }
});

test('disables SSR query retries and all automatic mutation retries', () => {
  const retryOptions = createQueryRetryOptions(false);

  expect(retryOptions.queries.retry(0, requestError('network'))).toBe(false);
  expect(retryOptions.mutations.retry).toBe(false);
});

test('uses an explicit one-second then two-second capped backoff', () => {
  expect([0, 1, 2, 3].map((attemptIndex) => queryRetryDelay(attemptIndex))).toStrictEqual([
    1_000, 2_000, 2_000, 2_000,
  ]);
});

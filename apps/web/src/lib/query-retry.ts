import { ApiRequestError } from '@repo/features/client';

const retryableStatuses = new Set([408, 500, 502, 503, 504]);

export function shouldRetryQuery({
  error,
  failureCount,
  isBrowser,
}: {
  error: unknown;
  failureCount: number;
  isBrowser: boolean;
}) {
  if (!isBrowser || !(error instanceof ApiRequestError)) return false;
  if (error.kind === 'timeout') return failureCount < 1;
  if (error.kind === 'network') return failureCount < 2;

  return error.status !== undefined && retryableStatuses.has(error.status) && failureCount < 2;
}

export function queryRetryDelay(attemptIndex: number) {
  return Math.min(1_000 * 2 ** attemptIndex, 2_000);
}

export function createQueryRetryOptions(isBrowser: boolean) {
  return {
    queries: {
      retry: (failureCount: number, error: unknown) =>
        shouldRetryQuery({ error, failureCount, isBrowser }),
      retryDelay: queryRetryDelay,
    },
    mutations: { retry: false as const },
  };
}

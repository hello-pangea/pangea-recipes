import { ApiError } from '#/lib/ApiError.ts';

/**
 * Stands in for a provider client that this server has no credentials for, so local
 * development can boot without every third-party account. Any use fails with a clear,
 * actionable error instead of an opaque network or authentication failure.
 */
export function createUnconfiguredProvider(provider: string, envHint: string): never {
  // Typed as `never` so the stub is assignable to the real client type at the call site.
  return new Proxy({} as never, {
    get(_target, property) {
      // Let promise resolution and inspection probe the stub without failing.
      if (property === 'then' || typeof property === 'symbol') return undefined;

      throw new ApiError({
        name: 'ProviderNotConfigured',
        statusCode: 503,
        message: `${provider} is not configured on this server. Set ${envHint} in apps/api/.env.`,
      });
    },
  });
}

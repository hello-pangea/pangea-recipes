import { providerNotConfiguredCode } from '@repo/features/contracts';
import { ApiProblemError } from '#/lib/api-error.ts';

/**
 * Stands in for a provider client that this server has no credentials for, so local
 * development can boot without every third-party account. Any use fails with a clear,
 * actionable 503 instead of an opaque network or authentication failure.
 */
export function createUnconfiguredProvider(provider: string, envHint: string): never {
  // Typed as `never` so the stub is assignable to the real client type at the call site.
  return new Proxy({} as never, {
    get(_target, property) {
      // Let promise resolution and inspection probe the stub without failing.
      if (property === 'then' || typeof property === 'symbol') return undefined;

      throw new ApiProblemError({
        code: providerNotConfiguredCode,
        statusCode: 503,
        message: `${provider} is not configured on this server. Set ${envHint} in apps/api/.env.`,
      });
    },
  });
}

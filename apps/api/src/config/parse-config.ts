import { z } from 'zod';

const optionalSecret = z.string().trim().min(1).optional();

/**
 * Provider settings that the API needs in production but that local development can run
 * without. Each group is all-or-nothing: a partially configured provider is a mistake.
 */
export const providerGroups = {
  storage: [
    'CLOUDFLARE_ACCOUNT_ID',
    'CLOUDFLARE_R2_ACCESS_KEY_ID',
    'CLOUDFLARE_R2_SECRET_ACCESS_KEY',
    'PUBLIC_BUCKET_NAME',
    'PUBLIC_BUCKET_DOMAIN',
    'PRIVATE_BUCKET_NAME',
  ],
  openAi: ['OPENAI_API_KEY'],
  email: ['RESEND_SECRET_KEY'],
  sentry: ['SENTRY_DSN'],
  google: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  facebook: ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'],
} as const;

export type ProviderGroup = keyof typeof providerGroups;

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(3001),
    NODE_ENV: z.enum(['development', 'production']).default('development'),
    PG_DATABASE_URL: z.string().trim().min(1),
    BETTER_AUTH_SECRET: z.string().trim().min(1),
    CLOUDFLARE_ACCOUNT_ID: optionalSecret,
    CLOUDFLARE_R2_ACCESS_KEY_ID: optionalSecret,
    CLOUDFLARE_R2_SECRET_ACCESS_KEY: optionalSecret,
    PUBLIC_BUCKET_NAME: optionalSecret,
    PUBLIC_BUCKET_DOMAIN: optionalSecret,
    PRIVATE_BUCKET_NAME: optionalSecret,
    OPENAI_API_KEY: optionalSecret,
    RESEND_SECRET_KEY: optionalSecret,
    SENTRY_DSN: optionalSecret,
    GOOGLE_CLIENT_ID: optionalSecret,
    GOOGLE_CLIENT_SECRET: optionalSecret,
    FACEBOOK_APP_ID: optionalSecret,
    FACEBOOK_APP_SECRET: optionalSecret,
  })
  .superRefine((environment, context) => {
    for (const [group, keys] of Object.entries(providerGroups)) {
      const missing = keys.filter((key) => environment[key] === undefined);
      const isPartial = missing.length > 0 && missing.length < keys.length;

      if (isPartial || (environment.NODE_ENV === 'production' && missing.length > 0)) {
        for (const key of missing) {
          context.addIssue({
            code: 'custom',
            path: [key],
            message:
              environment.NODE_ENV === 'production'
                ? `${key} is required in production`
                : `${key} is required when any ${group} setting is configured`,
          });
        }
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

export function parseConfig(environment: unknown): Env {
  return envSchema.parse(environment);
}

export function isProviderConfigured(environment: Env, group: ProviderGroup) {
  return providerGroups[group].every((key) => environment[key] !== undefined);
}

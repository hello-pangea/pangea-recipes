const localDatabaseHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * The development seed truncates every table, so it refuses anything that is
 * not a PostgreSQL database on this machine outside production.
 */
export function assertLocalDevelopmentDatabase(
  databaseUrl: string | undefined,
  nodeEnv: string | undefined,
): URL {
  if (nodeEnv === 'production') {
    throw new Error('The development seed never runs with NODE_ENV=production');
  }

  if (!databaseUrl) {
    throw new Error('PG_DATABASE_URL is required to seed the development database');
  }

  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error('PG_DATABASE_URL must be a valid PostgreSQL URL');
  }

  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error('PG_DATABASE_URL must use the postgres or postgresql protocol');
  }

  if (!localDatabaseHosts.has(parsed.hostname)) {
    throw new Error('The development seed may only reset a database on localhost');
  }

  return parsed;
}

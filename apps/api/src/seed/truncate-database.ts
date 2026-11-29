import type { prisma } from '@repo/database';

/** Empties every application table, keeping the migration history. */
export async function truncateAllTables(database: typeof prisma) {
  const tables = await database.$queryRawUnsafe<{ tablename: string }[]>(
    `SELECT tablename
       FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename <> '_prisma_migrations'`,
  );

  if (tables.length === 0) return;

  const identifiers = tables
    .map(({ tablename }) => `"${tablename.replaceAll('"', '""')}"`)
    .join(', ');
  await database.$executeRawUnsafe(`TRUNCATE TABLE ${identifiers} RESTART IDENTITY CASCADE`);
}

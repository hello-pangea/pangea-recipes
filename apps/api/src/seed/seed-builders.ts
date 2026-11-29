import type { prisma } from '@repo/database';
import { hashPassword } from 'better-auth/crypto';

type Database = typeof prisma;

/**
 * Creates a verified user with a password credential, matching what email sign-up
 * leaves behind, so the user can sign in at once.
 */
export async function createSeedUser(
  database: Database,
  { name, email, password }: { name: string; email: string; password: string },
) {
  const user = await database.user.create({
    data: { name, email, emailVerified: true },
  });

  await database.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: 'credential',
      password: await hashPassword(password),
    },
  });

  return user;
}

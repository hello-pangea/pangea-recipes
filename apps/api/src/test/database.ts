import { prisma, type Role } from '@repo/database';
import { createSeedUser } from '#/seed/seed-builders.ts';
import { truncateAllTables } from '#/seed/truncate-database.ts';

export const testPassword = 'pangea-test-password';

export async function resetTestDatabase() {
  await truncateAllTables(prisma);
}

/** A verified user who signs in with `testPassword`. */
export function createTestUser(suffix: string) {
  return createSeedUser(prisma, {
    name: `Test User ${suffix}`,
    email: `user-${suffix}@example.com`,
    password: testPassword,
  });
}

export function createTestRecipe(userId: string, name = 'Test Recipe') {
  return prisma.recipe.create({
    data: { userId, name },
    select: { id: true },
  });
}

/** A recipe book owned by `ownerUserId`, with optional extra members. */
export function createTestRecipeBook(
  ownerUserId: string,
  {
    members = [],
    access = 'public',
  }: { members?: { userId: string; role: Role }[]; access?: 'public' | 'private' } = {},
) {
  return prisma.recipeBook.create({
    data: {
      name: 'Test Book',
      access,
      members: { create: [{ userId: ownerUserId, role: 'owner' }, ...members] },
    },
    select: { id: true },
  });
}

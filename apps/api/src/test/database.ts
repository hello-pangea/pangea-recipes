import { prisma, type RecipeBookRole, type RecipeBookVisibility } from '@repo/database';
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

/** A verified admin who signs in with `testPassword`. */
export async function createTestAdmin(suffix: string) {
  const user = await createTestUser(suffix);
  return prisma.user.update({ where: { id: user.id }, data: { role: 'admin' } });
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
    visibility = 'public',
  }: {
    members?: { userId: string; role: RecipeBookRole }[];
    visibility?: RecipeBookVisibility;
  } = {},
) {
  return prisma.recipeBook.create({
    data: {
      name: 'Test Book',
      visibility,
      members: { create: [{ userId: ownerUserId, role: 'owner' }, ...members] },
    },
    select: { id: true },
  });
}
